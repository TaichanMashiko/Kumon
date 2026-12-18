import type { MicroStepSpec, StageGroup } from './mathEngine';
import { buildPrimeStepsByUnitIds } from './primeCatalog';

interface SeriesBlueprint {
  prefix: string;
  stage: StageGroup;
  category: string;
  baseTitle: string;
  subLabels: string[];
  questionCount: number;
  explanation?: string;
  explanationFn?: (idx: number) => string;
  template?: string;
  templateFn?: (idx: number) => string;
  paramsFn?: (idx: number) => Record<string, number | string | boolean>;
}

function expandSeries(bp: SeriesBlueprint): MicroStepSpec[] {
  return bp.subLabels.map((label, idx) => ({
    id: `${bp.prefix}-${String(idx + 1).padStart(3, '0')}`,
    stage: bp.stage,
    category: bp.category,
    title: `${bp.baseTitle}（${label}）`,
    questionCount: bp.questionCount,
    explanation: bp.explanationFn ? bp.explanationFn(idx) : bp.explanation ?? '',
    template: bp.templateFn ? bp.templateFn(idx) : bp.template ?? 'add',
    params: bp.paramsFn ? bp.paramsFn(idx) : {},
  }));
}

const SETS_6 = ['導入', '基本1', '基本2', '標準1', '標準2', '入試演習'];
const SETS_5 = ['導入', '基本', '標準', '応用', '入試演習'];
const SETS_4 = ['基本', '標準', '応用', '定着'];

