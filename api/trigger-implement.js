// Vercel Serverless Function: POST /api/trigger-implement
// 教員画面の「これを実装する」ボタンから、生徒の要望＋先生の追加コメントを
// Antigravity 実装キュー（GitHub Issue / label: antigravity-implement）へ登録する
// ※ Gemini 3.5 Flash による自動コード改変は行わず、Antigravity が責任を持って実装・検証・デプロイする

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const {
    feedbackId = '',
    category = '改善提案',
    message = '',
    stepId = '',
    stepTitle = '',
    visualSummary = '',
    teacherComment = '',
    teacherName = '担当教員',
    idToken = '',
  } = req.body || {};

  if (!String(message).trim() && !String(teacherComment).trim()) {
    return res.status(400).json({ error: '実装対象の要望内容が空です。' });
  }

  // Firebase Auth トークンが渡された場合は正当性を確認（デモモードではスキップ可）
  const firebaseApiKey = (
    process.env.VITE_FIREBASE_API_KEY ||
    process.env.FIREBASE_WEB_API_KEY ||
    ''
  ).trim();
  if (firebaseApiKey && idToken) {
    try {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
          firebaseApiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
          signal: AbortSignal.timeout(4000),
        }
      );
      if (!verifyRes.ok) {
        return res
          .status(401)
          .json({ error: '認証の確認に失敗しました。再ログインしてお試しください。' });
      }
    } catch {
      // ネットワーク一時遅延時は後続処理を継続
    }
  }

  const ghToken = (process.env.GITHUB_TOKEN || '').trim();
  const ghRepo = (process.env.GITHUB_REPO || 'TaichanMashiko/Kumon').trim();

  if (!ghToken) {
    return res.status(503).json({
      error:
        'サーバー側に GITHUB_TOKEN が設定されていないため、実装キューへ登録できません。',
    });
  }

  const cleanMessage = String(message || '').trim().slice(0, 2000);
  const cleanTeacherComment = String(teacherComment || '').trim().slice(0, 2000);
  const cleanCategory = String(category || '機能追加・改善').trim().slice(0, 100);
  const cleanStepId = String(stepId || '').trim().slice(0, 64);
  const cleanStepTitle = String(stepTitle || '').trim().slice(0, 200);
  const cleanVisualSummary = String(visualSummary || '').trim().slice(0, 800);
  const cleanTeacherName = String(teacherName || '担当教員').trim().slice(0, 100);

  const ghHeaders = {
    Authorization: `Bearer ${ghToken}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };

  const summaryTitle = (cleanTeacherComment || cleanMessage).replace(/\s+/g, ' ').slice(0, 48);
  const issueTitle = `[Antigravity実装依頼] ${cleanStepId ? `${cleanStepId}: ` : ''}${summaryTitle}`;

  const issueBody = [
    '### 教員画面から登録された Antigravity 実装キュー',
    `- **指示した教員**: ${cleanTeacherName}`,
    `- **元カテゴリ**: ${cleanCategory}`,
    `- **対象ステップ**: ${cleanStepId ? `${cleanStepId}（${cleanStepTitle}）` : 'アプリ全体'}`,
    feedbackId ? `- **フィードバックID**: \`${feedbackId}\`` : null,
    `- **実装担当**: Antigravity（定期オートメーション巡回 または チャット指示）`,
    '',
    '### 生徒からの元の要望',
    `> ${cleanMessage.replace(/\n/g, '\n> ') || '（記載なし）'}`,
    cleanVisualSummary ? `\n- **添付スクショAI解析**: ${cleanVisualSummary}` : null,
    '',
    '### 先生からの追加要望・実装指示（最優先）',
    cleanTeacherComment
      ? `> ${cleanTeacherComment.replace(/\n/g, '\n> ')}`
      : '_（追加コメントなし・生徒の要望どおりに実装）_',
    '',
    '_※ Antigravity がこの Issue（label: `antigravity-implement`）を確認し、設計・実装・全880ステップ監査・ビルド検証・本番デプロイ後にクローズします。_',
  ]
    .filter((l) => l !== null)
    .join('\n');

  try {
    const issueRes = await fetch(`https://api.github.com/repos/${ghRepo}/issues`, {
      method: 'POST',
      headers: ghHeaders,
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        title: issueTitle,
        body: issueBody,
        labels: ['antigravity-implement', 'teacher-approved'],
      }),
    });

    if (!issueRes.ok) {
      const errText = await issueRes.text().catch(() => '');
      return res.status(502).json({
        error: `GitHub 実装キューへの登録に失敗しました (${issueRes.status}): ${errText.slice(0, 200)}`,
      });
    }

    const issueData = await issueRes.json().catch(() => ({}));
    const issueNumber = issueData?.number ? String(issueData.number) : '';
    const issueUrl = issueData?.html_url ? String(issueData.html_url) : '';

    return res.status(200).json({
      ok: true,
      mode: 'antigravity-queue',
      issueNumber,
      issueUrl,
      queueUrl: `https://github.com/${ghRepo}/issues?q=is%3Aopen+label%3Aantigravity-implement`,
    });
  } catch (err) {
    return res.status(500).json({
      error: `実装キュー登録中にエラーが発生しました: ${
        err instanceof Error ? err.message : String(err)
      }`,
    });
  }
}
