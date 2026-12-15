// Vercel Serverless Function: POST /api/triage-feedback
// テストプレイヤーからのご意見・報告を Gemini API で判定し、
// 採用 / 保留 / 方針却下 / ノイズ除外 と「ルール自動アップデート案」を返す

import {
  callGeminiRobust,
  extractGeminiText,
  getGeminiApiKey,
} from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { category, message, stepId, stepTitle, screenshotDataUrl } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Missing feedback message' });
  }

  // 安全な画像DataURL（jpeg/png/webp、350KB以下）のみマルチモーダル入力として受け付ける
  let imagePart = null;
  if (typeof screenshotDataUrl === 'string' && screenshotDataUrl.length <= 350_000) {
    const m = screenshotDataUrl.match(
      /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/
    );
    if (m) {
      imagePart = {
        inline_data: {
          mime_type: m[1],
          data: m[2],
        },
      };
    }
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return res.status(200).json({
      decision: 'pending_corroboration',
      priority: 'LOW',
      reason: 'APIキー未設定のため一時保留（次回の定期バッチで再判定）',
      judgedBy: 'fallback',
      suggestedRuleUpdate: { target: 'none', pattern: '' },
    });
  }

  const prompt = `あなたは公文式スモールステップ〜全国国公立大学入試（茨城大・筑波大レベル以上）まで到達させる数学学習アプリ「マスステップ」の品質管理AIです。
テストプレイヤーから届いた以下のご意見・不具合報告を厳正に判定してください。

【絶対原則（これに反する要望は必ず rejected にすること）】
1. 生徒の学習状況データをもとに学力を最大限に伸ばすこと。
2. 自習モードの90%以上厳格合格・スモールステップ徹底・大学入試対応の質を下げないこと。

【判定区分（decision）】
- "ignored": 意味のない文字・抽象的すぎる感想（「むずい」「わからん」等）・具体性のないスパム/テスト投稿。
- "rejected": 90%合格基準の緩和、答えの常時表示、ステップのスキップなど上記2原則に反する甘やかし要望。
- "adopted": 数学的な誤り、解説と問題のズレ、数式表示崩れ、APIエラー、学習効果を高める具体的な改善提案。
- "pending_corroboration": 好み・UI・難易度に関する単発の主観的意見（複数名の報告や学習ログの裏付けを待つ）。

【入力データ】
- カテゴリ: ${category || '未指定'}
- 対象ステップ: ${stepId ? `${stepId} (${stepTitle || ''})` : '全体'}
- 内容: ${message.trim()}
- スクリーンショット添付: ${imagePart ? 'あり（添付画像を詳しく確認し、数式・図・UIの異常を具体的に読み取ること）' : 'なし'}

【さらに重要なタスク：ルールの自動学習＆画像診断】
1. 今後の自動フィルタリング精度を上げるために \`noiseKeywords\` / \`policyConflictKeywords\` / \`highSignalBugKeywords\` のいずれかに追加すべき「汎用的な短い日本語フレーズ（3〜12文字）」が抽出できる場合は \`suggestedRuleUpdate\` に提案してください。不要なら \`target: "none"\` としてください。
2. スクリーンショットが添付されている場合は、画像から読み取れる具体的な症状（どの数式・どの記号・どの図・どのUI要素がどう崩れているか）を \`visualSummary\` に100〜300文字の日本語で正確に記述してください（未添付なら空文字）。

【出力形式（JSONのみ）】
{
  "decision": "adopted" | "pending_corroboration" | "rejected" | "ignored",
  "priority": "HIGH" | "MEDIUM" | "LOW",
  "reason": "日本語での簡潔な判定理由（40〜90文字）",
  "visualSummary": "添付スクショから読み取れる具体的な症状（未添付なら空文字）",
  "suggestedRuleUpdate": {
    "target": "noiseKeywords" | "policyConflictKeywords" | "highSignalBugKeywords" | "none",
    "pattern": "抽出フレーズまたは空文字"
  }
}`;

  try {
    // スクショ解析時は6秒、テキストのみは4.5秒のタイムアウトで送信待ちハングを防止
    const fastFetch = (url, init) =>
      fetch(url, { ...init, signal: AbortSignal.timeout(imagePart ? 6000 : 4500) });

    const parts = [{ text: prompt }];
    if (imagePart) parts.push(imagePart);

    const result = await callGeminiRobust(
      apiKey,
      {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          maxOutputTokens: 768,
        },
      },
      { fetchImpl: fastFetch, retryDelayMs: 250 }
    );

    if (!result.ok) {
      throw new Error(`Gemini error ${result.status}`);
    }

    const text = extractGeminiText(result.data);
    const cleaned = text.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '').trim();
    const parsed = JSON.parse(cleaned);

    const validDecisions = new Set([
      'adopted',
      'pending_corroboration',
      'rejected',
      'ignored',
    ]);
    const validTargets = new Set([
      'noiseKeywords',
      'policyConflictKeywords',
      'highSignalBugKeywords',
      'none',
    ]);

    const visualSummary =
      typeof parsed?.visualSummary === 'string'
        ? parsed.visualSummary.trim().slice(0, 800)
        : '';

    const triageOutput = {
      decision: validDecisions.has(parsed?.decision)
        ? parsed.decision
        : 'pending_corroboration',
      priority: ['HIGH', 'MEDIUM', 'LOW'].includes(parsed?.priority)
        ? parsed.priority
        : 'LOW',
      reason:
        typeof parsed?.reason === 'string' && parsed.reason.trim()
          ? parsed.reason.trim()
          : 'AIによる自動判定を実施しました。',
      judgedBy: result.model,
      ...(visualSummary ? { visualSummary } : {}),
      suggestedRuleUpdate: {
        target: validTargets.has(parsed?.suggestedRuleUpdate?.target)
          ? parsed.suggestedRuleUpdate.target
          : 'none',
        pattern:
          typeof parsed?.suggestedRuleUpdate?.pattern === 'string'
            ? parsed.suggestedRuleUpdate.pattern.trim().slice(0, 24)
            : '',
      },
    };

    // 高優先度の不具合・改善報告（adopted）かつ GITHUB_TOKEN が設定されている場合：
    // 1. GitHub Issue を自動起票して履歴を残す
    // 2. repository_dispatch (student-bug-report) を即時発火して自動修正→監査＆ビルド→main自動デプロイを実行する
    const ghToken = process.env.GITHUB_TOKEN;
    const ghRepo = process.env.GITHUB_REPO || 'TaichanMashiko/Kumon';
    if (ghToken && triageOutput.decision === 'adopted') {
      try {
        const ghHeaders = {
          Authorization: `Bearer ${ghToken}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        };
        const issueTitle = `[生徒報告/${triageOutput.priority}] ${stepId ? `${stepId}: ` : ''}${message.trim().slice(0, 48)}`;
        const issueBody = [
          '### 生徒からの不具合・改善報告（AI自動トリアージ採用）',
          `- **カテゴリ**: ${category || '未指定'}`,
          `- **対象ステップ**: ${stepId ? `${stepId}（${stepTitle || ''}）` : '全体'}`,
          `- **AI判定**: \`${triageOutput.decision}\` / 優先度 \`${triageOutput.priority}\`（判定モデル: ${triageOutput.judgedBy}）`,
          `- **判定理由**: ${triageOutput.reason}`,
          `- **スクショ添付**: ${imagePart ? 'あり（Firestoreおよび教員画面に保存済み）' : 'なし'}`,
          visualSummary ? `- **スクショ画像AI解析結果**: ${visualSummary}` : null,
          '',
          '### 報告内容',
          `> ${message.trim().replace(/\n/g, '\n> ')}`,
          '',
          '_※ 自動修正ワークフロー（Auto-Fix Student Bug Report & Deploy）が自動で修正・検証・デプロイを実行します。_',
        ]
          .filter((l) => l !== null)
          .join('\n');

        let createdIssueNumber = '';
        const issueRes = await fetch(`https://api.github.com/repos/${ghRepo}/issues`, {
          method: 'POST',
          signal: AbortSignal.timeout(2200),
          headers: ghHeaders,
          body: JSON.stringify({
            title: issueTitle,
            body: issueBody,
          }),
        });
        if (issueRes.ok) {
          const issueData = await issueRes.json().catch(() => ({}));
          if (issueData?.number) createdIssueNumber = String(issueData.number);
        }

        // 即時に自動修正＆自動デプロイの GitHub Actions をトリガー（二重起動を防ぐため dispatch 1本で起動）
        await fetch(`https://api.github.com/repos/${ghRepo}/dispatches`, {
          method: 'POST',
          signal: AbortSignal.timeout(2200),
          headers: ghHeaders,
          body: JSON.stringify({
            event_type: 'student-bug-report',
            client_payload: {
              category: category || '不具合報告',
              stepId: stepId || '',
              stepTitle: stepTitle || '',
              message: message.trim(),
              visualSummary,
              issueNumber: createdIssueNumber,
              priority: triageOutput.priority,
            },
          }),
        });
      } catch {
        // GitHub 連携の失敗で生徒の送信をブロックしない
      }
    }

    return res.status(200).json(triageOutput);
  } catch {
    return res.status(200).json({
      decision: 'pending_corroboration',
      priority: 'LOW',
      reason: 'AI判定が一時利用不可のため保留（次回バッチで再判定）',
      judgedBy: 'fallback',
      suggestedRuleUpdate: { target: 'none', pattern: '' },
    });
  }
}
