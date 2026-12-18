// Vercel Serverless Function: POST /api/trigger-implement
// 教員画面の「これを実装する」ボタンから、生徒の要望＋先生の追加コメントをもとに
// GitHub Issue 起票 + GitHub Actions (auto-fix-and-deploy.yml) を即時起動する

const DEFAULT_MODEL_LABEL =
  'gemini-3.5-flash（自動フォールバック: gemini-3.7-flash / 3.5-flash-lite / 3.8-flash 等）';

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

  // Firebase Auth トークンが渡された場合は正当性を確認（未設定デモモードではスキップ可）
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
        return res.status(401).json({ error: '認証の確認に失敗しました。再ログインしてお試しください。' });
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
        'サーバー側に GITHUB_TOKEN が設定されていないため、AI自動実装ワークフローを起動できません。',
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
  const issueTitle = `[教員実装指示] ${cleanStepId ? `${cleanStepId}: ` : ''}${summaryTitle}`;

  const issueBody = [
    '### 教員画面から「これを実装する」で起動された改善・実装リクエスト',
    `- **指示した教員**: ${cleanTeacherName}`,
    `- **元カテゴリ**: ${cleanCategory}`,
    `- **対象ステップ**: ${cleanStepId ? `${cleanStepId}（${cleanStepTitle}）` : 'アプリ全体'}`,
    feedbackId ? `- **フィードバックID**: \`${feedbackId}\`` : null,
    `- **使用予定Geminiモデル**: ${process.env.GEMINI_MODEL || DEFAULT_MODEL_LABEL}`,
    '',
    '### 生徒からの元の要望',
    `> ${cleanMessage.replace(/\n/g, '\n> ') || '（記載なし）'}`,
    cleanVisualSummary ? `\n- **添付スクショAI解析**: ${cleanVisualSummary}` : null,
    '',
    '### 先生からの追加要望・実装指示',
    cleanTeacherComment
      ? `> ${cleanTeacherComment.replace(/\n/g, '\n> ')}`
      : '_（追加コメントなし・生徒の要望どおりに実装）_',
    '',
    '_※ GitHub Actions（Auto-Fix Student Bug Report & Deploy）が自動でコード生成・全880ステップ監査・ビルド検証・main本番デプロイを実行します。_',
  ]
    .filter((l) => l !== null)
    .join('\n');

  try {
    let issueNumber = '';
    let issueUrl = '';

    const issueRes = await fetch(`https://api.github.com/repos/${ghRepo}/issues`, {
      method: 'POST',
      headers: ghHeaders,
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        title: issueTitle,
        body: issueBody,
      }),
    });

    if (issueRes.ok) {
      const issueData = await issueRes.json().catch(() => ({}));
      if (issueData?.number) issueNumber = String(issueData.number);
      if (issueData?.html_url) issueUrl = String(issueData.html_url);
    }

    const dispatchRes = await fetch(`https://api.github.com/repos/${ghRepo}/dispatches`, {
      method: 'POST',
      headers: ghHeaders,
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        event_type: 'student-bug-report',
        client_payload: {
          category: cleanCategory,
          stepId: cleanStepId,
          stepTitle: cleanStepTitle,
          message: cleanMessage,
          visualSummary: cleanVisualSummary,
          teacherComment: cleanTeacherComment,
          triggeredBy: 'teacher',
          teacherName: cleanTeacherName,
          feedbackId: String(feedbackId || ''),
          issueNumber,
          priority: 'HIGH',
        },
      }),
    });

    if (!dispatchRes.ok) {
      const errText = await dispatchRes.text().catch(() => '');
      return res.status(502).json({
        error: `GitHub Actions の起動に失敗しました (${dispatchRes.status}): ${errText.slice(0, 200)}`,
      });
    }

    return res.status(200).json({
      ok: true,
      issueNumber,
      issueUrl,
      actionsUrl: `https://github.com/${ghRepo}/actions`,
      modelInfo: process.env.GEMINI_MODEL || DEFAULT_MODEL_LABEL,
    });
  } catch (err) {
    return res.status(500).json({
      error: `実装リクエストの送信中にエラーが発生しました: ${
        err instanceof Error ? err.message : String(err)
      }`,
    });
  }
}
