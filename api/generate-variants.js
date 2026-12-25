// Vercel Serverless Function: POST /api/generate-variants
// 1. mode === 'prime_supplement':
//    PRIME原題はすべてそのまま先頭に保持し、10問または20問に足りない分（supplementCount問）だけを
//    Gemini API で同型類題として新規生成し、合体した完全なワークシートJSONを返す。
// 2. 通常モード（高校・大学入試ステップの再挑戦）:
//    同レベル・同問題数の「真の類題」を Gemini API で構造化JSON生成。

import { requireAuthAndRateLimit } from './_authGuard.js';
import {
  callGeminiRobust,
  extractGeminiText,
  getGeminiApiKey,
} from './_gemini.js';

function stripSvgForPrompt(text) {
  return String(text || '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '[図あり]')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasBalancedDollars(text) {
  const withoutDisplay = String(text || '').replace(/\$\$[\s\S]*?\$\$/g, '');
  const matches = withoutDisplay.match(/(?<!\\)\$/g);
  return !matches || matches.length % 2 === 0;
}

function isValidProblem(item) {
  if (!item || typeof item.prompt !== 'string' || typeof item.answer !== 'string') {
    return false;
  }
  const p = item.prompt.trim();
  const a = item.answer.trim();
  if (!p || !a) return false;
  const combined = `${p} ${a}`;
  if (combined.includes('NaN') || combined.includes('undefined') || combined.includes('Infinity')) {
    return false;
  }
  return hasBalancedDollars(p) && hasBalancedDollars(a);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const authUser = await requireAuthAndRateLimit(req, res, {
    route: 'generate-variants',
    maxPerUser: 12,
    maxPerIp: 120,
    windowMs: 5 * 60 * 1000,
    maxBodyBytes: 250_000,
  });
  if (!authUser) return;

  const {
    mode = 'full',
    stepId,
    title,
    stage,
    category,
    questionCount = 10,
    variantNumber = 1,
    originalProblems = [],
    primeOriginals = [],
    succeedSupplements = [],
    supplementCount = 0,
    previousSupplementPrompts = [],
  } = req.body || {};

  if (!stepId) {
    return res.status(400).json({ error: 'stepId is required' });
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY が未設定のためAI類題を生成できません。',
    });
  }

  try {
    // ==================== PRIME 統合ドリル用（PRIME原題保持 ＋ AI類題補充） ====================
    if (mode === 'prime_supplement') {
      const validOriginals = Array.isArray(primeOriginals)
        ? primeOriginals.filter(isValidProblem)
        : [];
      const validSucceeds = Array.isArray(succeedSupplements)
        ? succeedSupplements.filter(isValidProblem)
        : [];
      const needCount = Math.max(1, Math.min(15, Number(supplementCount) || 0));

      if (validOriginals.length === 0) {
        return res.status(400).json({ error: 'primeOriginals is required for prime_supplement mode' });
      }

      const originalsSummary = validOriginals
        .map(
          (p, i) =>
            `${i + 1}. 問題: ${stripSvgForPrompt(p.prompt)} / 解答: ${stripSvgForPrompt(p.answer)}`
        )
        .join('\n');

      const succeedSummary =
        validSucceeds.length > 0
          ? `\n【このドリルに同時収録されるサクシード類題（${validSucceeds.length}問・これらとも重複させないこと）】\n${validSucceeds
              .map((p, i) => `- ${i + 1}. ${stripSvgForPrompt(p.prompt)}`)
              .join('\n')}`
          : '';

      const prevSummary =
        Array.isArray(previousSupplementPrompts) && previousSupplementPrompts.length > 0
          ? `\n【過去に生成済みのAI類題（これらと重複・酷似させないこと）】\n${previousSupplementPrompts
              .slice(-20)
              .map((s, i) => `- ${i + 1}. ${stripSvgForPrompt(s)}`)
              .join('\n')}`
          : '';

      const attemptLabel =
        variantNumber <= 1
          ? '初回演習用の補充類題'
          : `再挑戦（やり直し #${variantNumber - 1}）用の新しい補充類題`;

      const totalDrillCount = validOriginals.length + validSucceeds.length + needCount;
      const prompt = `あなたは日本の高校数学専門教材作成AIです。
生徒が学校問題集『改訂版 PRIME 数学Ⅰ+A』の単元ドリルに取り組んでいます。
ドリルの前半には「PRIME原題（${validOriginals.length}問）」${validSucceeds.length > 0 ? `と「同範囲のサクシード問題（${validSucceeds.length}問）」` : ''}が収録されています。
残り枠を埋めて全 ${totalDrillCount} 問のドリルを完成させるため、**${attemptLabel}を厳密に ${needCount} 問**だけ作成してください。

【厳守ルール】
1. 生成する問題数は厳密に **${needCount} 問** とすること（PRIME原題・サクシード問題はアプリ側で先頭に結合するため、あなたはAI類題 ${needCount} 問のみを出力すること）。
2. 下に挙げた PRIME 原題の中からバランスよく別々の問題を選び、それぞれと同じ単元・同じ難易度・同じ解法パターンの**新しい同型類題**を作成すること。
3. 元の問題の数値や式を単に並び替えただけは禁止。数値・係数・条件・関数などをしっかり変え、かつ**計算が破綻しないきれいな答え**になるよう設計し、必ず検算してから出力すること。
4. 図形や表が必要な場合でも <svg> タグは使わず、問題文の言葉・数式（KaTeX）・必要なら簡潔なMarkdown表だけで自己完結して解けるように記述すること。
5. 数式は必ず KaTeX 記法（$...$）で記述し、$ の開閉漏れ（奇数個）を絶対に起こさないこと。
6. 各問題の "sourceNo" に参考にした元のPRIME番号・小問番号（冊子表記に倣って "123(2)" や単問なら "184"）を正確に入れ、"prompt" には問題文本文のみ（"【AI類題】" などの見出しは付けない）を入れること。
7. 出力は必ず以下の JSON 形式のみ（前置きやコードブロック記号なし）：
{
  "problems": [
    { "sourceNo": "123(2)", "prompt": "問題文（KaTeX可）", "answer": "正確な解答（KaTeX可）" }
  ]
}

【対象ステップ】
- ステージ: ${stage}
- 単元: ${category}
- タイトル: ${title}
- バリアント番号: v${variantNumber}

【このステップの PRIME 原題（${validOriginals.length}問・これらと重複しない類題を作ること）】
${originalsSummary}${succeedSummary}${prevSummary}`;

      const result = await callGeminiRobust(apiKey, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: variantNumber === 0 ? 0.65 : 0.85,
          responseMimeType: 'application/json',
          maxOutputTokens: 6144,
        },
      });

      if (!result.ok) {
        return res.status(502).json({
          error: `AI類題生成APIが一時的に混雑しています (${result.status})。`,
        });
      }

      const rawText = extractGeminiText(result.data);
      const cleaned = rawText
        .replace(/^```(?:json)?\n?/i, '')
        .replace(/\n?```$/, '')
        .trim();
      const parsed = JSON.parse(cleaned);
      const rawItems = Array.isArray(parsed?.problems) ? parsed.problems : [];

      const aiSupplements = rawItems
        .filter(isValidProblem)
        .slice(0, needCount)
        .map((item) => {
          const cleanPrompt = item.prompt
            .trim()
            .replace(/^\*\*【AI類題[^】]*】\*\*\s*/, '');
          const rawSrc =
            typeof item.sourceNo === 'string' && item.sourceNo.trim()
              ? item.sourceNo
                  .trim()
                  .replace(/^PRIME[\s　]*(?:数学[ⅠA][\s　]*)?/i, '')
                  .replace(/^No\.?\s*/i, '')
              : '';
          const normalizedSrc = rawSrc
            .replace(/^(\d+)番[\s　]*小問\((\d+)\)$/, '$1($2)')
            .replace(/^(\d+)番$/, '$1');
          const tag = normalizedSrc
            ? `**【AI類題｜PRIME ${normalizedSrc} 型】** `
            : '**【AI類題】** ';
          return {
            prompt: `${tag}${cleanPrompt}`,
            answer: item.answer.trim(),
          };
        });

      if (aiSupplements.length < needCount) {
        return res.status(502).json({
          error: `AI類題の生成数が不足しました (${aiSupplements.length}/${needCount})。`,
        });
      }

      const combinedProblems = [...validOriginals, ...validSucceeds, ...aiSupplements];
      const markdown = combinedProblems
        .map((item, idx) => `${idx + 1}. ${stripSvgForPrompt(item.prompt)}`)
        .join('\n')
        .slice(0, 48000);

      const safeVariantNum = Math.max(1, Number(variantNumber) || 1);
      const variant = {
        id: `${stepId}-v${safeVariantNum}`,
        stepId,
        variantNumber: safeVariantNum,
        questionCount: combinedProblems.length,
        markdown,
        problems: combinedProblems,
        createdAt: new Date().toISOString(),
        createdBy: 'gemini',
      };

      return res.status(200).json({ variant, reused: false, model: result.model });
    }

    // ==================== 通常モード（既存高校・大学入試ステップの再挑戦） ====================
    const sampleList = Array.isArray(originalProblems)
      ? originalProblems
          .slice(0, 20)
          .map(
            (p, i) =>
              `${i + 1}. 問題: ${stripSvgForPrompt(p.prompt)} / 解答: ${stripSvgForPrompt(p.answer)}`
          )
          .join('\n')
      : '';

    const prompt = `あなたは日本の数学専門教材作成AI（公文式〜全国国公立二次試験対策対応）です。
生徒が以下のステップで90%未満だったため、再挑戦用の「類題セット #${variantNumber}」を作成してください。

【厳守ルール】
1. 問題数は厳密に **${questionCount} 問** とすること。
2. 元の問題の「順番を入れ替えただけ」「数字の場所を変えただけ」は**絶対禁止**。同じ学習目標・同じ難易度を保ちながら、式の形・係数・関数・条件・問い方をしっかり変えた新しい類題を作成すること。
3. 数学的に100%正確な解答（途中式の要点＋最終答）を必ず付けること。
4. 数式は必ず KaTeX 記法（$...$）で記述し、$ の開閉漏れ（奇数個）を起こさないこと。
5. 出力は必ず以下の JSON 形式のみ（余計な前置きやマークダウン記号なし）：
{
  "problems": [
    { "prompt": "問題文（KaTeX可）", "answer": "解答（KaTeX可）" }
  ]
}

【対象ステップ】
- ステージ: ${stage}
- 単元: ${category}
- タイトル: ${title}

【元の問題（これらと重複しない新しい類題を作ること）】
${sampleList}`;

    const result = await callGeminiRobust(apiKey, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.75,
        responseMimeType: 'application/json',
        maxOutputTokens: 6144,
      },
    });

    if (!result.ok) {
      return res.status(502).json({
        error: `類題生成APIが一時的に混雑しています (${result.status})。`,
      });
    }

    const rawText = extractGeminiText(result.data);
    const cleaned = rawText
      .replace(/^```(?:json)?\n?/i, '')
      .replace(/\n?```$/, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    const problems = Array.isArray(parsed?.problems)
      ? parsed.problems.filter(isValidProblem).slice(0, questionCount)
      : [];

    if (problems.length === 0) {
      return res.status(502).json({ error: '有効な類題データを生成できませんでした。' });
    }

    const markdown = problems
      .map((item, idx) => `${idx + 1}. ${item.prompt}`)
      .join('\n')
      .slice(0, 48000);

    const variant = {
      id: `${stepId}-v${variantNumber}`,
      stepId,
      variantNumber,
      questionCount: problems.length,
      markdown,
      problems,
      createdAt: new Date().toISOString(),
      createdBy: 'gemini',
    };

    return res.status(200).json({ variant, reused: false, model: result.model });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal Server Error',
    });
  }
}