export function buildHighSchoolCatalog(): MicroStepSpec[] {
  const specs: MicroStepSpec[] = [];

  // ================= 高校 数学Ⅰ（教科書・サクシード1〜5章・全節網羅） =================
  specs.push(
    // --- 1章 数と式 ---
    ...expandSeries({
      prefix: 'H1S-POLY',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '整式の次数・係数・加減・指数法則',
      subLabels: ['次数と係数・基本', '降べきの順・標準', '整式の加減と指数法則・基本', '展開の特定項の係数・標準'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '着目する文字の個数が**次数**、それ以外の部分が**係数**です。多項式は次数の高い項から並べる（降べきの順）と整理しやすくなります。'
          : '同類項をまとめる加減算、指数法則 $(a^m)^n = a^{mn}$、および必要な項だけ掛け合わせる係数計算を練習します。',
      template: 'suc_h1_poly_ops',
      paramsFn: (i) => ({ mode: i < 2 ? 'deg_coef' : 'add_sub' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-1-1', 'P1-1-2A'], '1章 数と式'),
    ...expandSeries({
      prefix: 'H1-EXP',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '1次式の積の展開・たすき掛け因数分解',
      subLabels: ['展開・基本', '展開・標準', 'たすき掛け・導入', 'たすき掛け・基本', 'たすき掛け・標準', 'たすき掛け・仕上げ'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '分配法則を用いて $(ax+b)(cx+d) = acx^2 + (ad+bc)x + bd$ と展開します。'
          : '$acx^2 + (ad+bc)x + bd = (ax+b)(cx+d)$ となるように、積が $ac, bd$・たすき掛けの和が $ad+bc$ になる組を探します。',
      templateFn: (i) => (i < 2 ? 'expand_poly' : 'factor_poly'),
      paramsFn: (i) => ({ kind: i < 2 ? 'ax_b_cx_d' : 'tasuki' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-1-2B'], '1章 数と式'),
    ...expandSeries({
      prefix: 'H1S-EXP2',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '工夫した展開・3次式の展開公式',
      subLabels: ['3項の2乗と置き換え・基本', '順序と置き換え・標準', '3次式の公式(係数・符号付)・基本', '3次式の公式・標準'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$(a+b+c)^2 = a^2+b^2+c^2+2ab+2bc+2ca$ や、共通部分を1文字に置く置き換え・順序の工夫を用いて展開します。'
          : '$(a\\pm b)^3 = a^3 \\pm 3a^2b + 3ab^2 \\pm b^3$ および $(a\\pm b)(a^2\\mp ab+b^2) = a^3\\pm b^3$ を素早く適用します。',
      template: 'suc_h1_expand_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'trinomial' : 'cubic_formula' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-1-2C'], '1章 数と式'),
    ...expandSeries({
      prefix: 'H1-CUBIC',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '3次式の展開・因数分解・実数の整数/小数部分',
      subLabels: ['3次式の展開・基本', '3次式の因数分解・基本', '整数部分と小数部分・標準'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '3乗の展開公式 $(x+a)^3 = x^3 + 3ax^2 + 3a^2x + a^3$ を用います。'
          : i === 1
          ? '3乗の和の因数分解公式 **$x^3 + a^3 = (x+a)(x^2 - ax + a^2)$** を用います。'
          : '$m < \\sqrt{n} < m+1$ となる整数 $m$ を見つけると、整数部分は $m$、小数部分は $\\sqrt{n} - m$ です。',
      template: 'hs1_cubic_expand_factor',
      paramsFn: (i) => ({ mode: i === 0 ? 'expand' : i === 1 ? 'factor' : 'decimal' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-1-3A', 'P1-1-3B'], '1章 数と式'),
    ...expandSeries({
      prefix: 'H1S-FAC2',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '発展因数分解（複2次式・多文字整理・対称式）',
      subLabels: ['複2次式(置換・平方の差)・基本', '複2次式・応用', '最低次数の文字整理・2文字たすき掛け・基本', '多文字因数分解・応用', '3乗の差と対称式/交代式・基本', '発展因数分解・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '複2次式は $x^2 = X$ と置くか、**平方の差 $A^2 - B^2$** の形を無理やり作って $(A+B)(A-B)$ に分解します。'
          : i < 4
          ? '文字が2つ以上ある式は、**最も次数の低い文字について降べきの順に整理**すると共通因数やたすき掛けが見えます。'
          : '$a^3\\pm b^3$ や $a^3+b^3+c^3-3abc$、交代式は1つの文字について整理して共通因数をくくり出します。',
      template: 'suc_h1_factor_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'biquadratic' : i < 4 ? 'multi_var' : 'sym_cubic' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-1-3C'], '1章 数と式'),
    ...expandSeries({
      prefix: 'H1-SYM',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '対称式の値',
      subLabels: ['2乗和(x²+y²)・基本', '2乗和(x²+y²)・応用', '3乗和(x³+y³)・基本', '3乗和(x³+y³)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '基本対称式 $x+y, \\ xy$ を使って **$x^2 + y^2 = (x+y)^2 - 2xy$** と変形して値を求めます。'
          : '基本対称式 $x+y, \\ xy$ を使って **$x^3 + y^3 = (x+y)^3 - 3xy(x+y)$** と変形して値を求めます。',
      template: 'hs1_symmetric',
      paramsFn: (i) => ({ mode: i >= 2 ? 'cube' : 'sq' }),
    }),
    ...expandSeries({
      prefix: 'H1S-REAL',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '循環小数・絶対値と根号・多項式分母の有理化・二重根号応用',
      subLabels: ['循環小数と小数第n位・標準', '根号と絶対値(√A²=|A|)・標準', '多項式分母の有理化とx+1/x・基本', '有理化と対称式・応用', '係数調整型二重根号・基本', '二重根号(分数型含む)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '循環小数は $x$ とおいて循環節の桁数ぶん $10^k$ 倍して引きます。小数第 $n$ 位は循環節の長さで割った余りで決まります。'
          : i === 1
          ? '$\\sqrt{A^2} = |A|$ です。中身 $A$ の正負を判定し、負のときはマイナスをつけて外します。'
          : i < 4
          ? '分母が $\\sqrt{a}\\pm\\sqrt{b}$ のときは、符号を変えた式を分母・分子に掛けて $(a-b)$ に有理化します。'
          : '根号の前に $2$ がない二重根号は、中から $2$ を出すか、分母・分子に $\\sqrt{2}$ を掛けて $\\sqrt{(a+b)\\pm 2\\sqrt{ab}}$ の形に整えます。',
      template: 'suc_h1_real_radicals',
      paramsFn: (i) => ({
        mode: i === 0 ? 'recurring' : i === 1 ? 'abs_sqrt' : i < 4 ? 'rationalize' : 'dsqrt_adj',
      }),
    }),
    ...expandSeries({
      prefix: 'H1-DSQRT',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '二重根号の外し方',
      subLabels: ['和の形(+)・基本', '和の形(+)・定着', '差の形(-)・基本', '差の形(-)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$a > b > 0$ のとき、**$\\sqrt{(a+b) + 2\\sqrt{ab}} = \\sqrt{a} + \\sqrt{b}$** を用います。たして前、かけて根号の中になる2数 $a, b$ を見つけます。'
          : '$a > b > 0$ のとき、**$\\sqrt{(a+b) - 2\\sqrt{ab}} = \\sqrt{a} - \\sqrt{b}$**（大きい方から小さい方を引く）を用います。',
      template: 'hs1_double_sqrt',
      paramsFn: (i) => ({ isMinus: i >= 2 }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-2-1A', 'P1-2-1B', 'P1-2-2A', 'P1-2-2B'], '1章 数と式'),
    ...expandSeries({
      prefix: 'H1-ABS',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '絶対値を含む方程式・不等式',
      subLabels: ['方程式(=)・基本', '方程式(=)・標準', '不等式(<)・基本', '不等式(<)・標準', '不等式(>)・基本', '不等式(>)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$c > 0$ のとき、**$|A| = c \\iff A = \\pm c$**（原点からの距離が $c$ の2点）を用いて解きます。'
          : i < 4
          ? '$c > 0$ のとき、**$|A| < c \\iff -c < A < c$**（$-c$ と $c$ の内側）を用いて解きます。'
          : '$c > 0$ のとき、**$|A| > c \\iff A < -c, \\ c < A$**（$-c$ と $c$ の外側）を用いて解きます。',
      template: 'hs1_abs_eq_ineq',
      paramsFn: (i) => ({ mode: i < 2 ? 'eq' : i < 4 ? 'lt' : 'gt' }),
    }),
    ...expandSeries({
      prefix: 'H1S-INEQ',
      stage: '高校 数学Ⅰ',
      category: '1章 数と式',
      baseTitle: '連立1次不等式・整数解の個数・場合分け絶対値',
      subLabels: ['連立1次不等式とA<B<C・基本', '連立1次不等式・標準', '整数解の個数と文字係数不等式・基本', '整数解と文字係数・応用', '場合分け絶対値方程式・基本', '場合分け絶対値・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '連立不等式はそれぞれの解を数直線上に描き、**共通部分**を求めます。$A < B \\le C$ は $A < B$ と $B \\le C$ に分けます。'
          : i < 4
          ? '整数解の個数問題は数直線で境界に等号（$=$）が入るか1つずつ検証します。文字係数は正・$0$・負の3通りに場合分けします。'
          : '右辺に文字がある絶対値や2つの絶対値を含む方程式は、絶対値の中身が $0$ になる値で数直線を区切って場合分けします。',
      template: 'suc_h1_lin_ineq',
      paramsFn: (i) => ({ mode: i < 2 ? 'basic_sim' : i < 4 ? 'int_sol' : 'abs_cases' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-3-1', 'P1-3-2A', 'P1-3-2B', 'P1-3-3'], '1章 数と式'),

    // --- 2章 集合と命題（数A 準備の集合基礎を重複なく統合） ---
    ...expandSeries({
      prefix: 'H1S-SET',
      stage: '高校 数学Ⅰ',
      category: '2章 集合と命題',
      baseTitle: '集合の演算・ド・モルガンの法則・包含と定数決定',
      subLabels: ['共通部分・和集合・補集合・基本', '実数区間とド・モルガン・標準', '集合の包含と定数決定・基本', '集合の包含と定数決定・応用'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '共通部分 $A\\cap B$、和集合 $A\\cup B$、補集合 $\\overline{A}$ とド・モルガンの法則 $\\overline{A\\cup B} = \\overline{A}\\cap\\overline{B}$ を図や数直線で正確に求めます。'
          : '区間の包含関係 $A \\subset B$ は数直線上で端点の大小関係と等号の可否を調べ、離散集合では共通要素から方程式を立てます。',
      template: 'suc_h1_sets',
      paramsFn: (i) => ({ mode: i < 2 ? 'ops' : 'param' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-4-1A', 'P1-4-1B'], '2章 集合と命題'),
    ...expandSeries({
      prefix: 'H1-LOGIC',
      stage: '高校 数学Ⅰ',
      category: '2章 集合と命題',
      baseTitle: '必要条件・十分条件の判定',
      subLabels: SETS_4,
      questionCount: 10,
      explanation:
        '$p \\implies q$ が真なら $p$ は $q$ の**十分条件**、$q \\implies p$ が真なら**必要条件**、両方真なら**必要十分条件**です。反例を1つ探して真偽を確かめます。',
      template: 'hs1_logic_cond',
    }),
    ...buildPrimeStepsByUnitIds(['P1-4-2A', 'P1-4-2B'], '2章 集合と命題'),
    ...expandSeries({
      prefix: 'H1S-PROP',
      stage: '高校 数学Ⅰ',
      category: '2章 集合と命題',
      baseTitle: '条件の否定・逆裏対偶・有理数と無理数の相等',
      subLabels: ['条件の否定と逆・裏・対偶・基本', '対偶と反例の判定・標準', '有理数と無理数の相等・基本', '無理数の相等と背理法・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '「かつ⇔または」「すべて⇔ある」に変わる否定のルールと、**元の命題と対偶の真偽は必ず一致する**性質を使います。'
          : '$\\sqrt{d}$ が無理数のとき、有理数 $A, B$ について **$A + B\\sqrt{d} = 0 \\iff A = 0 \\text{ かつ } B = 0$**（背理法の帰結）を用います。',
      template: 'suc_h1_prop_proof',
      paramsFn: (i) => ({ mode: i < 2 ? 'neg_conv' : 'irrational' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-4-2C'], '2章 集合と命題'),

    // --- 3章 2次関数 ---
    ...expandSeries({
      prefix: 'H1-QF-SQ',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '平方完成とグラフの頂点',
      subLabels: ['係数1・基本', '係数1・標準', '係数a・基本', '係数a・標準', '係数a・入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '$y = x^2 + 2px + q$ は、$x$ の係数の半分の2乗をたして引くことで **$y = (x+p)^2 - p^2 + q$**（頂点 $(-p, -p^2+q)$）に変形します。'
          : '$y = ax^2 + bx + c$ は、まず $x^2$ と $x$ の項を **$a$ でくくり出してから**、かっこの中を平方完成して $y = a(x-p)^2 + q$（頂点 $(p, q)$）にします。',
      template: 'hs_complete_sq',
      paramsFn: (i) => ({ leadOne: i < 2 ? 1 : 0 }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C3-1', 'P1-C3-2'], '3章 2次関数'),
    ...expandSeries({
      prefix: 'H1S-QF-MD',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '放物線の平行移動・対称移動・2次関数の決定',
      subLabels: ['平行移動と対称移動・基本', '平行移動と対称移動・標準', '2次関数の決定(頂点・3点・交点)・基本', '2次関数の決定・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$x$ 軸方向 $p$, $y$ 軸方向 $q$ の平行移動は $x\\to x-p, \\ y\\to y-q$。対称移動は $x$ 軸なら $y\\to -y$、$y$ 軸なら $x\\to -x$ と置き換えます。'
          : '頂点がわかるときは $y=a(x-p)^2+q$、$x$ 軸との2交点がわかるときは $y=a(x-\\alpha)(x-\\beta)$、3点のときは一般形 $y=ax^2+bx+c$ を使い分けます。',
      template: 'suc_h1_qf_move_det',
      paramsFn: (i) => ({ mode: i < 2 ? 'move_sym' : 'determine' }),
    }),
    ...expandSeries({
      prefix: 'H1-QF-MM',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '定義域のある2次関数の最大・最小',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '平方完成して軸と頂点を求め、定義域 $a \\le x \\le b$ の両端と頂点の $y$ 座標を比較して最大値・最小値を決定します。',
      template: 'hs1_qf_maxmin',
    }),
    ...expandSeries({
      prefix: 'H1S-QF-MM2',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '2次関数の最大・最小の応用（条件付き・置換・場合分け）',
      subLabels: ['条件付き2変数と文章題・基本', '最大最小からの係数決定・標準', '置き換え4次関数と独立2変数・基本', '置き換えと円周条件・応用', '軸・定義域が動く場合分け・基本', '動く軸と定義域・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i < 2
          ? '1文字消去するときは、消去した文字の非負条件などから**残った文字の変域を必ず確認**して平方完成します。'
          : i < 4
          ? '$t = x^2 - 2px$ と置換したらまず **$t$ の変域**を求めます。独立2変数は $x$ について平方完成し、残りの $y$ の式をさらに平方完成します。'
          : '下に凸の最大値は「軸と定義域の中央の比較」、最小値は「軸が定義域の左・中・右のどこにあるか」で場合分けします。',
      template: 'suc_h1_qf_maxmin_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'cond_word' : i < 4 ? 'sub_2var' : 'moving_axis' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C3-3', 'P1-C3-4'], '3章 2次関数'),
    ...expandSeries({
      prefix: 'H1-QF-DISC',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '判別式 D と共有点・実数解の条件',
      subLabels: ['実数解2個(D>0)・基本', '実数解2個(D>0)・応用', '接する条件(D=0)・基本', '接する条件(D=0)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '2次方程式 $ax^2+bx+c=0$ が**異なる2つの実数解をもつ条件は $D = b^2 - 4ac > 0$** です。'
          : '2次関数のグラフが **$x$ 軸に接する条件は $D = b^2 - 4ac = 0$**（重解をもつ）です。',
      template: 'hs1_qf_disc',
      paramsFn: (i) => ({ mode: i >= 2 ? 'touch' : 'two' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C3-5', 'P1-C3-6'], '3章 2次関数'),
    ...expandSeries({
      prefix: 'H1-QINEQ',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '2次不等式の解法',
      subLabels: ['< 0 型・基本', '< 0 型・標準', '> 0 型・基本', '> 0 型・標準', '総合入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '左辺を因数分解して2解 $\\alpha < \\beta$ を求めます。**$< 0$ 型は放物線が $x$ 軸より下にある範囲（2解の間 $\\alpha < x < \\beta$）** です。'
          : '左辺を因数分解して2解 $\\alpha < \\beta$ を求めます。**$> 0$ 型は放物線が $x$ 軸より上にある範囲（2解の外側 $x < \\alpha, \\ \\beta < x$）** です。',
      template: 'hs_quad_ineq',
      paramsFn: (i) => ({ isGt: i >= 2 }),
    }),
    ...expandSeries({
      prefix: 'H1S-QINEQ2',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '2次不等式・グラフの応用（絶対不等式・共通解・放物線と直線）',
      subLabels: ['特殊な2次不等式と絶対不等式・基本', '解からの係数決定・標準', '共通解と区間限定不等式・基本', '文字係数2次不等式・応用', '放物線と直線・切り取る線分・基本', '解の配置拡張(境界p)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '重解型・$D<0$ 型の特殊な解はグラフの浮き沈みで判断します。常に $ax^2+bx+c > 0$ の条件は **$a>0$ かつ $D<0$** です。'
          : i < 4
          ? '共通解は最高次項を消去して候補を出し十分性を確認します。指定区間で常に $>0$ は**区間内の最小値 $>0$** に帰着させます。'
          : '放物線と直線の接する条件は連立2次方程式の $D=0$、解が $p$ を挟む条件（下に凸）は **$f(p) < 0$** のみで決まります。',
      template: 'suc_h1_qineq_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'special_always' : i < 4 ? 'common_interval' : 'sim_line_seg' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C3-7'], '3章 2次関数'),
    ...expandSeries({
      prefix: 'H1-QF-LOC',
      stage: '高校 数学Ⅰ',
      category: '3章 2次関数',
      baseTitle: '2次方程式の解の配置（軸・判別式・端点）',
      subLabels: ['2解とも正・基本', '2解とも正・入試演習'],
      questionCount: 8,
      explanation:
        '解の配置は「①判別式 $D$」「②軸の位置」「③境界（端点）の符号 $f(0)$」の3条件をすべて連立して解きます。',
      template: 'hs1_qf_root_loc',
    }),
    ...buildPrimeStepsByUnitIds(['P1-C3-8'], '3章 2次関数'),

    // --- 4章 図形と計量 ---
    ...expandSeries({
      prefix: 'H1-TRIG-V',
      stage: '高校 数学Ⅰ',
      category: '4章 図形と計量',
      baseTitle: '三角比の値と相互関係',
      subLabels: ['相互関係(鋭角)・基本', '相互関係(鋭角)・反復', '相互関係(鋭角)・標準', '相互関係(鋭角)・定着', '相互関係(鈍角)・入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i >= 4
          ? '相互関係 $\\sin^2\\theta + \\cos^2\\theta = 1$、$\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$ を用います。**鈍角（$90^\\circ < \\theta < 180^\\circ$）では $\\sin\\theta > 0, \\ \\cos\\theta < 0, \\ \\tan\\theta < 0$** となる点に注意しましょう。'
          : '相互関係 $\\sin^2\\theta + \\cos^2\\theta = 1$、$\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$ を用います。**鋭角（$0^\\circ < \\theta < 90^\\circ$）では $\\sin\\theta > 0, \\ \\cos\\theta > 0, \\ \\tan\\theta > 0$（すべて正）** です。',
      template: 'hs1_trig_rel',
      paramsFn: (i) => ({ obtuse: i >= 4 }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C4-1', 'P1-C4-2'], '4章 図形と計量'),
    ...expandSeries({
      prefix: 'H1S-TRIG-EQ',
      stage: '高校 数学Ⅰ',
      category: '4章 図形と計量',
      baseTitle: '三角方程式・不等式・対称式と2次三角方程式',
      subLabels: ['三角方程式・不等式・基本', '90°-θと直線のなす角・標準', 'sinθ±cosθの対称式・基本', '2次三角方程式と最大最小・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '半径 $1$ の半円を使って $0^\\circ \\le \\theta \\le 180^\\circ$ の範囲で方程式・不等式を解きます。直線の傾き $m$ は $m = \\tan\\theta$ です。'
          : '$\\sin\\theta \\pm \\cos\\theta$ は両辺を2乗して $\\sin^2\\theta+\\cos^2\\theta=1$ を使います。2次方程式は $\\sin\\theta$ か $\\cos\\theta$ に統一します。',
      template: 'suc_h1_trig_eq',
      paramsFn: (i) => ({ mode: i < 2 ? 'eq_ineq' : 'sym_quad' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C4-3'], '4章 図形と計量'),
    ...expandSeries({
      prefix: 'H1-TRIG-TH',
      stage: '高校 数学Ⅰ',
      category: '4章 図形と計量',
      baseTitle: '正弦定理・余弦定理・三角形の面積',
      subLabels: ['正弦定理・基本', '正弦定理・応用', '余弦定理・基本', '余弦定理・応用', '三角形の面積・基本', '三角形の面積・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '**正弦定理** $\\displaystyle \\frac{a}{\\sin A} = 2R$ を用いて、辺と角から外接円の半径 $R$ を求めます。'
          : i < 4
          ? '**余弦定理** $a^2 = b^2 + c^2 - 2bc\\cos A$ を用いて、2辺とその間の角から残りの辺を求めます。'
          : '**三角形の面積公式** $S = \\frac{1}{2}bc\\sin A$ を用いて、2辺とその間の角から面積を求めます。',
      template: 'hs1_sine_cosine',
      paramsFn: (i) => ({ mode: i < 2 ? 'sine' : i < 4 ? 'cosine' : 'area' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C4-4', 'P1-C4-5'], '4章 図形と計量'),
    ...expandSeries({
      prefix: 'H1S-TRIG-GEO',
      stage: '高校 数学Ⅰ',
      category: '4章 図形と計量',
      baseTitle: '図形と計量の応用（形状決定・内接円・ヘロン・空間計量）',
      subLabels: ['3辺から角と鋭角/鈍角判定・基本', 'sinの比と三角形の形状決定・標準', '角の二等分線とヘロン・内接円・基本', '四角形の面積と内接円応用・標準', '測量と空間図形への応用・基本', '四面体・円錐最短距離・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '余弦定理で3辺から $\\cos A$ を求めます。三角形の形状決定は正弦定理・余弦定理ですべて辺 $a, b, c$ だけの式に直します。'
          : i < 4
          ? '内接円半径は $S = \\frac{1}{2}r(a+b+c)$、角の二等分線長は面積分割、対角線 $p, q$ の四角形面積は $S = \\frac{1}{2}pq\\sin\\theta$ を使います。'
          : '空間図形は平面の三角形を取り出して三平方・余弦定理を適用し、円錐の最短距離は側面の展開図（扇形）を描きます。',
      template: 'suc_h1_trig_geo',
      paramsFn: (i) => ({ mode: i < 2 ? 'cos_shape' : i < 4 ? 'quad_inrad' : 'space_trig' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C4-6'], '4章 図形と計量'),

    // --- 5章 データの分析 ---
    ...expandSeries({
      prefix: 'H1-STAT',
      stage: '高校 数学Ⅰ',
      category: '5章 データの分析',
      baseTitle: '平均値・分散・標準偏差の計算',
      subLabels: SETS_4,
      questionCount: 10,
      explanation:
        '各値と平均値の差（偏差）を2乗し、その平均をとったものが分散 $s^2$ です。',
      template: 'hs1_stats',
    }),
    ...buildPrimeStepsByUnitIds(['P1-C5-1'], '5章 データの分析'),
    ...expandSeries({
      prefix: 'H1S-DATA1',
      stage: '高校 数学Ⅰ',
      category: '5章 データの分析',
      baseTitle: '四分位数・外れ値・合成分散・中央値の場合分け',
      subLabels: ['四分位数と四分位範囲・基本', '外れ値の判定(1.5×IQR)・標準', '2群の合成平均と合成分散・基本', '中央値の場合分けと合成分散・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i < 2
          ? 'データを昇順に並べて $Q_1, Q_2, Q_3$ を求めます。外れ値は **$Q_3 + 1.5(Q_3 - Q_1)$ 以上** または **$Q_1 - 1.5(Q_3 - Q_1)$ 以下** で判定します。'
          : '合成分散は「分散 $=$（2乗の平均）$-$（平均）$^2$」から各群の2乗和を合算して求めます。',
      template: 'suc_h1_data_basic',
      paramsFn: (i) => ({ mode: i < 2 ? 'quartiles' : 'combine_var' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C5-2'], '5章 データの分析'),
    ...expandSeries({
      prefix: 'H1-CORR',
      stage: '高校 数学Ⅰ',
      category: '5章 データの分析',
      baseTitle: '相関係数・共分散・変量変換',
      subLabels: ['相関係数・基本', '変量変換(y=ax+b)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '相関係数は **$r = \\frac{s_{xy}}{s_x s_y}$**（共分散をそれぞれの標準偏差の積で割った値）で求めます。'
          : '$y = ax + b$ と変換すると、平均は $a\\bar{x} + b$、分散は **$a^2 s_x^2$**（$b$ には無関係）になります。',
      template: 'hs1_stats_corr',
      paramsFn: (i) => ({ mode: i === 0 ? 'corr' : 'transform' }),
    }),
    ...expandSeries({
      prefix: 'H1S-DATA2',
      stage: '高校 数学Ⅰ',
      category: '5章 データの分析',
      baseTitle: '仮変量・偏差値・仮説検定の考え方',
      subLabels: ['仮変量と偏差値の計算・基本', '仮変量と偏差値・標準', '仮説検定の棄却判定・基本', '仮説検定と相関・因果関係・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i < 2
          ? '仮変量 $u = \\frac{x - x_0}{c}$ から $\\bar{x} = x_0 + c\\bar{u}, \\ s_x = |c|s_u$。偏差値は $T = 10\\cdot\\frac{x-\\bar{x}}{s} + 50$ です。'
          : '仮説検定では「主張に反する仮定（偶然）」を立て、今回以上の結果が起こる確率が基準値（$0.05$ や $0.01$）より小さければ主張を採択します。',
      template: 'suc_h1_data_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'cov_hyp' : 'hyp_test' }),
    }),
    ...buildPrimeStepsByUnitIds(['P1-C5-3'], '5章 データの分析')
  );

  // ================= 高校 数学A（教科書・サクシード1〜3章・全節網羅） =================
  specs.push(
    // --- 1章 場合の数と確率 ---
    ...expandSeries({
      prefix: 'HAS-SETCNT',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '集合の要素の個数（倍数・最大最小・3集合包除原理）',
      subLabels: ['倍数の個数と調査逆算・基本', '2集合の要素数の最大・最小・標準', '3集合の包除原理・基本', '3集合の包除原理・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$n(A\\cup B) = n(A) + n(B) - n(A\\cap B)$ やド・モルガンの法則を用いて数えます。最大・最小は包含と全体集合の枠で考えます。'
          : '3集合では **$n(A\\cup B\\cup C) = n(A)+n(B)+n(C)-n(A\\cap B)-n(B\\cap C)-n(C\\cap A)+n(A\\cap B\\cap C)$** を使います。',
      template: 'suc_ha_set_count',
      paramsFn: (i) => ({ mode: i < 2 ? 'two_sets' : 'three_sets' }),
    }),
    ...expandSeries({
      prefix: 'HAS-COUNT',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '数え上げの工夫（約数の総和・不定方程式・硬貨・最短経路）',
      subLabels: ['さいころ和積と約数の総和・基本', '1次不定方程式の自然数解・標準', '硬貨の支払い金額と最短経路・基本', '最短経路の通過/回避・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '約数の総和は素因数分解の積で求め、$ax+by+cz=N$ の自然数解は係数の最も大きい文字で場合分けします。'
          : '硬貨支払いは小額硬貨の合計が上位硬貨以上になる重複に注意。最短経路は「通過＝積」「回避＝全体$-$通過」で求めます。',
      template: 'suc_ha_counting',
      paramsFn: (i) => ({ mode: i < 2 ? 'rule_dice' : 'coins_path' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-1-1'], '1章 場合の数と確率'),
    ...expandSeries({
      prefix: 'HA-PC',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '順列 nPr と組合せ nCr',
      subLabels: ['順列(P)・基本', '順列(P)・標準', '組合せ(C)・基本', '組合せ(C)・標準', '組合せ(C)・入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '並べる順序を区別する**順列**は $_n\\mathrm{P}_r = n(n-1)\\cdots(n-r+1)$ で計算します。'
          : '順序を区別せず選ぶ**組合せ**は $_n\\mathrm{C}_r = \\frac{_n\\mathrm{P}_r}{r!}$ で計算します。',
      template: 'hs_comb_perm',
      paramsFn: (i) => ({ mode: i < 2 ? 'P' : 'C' }),
    }),
    ...expandSeries({
      prefix: 'HAS-PERM2',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '順列の応用（0含む整数・隣接/不隣接・辞書式・じゅず・部屋割り）',
      subLabels: ['0含む整数と隣接/不隣接・基本', '辞書式配列と配置制約・標準', 'じゅず順列と立体塗り分け・基本', '重複順列と空室なし部屋割り・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '整数作成は最高位 $\\ne 0$ と一の位を先に固定します。隣接は1塊化、不隣接は他を並べて間と両端に挿入します。'
          : 'じゅず順列は円順列の半分 $\\frac{(n-1)!}{2}$、空室なし部屋割りは全体の重複順列から空室が出る場合を引きます。',
      template: 'suc_ha_perm_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'digits_line' : 'neck_rep' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-1-2'], '1章 場合の数と確率'),
    ...expandSeries({
      prefix: 'HA-PC-ADV',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '円順列・同じものを含む順列・重複組合せ',
      subLabels: ['円順列・基本', '同じものを含む順列・標準', '重複組合せ(H)・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '$n$ 個の円順列は1つを固定して **$(n-1)!$** 通りで求めます。'
          : i === 1
          ? '$p$ 個・$q$ 個の同じものを含む順列は **$\\frac{(p+q)!}{p!\\,q!}$** で求めます。'
          : '$n$ 種類から重複を許して $r$ 個選ぶ組合せは **$_n\\mathrm{H}_r = _{n+r-1}\\mathrm{C}_r$** です。',
      template: 'hsa_perm_comb_adv',
      paramsFn: (i) => ({ mode: i === 0 ? 'circle' : i === 1 ? 'same' : 'rep_comb' }),
    }),
    ...expandSeries({
      prefix: 'HAS-COMB2',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '組合せの応用（図形・組分け・順序固定・整数解）',
      subLabels: ['図形と組合せ・組分け・基本', '区別のない組分け・標準', '順序固定順列と整数解・基本', '重複組合せとさいころ大小・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '同じ人数で区別のない組が $k$ 組あるときは、区別して分けたあと **$k!$ で割ります**。'
          : '順序指定がある文字は同じ記号とみなして $\\frac{n!}{k!}$、正整数解は先に $1$ ずつ配ってから重複組合せ $_n\\mathrm{H}_{r-n}$ を使います。',
      template: 'suc_ha_comb_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'geom_group' : 'order_rep' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-1-3'], '1章 場合の数と確率'),
    ...expandSeries({
      prefix: 'HA-PROB',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '余事象の確率・反復試行の確率',
      subLabels: ['余事象・基本', '余事象・応用', '反復試行・基本', '反復試行・応用', '反復試行・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '「少なくとも1回起こる確率」は、**$1 - (\\text{1回も起こらない確率})$**（余事象）で求めます。'
          : '同じ条件の試行を $n$ 回繰り返して $k$ 回起こる**反復試行の確率**は $_n\\mathrm{C}_k p^k (1-p)^{n-k}$ で求めます。',
      template: 'hsa_prob_events',
      paramsFn: (i) => ({ mode: i < 2 ? 'complement' : 'rep' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-1-4'], '1章 場合の数と確率'),
    ...expandSeries({
      prefix: 'HAS-PROB2',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '確率の応用（最大/最小値・じゃんけん・点移動・優勝確率）',
      subLabels: ['さいころ最大値/最小値とじゃんけん・基本', '組合せ確率と余事象応用・標準', '数直線の点移動とm回目達成・基本', '先にk勝優勝の確率・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '「最大値が $m$」は「すべて $m$ 以下」から「すべて $m-1$ 以下」を引いて $\\frac{m^n-(m-1)^n}{6^n}$ と計算します。'
          : '点移動は移動回数を方程式で解き、$m$ 回目に $k$ 度目の成功は $m-1$ 回目までに $k-1$ 回成功して最後に成功する積で求めます。',
      template: 'suc_ha_prob_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'classic_max' : 'indep_move' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-1-5'], '1章 場合の数と確率'),
    ...expandSeries({
      prefix: 'HA-COND',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '条件付き確率と期待値',
      subLabels: ['条件付き確率・基本', '条件付き確率・入試演習', '期待値・基本', '期待値・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '事象 $A$ が起こったもとで $B$ が起こる条件付き確率は **$P_A(B) = \\frac{P(A\\cap B)}{P(A)}$** で求めます。'
          : '期待値は各値とそれが起こる確率の積の和 **$E(X) = \\sum x_i p_i$** で求めます。',
      template: 'hsa_cond_prob_exp',
      paramsFn: (i) => ({ mode: i < 2 ? 'cond' : 'exp' }),
    }),
    ...expandSeries({
      prefix: 'HAS-BAYES',
      stage: '高校 数学A',
      category: '1章 場合の数と確率',
      baseTitle: '原因の確率（ベイズの定理）・期待値の分布表計算',
      subLabels: ['原因の確率(ベイズの定理)・基本', '原因の確率(工場/複数袋)・入試演習', '期待値の分布表計算・基本', '期待値の応用・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '結果 $D$ が起きたときの原因 $A$ の確率は、全経路の確率 $P(D)$ を分母に、$A$ 経由の確率 $P(A\\cap D)$ を分子におきます。'
          : '取りうる値ごとに確率を整理し、$E(X) = \\sum x_i p_i$ で計算します（和の期待値は対称性でも検算できます）。',
      template: 'suc_ha_bayes_exp',
      paramsFn: (i) => ({ mode: i < 2 ? 'bayes_trans' : 'exp_adv' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-1-6'], '1章 場合の数と確率'),

    // --- 2章 図形の性質 ---
    ...expandSeries({
      prefix: 'HA-GEOM',
      stage: '高校 数学A',
      category: '2章 図形の性質',
      baseTitle: '角の二等分線と比・方べきの定理',
      subLabels: ['角の二等分線・基本', '角の二等分線・標準', '方べきの定理・基本', '方べきの定理・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '三角形の内角の二等分線と対辺の交点 $\\mathrm{D}$ は、対辺を他の2辺の比に内分します：**$\\mathrm{BD}:\\mathrm{DC} = \\mathrm{AB}:\\mathrm{AC}$**。'
          : '円の2つの弦 $\\mathrm{AB, CD}$ が点 $\\mathrm{P}$ で交わるとき、**方べきの定理 $\\mathrm{PA}\\cdot\\mathrm{PB} = \\mathrm{PC}\\cdot\\mathrm{PD}$** が成り立ちます。',
      template: 'hsa_geom_theorems',
      paramsFn: (i) => ({ mode: i >= 2 ? 'power' : 'bisector' }),
    }),
    ...expandSeries({
      prefix: 'HAS-TRI',
      stage: '高校 数学A',
      category: '2章 図形の性質',
      baseTitle: '内分/外分・外角の二等分線・五心（外心/内心/重心）・成立条件',
      subLabels: ['内分/外分と外角の二等分線・基本', '台形平行線と外分応用・標準', '外心・内心・重心の角度と長さ・基本', '内接円半径と重心面積比・標準', '三角形の成立条件と面積比・基本', '三角形の性質総合・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '外角の二等分線は対辺の延長を $\\mathrm{AB}:\\mathrm{AC}$ に**外分**します。台形の対角線交点を通る平行線長は $\\frac{2ab}{a+b}$ です。'
          : i < 4
          ? '内心は $\\angle\\mathrm{BIC} = 90^\\circ + \\frac{1}{2}\\angle\\mathrm{A}$、外心は $OA=OB=OC$、重心は中線を $2:1$ に内分し面積を3等分・6等分します。'
          : '三角形の成立条件は **$|a-b| < x < a+b$**、2辺を内分する三角形の面積比は辺の比の積で求まります。',
      template: 'suc_ha_ratio_tri',
      paramsFn: (i) => ({ mode: i < 2 ? 'div_ext' : i < 4 ? 'centers' : 'ineq_ceva' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-2-1'], '2章 図形の性質'),
    ...expandSeries({
      prefix: 'HA-CEVA',
      stage: '高校 数学A',
      category: '2章 図形の性質',
      baseTitle: 'チェバの定理・メネラウスの定理',
      subLabels: ['チェバの定理・基本', 'メネラウスの定理・入試演習'],
      questionCount: 10,
      explanation:
        '三角形の頂点と分点を交互に一周する積 **$\\frac{\\mathrm{AR}}{\\mathrm{RB}}\\cdot\\frac{\\mathrm{BP}}{\\mathrm{PC}}\\cdot\\frac{\\mathrm{CQ}}{\\mathrm{QA}} = 1$** を立てて比を求めます。',
      template: 'hsa_ceva_menelaus',
      paramsFn: (i) => ({ mode: i === 0 ? 'ceva' : 'menelaus' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-2-2'], '2章 図形の性質'),
    ...expandSeries({
      prefix: 'HAS-CIRC',
      stage: '高校 数学A',
      category: '2章 図形の性質',
      baseTitle: '接弦定理・方べきの定理(接線型)・2円の位置関係と共通接線',
      subLabels: ['接弦定理と内接四角形・基本', '円外の2接線と接弦定理・標準', '方べき(接線型)と2円の位置関係・基本', '共通外接線・内接線の長さ・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '接弦定理（接線と弦のなす角 $=$ その弦に対する円周角）と、円外の点から引いた2接線の長さが等しい性質を使います。'
          : '接線型の方べきは $\\mathrm{PA}\\cdot\\mathrm{PB} = \\mathrm{PT}^2$。2円の共通接線の長さは三平方の定理 $\\sqrt{d^2 - (R\\mp r)^2}$ で求めます。',
      template: 'suc_ha_circle_adv',
      paramsFn: (i) => ({ mode: i < 2 ? 'sec_tan' : 'power_two' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-2-3', 'PA-2-4'], '2章 図形の性質'),
    ...expandSeries({
      prefix: 'HAS-SPACE',
      stage: '高校 数学A',
      category: '2章 図形の性質',
      baseTitle: '空間図形（ねじれのなす角・オイラーの定理・正多面体の体積）',
      subLabels: ['ねじれの位置の角とオイラーの定理・基本', '空間直線と多面体定理・標準', '正四面体・正八面体の体積・基本', '正四面体の内接球と体積・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i < 2
          ? 'ねじれの位置にある2直線のなす角は平行移動して交わらせて測ります。凸多面体では **$v - e + f = 2$** が成り立ちます。'
          : '1辺 $a$ の正四面体の体積は $\\frac{\\sqrt{2}}{12}a^3$、内接球半径は体積分割 $V = \\frac{1}{3}Sr$（高さの $\\frac{1}{4}$）で求めます。',
      template: 'suc_ha_space_poly',
      paramsFn: (i) => ({ mode: i < 2 ? 'euler_rel' : 'poly_vol' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-2-5'], '2章 図形の性質'),

    // --- 3章 数学と人間の活動 ---
    ...expandSeries({
      prefix: 'HA-INT',
      stage: '高校 数学A',
      category: '3章 数学と人間の活動',
      baseTitle: '約数の個数・2進法変換',
      subLabels: ['約数の個数・基本', '約数の個数・標準', '2進法変換・基本', '2進法変換・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '素因数分解 $N = p^a q^b$ に対して、正の約数の個数は **$(a+1)(b+1)$ 個** で求めます。'
          : '10進法から2進法へは、商が $0$ になるまで **$2$ で割り続け、出た余りを下から順に並べる** と求まります。',
      template: 'hsa_int_diophantine',
      paramsFn: (i) => ({ mode: i >= 2 ? 'base' : 'divisors' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-3-1'], '3章 数学と人間の活動'),
    ...expandSeries({
      prefix: 'HAS-DIV',
      stage: '高校 数学A',
      category: '3章 数学と人間の活動',
      baseTitle: '倍数判定法・平方数条件・N!の末尾の0・GCMとLCMの性質',
      subLabels: ['倍数判定法と平方数・基本', 'N!の末尾の0と倍数判定・標準', 'GCM・LCMの性質(ab=gl)・基本', '最大公約数と和・最小の分数・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$3, 9$ の倍数は各位の和、$4$ の倍数は下2桁で判定します。$N!$ の末尾の $0$ の個数は素因数 $5$ の個数 $\\sum\\lfloor N/5^k\\rfloor$ です。'
          : '2数の最大公約数 $g$・最小公倍数 $l$ について **$ab = gl$** および $a=ga\', b=gb\'$（$a\', b\'$ は互いに素）を活用します。',
      template: 'suc_ha_div_mult',
      paramsFn: (i) => ({ mode: i < 2 ? 'mult_rule' : 'gcm_lcm' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-3-2'], '3章 数学と人間の活動'),
    ...expandSeries({
      prefix: 'HA-EUCLID',
      stage: '高校 数学A',
      category: '3章 数学と人間の活動',
      baseTitle: '一次不定方程式と合同式（mod）',
      subLabels: ['一次不定方程式・基本', '一次不定方程式・入試演習', '合同式と余り・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i < 2
          ? '特殊解 $(x_0, y_0)$ を1組見つけて元の式から引き、$a(x-x_0) = -b(y-y_0)$ として互いに素の性質から一般解を求めます。'
          : '合同式 $a \\equiv b \\pmod m$ を用いると、高次の累乗を割った余りを高速に求められます。',
      template: 'hsa_euclid_mod',
      paramsFn: (i) => ({ mode: i < 2 ? 'diophantine' : 'mod' }),
    }),
    ...expandSeries({
      prefix: 'HAS-DIOPH',
      stage: '高校 数学A',
      category: '3章 数学と人間の活動',
      baseTitle: '合同式応用（1次合同式・累乗）・2次不定方程式・余りの条件',
      subLabels: ['剰余の性質と1次合同式・基本', '高次累乗の余りと一の位・標準', '因数分解型2次不定方程式・基本', '平方差型と中国剰余型・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '剰余の加減乗は余りだけで計算できます。累乗の余りは $\\equiv \\pm 1$ になるべき乗を見つけます。'
          : '$xy+ax+by=c$ は **$(x+b)(y+a) = k$** の積の形へ強制因数分解し、約数の組を列挙します。',
      template: 'suc_ha_rem_dioph',
      paramsFn: (i) => ({ mode: i < 2 ? 'mod_adv' : 'dioph_quad' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-3-3'], '3章 数学と人間の活動'),
    ...expandSeries({
      prefix: 'HAS-BASE',
      stage: '高校 数学A',
      category: '3章 数学と人間の活動',
      baseTitle: 'n進法（小数・四則・欠番連番）・ガウス記号と空間座標',
      subLabels: ['n進法の相互変換と加減算・基本', 'n進法の小数と欠番連番・標準', 'ガウス記号[x]の計算と範囲・基本', '空間座標の2点間距離・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '$n$ 進法の小数は $\\frac{1}{n}, \\frac{1}{n^2}, \\dots$ の重みを掛けます。$k$ 種類の数字だけを使う連番は $k$ 進法に対応させます。'
          : 'ガウス記号 $[x]$ は $x$ を超えない最大の整数（負の数の切り下げに注意）。空間の2点間距離は $\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2+(z_2-z_1)^2}$ です。',
      template: 'suc_ha_base_gauss',
      paramsFn: (i) => ({ mode: i < 2 ? 'base_adv' : 'gauss_coord' }),
    }),
    ...buildPrimeStepsByUnitIds(['PA-3-4'], '3章 数学と人間の活動')
  );

  // ================= 高校 数学Ⅱ（教科書全章網羅） =================
  specs.push(
    ...expandSeries({
      prefix: 'H2-BINOM',
      stage: '高校 数学Ⅱ',
      category: '1章 式と証明',
      baseTitle: '二項定理による特定項の係数',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '$(ax+b)^n$ の一般項は $_n\\mathrm{C}_k (ax)^k b^{n-k}$ です。求める次数に合う $k$ を決めて係数を計算します。',
      template: 'hs2_binomial',
    }),
    ...expandSeries({
      prefix: 'H2-CMP',
      stage: '高校 数学Ⅱ',
      category: '2章 複素数と方程式',
      baseTitle: '複素数の乗法・解と係数の関係',
      subLabels: ['複素数の積・基本', '複素数の積・標準', '解と係数の関係・基本', '解と係数の関係・入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '多項式と同じように展開し、虚数単位の性質 **$i^2 = -1$** を代入して $a + bi$ の形に整理します。'
          : '2次方程式 $ax^2+bx+c=0$ の2解 $\\alpha, \\beta$ に対し、**$\\alpha+\\beta=-\\frac{b}{a}, \\ \\alpha\\beta=\\frac{c}{a}$**（解と係数の関係）を用います。',
      templateFn: (i) => (i < 2 ? 'hs_complex' : 'hs2_vieta'),
      paramsFn: (i) => ({ isMul: i < 2 }),
    }),
    ...expandSeries({
      prefix: 'H2-REM',
      stage: '高校 数学Ⅱ',
      category: '2章 複素数と方程式',
      baseTitle: '剰余の定理・因数定理',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '整式 $P(x)$ を1次式 $x-k$ で割った余りは **$P(k)$** に等しくなります（剰余の定理）。',
      template: 'hs2_remainder_cubic',
    }),
    ...expandSeries({
      prefix: 'H2-GEOM',
      stage: '高校 数学Ⅱ',
      category: '3章 図形と方程式',
      baseTitle: '点と直線の距離の公式',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '点 $(x_1, y_1)$ と直線 $ax+by+c=0$ の距離は $d = \\frac{|ax_1+by_1+c|}{\\sqrt{a^2+b^2}}$ で求めます。',
      template: 'hs2_point_line_dist',
    }),
    ...expandSeries({
      prefix: 'H2-TRIG',
      stage: '高校 数学Ⅱ',
      category: '4章 三角関数',
      baseTitle: '加法定理・2倍角の公式・三角関数の合成',
      subLabels: SETS_6,
      questionCount: 10,
      explanation:
        '加法定理 $\\sin(\\alpha\\pm\\beta)=\\sin\\alpha\\cos\\beta\\pm\\cos\\alpha\\sin\\beta$、2倍角、および $a\\sin\\theta+b\\cos\\theta = \\sqrt{a^2+b^2}\\sin(\\theta+\\alpha)$ を用います。',
      template: 'hs2_trig_add',
    }),
    ...expandSeries({
      prefix: 'H2-EXPLOG',
      stage: '高校 数学Ⅱ',
      category: '5章 指数関数と対数関数',
      baseTitle: '指数方程式・対数方程式',
      subLabels: ['指数方程式・基本', '指数方程式・標準', '対数方程式・基本', '対数方程式・標準', '対数方程式・入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '両辺の**底を同じ数にそろえ**、$a^p = a^q \\iff p = q$ として指数どうしを比較して解きます。'
          : '対数の定義 $\\log_a M = p \\iff M = a^p$ を使って解き、求めた解が**真数条件（真数 $> 0$）**を満たすか確認します。',
      template: 'hs2_exp_log_eq',
      paramsFn: (i) => ({ mode: i >= 2 ? 'log' : 'exp' }),
    }),
    ...expandSeries({
      prefix: 'H2-DIFF-AP',
      stage: '高校 数学Ⅱ',
      category: '6章 微分法と積分法',
      baseTitle: '接線の方程式・3次関数の極値',
      subLabels: ['接線の方程式・基本', '接線の方程式・標準', '極大・極小・基本', '極大・極小・標準', '極大・極小・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '曲線 $y=f(x)$ 上の点 $(a, f(a))$ における接線の傾きは $f\'(a)$。公式 **$y - f(a) = f\'(a)(x - a)$** で求めます。'
          : '導関数 $f\'(x) = 0$ の解を求め、その前後で $f\'(x)$ の符号が $+ \\to -$ なら極大、$- \\to +$ なら極小です。',
      template: 'hs2_tangent_extrema',
      paramsFn: (i) => ({ mode: i >= 2 ? 'extrema' : 'tangent' }),
    }),
    ...expandSeries({
      prefix: 'H2-INT-AREA',
      stage: '高校 数学Ⅱ',
      category: '6章 微分法と積分法',
      baseTitle: '定積分と面積（1/6公式の活用）',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '放物線 $y=(x-\\alpha)(x-\\beta)$ と $x$ 軸で囲まれた面積は $S = \\frac{1}{6}(\\beta-\\alpha)^3$ で高速かつ正確に求められます。',
      template: 'hs2_def_int_area',
    }),
    ...expandSeries({
      prefix: 'H2-AMGM',
      stage: '高校 数学Ⅱ',
      category: '1章 式と証明',
      baseTitle: '恒等式の係数決定・相加相乗平均の最小値',
      subLabels: ['恒等式・基本', '相加相乗平均・基本', '相加相乗平均・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '両辺を展開して同じ次数の係数を比較する（係数比較法）か、具体的な値を代入して決定します。'
          : '$a > 0, b > 0$ のとき **$a + b \\ge 2\\sqrt{ab}$**（等号成立 $a = b$）を用います。必ず等号成立条件を確認しましょう。',
      template: 'hs2_identity_amgm',
      paramsFn: (i) => ({ mode: i === 0 ? 'identity' : 'amgm' }),
    }),
    ...expandSeries({
      prefix: 'H2-CIRCLE',
      stage: '高校 数学Ⅱ',
      category: '3章 図形と方程式',
      baseTitle: '円の接線・軌跡と領域（線形計画法）',
      subLabels: ['円の接線・基本', '円の接線・標準', '線形計画法・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '円 $x^2 + y^2 = r^2$ 上の点 $(x_1, y_1)$ における接線は **$x_1 x + y_1 y = r^2$** です。'
          : '$k = ax + by$ とおいて直線が領域と共有点をもつときの切片の最大・最小を領域の頂点から求めます。',
      template: 'hs2_circle_region',
      paramsFn: (i) => ({ mode: i < 2 ? 'tangent' : 'lp' }),
    }),
    ...expandSeries({
      prefix: 'H2-TRIG-LOG',
      stage: '高校 数学Ⅱ',
      category: '4・5章 三角方程式・常用対数',
      baseTitle: '三角方程式・常用対数と桁数',
      subLabels: ['三角方程式・基本', '常用対数と桁数・基本', '常用対数と桁数・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '単位円上で $\\sin\\theta$（$y$ 座標）または $\\cos\\theta$（$x$ 座標）が指定値になる角を $0 \\le \\theta < 2\\pi$ からすべて求めます。'
          : '$\\log_{10} N$ の整数部分を $k$ とすると、$N$ は **$k + 1$ 桁** の整数です。',
      template: 'hs2_trig_eq_log_digits',
      paramsFn: (i) => ({ mode: i === 0 ? 'trig_eq' : 'digits' }),
    })
  );

  // ================= 高校 数学B（教科書1〜2章・全節網羅） =================
  specs.push(
    ...expandSeries({
      prefix: 'HB-SEQ',
      stage: '高校 数学B',
      category: '1章 数列',
      baseTitle: '等差数列・等比数列の一般項',
      subLabels: ['等差数列・基本', '等差数列・標準', '等比数列・基本', '等比数列・標準'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '初項 $a_1$、公差 $d$ の**等差数列**の一般項は **$a_n = a_1 + (n-1)d$** を用います。'
          : '初項 $a_1$、公比 $r$ の**等比数列**の一般項は **$a_n = a_1 r^{n-1}$** を用います。',
      template: 'hs_seq',
      paramsFn: (i) => ({ kind: i >= 2 ? 'geom' : 'arith' }),
    }),
    ...expandSeries({
      prefix: 'HB-SIGMA',
      stage: '高校 数学B',
      category: '1章 数列',
      baseTitle: 'Σ（シグマ）記号と数列の和',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '$\\sum_{k=1}^n k = \\frac{1}{2}n(n+1)$、$\\sum_{k=1}^n c = nc$ の和の公式を用いて整理します。',
      template: 'hsb_sigma_diff',
    }),
    ...expandSeries({
      prefix: 'HB-REC',
      stage: '高校 数学B',
      category: '1章 数列',
      baseTitle: '漸化式（特性方程式 a_{n+1}=pa_n+q 型）',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '$\\alpha = p\\alpha + q$ を解いて $a_{n+1}-\\alpha = p(a_n-\\alpha)$ と変形し、数列 $\\{a_n-\\alpha\\}$ が等比数列になることを用います。',
      template: 'hsb_recurrence',
    }),
    ...expandSeries({
      prefix: 'HB-STAT',
      stage: '高校 数学B',
      category: '2章 統計的な推測',
      baseTitle: '二項分布 B(n, p) の期待値と分散',
      subLabels: SETS_4,
      questionCount: 10,
      explanation:
        '二項分布 $B(n, p)$ に従う確率変数 $X$ について、$E(X) = np$、$V(X) = np(1-p)$ が成り立ちます。',
      template: 'hsb_binomial_dist',
    }),
    ...expandSeries({
      prefix: 'HB-DIFF',
      stage: '高校 数学B',
      category: '1章 数列',
      baseTitle: '階差数列と群数列',
      subLabels: ['階差数列・基本', '群数列・基本', '群数列・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i === 0
          ? '階差数列 $\\{b_n\\}$ を用いると $n \\ge 2$ で $a_n = a_1 + \\sum_{k=1}^{n-1} b_k$。最後に $n=1$ の成立を確認します。'
          : '第 $n$ 群の最初の項は、第 $n-1$ 群までに含まれる項数の総和に $+1$ して求めます。',
      template: 'hsb_diff_group_induct',
      paramsFn: (i) => ({ mode: i === 0 ? 'diff' : 'group' }),
    }),
    ...expandSeries({
      prefix: 'HB-NORM',
      stage: '高校 数学B',
      category: '2章 統計的な推測',
      baseTitle: '正規分布の標準化',
      subLabels: ['標準化(Z)・基本', '標準化(Z)・入試演習'],
      questionCount: 10,
      explanation:
        '$X$ が正規分布 $N(m, \\sigma^2)$ に従うとき、**$Z = \\frac{X - m}{\\sigma}$** は標準正規分布 $N(0, 1)$ に従います。',
      template: 'hsb_normal_conf',
    })
  );

  // ================= 高校 数学C（教科書1〜3章・全節網羅） =================
  specs.push(
    ...expandSeries({
      prefix: 'HC-VEC',
      stage: '高校 数学C',
      category: '1章 ベクトル',
      baseTitle: 'ベクトルの内積と垂直条件',
      subLabels: ['内積計算・基本', '内積計算・標準', '垂直条件・基本', '垂直条件・標準', '垂直条件・入試演習'],
      questionCount: 12,
      explanationFn: (i) =>
        i < 2
          ? '成分による**内積**は **$\\vec{a}\\cdot\\vec{b} = a_1 b_1 + a_2 b_2$** で計算します。'
          : 'ゼロでない2つのベクトルが**垂直**であるための必要十分条件は **$\\vec{a}\\cdot\\vec{b} = 0$** です。',
      templateFn: (i) => (i < 2 ? 'hs_vector' : 'hsc_vec_angle_perp'),
    }),
    ...expandSeries({
      prefix: 'HC-CONIC',
      stage: '高校 数学C',
      category: '2章 平面上の曲線',
      baseTitle: '放物線・楕円の標準形と焦点',
      subLabels: ['放物線の焦点と準線・基本', '放物線の焦点と準線・標準', '楕円の焦点・基本', '楕円の焦点・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '**放物線 $y^2 = 4px$** の焦点は **$(p, 0)$**、準線は **$x = -p$** です。$x$ の係数を $4$ で割って $p$ を求めます。'
          : '**楕円 $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1 \\ (a > b > 0)$** の焦点は **$\\bigl(\\pm\\sqrt{a^2 - b^2}, \\ 0\\bigr)$** です。',
      template: 'hsc_conics',
      paramsFn: (i) => ({ mode: i >= 2 ? 'ellipse' : 'parabola' }),
    }),
    ...expandSeries({
      prefix: 'HC-CMP',
      stage: '高校 数学C',
      category: '3章 複素数平面',
      baseTitle: '複素数の極形式とド・モアブルの定理',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '$z = r(\\cos\\theta + i\\sin\\theta)$ に対し、ド・モアブルの定理 $z^n = r^n(\\cos n\\theta + i\\sin n\\theta)$ を用いて高次累乗を計算します。',
      template: 'hsc_complex_polar',
    }),
    ...expandSeries({
      prefix: 'HC-POS',
      stage: '高校 数学C',
      category: '1章 ベクトル',
      baseTitle: '位置ベクトル（内分）と空間の垂線の足',
      subLabels: ['内分の位置ベクトル・基本', '空間の垂線の足・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '線分 $\\mathrm{AB}$ を $m:n$ に内分する点の位置ベクトルは **$\\frac{n\\vec{a} + m\\vec{b}}{m+n}$** です。'
          : '点 $(a,b,c)$ から $xy$ 平面への垂線の足は $z$ 座標を $0$ にした $(a,b,0)$、距離は $|c|$ です。',
      template: 'hsc_pos_vec_space',
      paramsFn: (i) => ({ mode: i === 0 ? 'pos' : 'space_foot' }),
    }),
    ...expandSeries({
      prefix: 'HC-HYP',
      stage: '高校 数学C',
      category: '2章 平面上の曲線',
      baseTitle: '双曲線の漸近線と極座標',
      subLabels: ['双曲線の漸近線・基本', '極座標と直交座標・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i === 0
          ? '双曲線 $\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1$ の漸近線は **$y = \\pm \\frac{b}{a}x$** です。'
          : '極座標 $(r, \\theta)$ から直交座標へは **$x = r\\cos\\theta, \\ y = r\\sin\\theta$** で変換します。',
      template: 'hsc_hyperbola_polar',
      paramsFn: (i) => ({ mode: i === 0 ? 'hyperbola' : 'polar' }),
    }),
    ...expandSeries({
      prefix: 'HC-CGEOM',
      stage: '高校 数学C',
      category: '3章 複素数平面',
      baseTitle: '複素数平面の図形応用（円・垂直・共線）',
      subLabels: ['図形と軌跡・基本', '図形と軌跡・入試演習'],
      questionCount: 8,
      explanation:
        '$|z - \\alpha| = r$ は円、$|z - \\alpha| = |z - \\beta|$ は垂直二等分線、$\\frac{\\gamma-\\alpha}{\\beta-\\alpha}$ の実数/純虚数条件で共線・垂直を判定します。',
      template: 'hsc_complex_geom',
    })
  );

  // ================= 高校 数学Ⅲ（教科書1〜4章・全節網羅） =================
  specs.push(
    ...expandSeries({
      prefix: 'H3-LIM',
      stage: '高校 数学Ⅲ',
      category: '1章 関数と極限',
      baseTitle: '数列の極限・無限等比級数・三角関数の極限',
      subLabels: ['分数式の極限・基本', '分数式の極限・標準', '無限等比級数の和・基本', '無限等比級数の和・標準', 'sin x / x の極限・基本', 'sin x / x の極限・入試演習'],
      questionCount: 10,
      explanationFn: (i) =>
        i < 2
          ? '分数式の極限では、**分母の最高次の項（$n^2$ など）で分母・分子を割り**、$\\frac{1}{n} \\to 0$ を用います。'
          : i < 4
          ? '初項 $a$、公比 $r$（$|r| < 1$）の**無限等比級数の和**は **$\\displaystyle \\frac{a}{1 - r}$** で求めます。'
          : '公式 **$\\displaystyle \\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$** が使えるように、$\\sin ax$ の下を $ax$ にそろえて定数倍を調整します。',
      template: 'hs3_limits',
      paramsFn: (i) => ({ mode: i < 2 ? 'rational' : i < 4 ? 'series' : 'trig' }),
    }),
    ...expandSeries({
      prefix: 'H3-DIFF',
      stage: '高校 数学Ⅲ',
      category: '2章 微分',
      baseTitle: '合成関数・積の微分・三角/指数/対数関数の微分',
      subLabels: ['合成関数の微分・基本', '合成関数の微分・標準', '初等関数の微分・基本', '初等関数の微分・標準', '積の微分・入試演習'],
      questionCount: 12,
      explanation:
        '合成関数の微分 $\\{f(g(x))\\}\' = f\'(g(x))g\'(x)$ と、積の微分 $(fg)\' = f\'g + fg\'$ を正確に適用します。',
      template: 'hs3_diff_adv',
    }),
    ...expandSeries({
      prefix: 'H3-INT-SUB',
      stage: '高校 数学Ⅲ',
      category: '4章 積分とその応用',
      baseTitle: '置換積分法',
      subLabels: SETS_5,
      questionCount: 10,
      explanation:
        '内側の塊を $t = g(x)$ とおき、$dt = g\'(x)\\,dx$ を使って変数 $t$ の積分に書き換えて計算します。',
      template: 'hs3_int_sub',
    }),
    ...expandSeries({
      prefix: 'H3-INT-PARTS',
      stage: '高校 数学Ⅲ',
      category: '4章 積分とその応用',
      baseTitle: '部分積分法（不定積分・定積分）',
      subLabels: SETS_5,
      questionCount: 8,
      explanation:
        '$\\int f(x)g\'(x)\\,dx = f(x)g(x) - \\int f\'(x)g(x)\\,dx$。多項式や $\\log x$ を微分側 $f(x)$ に選ぶのが定石です。',
      template: 'hs3_int_parts',
    }),
    ...expandSeries({
      prefix: 'H3-INT-VOL',
      stage: '高校 数学Ⅲ',
      category: '4章 積分とその応用',
      baseTitle: '定積分と回転体の体積',
      subLabels: SETS_4,
      questionCount: 8,
      explanation:
        '曲線 $y = f(x) \\ (a \\le x \\le b)$ と $x$ 軸で囲まれた図形を $x$ 軸のまわりに1回転した体積は $V = \\pi \\int_a^b \\{f(x)\\}^2\\,dx$ です。',
      template: 'hs3_int_volume',
    }),
    ...expandSeries({
      prefix: 'H3-SQUEEZE',
      stage: '高校 数学Ⅲ',
      category: '1章 関数と極限',
      baseTitle: 'はさみうちの原理による極限評価',
      subLabels: ['はさみうちの原理・基本', 'はさみうちの原理・入試演習'],
      questionCount: 8,
      explanation:
        '$-1 \\le \\sin ax \\le 1$ を用いて不等式で挟み込み、両端の極限が一致することから極限値を決定します。',
      template: 'hs3_lim_squeeze_cont',
    }),
    ...expandSeries({
      prefix: 'H3-DIFF-ADV',
      stage: '高校 数学Ⅲ',
      category: '2・3章 微分の応用',
      baseTitle: '商の微分・変曲点・不等式の証明',
      subLabels: ['商の微分・基本', '変曲点と凹凸・標準', '微分による不等式証明・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i === 0
          ? '商の微分公式 $\\left(\\frac{f}{g}\\right)\' = \\frac{f\'g - fg\'}{g^2}$ を正確に適用します。'
          : i === 1
          ? '第2次導関数 $y\'\' = 0$ の前後で $y\'\'$ の符号が変わる点が変曲点です。'
          : '(左辺)$-$(右辺) $= f(x)$ とおき、端点での値と $f\'(x)$ の符号から単調性を示します。',
      template: 'hs3_diff_quot_inflect',
      paramsFn: (i) => ({ mode: i === 0 ? 'quot' : i === 1 ? 'inflect' : 'ineq' }),
    }),
    ...expandSeries({
      prefix: 'H3-YVOL',
      stage: '高校 数学Ⅲ',
      category: '4章 積分とその応用',
      baseTitle: 'y軸回転体の体積と曲線の長さ',
      subLabels: ['y軸回転体の体積・基本', '曲線の長さ・入試演習'],
      questionCount: 8,
      explanationFn: (i) =>
        i === 0
          ? '$y$ 軸回転体の体積は **$V = \\pi \\int_c^d x^2\\,dy$** として $x^2$ を $y$ の式で表して積分します。'
          : '媒介変数表示 $(x(t), y(t))$ の曲線の長さは **$L = \\int_\\alpha^\\beta \\sqrt{(x\'(t))^2 + (y\'(t))^2}\\,dt$** です。',
      template: 'hs3_int_yvol_len',
      paramsFn: (i) => ({ mode: i === 0 ? 'yvol' : 'length' }),
    })
  );

  return specs;
}
