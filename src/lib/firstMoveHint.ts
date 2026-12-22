/**
 * AI・API課金ゼロで全880ステップ＆各問題に応じた「最初の一手（方針ヒント）」を生成するヘルパー。
 * 問題文のキーワード・単元カテゴリ・解説・例題の1手目を組み合わせて、答えをばらさずに最初の着眼点だけを示す。
 */

interface FirstMoveContext {
  title: string;
  category: string;
  stage: string;
  explanation: string;
  workedExampleFirstStep?: string;
  problemPrompt?: string;
}

const PATTERN_HINTS: Array<{ match: RegExp; hint: string }> = [
  // 数と式・因数分解・展開
  {
    match: /たすき掛け|たすきがけ/,
    hint: '2次の係数と定数項の積を分解し、斜めに掛けて真ん中の項の係数になる組み合わせを探そう。',
  },
  {
    match: /因数分解/,
    hint: 'まず共通因数でくくれないか確認！なければ乗法公式・たすき掛け・最低次数の文字で整理の順に試そう。',
  },
  {
    match: /有理化/,
    hint: '分母のルートを消すため、分母と分子に同じ形（和なら差、差なら和）を掛けよう。',
  },
  {
    match: /二重根号/,
    hint: '内側を $\\sqrt{(a+b) \\pm 2\\sqrt{ab}}$ の形にそろえ、足して前・掛けて後ろになる2数を探そう。',
  },
  {
    match: /対称式|x\^2\s*\+\s*y\^2|x\^3\s*\+\s*y\^3/,
    hint: 'まず基本対称式 $x+y$ と $xy$ の値を求め、式を $x+y$ と $xy$ だけで表そう。',
  },
  {
    match: /絶対値.*(方程式|不等式)|\|.*\|.*[=<>]/,
    hint: '絶対値の中身が「0以上」か「負」かで場合分け（または $|A|=c \\iff A=\\pm c$ の形か確認）しよう。',
  },
  {
    match: /展開/,
    hint: '共通するカタマリがあれば1文字に置き換え、乗法公式が使える形にしてから展開しよう。',
  },
  // 2次関数・方程式・不等式
  {
    match: /平方完成|頂点|軸/,
    hint: '$x^2$ の係数で $x$ の項までをくくり、$x$ の係数の「半分」を使って $(x+p)^2 - p^2$ を作ろう。',
  },
  {
    match: /最大.*最小|最小.*最大/,
    hint: 'まず平方完成して軸と頂点を出し、簡単な放物線の図に定義域を書き込んで位置関係を見よう。',
  },
  {
    match: /判別式|実数解の個数|接する|共有点/,
    hint: '$ax^2+bx+c=0$ の形に整理し、判別式 $D = b^2 - 4ac$ の符号条件を立てよう。',
  },
  {
    match: /2次不等式|二次不等式/,
    hint: 'まず $=0$ とおいた2次方程式を解いて $x$ 軸との交点を求め、放物線の上下を図で確認しよう。',
  },
  {
    match: /解と係数の関係/,
    hint: '解を直接求めずに、まず $\\alpha + \\beta = -\\frac{b}{a}$ と $\\alpha\\beta = \\frac{c}{a}$ を書き出そう。',
  },
  // 三角比・三角関数
  {
    match: /正弦定理|外接円/,
    hint: '「向かい合う辺と角のペア」または「外接円の半径 $R$」を確認し、$\\frac{a}{\\sin A}=2R$ に当てはめよう。',
  },
  {
    match: /余弦定理/,
    hint: '「2辺とその間の角」または「3辺の長さ」を確認し、$a^2 = b^2 + c^2 - 2bc\\cos A$ を立てよう。',
  },
  {
    match: /三角形の面積/,
    hint: '「2辺とその間の角の $\\sin$」がそろうか確認し、$S = \\frac{1}{2}bc\\sin A$ を使おう。',
  },
  {
    match: /合成|\\sin.*\\cos/,
    hint: '$a\\sin\\theta + b\\cos\\theta$ の係数 $(a, b)$ を座標平面にプロットして、原点からの距離 $r$ と角度 $\\alpha$ を求めよう。',
  },
  {
    match: /相互関係|\\sin\^2|\\tan/,
    hint: '$\\sin^2\\theta + \\cos^2\\theta = 1$ と $\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$ のどちらで1種類に統一できるか確認しよう。',
  },
  {
    match: /加法定理|倍角|半角/,
    hint: '角度を $30^\\circ, 45^\\circ, 60^\\circ$ の和・差で表すか、倍角公式で角をそろえよう。',
  },
  // 場合の数・確率
  {
    match: /余事象|少なくとも/,
    hint: '「少なくとも1つ」は正面から数えず、全体から「1つも〜ない（余事象）」を引く方針を立てよう。',
  },
  {
    match: /条件付き確率/,
    hint: '分母が「条件となる事象の確率 $P(A)$」、分子が「両方起こる確率 $P(A\\cap B)$」になるよう整理しよう。',
  },
  {
    match: /反復試行/,
    hint: '「何回中何回成功するか」の組み合わせ ${}_n\\mathrm{C}_r$ と、成功・失敗の確率の累乗を並べて書こう。',
  },
  {
    match: /順列|並べ方|円順列/,
    hint: '順番を区別するか確認しよう。隣り合うものは1カタマリ、円順列は1人を固定して考えるのがコツ！',
  },
  {
    match: /組合せ|選び方/,
    hint: '順番を区別しない選び方なので ${}_n\\mathrm{C}_r$ を使う。まず全体の個数と選ぶ個数を整理しよう。',
  },
  {
    match: /確率/,
    hint: 'まず「すべての起こり方（分母）」と「条件に合う場合の数（分子）」を分けて数えよう。',
  },
  // 図形の性質・ベクトル・図形と方程式
  {
    match: /チェバ|メネラウス/,
    hint: '三角形の3頂点と分点を順にたどり、「頂点→分点→頂点」の分数3つの積 $=1$ の式を作ろう。',
  },
  {
    match: /方べきの定理/,
    hint: '交点 $P$ から円との交点までの距離をそれぞれ取り、$PA \\cdot PB = PC \\cdot PD$（接線なら $PT^2$）に当てはめよう。',
  },
  {
    match: /円周角|接弦定理|内接四角形/,
    hint: '同じ弧に対する円周角や、内接四角形の向かい合う角の和 $=180^\\circ$ を図に印を付けて探そう。',
  },
  {
    match: /点と直線の距離/,
    hint: '直線を $ax+by+c=0$ の一般形に直してから、公式 $d = \\frac{|ax_1+by_1+c|}{\\sqrt{a^2+b^2}}$ に代入しよう。',
  },
  {
    match: /軌跡/,
    hint: '求める動点を $P(x, y)$ とおき、与えられた条件を $x, y$ の方程式に翻訳しよう。',
  },
  {
    match: /ベクトル|内積/,
    hint: '始点を1つの点（原点や頂点 $A$）に統一して書き換えるか、垂直条件 $\\vec{a}\\cdot\\vec{b}=0$ を使おう。',
  },
  // 整数・数列・微積・指数対数・複素数
  {
    match: /不定方程式|ユークリッド/,
    hint: 'まず1組の特殊解 $(x_0, y_0)$ を見つけ（大きければ互除法）、元の式から引いて「積＝積」の形を作ろう。',
  },
  {
    match: /漸化式/,
    hint: '特性方程式 $\\alpha = p\\alpha + q$ を解いて、等比数列の形 $a_{n+1}-\\alpha = p(a_n-\\alpha)$ に変形しよう。',
  },
  {
    match: /数学的帰納法/,
    hint: '① $n=1$ で成り立つことを確認し、② $n=k$ を仮定して $n=k+1$ の左辺から仮定の式を作り出そう。',
  },
  {
    match: /数列の和|\\sum|シグマ/,
    hint: '等差・等比・$\\sum$ 公式のどれか見分けよう。分数なら部分分数分解、差の形なら書き出して打ち消しを確認！',
  },
  {
    match: /微分|極値|増減表|接線/,
    hint: 'まず $f\'(x)$ を求めて $f\'(x)=0$ を解き、符号変化から増減表を書こう（接線は接点の $x$ 座標を $t$ とおく）。',
  },
  {
    match: /積分|面積/,
    hint: 'グラフの上下関係と交点の $x$ 座標（積分区間）を先に求めてから $\\int_{\\alpha}^{\\beta}(\\text{上}-\\text{下})dx$ を立てよう。',
  },
  {
    match: /対数|\\log/,
    hint: '最初に必ず「真数条件（$>0$）」を確認！そのあと底をそろえて対数の性質でまとめよう。',
  },
  {
    match: /指数/,
    hint: '底を同じ数（$2$ や $3$ など）にそろえるか、$a^x = t\\ (t>0)$ と置換して2次式に持ち込もう。',
  },
  {
    match: /複素数/,
    hint: '$i^2 = -1$ を意識し、実部と虚部に分けて整理しよう（分数は分母の共役複素数を掛ける）。',
  },
  // 中学・小学基礎
  {
    match: /連立方程式/,
    hint: '加減法（係数をそろえて足し引き）か代入法で、まず文字を1つ消去しよう。',
  },
  {
    match: /1次方程式|一次方程式/,
    hint: '文字の項を左辺、数の項を右辺へ移項（符号を変える）して整理しよう。',
  },
  {
    match: /三平方の定理/,
    hint: '直角の向かい側にある「斜辺」がどれか確認し、$a^2 + b^2 = c^2$ に当てはめよう。',
  },
  {
    match: /通分|分数のたし|分数のひき/,
    hint: '分母の最小公倍数を見つけて分母をそろえてから、分子どうしを計算しよう。',
  },
  {
    match: /分数.*わり|わります|÷.*\\frac/,
    hint: 'わる分数の分母と分子をひっくり返して（逆数にして）、かけ算に直そう。',
  },
];

