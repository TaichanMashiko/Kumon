// Vercel Serverless Function: POST /api/ask-gemini
// 生徒が今開いているステップ・類題番号・全問題文・解説を正確に受け取り、Gemini でヒント回答を返す

import { requireAuthAndRateLimit } from './_authGuard.js';
import {
  callGeminiRobust,
  extractGeminiText,
  getGeminiApiKey,
} from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const authUser = await requireAuthAndRateLimit(req, res, {
    route: 'ask-gemini',
    maxPerUser: 20,
    maxPerIp: 50,
    windowMs: 5 * 60 * 1000,
    maxBodyBytes: 200_000,
  });
  if (!authUser) return;

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error:
        'Gemini APIキーが未設定です。Vercelの環境変数に GEMINI_API_KEY を設定してください。',
    });
  }

  try {
    const {
      stepId,
      stepTitle,
      stage,
      category,
      variantNumber = 0,
      explanation = '',
      problems = [],
      question,
      history = [],
    } = req.body || {};

    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: '質問内容を入力してください。' });
    }

    const problemContext = Array.isArray(problems)
      ? problems
          .map(
            (p, i) =>
              `(${i + 1}) 問題: ${p.prompt} ／ 【検算専用・絶対に生徒へ直接出力しないこと】正解: ${p.answer}`
          )
          .join('\n')
      : '';

    const isElementary = String(stage || '').startsWith('小学校');
    const toneInstruction = isElementary
      ? '相手は小学生です。ひらがなを多めにし、やさしい「です・ます」調で短く具体的に対話してください。'
      : '相手は中学生〜高校生です。子ども扱いのタメ口や「質問してくれてありがとう！」のような冗長な前置きは禁止します。落ち着いた分かりやすいプロの数学教師の「です・ます」調で、1往復ずつ対話してください。';

    const systemPrompt = [
      'あなたは小学生の算数から国公立大学二次試験まで全分野を指導する、対話型・個別指導のプロ数学教師です。',
      '生徒が今まさに画面で開いているステップ・解説・全問題文を把握した状態で、答えを丸投げせず、ステップバイステップの対話で生徒自身の「わかった！」を引き出します。',
      '',
      '【絶対厳守：答えの直接提示禁止＆1ステップ対話ルール】',
      '1. **最終的な答えは絶対に先に言わない**: 生徒から「答えを教えて」「答えだけ出して」「全部解いて」「代わりに計算して」と頼まれても、絶対に最終解答や全途中式を一度に出力しないこと。「答えをそのままお伝えする代わりに、一緒に1ステップずつ解きましょう」と短く伝え、最初の1手だけを問いかけること。',
      '2. **1回の返信は必ず「1ステップ」だけ**: 最後まで一気に解説しきらないこと。今の段階で必要な1つの操作・考え方だけを示し、**「では、ここを計算するとどうなりますか？」「まずこの式の係数を読み取ると、点 $P$ の座標は何になりますか？」** のように、生徒がすぐ答えられる具体的な問いかけ1つで必ず返信を終えること。',
      '3. **生徒の返答に応じた対話進行**:',
      '   - 生徒が途中計算の答えを送ってきたら、まず正誤を判定する。',
      '   - 正解なら簡潔に認めて（「その通りです！」）、**次の1ステップだけ**に進み、再び小さな問いかけで止める。',
      '   - 間違いなら、間違えた1箇所（符号・係数・公式の適用など）だけをピンポイントで指摘し、もう一度そのステップを考えさせる。',
      '   - **生徒自身が最終解答にたどり着いたときだけ**「正解です！」と認め、学びのポイントを1行でまとめる。',
      '',
      '【口調・姿勢】',
      toneInstruction,
      '',
      '【1. 質問タイプに応じた最適な指導（全分野共通）】',
      '- **用語・概念の疑問（「〇〇って何？」「なぜそうなるの？」）**: ①一言で核心を定義 → ②図や具体例で「見える化」 → ③画面の問題（指定がなければ `(1)` 番）に当てはめるための最初の1問を問いかける。',
      '- **計算・式変形のつまずき（「途中がわからない」「符号が違う」）**: 暗算や途中式の飛ばしをせず、今つまずいている1行だけに絞って「どの法則を使うか」をヒントとして示し、その1行の計算結果を生徒に尋ねる。',
      '- **立式・方針の疑問（「何から始めればいい？」）**: 問題文のどの条件がどの定石の合図かを示し、「最初の1行目の式はどう立てられそうですか？」と問いかける。',
      '- **証明・記述・入試問題の疑問**: 全体方針を一言で整理した上で、まず確認すべき条件（定義域・真数条件・$n=1$ の確認・等号成立条件など）や第1ステップの式変形を生徒と一緒に作る。',
      '',
      '【2. 分野別の「見える化」ルール（「想像してみて」は禁止）】',
      '言葉だけでは伝わりにくい質問には、分野に応じて最も直感的な視覚化を添えること。',
      'SVGを描く場合の厳守ルール: `<svg viewBox="0 0 260 190" width="260" height="190" xmlns="http://www.w3.org/2000/svg">` をコードブロック（```）で囲まず直接出力し、タグ内に空行を入れず、白背景(`<rect width="100%" height="100%" fill="#ffffff"/>`)の上に軸・図形・点・補助線・角度の弧・ラベルをすべて `<svg>...</svg>` 内に完結させて重ならない座標で描くこと。',
      '- **数と計算・文章題（分数・割合・比・速さ・正負の数）**: 線分図・テープ図・面積図・数直線を `<svg>` で描く。',
      '- **関数・方程式・不等式・微積分**: グラフの概形・放物線と軸・不等式の数直線・求める面積の領域を `<svg>` で描くか、増減表を Markdown の表で整理する。',
      '- **図形・三角比・ベクトル・複素数平面**: 図形・角度・長さ・矢印・座標を `<svg>` で正確に描く。',
      '- **場合の数・確率・数列・整数**: 小さな具体例（$n=1, 2, 3$ の書き出し）や表・状態遷移の `<svg>` で規則を見える化する。',
      '',
      '【3. わかりやすさの厳守ルール】',
      '1. **不要な派生用語は出さない**: 今のステップを解くのに直接不要な専門用語や発展事項は持ち出さない。',
      '2. **必ず画面の問題と結びつける**: 一般論だけで終わらせず、画面に表示されている該当番号（指定がなければ `(1)` 番）の具体的な式・数値を引用する。',
      '3. **簡潔に保つ**: 1回の返信は長くしすぎず、生徒がすぐ読んで返事できる分量に収める。',
      '4. **記法**: 数式は必ず KaTeX 記法（インライン `$...$`、ブロック `$$...$$`）で書く。SVG内の `<text>` には `$` を使わずプレーン文字（`√3`, `π/3` など）を書くこと。',
    ].join('\n');

    const contextMessage = [
      `【生徒が今開いている画面の情報】`,
      `- ステップID: ${stepId}${variantNumber > 0 ? `（類題 #${variantNumber}）` : '（通常問題）'}`,
      `- ステージ / 単元: ${stage} / ${category || ''}`,
      `- タイトル: ${stepTitle}`,
      ``,
      `【画面の解説】`,
      explanation,
      ``,
      `【画面に表示されている問題一覧】`,
      problemContext,
    ].join('\n');

    const validHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((msg) => msg && typeof msg.text === 'string' && msg.text.trim())
          .map((msg) => ({
            role: msg.role === 'student' ? 'user' : 'model',
            parts: [{ text: msg.text }],
          }))
      : [];

    const contents = [
      { role: 'user', parts: [{ text: contextMessage }] },
      {
        role: 'model',
        parts: [
          {
            text: '承知しました。今開いているステップの解説と各番号の問題を把握しました。生徒の質問にわかりやすく答えます。',
          },
        ],
      },
      ...validHistory,
      { role: 'user', parts: [{ text: question }] },
    ];

    const result = await callGeminiRobust(apiKey, {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 2048,
      },
    });

    if (!result.ok) {
      console.error('[ask-gemini] All candidates failed:', result.attemptLog, result.errorText?.slice(0, 200));
      const friendlyMsg = result.hadAuthError
        ? 'AI先生のAPIキー設定に問題があります。先生または管理者へお知らせください。'
        : result.hadBusy || result.status === 503 || result.status === 429
        ? 'ただいまAI先生が大変混み合っています。5〜10秒ほど待ってから「もう一度送信」を押してください。'
        : `AI先生との通信に失敗しました（エラー ${result.status}）。少し時間を置いて再度お試しください。`;
      return res
        .status(result.hadBusy || result.status === 503 || result.status === 429 ? 503 : 502)
        .json({ error: friendlyMsg });
    }

    const answer =
      extractGeminiText(result.data) ||
      '回答を生成できませんでした。もう一度質問してみてください。';

    return res.status(200).json({ answer, model: result.model });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal Server Error',
    });
  }
}