/**
 * 解説文の1文目をクリーンに抽出する（フォールバック用）
 */
function extractFirstSentence(text: string): string {
  const cleaned = (text || '')
    .replace(/\*\*/g, '')
    .replace(/\r?\n+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const match = cleaned.match(/^(.+?。)/);
  const first = match ? match[1] : cleaned;
  return first.length > 110 ? `${first.slice(0, 108)}…` : first;
}

/**
 * ステップと問題文から「最初の一手」ヒントを返す（API通信なし・即時表示）
 */
export function getFirstMoveHint(ctx: FirstMoveContext): string {
  const combined = `${ctx.problemPrompt || ''} ${ctx.title} ${ctx.category}`;
  for (const rule of PATTERN_HINTS) {
    if (rule.match.test(combined)) {
      return rule.hint;
    }
  }

  // 例題の1ステップ目がある場合は「やり方の最初のステップ」として流用（数値そのものは「例題のように」として提示）
  if (ctx.workedExampleFirstStep && ctx.workedExampleFirstStep.trim().length >= 8) {
    const step1 = ctx.workedExampleFirstStep.trim();
    if (step1.length <= 95) {
      return `まず例題の1手目と同じ流れで進めよう → ${step1}`;
    }
  }

  const fromExpl = extractFirstSentence(ctx.explanation);
  if (fromExpl) {
    return fromExpl;
  }

  return '与えられた条件や式の形をノートに書き出し、使える公式や共通する部分を先に見つけよう。';
}
