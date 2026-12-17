import type { PrimeUnitDef } from './primeTypes';
import {
  fmtFrac,
  fmtLin,
  fmtQuad,
  fmtQuadRootPair,
  fmtQuadRoots,
  fmtSigned,
  fmtSqrtFrac,
  fmtTerm,
  pick,
  pickPool,
  randInt,
  randNonZero,
  simplifySqrt,
} from './primeHelpers';
import {
  svgBoxPlotCompare,
  svgCuboid,
  svgParabolaRect,
  svgRectDiag,
  svgRightTriangle,
  svgSemicirclePoint,
} from './primeDiagrams';
import { gcd } from './mathEngine';

/**
 * 改訂版 PRIME 数学Ⅰ（3章 2次関数・4章 図形と計量・5章 データの分析）A問題 完全網羅 + 同型類題ジェネレータ
 * 対象A問題番号:
 *   3章: 168〜174, 177〜184, 192〜196, 207〜209, 217〜221, 235〜238, 247〜254, 260〜263 (43問)
 *   4章: 288〜296, 305〜307, 313〜321, 326〜329, 332〜338, 346〜349, 358〜359 (38問)
 *   5章: 379〜382, 387〜390, 392〜395, 399, 404 (14問)
 */
export const PRIME_MATH1_PART2: PrimeUnitDef[] = [
  // ==================== 3章 1節 1 関数 (No.168〜174) ====================
  {
    unitId: 'P1-C3-1',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '1節 関数と値域・最大最小',
    rangeLabel: 'A問題 No.168〜174',
    explanation:
      '関数の記号 $f(x)$ では、$x$ の位置に値や式をそのまま代入します。座標平面は $x, y$ の符号によって**第1〜第4象限**に分かれます。定義域が与えられた1次関数の値域・最大値・最小値は、グラフの傾きの正負と端点が**含まれる（$\\leqq$）か含まれない（$<$）か**を必ず確認しましょう。',
    workedExample: {
      problem: '関数 $y = -2x + 3$（$-1 \\leqq x < 4$）の値域と最大値・最小値を求めよ。',
      steps: [
        '傾きが $-2 < 0$ なので、$x$ が増えるほど $y$ は減少します。',
        '左端 $x = -1$ は定義域に含まれるので、$y = -2(-1) + 3 = 5$ が最大値です。',
        '右端 $x = 4$ では $y = -5$ ですが、$x < 4$ で端点を含まないため最小値は存在しません。',
      ],
      answer: '値域 $-5 < y \\leqq 5$、$x = -1$ で最大値 $5$、最小値はない',
    },
    remediationIds: ['J2-FUNC-1-001', 'J1-SGN-MUL-001'],
    slots: [
      {
        code: '168(1)',
        original: {
          prompt: '半径 $x\\ \\mathrm{cm}$ の円の円周を $y\\ \\mathrm{cm}$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。',
          answer: '$y = 2\\pi x$（ただし $x > 0$）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '直径 $x\\ \\mathrm{cm}$ の円の円周を $y\\ \\mathrm{cm}$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = \\pi x$（ただし $x > 0$）' },
              { prompt: '半径 $x\\ \\mathrm{cm}$ の円の面積を $y\\ \\mathrm{cm}^2$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = \\pi x^2$（ただし $x > 0$）' },
              { prompt: '半径 $x\\ \\mathrm{cm}$ の半円の弧の長さを $y\\ \\mathrm{cm}$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = \\pi x$（ただし $x > 0$）' },
              { prompt: '1辺が $x\\ \\mathrm{cm}$ の正三角形の周の長さを $y\\ \\mathrm{cm}$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = 3x$（ただし $x > 0$）' },
            ],
            rng,
            v
          ),
      },
      {
        code: '168(2)',
        original: {
          prompt: '1辺の長さが $x\\ \\mathrm{cm}$ の正方形の面積を $y\\ \\mathrm{cm}^2$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。',
          answer: '$y = x^2$（ただし $x > 0$）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '1辺の長さが $x\\ \\mathrm{cm}$ の立方体の表面積を $y\\ \\mathrm{cm}^2$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = 6x^2$（ただし $x > 0$）' },
              { prompt: '底辺が $x\\ \\mathrm{cm}$、高さが $2x\\ \\mathrm{cm}$ の三角形の面積を $y\\ \\mathrm{cm}^2$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = x^2$（ただし $x > 0$）' },
              { prompt: '縦 $x\\ \\mathrm{cm}$、横 $(x+2)\\ \\mathrm{cm}$ の長方形の面積を $y\\ \\mathrm{cm}^2$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = x^2 + 2x$（ただし $x > 0$）' },
              { prompt: '1辺の長さが $x\\ \\mathrm{cm}$ の正方形の周の長さを $y\\ \\mathrm{cm}$ とするとき、$y$ を $x$ の式で表し、$x$ の変域を答えよ。', answer: '$y = 4x$（ただし $x > 0$）' },
            ],
            rng,
            v
          ),
      },
      {
        code: '169(1)',
        original: { prompt: '関数 $f(x) = -3x - 1$ について、$f(0)$ の値を求めよ。', answer: '$-1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-5, -4, -2, 2, 3, 4]);
          const b = randNonZero(rng, -7, 7);
          return { prompt: `関数 $f(x) = ${fmtLin(a, b)}$ について、$f(0)$ の値を求めよ。`, answer: `$${b}$` };
        },
      },
      {
        code: '169(2)',
        original: { prompt: '関数 $f(x) = -3x - 1$ について、$f(1)$ の値を求めよ。', answer: '$-4$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-5, -4, -2, 2, 3, 5]);
          const b = randNonZero(rng, -6, 6);
          const x = pick(rng, [1, 2, 3]);
          return { prompt: `関数 $f(x) = ${fmtLin(a, b)}$ について、$f(${x})$ の値を求めよ。`, answer: `$${a * x + b}$` };
        },
      },
      {
        code: '169(3)',
        original: { prompt: '関数 $f(x) = -3x - 1$ について、$f(-2)$ の値を求めよ。', answer: '$5$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-5, -4, -2, 2, 3, 4]);
          const b = randNonZero(rng, -6, 6);
          const x = pick(rng, [-3, -2, -1]);
          return { prompt: `関数 $f(x) = ${fmtLin(a, b)}$ について、$f(${x})$ の値を求めよ。`, answer: `$${a * x + b}$` };
        },
      },
      {
        code: '169(4)',
        original: { prompt: '関数 $f(x) = -3x - 1$ について、$f(a)$ を表せ。', answer: '$-3a - 1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-5, -4, -2, 2, 4, 5]);
          const b = randNonZero(rng, -7, 7);
          return { prompt: `関数 $f(x) = ${fmtLin(a, b)}$ について、$f(a)$ を表せ。`, answer: `$${fmtLin(a, b, 'a')}$` };
        },
      },
      {
        code: '169(5)',
        original: { prompt: '関数 $f(x) = -3x - 1$ について、$f(-2a)$ を表せ。', answer: '$6a - 1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-4, -3, -2, 2, 3]);
          const b = randNonZero(rng, -5, 5);
          const k = pick(rng, [-3, -2, 2, 3]);
          return {
            prompt: `関数 $f(x) = ${fmtLin(a, b)}$ について、$f(${k}a)$ を表せ。`,
            answer: `$${fmtLin(a * k, b, 'a')}$`,
          };
        },
      },
      {
        code: '169(6)',
        original: { prompt: '関数 $f(x) = -3x - 1$ について、$f(a - 1)$ を表せ。', answer: '$-3a + 2$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-4, -3, -2, 2, 3, 4]);
          const b = randNonZero(rng, -5, 5);
          const c = randNonZero(rng, -3, 3);
          return {
            prompt: `関数 $f(x) = ${fmtLin(a, b)}$ について、$f(${fmtLin(1, c, 'a')})$ を表せ。`,
            answer: `$${fmtLin(a, a * c + b, 'a')}$`,
          };
        },
      },
      {
        code: '170(1)',
        original: { prompt: '点 $A(-2, \\ 1)$ は第何象限にあるか答えよ。', answer: '第2象限' },
        makeSimilar: (rng) => {
          const x = -randInt(rng, 1, 8);
          const y = randInt(rng, 1, 8);
          return { prompt: `点 $P(${x}, \\ ${y})$ は第何象限にあるか答えよ。`, answer: '第2象限' };
        },
      },
      {
        code: '170(2)',
        original: { prompt: '点 $B(3, \\ -4)$ は第何象限にあるか答えよ。', answer: '第4象限' },
        makeSimilar: (rng) => {
          const x = randInt(rng, 1, 8);
          const y = -randInt(rng, 1, 8);
          return { prompt: `点 $Q(${x}, \\ ${y})$ は第何象限にあるか答えよ。`, answer: '第4象限' };
        },
      },
      {
        code: '170(3)',
        original: { prompt: '点 $C(4, \\ 3)$ は第何象限にあるか答えよ。', answer: '第1象限' },
        makeSimilar: (rng) => {
          const x = randInt(rng, 1, 8);
          const y = randInt(rng, 1, 8);
          return { prompt: `点 $R(${x}, \\ ${y})$ は第何象限にあるか答えよ。`, answer: '第1象限' };
        },
      },
      {
        code: '170(4)',
        original: { prompt: '点 $D(-6, \\ -3)$ は第何象限にあるか答えよ。', answer: '第3象限' },
        makeSimilar: (rng) => {
          const x = -randInt(rng, 1, 8);
          const y = -randInt(rng, 1, 8);
          return { prompt: `点 $S(${x}, \\ ${y})$ は第何象限にあるか答えよ。`, answer: '第3象限' };
        },
      },
      {
        code: '171(1)',
        original: { prompt: '関数 $y = -\\frac{2}{x}$ の値域を求めよ。', answer: '$y \\neq 0$（$0$ 以外のすべての実数）' },
        makeSimilar: (rng) => {
          const k = pick(rng, [-6, -4, -3, 2, 3, 5, 6]);
          const s = k < 0 ? `-\\frac{${Math.abs(k)}}{x}` : `\\frac{${k}}{x}`;
          return { prompt: `関数 $y = ${s}$ の値域を求めよ。`, answer: '$y \\neq 0$（$0$ 以外のすべての実数）' };
        },
      },
      {
        code: '171(2)',
        original: { prompt: '関数 $y = \\frac{1}{3}x^2$ の値域を求めよ。', answer: '$y \\geqq 0$' },
        makeSimilar: (rng) => {
          const neg = rng() < 0.5;
          const k = pick(rng, ['\\frac{1}{2}', '\\frac{1}{4}', '2', '3', '\\frac{2}{3}']);
          return {
            prompt: `関数 $y = ${neg ? '-' : ''}${k}x^2$ の値域を求めよ。`,
            answer: neg ? '$y \\leqq 0$' : '$y \\geqq 0$',
          };
        },
      },
      {
        code: '172(1)',
        original: { prompt: '関数 $y = \\frac{1}{2}x$（$-4 \\leqq x \\leqq 2$）の値域を求めよ。', answer: '$-2 \\leqq y \\leqq 1$' },
        makeSimilar: (rng) => {
          const den = pick(rng, [2, 3]);
          const lo = -randInt(rng, 1, 3) * den;
          const hi = randInt(rng, 1, 3) * den;
          return {
            prompt: `関数 $y = \\frac{1}{${den}}x$（$${lo} \\leqq x \\leqq ${hi}$）の値域を求めよ。`,
            answer: `$${lo / den} \\leqq y \\leqq ${hi / den}$`,
          };
        },
      },
      {
        code: '172(2)',
        original: { prompt: '関数 $y = -x + 3$（$0 \\leqq x \\leqq 4$）の値域を求めよ。', answer: '$-1 \\leqq y \\leqq 3$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1, 2, 3]);
          const b = randNonZero(rng, -4, 5);
          const lo = randInt(rng, -2, 1);
          const hi = lo + randInt(rng, 2, 4);
          const y1 = a * lo + b;
          const y2 = a * hi + b;
          return {
            prompt: `関数 $y = ${fmtLin(a, b)}$（$${lo} \\leqq x \\leqq ${hi}$）の値域を求めよ。`,
            answer: `$${Math.min(y1, y2)} \\leqq y \\leqq ${Math.max(y1, y2)}$`,
          };
        },
      },
      {
        code: '173(1)',
        original: { prompt: '関数 $y = 3x$（$1 \\leqq x \\leqq 5$）の最大値・最小値と、そのときの $x$ の値を求めよ。', answer: '$x = 5$ で最大値 $15$、$x = 1$ で最小値 $3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const lo = randInt(rng, -2, 2);
          const hi = lo + randInt(rng, 2, 5);
          return {
            prompt: `関数 $y = ${a}x$（$${lo} \\leqq x \\leqq ${hi}$）の最大値・最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$x = ${hi}$ で最大値 $${a * hi}$、$x = ${lo}$ で最小値 $${a * lo}$`,
          };
        },
      },
      {
        code: '173(2)',
        original: { prompt: '関数 $y = -2x + 1$（$-2 \\leqq x \\leqq 2$）の最大値・最小値と、そのときの $x$ の値を求めよ。', answer: '$x = -2$ で最大値 $5$、$x = 2$ で最小値 $-3$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-4, -3, -2, -1]);
          const b = randNonZero(rng, -5, 5);
          const lo = randInt(rng, -3, 0);
          const hi = lo + randInt(rng, 2, 4);
          return {
            prompt: `関数 $y = ${fmtLin(a, b)}$（$${lo} \\leqq x \\leqq ${hi}$）の最大値・最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$x = ${lo}$ で最大値 $${a * lo + b}$、$x = ${hi}$ で最小値 $${a * hi + b}$`,
          };
        },
      },
      {
        code: '173(3)',
        original: { prompt: '関数 $y = 2x + 1$（$x \\geqq 2$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。', answer: '$x = 2$ で最小値 $5$、最大値はない' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = randNonZero(rng, -5, 5);
          const x0 = randInt(rng, -2, 3);
          return {
            prompt: `関数 $y = ${fmtLin(a, b)}$（$x \\geqq ${x0}$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。`,
            answer: `$x = ${x0}$ で最小値 $${a * x0 + b}$、最大値はない`,
          };
        },
      },
      {
        code: '173(4)',
        original: { prompt: '関数 $y = -\\frac{1}{2}x - 2$（$x \\geqq -4$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。', answer: '$x = -4$ で最大値 $0$、最小値はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1]);
          const b = randNonZero(rng, -5, 5);
          const x0 = randInt(rng, -3, 3);
          return {
            prompt: `関数 $y = ${fmtLin(a, b)}$（$x \\geqq ${x0}$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。`,
            answer: `$x = ${x0}$ で最大値 $${a * x0 + b}$、最小値はない`,
          };
        },
      },
      {
        code: '174(1)',
        original: { prompt: '関数 $y = -3x + 5$（$-1 \\leqq x < 3$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。', answer: '$x = -1$ で最大値 $8$、最小値はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-4, -3, -2]);
          const b = randNonZero(rng, -4, 6);
          const lo = randInt(rng, -3, 1);
          const hi = lo + randInt(rng, 2, 4);
          return {
            prompt: `関数 $y = ${fmtLin(a, b)}$（$${lo} \\leqq x < ${hi}$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。`,
            answer: `$x = ${lo}$ で最大値 $${a * lo + b}$、最小値はない`,
          };
        },
      },
      {
        code: '174(2)',
        original: { prompt: '関数 $y = 2x - 1$（$-1 < x < 1$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。', answer: '最大値はない、最小値はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3, 4]);
          const b = randNonZero(rng, -5, 5);
          const lo = randInt(rng, -3, 0);
          const hi = lo + randInt(rng, 2, 5);
          return {
            prompt: `関数 $y = ${fmtLin(a, b)}$（$${lo} < x < ${hi}$）の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。`,
            answer: '最大値はない、最小値はない',
          };
        },
      },
    ],
  },

  // ==================== 3章 1節 2 2次関数とそのグラフ (No.177〜184) ====================
  {
    unitId: 'P1-C3-2',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '1節 2次関数のグラフと平方完成',
    rangeLabel: 'A問題 No.177〜184',
    explanation:
      '2次関数 $y = ax^2 + bx + c$ を $y = a(x - p)^2 + q$ の形に変形する操作を**平方完成**といいます。この放物線は $y = ax^2$ を $x$ 軸方向に $p$、$y$ 軸方向に $q$ だけ平行移動したもので、**軸は直線 $x = p$、頂点は $(p, \\ q)$** です。',
    workedExample: {
      problem: '2次関数 $y = -2x^2 + 8x - 5$ を平方完成し、軸と頂点を求めよ。',
      steps: [
        '$x^2$ と $x$ の項を係数 $-2$ でくくります：$y = -2(x^2 - 4x) - 5$',
        'かっこの中で半分の2乗 $(2^2 = 4)$ を足して引きます：$y = -2\\{(x - 2)^2 - 4\\} - 5$',
        '$-2$ を分配して定数項を整理します：$y = -2(x - 2)^2 + 8 - 5 = -2(x - 2)^2 + 3$',
      ],
      answer: '$y = -2(x - 2)^2 + 3$、軸は直線 $x = 2$、頂点は $(2, \\ 3)$',
    },
    remediationIds: ['H1-QF-SQ-001', 'J3-EXP-2-001'],
    slots: [
      {
        code: '177(1)',
        original: { prompt: '2次関数 $y = 4x^2$ のグラフの概形（頂点・凸の向き・通る2点）を答えよ。', answer: '頂点 $(0, \\ 0)$、下に凸、$(\\-1, \\ 4), \\ (1, \\ 4)$ を通る放物線'.replace('\\-1', '-1') },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5, 6]);
          return {
            prompt: `2次関数 $y = ${a}x^2$ のグラフの概形（頂点・凸の向き・$x = \\pm 1$ のときの通る2点）を答えよ。`,
            answer: `頂点 $(0, \\ 0)$、下に凸、$(-1, \\ ${a}), \\ (1, \\ ${a})$ を通る放物線`,
          };
        },
      },
      {
        code: '177(2)',
        original: { prompt: '2次関数 $y = \\frac{1}{4}x^2$ のグラフの概形（頂点・凸の向き・$x = \\pm 2$ のときの通る2点）を答えよ。', answer: '頂点 $(0, \\ 0)$、下に凸、$(-2, \\ 1), \\ (2, \\ 1)$ を通る放物線' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 3, 5]);
          return {
            prompt: `2次関数 $y = \\frac{1}{${d}}x^2$ のグラフの概形（頂点・凸の向き・$x = \\pm ${d}$ のときの通る2点）を答えよ。`,
            answer: `頂点 $(0, \\ 0)$、下に凸、$(-${d}, \\ ${d}), \\ (${d}, \\ ${d})$ を通る放物線`,
          };
        },
      },
      {
        code: '177(3)',
        original: { prompt: '2次関数 $y = -\\frac{1}{4}x^2$ のグラフの概形（頂点・凸の向き・$x = \\pm 2$ のときの通る2点）を答えよ。', answer: '頂点 $(0, \\ 0)$、上に凸、$(-2, \\ -1), \\ (2, \\ -1)$ を通る放物線' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 3, 5]);
          return {
            prompt: `2次関数 $y = -\\frac{1}{${d}}x^2$ のグラフの概形（頂点・凸の向き・$x = \\pm ${d}$ のときの通る2点）を答えよ。`,
            answer: `頂点 $(0, \\ 0)$、上に凸、$(-${d}, \\ -${d}), \\ (${d}, \\ -${d})$ を通る放物線`,
          };
        },
      },
      {
        code: '178(1)',
        original: { prompt: '2次関数 $y = x^2 + 1$ のグラフの軸と頂点を求めよ。', answer: '軸は $y$ 軸（$x = 0$）、頂点は $(0, \\ 1)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [1, 2, 3]);
          const q = randNonZero(rng, -6, 6);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, 0, q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は $y$ 軸（$x = 0$）、頂点は $(0, \\ ${q})$`,
          };
        },
      },
      {
        code: '178(2)',
        original: { prompt: '2次関数 $y = -2x^2 - 1$ のグラフの軸と頂点を求めよ。', answer: '軸は $y$ 軸（$x = 0$）、頂点は $(0, \\ -1)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1]);
          const q = randNonZero(rng, -6, 6);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, 0, q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は $y$ 軸（$x = 0$）、頂点は $(0, \\ ${q})$`,
          };
        },
      },
      {
        code: '179(1)',
        original: { prompt: '2次関数 $y = 2(x - 1)^2$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = 1$、頂点は $(1, \\ 0)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, -2, -3]);
          const p = randNonZero(rng, -5, 5);
          return {
            prompt: `2次関数 $y = ${a}(x ${fmtSigned(-p)})^2$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ 0)$`,
          };
        },
      },
      {
        code: '179(2)',
        original: { prompt: '2次関数 $y = -\\frac{1}{2}(x + 2)^2$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = -2$、頂点は $(-2, \\ 0)$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -5, 5);
          const d = pick(rng, [2, 3, 4]);
          return {
            prompt: `2次関数 $y = -\\frac{1}{${d}}(x ${fmtSigned(-p)})^2$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ 0)$`,
          };
        },
      },
      {
        code: '180(1)',
        original: { prompt: '2次関数 $y = (x - 4)^2 + 3$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = 4$、頂点は $(4, \\ 3)$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -5, 5);
          const q = randNonZero(rng, -6, 6);
          return {
            prompt: `2次関数 $y = (x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ ${q})$`,
          };
        },
      },
      {
        code: '180(2)',
        original: { prompt: '2次関数 $y = -(x + 2)^2 + 4$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = -2$、頂点は $(-2, \\ 4)$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -5, 5);
          const q = randNonZero(rng, -6, 6);
          return {
            prompt: `2次関数 $y = -(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ ${q})$`,
          };
        },
      },
      {
        code: '180(3)',
        original: { prompt: '2次関数 $y = 2(x + 1)^2 - 2$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = -1$、頂点は $(-1, \\ -2)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, -2, -3]);
          const p = randNonZero(rng, -4, 4);
          const q = randNonZero(rng, -5, 5);
          return {
            prompt: `2次関数 $y = ${a}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ ${q})$`,
          };
        },
      },
      {
        code: '180(4)',
        original: { prompt: '2次関数 $y = -\\frac{1}{2}(x - 3)^2 - 1$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = 3$、頂点は $(3, \\ -1)$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 3]);
          const p = randNonZero(rng, -4, 4);
          const q = randNonZero(rng, -5, 5);
          return {
            prompt: `2次関数 $y = -\\frac{1}{${d}}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ ${q})$`,
          };
        },
      },
      {
        code: '181(1)',
        original: { prompt: '放物線 $y = 3x^2$ を平行移動して、頂点が点 $(2, \\ 2)$ に移る2次関数を求めよ。', answer: '$y = 3(x - 2)^2 + 2$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, -2]);
          const p = randInt(rng, 1, 5);
          const q = randInt(rng, 1, 5);
          return {
            prompt: `放物線 $y = ${a}x^2$ を平行移動して、頂点が点 $(${p}, \\ ${q})$ に移る2次関数を求めよ。`,
            answer: `$y = ${a}(x - ${p})^2 + ${q}$`,
          };
        },
      },
      {
        code: '181(2)',
        original: { prompt: '放物線 $y = 3x^2$ を平行移動して、頂点が点 $(3, \\ -4)$ に移る2次関数を求めよ。', answer: '$y = 3(x - 3)^2 - 4$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, -2]);
          const p = randInt(rng, 1, 5);
          const q = -randInt(rng, 1, 6);
          return {
            prompt: `放物線 $y = ${a}x^2$ を平行移動して、頂点が点 $(${p}, \\ ${q})$ に移る2次関数を求めよ。`,
            answer: `$y = ${a}(x - ${p})^2 - ${Math.abs(q)}$`,
          };
        },
      },
      {
        code: '181(3)',
        original: { prompt: '放物線 $y = 3x^2$ を平行移動して、頂点が点 $(-1, \\ 3)$ に移る2次関数を求めよ。', answer: '$y = 3(x + 1)^2 + 3$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, -3]);
          const p = -randInt(rng, 1, 5);
          const q = randInt(rng, 1, 6);
          return {
            prompt: `放物線 $y = ${a}x^2$ を平行移動して、頂点が点 $(${p}, \\ ${q})$ に移る2次関数を求めよ。`,
            answer: `$y = ${a}(x + ${Math.abs(p)})^2 + ${q}$`,
          };
        },
      },
      {
        code: '181(4)',
        original: { prompt: '放物線 $y = 3x^2$ を平行移動して、頂点が点 $(-2, \\ -5)$ に移る2次関数を求めよ。', answer: '$y = 3(x + 2)^2 - 5$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, -2, -3]);
          const p = -randInt(rng, 1, 5);
          const q = -randInt(rng, 1, 6);
          return {
            prompt: `放物線 $y = ${a}x^2$ を平行移動して、頂点が点 $(${p}, \\ ${q})$ に移る2次関数を求めよ。`,
            answer: `$y = ${a}(x + ${Math.abs(p)})^2 - ${Math.abs(q)}$`,
          };
        },
      },
      {
        code: '182(1)',
        original: { prompt: '$y = x^2 - 4x + 1$ を $y = a(x - p)^2 + q$ の形に変形せよ。', answer: '$y = (x - 2)^2 - 3$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -5, 5);
          const q = randNonZero(rng, -6, 6);
          return {
            prompt: `$y = ${fmtQuad(1, -2 * p, p * p + q)}$ を $y = a(x - p)^2 + q$ の形に変形せよ。`,
            answer: `$y = (x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '182(2)',
        original: { prompt: '$y = -x^2 + 8x - 10$ を $y = a(x - p)^2 + q$ の形に変形せよ。', answer: '$y = -(x - 4)^2 + 6$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -5, 5);
          const q = randNonZero(rng, -6, 8);
          return {
            prompt: `$y = ${fmtQuad(-1, 2 * p, -p * p + q)}$ を $y = a(x - p)^2 + q$ の形に変形せよ。`,
            answer: `$y = -(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '182(3)',
        original: { prompt: '$y = -2x^2 - 4x$ を $y = a(x - p)^2 + q$ の形に変形せよ。', answer: '$y = -2(x + 1)^2 + 2$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3]);
          const p = randNonZero(rng, -3, 3);
          const q = -a * p * p;
          return {
            prompt: `$y = ${fmtQuad(a, -2 * a * p, 0)}$ を $y = a(x - p)^2 + q$ の形に変形せよ。`,
            answer: `$y = ${a}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '182(4)',
        original: { prompt: '$y = \\frac{1}{2}x^2 + 3x - 4$ を $y = a(x - p)^2 + q$ の形に変形せよ。', answer: '$y = \\frac{1}{2}(x + 3)^2 - \\frac{17}{2}$' },
        makeSimilar: (rng) => {
          const p = pick(rng, [-5, -3, -1, 1, 3, 5]);
          const c = randNonZero(rng, -5, 5);
          // 1/2 (x - p)^2 + c - p^2/2
          const qNum = 2 * c - p * p;
          const qStr = qNum < 0 ? `- \\frac{${Math.abs(qNum)}}{2}` : `+ \\frac{${qNum}}{2}`;
          return {
            prompt: `$y = \\frac{1}{2}x^2 ${fmtTerm(-p, 'x')} ${fmtSigned(c)}$ を $y = a(x - p)^2 + q$ の形に変形せよ。`,
            answer: `$y = \\frac{1}{2}(x ${fmtSigned(-p)})^2 ${qStr}$`,
          };
        },
      },
      {
        code: '182(5)',
        original: { prompt: '$y = x^2 - 5x + 2$ を $y = a(x - p)^2 + q$ の形に変形せよ。', answer: '$y = \\left(x - \\frac{5}{2}\\right)^2 - \\frac{17}{4}$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [-7, -5, -3, 3, 5, 7]);
          const c = randNonZero(rng, -4, 6);
          const qNum = 4 * c - b * b;
          const pSign = b < 0 ? `- \\frac{${Math.abs(b)}}{2}` : `+ \\frac{${b}}{2}`;
          const qStr = qNum < 0 ? `- \\frac{${Math.abs(qNum)}}{4}` : `+ \\frac{${qNum}}{4}`;
          return {
            prompt: `$y = ${fmtQuad(1, b, c)}$ を $y = a(x - p)^2 + q$ の形に変形せよ。`,
            answer: `$y = \\left(x ${pSign}\\right)^2 ${qStr}$`,
          };
        },
      },
      {
        code: '182(6)',
        original: { prompt: '$y = -3x^2 + 2x - 1$ を $y = a(x - p)^2 + q$ の形に変形せよ。', answer: '$y = -3\\left(x - \\frac{1}{3}\\right)^2 - \\frac{2}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3]);
          const b = pick(rng, [-2, -1, 1, 2, 4]);
          const c = randNonZero(rng, -4, 4);
          // a(x + b/(2a))^2 + (4ac - b^2)/(4a)
          const pFrac = fmtFrac(-b, 2 * a);
          const qFrac = fmtFrac(4 * a * c - b * b, 4 * a);
          const pInner = pFrac.startsWith('-') ? `+ ${pFrac.slice(1)}` : `- ${pFrac}`;
          const qTerm = qFrac === '0' ? '' : qFrac.startsWith('-') ? ` - ${qFrac.slice(1)}` : ` + ${qFrac}`;
          return {
            prompt: `$y = ${fmtQuad(a, b, c)}$ を $y = a(x - p)^2 + q$ の形に変形せよ。`,
            answer: `$y = ${a}\\left(x ${pInner}\\right)^2${qTerm}$`,
          };
        },
      },
      {
        code: '183(1)',
        original: { prompt: '2次関数 $y = x^2 + 2x - 1$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = -1$、頂点は $(-1, \\ -2)$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -4, 4);
          const q = randNonZero(rng, -5, 5);
          return {
            prompt: `2次関数 $y = ${fmtQuad(1, -2 * p, p * p + q)}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ ${q})$`,
          };
        },
      },
      {
        code: '183(2)',
        original: { prompt: '2次関数 $y = \\frac{1}{3}x^2 - 2x$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = 3$、頂点は $(3, \\ -3)$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 3, 4]);
          const k = randNonZero(rng, -2, 2);
          const p = d * k;
          const q = -d * k * k;
          return {
            prompt: `2次関数 $y = \\frac{1}{${d}}x^2 ${fmtTerm(-2 * k, 'x')}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $(${p}, \\ ${q})$`,
          };
        },
      },
      {
        code: '183(3)',
        original: { prompt: '2次関数 $y = -\\frac{1}{4}x^2 + x - \\frac{3}{4}$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = 2$、頂点は $\\left(2, \\ \\frac{1}{4}\\right)$' },
        makeSimilar: (rng) => {
          const p = pick(rng, [-4, -2, 2, 4]);
          const cNum = pick(rng, [-5, -3, -1, 1, 3]);
          // -1/4(x-p)^2 + (p^2 + cNum)/4
          const qTex = fmtFrac(p * p + cNum, 4);
          const bCoef = p / 2;
          const cTex = cNum < 0 ? `- \\frac{${Math.abs(cNum)}}{4}` : `+ \\frac{${cNum}}{4}`;
          return {
            prompt: `2次関数 $y = -\\frac{1}{4}x^2 ${fmtTerm(bCoef, 'x')} ${cTex}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${p}$、頂点は $\\left(${p}, \\ ${qTex}\\right)$`,
          };
        },
      },
      {
        code: '183(4)',
        original: { prompt: '2次関数 $y = -x^2 - 7x - \\frac{21}{4}$ のグラフの軸と頂点を求めよ。', answer: '軸は直線 $x = -\\frac{7}{2}$、頂点は $\\left(-\\frac{7}{2}, \\ 7\\right)$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [-5, -3, 3, 5, 7]);
          const q = randInt(rng, 1, 8);
          // -(x - b/2)^2 + q = -x^2 + b x + (4q - b^2)/4
          const cNum = 4 * q - b * b;
          const cTex = fmtFrac(cNum, 4);
          const cStr = cTex.startsWith('-') ? `- ${cTex.slice(1)}` : `+ ${cTex}`;
          const pTex = fmtFrac(b, 2);
          return {
            prompt: `2次関数 $y = -x^2 ${fmtTerm(b, 'x')} ${cStr}$ のグラフの軸と頂点を求めよ。`,
            answer: `軸は直線 $x = ${pTex}$、頂点は $\\left(${pTex}, \\ ${q}\\right)$`,
          };
        },
      },
      {
        code: '184',
        original: { prompt: '放物線 $y = x^2 + 8x + 15$ をどのように平行移動すると、放物線 $y = x^2 + 2x + 5$ に重なるか。', answer: '$x$ 軸方向に $3$、$y$ 軸方向に $5$ だけ平行移動' },
        makeSimilar: (rng) => {
          const p1 = randInt(rng, -4, 2);
          const q1 = randInt(rng, -4, 3);
          const dx = randNonZero(rng, -4, 5);
          const dy = randNonZero(rng, -4, 5);
          const p2 = p1 + dx;
          const q2 = q1 + dy;
          return {
            prompt: `放物線 $y = ${fmtQuad(1, -2 * p1, p1 * p1 + q1)}$ をどのように平行移動すると、放物線 $y = ${fmtQuad(1, -2 * p2, p2 * p2 + q2)}$ に重なるか。`,
            answer: `$x$ 軸方向に $${dx}$、$y$ 軸方向に $${dy}$ だけ平行移動`,
          };
        },
      },
    ],
  },

  // ==================== 3章 1節 3 2次関数の最大・最小 (No.192〜196) ====================
  {
    unitId: 'P1-C3-3',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '1節 2次関数の最大・最小',
    rangeLabel: 'A問題 No.192〜196',
    explanation:
      '2次関数の最大・最小はまず平方完成して**軸と頂点**を求め、定義域との位置関係を簡単な図で確認します。下に凸のとき最小値は「軸が定義域の左・中・右のどこにあるか」で場合分けします。文章題では変数の定義域（長さ $> 0$ など）を忘れずに書きましょう。',
    workedExample: {
      problem: '2次関数 $y = x^2 - 4x + 5$（$0 \\leqq x \\leqq 3$）の最大値と最小値を求めよ。',
      steps: [
        '平方完成すると $y = (x - 2)^2 + 1$。下に凸で、軸は $x = 2$、頂点は $(2, \\ 1)$ です。',
        '軸 $x = 2$ は定義域 $0 \\leqq x \\leqq 3$ の中にあるので、最小値は頂点：$x = 2$ で最小値 $1$。',
        '軸 $x = 2$ からより遠い端点は $x = 0$（距離 $2$、$x = 3$ は距離 $1$）なので、$x = 0$ で最大値 $5$。',
      ],
      answer: '$x = 0$ で最大値 $5$、$x = 2$ で最小値 $1$',
    },
    remediationIds: ['H1-QF-MM-001', 'H1-QF-SQ-001'],
    slots: [
      {
        code: '192(1)',
        original: { prompt: '2次関数 $y = x^2 + 4x + 2$ の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。', answer: '$x = -2$ で最小値 $-2$、最大値はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [1, 2, 3]);
          const p = randNonZero(rng, -4, 4);
          const q = randNonZero(rng, -6, 6);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, -2 * a * p, a * p * p + q)}$ の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。`,
            answer: `$x = ${p}$ で最小値 $${q}$、最大値はない`,
          };
        },
      },
      {
        code: '192(2)',
        original: { prompt: '2次関数 $y = -\\frac{2}{3}x^2 - 2x + 3$ の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。', answer: '$x = -\\frac{3}{2}$ で最大値 $\\frac{9}{2}$、最小値はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1]);
          const p = randNonZero(rng, -4, 4);
          const q = randNonZero(rng, -4, 8);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, -2 * a * p, a * p * p + q)}$ の最大値・最小値があれば、そのときの $x$ の値とともに求めよ。`,
            answer: `$x = ${p}$ で最大値 $${q}$、最小値はない`,
          };
        },
      },
      {
        code: '193(1)',
        original: { prompt: '2次関数 $y = -2x^2 + 1$（$-1 \\leqq x \\leqq 2$）の最大値・最小値と、そのときの $x$ の値を求めよ。', answer: '$x = 0$ で最大値 $1$、$x = 2$ で最小値 $-7$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1]);
          const q = randInt(rng, 1, 5);
          const lo = -randInt(rng, 1, 2);
          const hi = Math.abs(lo) + randInt(rng, 1, 2);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, 0, q)}$（$${lo} \\leqq x \\leqq ${hi}$）の最大値・最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$x = 0$ で最大値 $${q}$、$x = ${hi}$ で最小値 $${a * hi * hi + q}$`,
          };
        },
      },
      {
        code: '193(2)',
        original: { prompt: '2次関数 $y = x^2 - 4x + 6$（$0 \\leqq x \\leqq 3$）の最大値・最小値と、そのときの $x$ の値を求めよ。', answer: '$x = 0$ で最大値 $6$、$x = 2$ で最小値 $2$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 1, 3);
          const q = randInt(rng, -3, 4);
          const lo = p - 2;
          const hi = p + 1;
          return {
            prompt: `2次関数 $y = ${fmtQuad(1, -2 * p, p * p + q)}$（$${lo} \\leqq x \\leqq ${hi}$）の最大値・最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$x = ${lo}$ で最大値 $${4 + q}$、$x = ${p}$ で最小値 $${q}$`,
          };
        },
      },
      {
        code: '193(3)',
        original: { prompt: '2次関数 $y = -3x^2 - 18x + 5$（$-3 \\leqq x \\leqq 2$）の最大値・最小値と、そのときの $x$ の値を求めよ。', answer: '$x = -3$ で最大値 $32$、$x = 2$ で最小値 $-43$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2]);
          const p = -randInt(rng, 1, 3);
          const q = randInt(rng, 2, 12);
          const hi = p + randInt(rng, 3, 5);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, -2 * a * p, a * p * p + q)}$（$${p} \\leqq x \\leqq ${hi}$）の最大値・最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$x = ${p}$ で最大値 $${q}$、$x = ${hi}$ で最小値 $${a * (hi - p) * (hi - p) + q}$`,
          };
        },
      },
      {
        code: '193(4)',
        original: { prompt: '2次関数 $y = 5x^2 - 16x - 5$（$-1 \\leqq x \\leqq 1$）の最大値・最小値と、そのときの $x$ の値を求めよ。', answer: '$x = -1$ で最大値 $16$、$x = 1$ で最小値 $-16$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const p = randInt(rng, 2, 3);
          const c = randNonZero(rng, -5, 5);
          const f = (x: number) => a * x * x - 2 * a * p * x + c;
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, -2 * a * p, c)}$（$-1 \\leqq x \\leqq 1$）の最大値・最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$x = -1$ で最大値 $${f(-1)}$、$x = 1$ で最小値 $${f(1)}$`,
          };
        },
      },
      {
        code: '194',
        original: {
          prompt: '$a > 0$ とする。関数 $y = 2x^2 - 4x + 1$（$0 \\leqq x \\leqq a$）の最小値と、そのときの $x$ の値を求めよ。',
          answer: '$0 < a < 1$ のとき $x = a$ で最小値 $2a^2 - 4a + 1$、$1 \\leqq a$ のとき $x = 1$ で最小値 $-1$',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [1, 2, 3]);
          const p = randInt(rng, 1, 3);
          const q = randNonZero(rng, -4, 3);
          const c = k * p * p + q;
          return {
            prompt: `$a > 0$ とする。関数 $y = ${fmtQuad(k, -2 * k * p, c)}$（$0 \\leqq x \\leqq a$）の最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$0 < a < ${p}$ のとき $x = a$ で最小値 $${fmtQuad(k, -2 * k * p, c, 'a')}$、$${p} \\leqq a$ のとき $x = ${p}$ で最小値 $${q}$`,
          };
        },
      },
      {
        code: '195',
        original: {
          prompt: '$a$ は定数とする。関数 $y = 2x^2 - 4ax + 2a^2 - 1$（$-1 \\leqq x \\leqq 1$）の最小値と、そのときの $x$ の値を求めよ。',
          answer: '$a < -1$ のとき $x = -1$ で最小値 $2a^2 + 4a + 1$、$-1 \\leqq a \\leqq 1$ のとき $x = a$ で最小値 $-1$、$1 < a$ のとき $x = 1$ で最小値 $2a^2 - 4a + 1$',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [1, 2, 3]);
          const q = randNonZero(rng, -4, 4);
          // y = k(x-a)^2 + q on [0, 2]
          const c0 = k + q;
          const kTex = k === 1 ? '' : `${k}`;
          return {
            prompt: `$a$ は定数とする。関数 $y = ${kTex}x^2 - ${2 * k}ax + ${kTex}a^2 ${fmtSigned(q)}$（$-1 \\leqq x \\leqq 1$）の最小値と、そのときの $x$ の値を求めよ。`,
            answer: `$a < -1$ のとき $x = -1$ で最小値 $${fmtQuad(k, 2 * k, c0, 'a')}$、$-1 \\leqq a \\leqq 1$ のとき $x = a$ で最小値 $${q}$、$1 < a$ のとき $x = 1$ で最小値 $${fmtQuad(k, -2 * k, c0, 'a')}$`,
          };
        },
      },
      {
        code: '196',
        original: {
          prompt: '直角をはさむ2辺の長さの和が $10\\ \\mathrm{cm}$ である直角三角形の面積を最大にするには、2辺の長さをそれぞれ何 $\\mathrm{cm}$ にすればよいか。また、そのときの面積を求めよ。',
          answer: '2辺の長さを $5\\ \\mathrm{cm}$ ずつ、最大面積は $\\frac{25}{2}\\ \\mathrm{cm}^2$',
        },
        makeSimilar: (rng) => {
          const s = pick(rng, [8, 12, 14, 16, 18, 20]);
          const half = s / 2;
          const area = fmtFrac(half * half, 2);
          return {
            prompt: `直角をはさむ2辺の長さの和が $${s}\\ \\mathrm{cm}$ である直角三角形の面積を最大にするには、2辺の長さをそれぞれ何 $\\mathrm{cm}$ にすればよいか。また、そのときの面積を求めよ。`,
            answer: `2辺の長さを $${half}\\ \\mathrm{cm}$ ずつ、最大面積は $${area}\\ \\mathrm{cm}^2$`,
          };
        },
      },
    ],
  },

  // ==================== 3章 1節 4 2次関数の決定 (No.207〜209) ====================
  {
    unitId: 'P1-C3-4',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '1節 2次関数の決定',
    rangeLabel: 'A問題 No.207〜209',
    explanation:
      '条件に応じて2次関数の置き方を使い分けます。\n- **頂点や軸**が分かるとき：$y = a(x - p)^2 + q$\n- **通る3点**が分かるとき：$y = ax^2 + bx + c$（3元連立1次方程式で1文字ずつ消去します）',
    workedExample: {
      problem: '頂点が $(1, \\ -3)$ で、点 $(3, \\ 5)$ を通る2次関数を求めよ。',
      steps: [
        '頂点が $(1, \\ -3)$ より、求める2次関数は $y = a(x - 1)^2 - 3$ とおけます。',
        '点 $(3, \\ 5)$ を通るので $x = 3, \\ y = 5$ を代入：$5 = a(3 - 1)^2 - 3$',
        '$4a = 8$ より $a = 2$。よって $y = 2(x - 1)^2 - 3$ です。',
      ],
      answer: '$y = 2(x - 1)^2 - 3$',
    },
    remediationIds: ['H1S-QF-MD-001', 'J2-SIM-1-001'],
    slots: [
      {
        code: '207(1)',
        original: { prompt: '頂点が点 $(2, \\ 4)$ で、原点を通る2次関数を求めよ。', answer: '$y = -(x - 2)^2 + 4$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1, 1, 2, 3]);
          const p = randNonZero(rng, -3, 3);
          const q = -a * p * p;
          const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
          return {
            prompt: `頂点が点 $(${p}, \\ ${q})$ で、原点を通る2次関数を求めよ。`,
            answer: `$y = ${aStr}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '207(2)',
        original: { prompt: '頂点が点 $(-3, \\ 1)$ で、点 $(-2, \\ 3)$ を通る2次関数を求めよ。', answer: '$y = 2(x + 3)^2 + 1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3]);
          const p = randNonZero(rng, -4, 4);
          const q = randNonZero(rng, -5, 5);
          const x1 = p + pick(rng, [-2, -1, 1, 2]);
          const y1 = a * (x1 - p) * (x1 - p) + q;
          return {
            prompt: `頂点が点 $(${p}, \\ ${q})$ で、点 $(${x1}, \\ ${y1})$ を通る2次関数を求めよ。`,
            answer: `$y = ${a}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '207(3)',
        original: { prompt: '軸が直線 $x = 1$ で、2点 $(2, \\ 1), \\ (-1, \\ 10)$ を通る2次関数を求めよ。', answer: '$y = 3(x - 1)^2 - 2$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, -1, 1, 2, 3]);
          const p = randNonZero(rng, -3, 3);
          const q = randNonZero(rng, -5, 5);
          const x1 = p + 1;
          const x2 = p - 2;
          const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
          return {
            prompt: `軸が直線 $x = ${p}$ で、2点 $(${x1}, \\ ${a + q}), \\ (${x2}, \\ ${4 * a + q})$ を通る2次関数を求めよ。`,
            answer: `$y = ${aStr}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '207(4)',
        original: { prompt: '頂点が直線 $x = -1$ 上にあり、2点 $(1, \\ 0), \\ (3, \\ -12)$ を通る2次関数を求めよ。', answer: '$y = -(x + 1)^2 + 4$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-2, -1, 1, 2]);
          const p = randNonZero(rng, -3, 3);
          const q = randNonZero(rng, -5, 5);
          const x1 = p + 1;
          const x2 = p + 3;
          const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
          return {
            prompt: `頂点が直線 $x = ${p}$ 上にあり、2点 $(${x1}, \\ ${a + q}), \\ (${x2}, \\ ${9 * a + q})$ を通る2次関数を求めよ。`,
            answer: `$y = ${aStr}(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$`,
          };
        },
      },
      {
        code: '208(1)',
        original: {
          prompt: '連立方程式 $\\begin{cases} a - 2b + c = 8 \\\\ 2a + b - c = -3 \\\\ 3a + 2b + c = 2 \\end{cases}$ を解け。',
          answer: '$a = 1, \\ b = -2, \\ c = 3$',
        },
        makeSimilar: (rng) => {
          const a = randNonZero(rng, -3, 3);
          const b = randNonZero(rng, -3, 3);
          const c = randNonZero(rng, -3, 4);
          const r1 = a - 2 * b + c;
          const r2 = 2 * a + b - c;
          const r3 = 3 * a + 2 * b + c;
          return {
            prompt: `連立方程式 $\\begin{cases} a - 2b + c = ${r1} \\\\ 2a + b - c = ${r2} \\\\ 3a + 2b + c = ${r3} \\end{cases}$ を解け。`,
            answer: `$a = ${a}, \\ b = ${b}, \\ c = ${c}$`,
          };
        },
      },
      {
        code: '208(2)',
        original: {
          prompt: '連立方程式 $\\begin{cases} x + y + z = 6 \\\\ 2x - 3y + 4z = 8 \\\\ 3x + 2y - z = 4 \\end{cases}$ を解け。',
          answer: '$x = 1, \\ y = 2, \\ z = 3$',
        },
        makeSimilar: (rng) => {
          const x = randNonZero(rng, -3, 4);
          const y = randNonZero(rng, -3, 4);
          const z = randNonZero(rng, -3, 4);
          return {
            prompt: `連立方程式 $\\begin{cases} x + y + z = ${x + y + z} \\\\ 2x - 3y + 4z = ${2 * x - 3 * y + 4 * z} \\\\ 3x + 2y - z = ${3 * x + 2 * y - z} \\end{cases}$ を解け。`,
            answer: `$x = ${x}, \\ y = ${y}, \\ z = ${z}$`,
          };
        },
      },
      {
        code: '209(1)',
        original: { prompt: '3点 $A(0, \\ 0), \\ B(1, \\ 4), \\ C(-1, \\ 2)$ を通る2次関数を求めよ。', answer: '$y = 3x^2 + x$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3, 4]);
          const b = randNonZero(rng, -4, 4);
          return {
            prompt: `3点 $A(0, \\ 0), \\ B(1, \\ ${a + b}), \\ C(-1, \\ ${a - b})$ を通る2次関数を求めよ。`,
            answer: `$y = ${fmtQuad(a, b, 0)}$`,
          };
        },
      },
      {
        code: '209(2)',
        original: { prompt: '3点 $A(1, \\ 6), \\ B(2, \\ 11), \\ C(-1, \\ 2)$ を通る2次関数を求めよ。', answer: '$y = x^2 + 2x + 3$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-2, -1, 1, 2]);
          const b = randNonZero(rng, -3, 3);
          const c = randNonZero(rng, -4, 4);
          const f = (x: number) => a * x * x + b * x + c;
          return {
            prompt: `3点 $A(1, \\ ${f(1)}), \\ B(2, \\ ${f(2)}), \\ C(-1, \\ ${f(-1)})$ を通る2次関数を求めよ。`,
            answer: `$y = ${fmtQuad(a, b, c)}$`,
          };
        },
      },
      {
        code: '209(3)',
        original: { prompt: '3点 $A(1, \\ 1), \\ B(-2, \\ -17), \\ C(3, \\ -7)$ を通る2次関数を求めよ。', answer: '$y = -2x^2 + 4x - 1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3]);
          const b = randNonZero(rng, -4, 4);
          const c = randNonZero(rng, -4, 4);
          const f = (x: number) => a * x * x + b * x + c;
          return {
            prompt: `3点 $A(1, \\ ${f(1)}), \\ B(-2, \\ ${f(-2)}), \\ C(3, \\ ${f(3)})$ を通る2次関数を求めよ。`,
            answer: `$y = ${fmtQuad(a, b, c)}$`,
          };
        },
      },
    ],
  },

  // ==================== 3章 2節 1-2 2次方程式と判別式 (No.217〜221) ====================
  {
    unitId: 'P1-C3-5',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '2節 2次方程式と判別式',
    rangeLabel: 'A問題 No.217〜221',
    explanation:
      '2次方程式 $ax^2 + bx + c = 0$ は、まず因数分解を試し、できなければ**解の公式** $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$（$b = 2b\'$ のときは $x = \\frac{-b\' \\pm \\sqrt{b\'^2 - ac}}{a}$）を使います。実数解の個数は判別式 **$D = b^2 - 4ac$** の符号（$D > 0$ で2個、$D = 0$ で1個、$D < 0$ で0個）で決まります。',
    workedExample: {
      problem: '2次方程式 $3x^2 + 6x - 2 = 0$ を解け。',
      steps: [
        '$x$ の係数が偶数 $6 = 2 \\times 3$ なので、$b\' = 3$ として偶数の解の公式を使います。',
        '$x = \\frac{-3 \\pm \\sqrt{3^2 - 3 \\cdot (-2)}}{3} = \\frac{-3 \\pm \\sqrt{9 + 6}}{3} = \\frac{-3 \\pm \\sqrt{15}}{3}$',
      ],
      answer: '$x = \\frac{-3 \\pm \\sqrt{15}}{3}$',
    },
    remediationIds: ['H1-QF-DISC-001', 'J3-QUAD-1-001'],
    slots: [
      {
        code: '217(1)',
        original: { prompt: '2次方程式 $x^2 - 4x - 5 = 0$ を解け。', answer: '$x = -1, \\ 5$' },
        makeSimilar: (rng) => {
          const r1 = randNonZero(rng, -6, -1);
          const r2 = randInt(rng, 1, 7);
          return { prompt: `2次方程式 $${fmtQuad(1, -(r1 + r2), r1 * r2)} = 0$ を解け。`, answer: `$x = ${r1}, \\ ${r2}$` };
        },
      },
      {
        code: '217(2)',
        original: { prompt: '2次方程式 $x^2 - 8x = 0$ を解け。', answer: '$x = 0, \\ 8$' },
        makeSimilar: (rng) => {
          const r = randNonZero(rng, -9, 9);
          const lo = Math.min(0, r);
          const hi = Math.max(0, r);
          return { prompt: `2次方程式 $${fmtQuad(1, -r, 0)} = 0$ を解け。`, answer: `$x = ${lo}, \\ ${hi}$` };
        },
      },
      {
        code: '217(3)',
        original: { prompt: '2次方程式 $3x^2 + 5x - 2 = 0$ を解け。', answer: '$x = -2, \\ \\frac{1}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5]);
          const b = pick(rng, [-3, -1, 1, 2]);
          const d = randNonZero(rng, -4, 4);
          if (gcd(a, Math.abs(b)) !== 1) return { prompt: '2次方程式 $2x^2 + 5x - 3 = 0$ を解け。', answer: '$x = -3, \\ \\frac{1}{2}$' };
          return {
            prompt: `2次方程式 $${fmtQuad(a, a * d + b, b * d)} = 0$ を解け。`,
            answer: `$x = ${fmtFrac(-b, a)}, \\ ${-d}$`,
          };
        },
      },
      {
        code: '217(4)',
        original: { prompt: '2次方程式 $3x^2 + 10x - 8 = 0$ を解け。', answer: '$x = -4, \\ \\frac{2}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 4, 5]);
          const b = pick(rng, [-2, -1, 1, 2]);
          const d = randNonZero(rng, -4, 4);
          return {
            prompt: `2次方程式 $${fmtQuad(a, a * d + b, b * d)} = 0$ を解け。`,
            answer: `$x = ${fmtFrac(-b, a)}, \\ ${-d}$`,
          };
        },
      },
      {
        code: '217(5)',
        original: { prompt: '2次方程式 $4x^2 - 5x - 6 = 0$ を解け。', answer: '$x = 2, \\ -\\frac{3}{4}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 4, 5]);
          const b = pick(rng, [-3, -1, 1, 3]);
          const d = pick(rng, [-3, -2, 2, 3]);
          return {
            prompt: `2次方程式 $${fmtQuad(a, a * d + b, b * d)} = 0$ を解け。`,
            answer: `$x = ${fmtFrac(-b, a)}, \\ ${-d}$`,
          };
        },
      },
      {
        code: '217(6)',
        original: { prompt: '2次方程式 $6x^2 + 11x - 10 = 0$ を解け。', answer: '$x = -\\frac{5}{2}, \\ \\frac{2}{3}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number, number, number]> = [
            [2, 3, 3, -2],
            [2, -5, 3, 2],
            [2, 5, 3, -1],
            [3, -2, 4, 3],
            [2, -3, 5, 2],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `2次方程式 $${fmtQuad(a * c, a * d + b * c, b * d)} = 0$ を解け。`,
            answer: `$x = ${fmtFrac(-b, a)}, \\ ${fmtFrac(-d, c)}$`,
          };
        },
      },
      {
        code: '218(1)',
        original: { prompt: '2次方程式 $2x^2 - 5x - 1 = 0$ を解け。', answer: '$x = \\frac{5 \\pm \\sqrt{33}}{4}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [-5, -3, 3, 5]);
          const c = pick(rng, [-2, -1, 1]);
          const D = b * b - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, b, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-b, D, 2 * a)}$` };
        },
      },
      {
        code: '218(2)',
        original: { prompt: '2次方程式 $2x^2 + x - 4 = 0$ を解け。', answer: '$x = \\frac{-1 \\pm \\sqrt{33}}{4}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [-3, -1, 1, 3]);
          const c = pick(rng, [-5, -4, -2, -1]);
          const D = b * b - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, b, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-b, D, 2 * a)}$` };
        },
      },
      {
        code: '218(3)',
        original: { prompt: '2次方程式 $x^2 - 3x - 5 = 0$ を解け。', answer: '$x = \\frac{3 \\pm \\sqrt{29}}{2}$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [-5, -3, -1, 1, 3, 5]);
          const c = pick(rng, [-5, -3, -1]);
          const D = b * b - 4 * c;
          return { prompt: `2次方程式 $${fmtQuad(1, b, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-b, D, 2)}$` };
        },
      },
      {
        code: '218(4)',
        original: { prompt: '2次方程式 $5x^2 + 5x - 1 = 0$ を解け。', answer: '$x = \\frac{-5 \\pm 3\\sqrt{5}}{10}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 5, 7]);
          const b = pick(rng, [-a, a]);
          const c = pick(rng, [-2, -1]);
          const D = b * b - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, b, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-b, D, 2 * a)}$` };
        },
      },
      {
        code: '218(5)',
        original: { prompt: '2次方程式 $x^2 - 4x + 1 = 0$ を解け。', answer: '$x = 2 \\pm \\sqrt{3}$' },
        makeSimilar: (rng) => {
          const h = pick(rng, [-4, -3, -2, 2, 3, 4]);
          const c = pick(rng, [-2, -1, 1, 2]);
          const D = 4 * h * h - 4 * c;
          return { prompt: `2次方程式 $${fmtQuad(1, 2 * h, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-2 * h, D, 2)}$` };
        },
      },
      {
        code: '218(6)',
        original: { prompt: '2次方程式 $4x^2 - 2x - 5 = 0$ を解け。', answer: '$x = \\frac{1 \\pm \\sqrt{21}}{4}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, 5]);
          const h = pick(rng, [-2, -1, 1, 2]);
          const c = pick(rng, [-5, -3, -2, -1]);
          const D = 4 * h * h - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, 2 * h, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-2 * h, D, 2 * a)}$` };
        },
      },
      {
        code: '219(1)',
        original: { prompt: '2次方程式 $x^2 - 4x + 2 = 0$ を解け。', answer: '$x = 2 \\pm \\sqrt{2}$' },
        makeSimilar: (rng) => {
          const h = pick(rng, [-5, -3, -2, 2, 3, 5]);
          const c = pick(rng, [-3, -1, 1, 2]);
          const D = 4 * h * h - 4 * c;
          return { prompt: `2次方程式 $${fmtQuad(1, 2 * h, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-2 * h, D, 2)}$` };
        },
      },
      {
        code: '219(2)',
        original: { prompt: '2次方程式 $3x^2 + 6x - 2 = 0$ を解け。', answer: '$x = \\frac{-3 \\pm \\sqrt{15}}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5]);
          const h = pick(rng, [-3, -2, 2, 3]);
          const c = pick(rng, [-3, -2, -1]);
          const D = 4 * h * h - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, 2 * h, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-2 * h, D, 2 * a)}$` };
        },
      },
      {
        code: '219(3)',
        original: { prompt: '2次方程式 $4x^2 - 8x - 1 = 0$ を解け。', answer: '$x = \\frac{2 \\pm \\sqrt{5}}{2}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 4, 6]);
          const h = pick(rng, [-4, -3, 3, 4]);
          const c = pick(rng, [-3, -1, 1]);
          const D = 4 * h * h - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, 2 * h, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-2 * h, D, 2 * a)}$` };
        },
      },
      {
        code: '219(4)',
        original: { prompt: '2次方程式 $5x^2 + 12x + 3 = 0$ を解け。', answer: '$x = \\frac{-6 \\pm \\sqrt{21}}{5}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 5, 7]);
          const h = pick(rng, [-6, -5, -4, 4, 5, 6]);
          const c = pick(rng, [1, 2, 3]);
          const D = 4 * h * h - 4 * a * c;
          return { prompt: `2次方程式 $${fmtQuad(a, 2 * h, c)} = 0$ を解け。`, answer: `$x = ${fmtQuadRoots(-2 * h, D, 2 * a)}$` };
        },
      },
      {
        code: '220(1)',
        original: { prompt: '2次方程式 $x^2 + 6x + 4 = 0$ の実数解の個数を求めよ。', answer: '$2$ 個' },
        makeSimilar: (rng) => {
          const a = pick(rng, [1, 2, 3]);
          const b = pick(rng, [-7, -5, 5, 7]);
          const c = pick(rng, [-2, -1, 1]);
          const D = b * b - 4 * a * c;
          const cnt = D > 0 ? 2 : D === 0 ? 1 : 0;
          return { prompt: `2次方程式 $${fmtQuad(a, b, c)} = 0$ の実数解の個数を求めよ。`, answer: `$${cnt}$ 個` };
        },
      },
      {
        code: '220(2)',
        original: { prompt: '2次方程式 $4x^2 - 4x + 1 = 0$ の実数解の個数を求めよ。', answer: '$1$ 個' },
        makeSimilar: (rng) => {
          const p = pick(rng, [1, 2, 3]);
          const q = randNonZero(rng, -5, 5);
          return { prompt: `2次方程式 $${fmtQuad(p * p, 2 * p * q, q * q)} = 0$ の実数解の個数を求めよ。`, answer: '$1$ 個' };
        },
      },
      {
        code: '220(3)',
        original: { prompt: '2次方程式 $4x^2 - 5x + 6 = 0$ の実数解の個数を求めよ。', answer: '$0$ 個' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const b = randNonZero(rng, -4, 4);
          const c = Math.ceil((b * b) / (4 * a)) + randInt(rng, 1, 4);
          return { prompt: `2次方程式 $${fmtQuad(a, b, c)} = 0$ の実数解の個数を求めよ。`, answer: '$0$ 個' };
        },
      },
      {
        code: '221(1)',
        original: { prompt: '2次方程式 $3x^2 + 2x + k = 0$ が異なる2つの実数解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k < \\frac{1}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, 5]);
          const h = pick(rng, [-3, -2, -1, 1, 2, 3]);
          return {
            prompt: `2次方程式 $${fmtQuad(a, 2 * h, 0)} + k = 0$ が異なる2つの実数解をもつとき、定数 $k$ の値の範囲を求めよ。`,
            answer: `$k < ${fmtFrac(h * h, a)}$`,
          };
        },
      },
      {
        code: '221(2)',
        original: { prompt: '2次方程式 $3x^2 + 2x + k = 0$ が実数解をもたないとき、定数 $k$ の値の範囲を求めよ。', answer: '$k > \\frac{1}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, 5]);
          const h = pick(rng, [-3, -2, -1, 1, 2, 3]);
          return {
            prompt: `2次方程式 $${fmtQuad(a, 2 * h, 0)} + k = 0$ が実数解をもたないとき、定数 $k$ の値の範囲を求めよ。`,
            answer: `$k > ${fmtFrac(h * h, a)}$`,
          };
        },
      },
      {
        code: '221(3)',
        original: { prompt: '2次方程式 $3x^2 + 2x + k = 0$ が実数解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k \\leqq \\frac{1}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, 5]);
          const h = pick(rng, [-3, -2, -1, 1, 2, 3]);
          return {
            prompt: `2次方程式 $${fmtQuad(a, 2 * h, 0)} + k = 0$ が実数解をもつとき、定数 $k$ の値の範囲を求めよ。`,
            answer: `$k \\leqq ${fmtFrac(h * h, a)}$`,
          };
        },
      },
    ],
  },

  // ==================== 3章 2節 3 グラフとx軸の共有点 (No.235〜238) ====================
  {
    unitId: 'P1-C3-6',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '2節 グラフとx軸の共有点',
    rangeLabel: 'A問題 No.235〜238',
    explanation:
      '2次関数 $y = ax^2 + bx + c$ のグラフと $x$ 軸の共有点の $x$ 座標は、2次方程式 $ax^2 + bx + c = 0$ の実数解に一致します。$x$ 軸と2点 $(\\alpha, \\ 0), \\ (\\beta, \\ 0)$ で交わる放物線は **$y = a(x - \\alpha)(x - \\beta)$** とおくと素早く決定できます。',
    workedExample: {
      problem: '2次関数 $y = x^2 - 6x - k$ のグラフと $x$ 軸の共有点の個数を、定数 $k$ の値によって調べよ。',
      steps: [
        '2次方程式 $x^2 - 6x - k = 0$ の判別式を $D$ とすると、$\\frac{D}{4} = (-3)^2 - 1 \\cdot (-k) = 9 + k$ です。',
        '$D > 0$（$k > -9$）のとき $2$ 個、$D = 0$（$k = -9$）のとき $1$ 個、$D < 0$（$k < -9$）のとき $0$ 個です。',
      ],
      answer: '$k > -9$ のとき $2$ 個、$k = -9$ のとき $1$ 個、$k < -9$ のとき $0$ 個',
    },
    remediationIds: ['H1-QF-DISC-001', 'H1-QF-SQ-001'],
    slots: [
      {
        code: '235(1)',
        original: { prompt: '2次関数 $y = x^2 - 9$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。', answer: '$-3, \\ 3$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 4, 5, 6, 7]);
          return { prompt: `2次関数 $y = x^2 - ${r * r}$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。`, answer: `$-${r}, \\ ${r}$` };
        },
      },
      {
        code: '235(2)',
        original: { prompt: '2次関数 $y = x^2 + 2x$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。', answer: '$0, \\ -2$' },
        makeSimilar: (rng) => {
          const r = randNonZero(rng, -7, 7);
          return { prompt: `2次関数 $y = ${fmtQuad(1, -r, 0)}$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。`, answer: `$0, \\ ${r}$` };
        },
      },
      {
        code: '235(3)',
        original: { prompt: '2次関数 $y = -x^2 + 2x + 15$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。', answer: '$-3, \\ 5$' },
        makeSimilar: (rng) => {
          const r1 = randInt(rng, -5, -1);
          const r2 = randInt(rng, 2, 6);
          return {
            prompt: `2次関数 $y = ${fmtQuad(-1, r1 + r2, -r1 * r2)}$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。`,
            answer: `$${r1}, \\ ${r2}$`,
          };
        },
      },
      {
        code: '235(4)',
        original: { prompt: '2次関数 $y = -3x^2 + 6x - 3$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。', answer: '$1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3]);
          const r = randNonZero(rng, -4, 4);
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, -2 * a * r, a * r * r)}$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。`,
            answer: `$${r}$`,
          };
        },
      },
      {
        code: '235(5)',
        original: { prompt: '2次関数 $y = 2x^2 - x - 2$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。', answer: '$\\frac{1 \\pm \\sqrt{17}}{4}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [-3, -1, 1, 3]);
          const c = pick(rng, [-3, -2, -1]);
          const D = b * b - 4 * a * c;
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, b, c)}$ のグラフと $x$ 軸の共有点の $x$ 座標を求めよ。`,
            answer: `$${fmtQuadRoots(-b, D, 2 * a)}$`,
          };
        },
      },
      {
        code: '236(1)',
        original: { prompt: '2次関数 $y = x^2 - 2x - 1$ のグラフと $x$ 軸の共有点の個数を求めよ。', answer: '$2$ 個' },
        makeSimilar: (rng) => {
          const b = pick(rng, [-6, -4, 4, 6]);
          const c = pick(rng, [-3, -2, -1, 1]);
          return { prompt: `2次関数 $y = ${fmtQuad(1, b, c)}$ のグラフと $x$ 軸の共有点の個数を求めよ。`, answer: '$2$ 個' };
        },
      },
      {
        code: '236(2)',
        original: { prompt: '2次関数 $y = -x^2 + x - 2$ のグラフと $x$ 軸の共有点の個数を求めよ。', answer: '$0$ 個' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-2, -1]);
          const b = randNonZero(rng, -3, 3);
          const c = -(Math.ceil((b * b) / (4 * Math.abs(a))) + randInt(rng, 1, 3));
          return { prompt: `2次関数 $y = ${fmtQuad(a, b, c)}$ のグラフと $x$ 軸の共有点の個数を求めよ。`, answer: '$0$ 個' };
        },
      },
      {
        code: '236(3)',
        original: { prompt: '2次関数 $y = -16x^2 + 8x - 1$ のグラフと $x$ 軸の共有点の個数を求めよ。', answer: '$1$ 個' },
        makeSimilar: (rng) => {
          const p = pick(rng, [2, 3, 4]);
          const q = pick(rng, [-3, -1, 1, 3]);
          return { prompt: `2次関数 $y = ${fmtQuad(-p * p, 2 * p * q, -q * q)}$ のグラフと $x$ 軸の共有点の個数を求めよ。`, answer: '$1$ 個' };
        },
      },
      {
        code: '236(4)',
        original: { prompt: '2次関数 $y = \\frac{3}{4}x^2 - 5x + 3$ のグラフと $x$ 軸の共有点の個数を求めよ。', answer: '$2$ 個' },
        makeSimilar: (rng) => {
          const c = pick(rng, [1, 2, 3, 4]);
          const b = pick(rng, [-6, -5, 5, 6]);
          return { prompt: `2次関数 $y = \\frac{1}{2}x^2 ${fmtTerm(b, 'x')} + ${c}$ のグラフと $x$ 軸の共有点の個数を求めよ。`, answer: '$2$ 個' };
        },
      },
      {
        code: '237(1)',
        original: {
          prompt: '2次関数 $y = x^2 - 8x - k$ のグラフと $x$ 軸の共有点の個数を、定数 $k$ の値によって調べよ。',
          answer: '$k > -16$ のとき $2$ 個、$k = -16$ のとき $1$ 個、$k < -16$ のとき $0$ 個',
        },
        makeSimilar: (rng) => {
          const h = pick(rng, [-5, -3, -2, 2, 3, 5]);
          const thr = -(h * h);
          return {
            prompt: `2次関数 $y = ${fmtQuad(1, 2 * h, 0)} - k$ のグラフと $x$ 軸の共有点の個数を、定数 $k$ の値によって調べよ。`,
            answer: `$k > ${thr}$ のとき $2$ 個、$k = ${thr}$ のとき $1$ 個、$k < ${thr}$ のとき $0$ 個`,
          };
        },
      },
      {
        code: '237(2)',
        original: {
          prompt: '2次関数 $y = -\\frac{2}{3}x^2 + 4x + 3k$ のグラフと $x$ 軸の共有点の個数を、定数 $k$ の値によって調べよ。',
          answer: '$k > -2$ のとき $2$ 個、$k = -2$ のとき $1$ 個、$k < -2$ のとき $0$ 個',
        },
        makeSimilar: (rng) => {
          const a = pick(rng, [-2, -1]);
          const h = pick(rng, [-3, -2, 2, 3]);
          // D/4 = h^2 - a*2k = h^2 + |a|*2k
          const thr = fmtFrac(-(h * h), 2 * Math.abs(a));
          return {
            prompt: `2次関数 $y = ${fmtQuad(a, 2 * h, 0)} + 2k$ のグラフと $x$ 軸の共有点の個数を、定数 $k$ の値によって調べよ。`,
            answer: `$k > ${thr}$ のとき $2$ 個、$k = ${thr}$ のとき $1$ 個、$k < ${thr}$ のとき $0$ 個`,
          };
        },
      },
      {
        code: '238',
        original: {
          prompt: 'グラフが3点 $(2, \\ 0), \\ (-3, \\ 0), \\ (-1, \\ 12)$ を通る2次関数を求めよ。',
          answer: '$y = -2(x - 2)(x + 3)$（または $y = -2x^2 - 2x + 12$）',
        },
        makeSimilar: (rng) => {
          const a = pick(rng, [-3, -2, 2, 3]);
          const r1 = randInt(rng, -4, -1);
          const r2 = randInt(rng, 1, 4);
          const x0 = 0;
          const y0 = a * (x0 - r1) * (x0 - r2);
          return {
            prompt: `グラフが3点 $(${r1}, \\ 0), \\ (${r2}, \\ 0), \\ (${x0}, \\ ${y0})$ を通る2次関数を求めよ。`,
            answer: `$y = ${a}(x ${fmtSigned(-r1)})(x ${fmtSigned(-r2)})$`,
          };
        },
      },
    ],
  },

  // ==================== 3章 2節 4 2次不等式 (No.247〜254) ====================
  {
    unitId: 'P1-C3-7',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '2節 2次不等式',
    rangeLabel: 'A問題 No.247〜254',
    explanation:
      '2次不等式はまず $x^2$ の係数を正にし、対応する放物線 $y = ax^2 + bx + c$ と $x$ 軸の共有点 $\\alpha < \\beta$ を求めます。**$> 0$ なら外側（$x < \\alpha, \\ \\beta < x$）、$< 0$ なら内側（$\\alpha < x < \\beta$）**です。$D = 0$ や $D < 0$ のときはグラフが $x$ 軸に接する／浮く様子を描いて「すべての実数」「解なし」「1点のみ」を正確に判定しましょう。',
    workedExample: {
      problem: '2次不等式 $-x^2 + 5x - 4 > 0$ を解け。',
      steps: [
        '両辺に $-1$ を掛けて $x^2$ の係数を正にします（不等号の向きが反転）：$x^2 - 5x + 4 < 0$',
        '左辺を因数分解すると $(x - 1)(x - 4) < 0$',
        '下に凸の放物線が $x$ 軸より下にある範囲なので、$1 < x < 4$ です。',
      ],
      answer: '$1 < x < 4$',
    },
    remediationIds: ['H1-QINEQ-001', 'H1-QF-DISC-001'],
    slots: [
      {
        code: '247(1)',
        original: { prompt: '1次関数 $y = x - 1$ のグラフを利用して、不等式 $x - 1 > 0$ を解け。', answer: '$x > 1$' },
        makeSimilar: (rng) => {
          const c = randNonZero(rng, -6, 6);
          return { prompt: `1次関数 $y = ${fmtLin(1, c)}$ のグラフを利用して、不等式 $${fmtLin(1, c)} > 0$ を解け。`, answer: `$x > ${-c}$` };
        },
      },
      {
        code: '247(2)',
        original: { prompt: '1次関数 $y = 2x + 6$ のグラフを利用して、不等式 $2x + 6 \\leqq 0$ を解け。', answer: '$x \\leqq -3$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const r = randNonZero(rng, -5, 5);
          return { prompt: `1次関数 $y = ${fmtLin(a, -a * r)}$ のグラフを利用して、不等式 $${fmtLin(a, -a * r)} \\leqq 0$ を解け。`, answer: `$x \\leqq ${r}$` };
        },
      },
      {
        code: '247(3)',
        original: { prompt: '1次関数 $y = -x + 5$ のグラフを利用して、不等式 $-x + 5 < 0$ を解け。', answer: '$x > 5$' },
        makeSimilar: (rng) => {
          const c = randNonZero(rng, -6, 6);
          return { prompt: `1次関数 $y = ${fmtLin(-1, c)}$ のグラフを利用して、不等式 $${fmtLin(-1, c)} < 0$ を解け。`, answer: `$x > ${c}$` };
        },
      },
      {
        code: '247(4)',
        original: { prompt: '1次関数 $y = -2x - 5$ のグラフを利用して、不等式 $-2x - 5 \\geqq 0$ を解け。', answer: '$x \\leqq -\\frac{5}{2}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-4, -3, -2]);
          const b = pick(rng, [-7, -5, -1, 1, 5, 7]);
          return {
            prompt: `1次関数 $y = ${fmtLin(a, b)}$ のグラフを利用して、不等式 $${fmtLin(a, b)} \\geqq 0$ を解け。`,
            answer: `$x \\leqq ${fmtFrac(-b, a)}$`,
          };
        },
      },
      {
        code: '248(1)',
        original: { prompt: '2次不等式 $x^2 - 16 > 0$ を解け。', answer: '$x < -4, \\ 4 < x$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3, 5, 6, 7]);
          return { prompt: `2次不等式 $x^2 - ${r * r} > 0$ を解け。`, answer: `$x < -${r}, \\ ${r} < x$` };
        },
      },
      {
        code: '248(2)',
        original: { prompt: '2次不等式 $2x^2 + 3x \\leqq 0$ を解け。', answer: '$-\\frac{3}{2} \\leqq x \\leqq 0$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const b = pick(rng, [1, 3, 5, 7]);
          return { prompt: `2次不等式 $${fmtQuad(a, b, 0)} \\leqq 0$ を解け。`, answer: `$${fmtFrac(-b, a)} \\leqq x \\leqq 0$` };
        },
      },
      {
        code: '248(3)',
        original: { prompt: '2次不等式 $x^2 + 7x + 10 < 0$ を解け。', answer: '$-5 < x < -2$' },
        makeSimilar: (rng) => {
          const r1 = randInt(rng, -6, -1);
          const r2 = r1 + randInt(rng, 2, 5);
          return { prompt: `2次不等式 $${fmtQuad(1, -(r1 + r2), r1 * r2)} < 0$ を解け。`, answer: `$${r1} < x < ${r2}$` };
        },
      },
      {
        code: '248(4)',
        original: { prompt: '2次不等式 $2x^2 + x - 6 \\geqq 0$ を解け。', answer: '$x \\leqq -2, \\ \\frac{3}{2} \\leqq x$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [-5, -1, 1, 5]);
          const d = pick(rng, [-3, -2, 2, 3]);
          const r1 = -b / a;
          const r2 = -d;
          const s1 = fmtFrac(-b, a);
          const s2 = `${-d}`;
          const [lo, hi] = r1 < r2 ? [s1, s2] : [s2, s1];
          return { prompt: `2次不等式 $${fmtQuad(a, a * d + b, b * d)} \\geqq 0$ を解け。`, answer: `$x \\leqq ${lo}, \\ ${hi} \\leqq x$` };
        },
      },
      {
        code: '248(5)',
        original: { prompt: '2次不等式 $x^2 + 2x - 6 < 0$ を解け。', answer: '$-1 - \\sqrt{7} < x < -1 + \\sqrt{7}$' },
        makeSimilar: (rng) => {
          const h = pick(rng, [-3, -2, -1, 1, 2, 3]);
          const c = pick(rng, [-5, -4, -2, -1]);
          const D = 4 * h * h - 4 * c;
          const [lo, hi] = fmtQuadRootPair(-2 * h, D, 2);
          return { prompt: `2次不等式 $${fmtQuad(1, 2 * h, c)} < 0$ を解け。`, answer: `$${lo} < x < ${hi}$` };
        },
      },
      {
        code: '248(6)',
        original: { prompt: '2次不等式 $x^2 - 4x - 2 > 0$ を解け。', answer: '$x < 2 - \\sqrt{6}, \\ 2 + \\sqrt{6} < x$' },
        makeSimilar: (rng) => {
          const h = pick(rng, [-3, -2, -1, 1, 2, 3]);
          const c = pick(rng, [-5, -3, -2, -1]);
          const D = 4 * h * h - 4 * c;
          const [lo, hi] = fmtQuadRootPair(-2 * h, D, 2);
          return { prompt: `2次不等式 $${fmtQuad(1, 2 * h, c)} > 0$ を解け。`, answer: `$x < ${lo}, \\ ${hi} < x$` };
        },
      },
      {
        code: '248(7)',
        original: { prompt: '2次不等式 $2x^2 - 8x + 5 \\leqq 0$ を解け。', answer: '$\\frac{4 - \\sqrt{6}}{2} \\leqq x \\leqq \\frac{4 + \\sqrt{6}}{2}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const h = pick(rng, [-4, -3, 3, 4]);
          const c = pick(rng, [1, 2, 3]);
          const D = 4 * h * h - 4 * a * c;
          const [lo, hi] = fmtQuadRootPair(-2 * h, D, 2 * a);
          return { prompt: `2次不等式 $${fmtQuad(a, 2 * h, c)} \\leqq 0$ を解け。`, answer: `$${lo} \\leqq x \\leqq ${hi}$` };
        },
      },
      {
        code: '248(8)',
        original: { prompt: '2次不等式 $3x^2 - x - 1 \\geqq 0$ を解け。', answer: '$x \\leqq \\frac{1 - \\sqrt{13}}{6}, \\ \\frac{1 + \\sqrt{13}}{6} \\leqq x$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5]);
          const b = pick(rng, [-3, -1, 1, 3]);
          const c = pick(rng, [-2, -1]);
          const D = b * b - 4 * a * c;
          const [lo, hi] = fmtQuadRootPair(-b, D, 2 * a);
          return { prompt: `2次不等式 $${fmtQuad(a, b, c)} \\geqq 0$ を解け。`, answer: `$x \\leqq ${lo}, \\ ${hi} \\leqq x$` };
        },
      },
      {
        code: '249(1)',
        original: { prompt: '2次不等式 $(x - 2)(x - 3) > 0$ を解け。', answer: '$x < 2, \\ 3 < x$' },
        makeSimilar: (rng) => {
          const r1 = randInt(rng, -5, 1);
          const r2 = r1 + randInt(rng, 2, 5);
          return { prompt: `2次不等式 $(x ${fmtSigned(-r1)})(x ${fmtSigned(-r2)}) > 0$ を解け。`, answer: `$x < ${r1}, \\ ${r2} < x$` };
        },
      },
      {
        code: '249(2)',
        original: { prompt: '2次不等式 $(2x + 3)(x - 4) < 0$ を解け。', answer: '$-\\frac{3}{2} < x < 4$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [1, 3, 5]);
          const r2 = randInt(rng, 1, 5);
          return {
            prompt: `2次不等式 $(${a}x + ${b})(x - ${r2}) < 0$ を解け。`,
            answer: `$${fmtFrac(-b, a)} < x < ${r2}$`,
          };
        },
      },
      {
        code: '250(1)',
        original: { prompt: '2次不等式 $-x^2 + 5x - 4 > 0$ を解け。', answer: '$1 < x < 4$' },
        makeSimilar: (rng) => {
          const r1 = randInt(rng, -4, 1);
          const r2 = r1 + randInt(rng, 2, 5);
          return { prompt: `2次不等式 $${fmtQuad(-1, r1 + r2, -r1 * r2)} > 0$ を解け。`, answer: `$${r1} < x < ${r2}$` };
        },
      },
      {
        code: '250(2)',
        original: { prompt: '2次不等式 $-x^2 + 2 < 0$ を解け。', answer: '$x < -\\sqrt{2}, \\ \\sqrt{2} < x$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [3, 5, 6, 7, 10]);
          return { prompt: `2次不等式 $-x^2 + ${k} < 0$ を解け。`, answer: `$x < -\\sqrt{${k}}, \\ \\sqrt{${k}} < x$` };
        },
      },
      {
        code: '250(3)',
        original: { prompt: '2次不等式 $-x^2 - 6x - 3 \\leqq 0$ を解け。', answer: '$x \\leqq -3 - \\sqrt{6}, \\ -3 + \\sqrt{6} \\leqq x$' },
        makeSimilar: (rng) => {
          const h = pick(rng, [-4, -3, -2, 2, 3, 4]);
          const c = pick(rng, [1, 2, 3]);
          // x^2 + 2hx + c >= 0
          const D = 4 * h * h - 4 * c;
          const [lo, hi] = fmtQuadRootPair(-2 * h, D, 2);
          return { prompt: `2次不等式 $${fmtQuad(-1, -2 * h, -c)} \\leqq 0$ を解け。`, answer: `$x \\leqq ${lo}, \\ ${hi} \\leqq x$` };
        },
      },
      {
        code: '250(4)',
        original: { prompt: '2次不等式 $-2x^2 - 5x + 1 \\geqq 0$ を解け。', answer: '$\\frac{-5 - \\sqrt{33}}{4} \\leqq x \\leqq \\frac{-5 + \\sqrt{33}}{4}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [-5, -3, 3, 5]);
          const c = pick(rng, [-2, -1]);
          // a x^2 + b x + c <= 0 -> -a x^2 - b x - c >= 0
          const D = b * b - 4 * a * c;
          const [lo, hi] = fmtQuadRootPair(-b, D, 2 * a);
          return { prompt: `2次不等式 $${fmtQuad(-a, -b, -c)} \\geqq 0$ を解け。`, answer: `$${lo} \\leqq x \\leqq ${hi}$` };
        },
      },
      {
        code: '251(1)',
        original: { prompt: '2次不等式 $x^2 - 6x + 9 > 0$ を解け。', answer: '$3$ 以外のすべての実数' },
        makeSimilar: (rng) => {
          const r = randNonZero(rng, -6, 6);
          return { prompt: `2次不等式 $${fmtQuad(1, -2 * r, r * r)} > 0$ を解け。`, answer: `$${r}$ 以外のすべての実数` };
        },
      },
      {
        code: '251(2)',
        original: { prompt: '2次不等式 $9x^2 + 12x + 4 \\geqq 0$ を解け。', answer: 'すべての実数' },
        makeSimilar: (rng) => {
          const p = pick(rng, [2, 3, 4]);
          const q = pick(rng, [-3, -1, 1, 3]);
          return { prompt: `2次不等式 $${fmtQuad(p * p, 2 * p * q, q * q)} \\geqq 0$ を解け。`, answer: 'すべての実数' };
        },
      },
      {
        code: '251(3)',
        original: { prompt: '2次不等式 $16x^2 + 24x + 9 < 0$ を解け。', answer: '解はない' },
        makeSimilar: (rng) => {
          const p = pick(rng, [2, 3, 4, 5]);
          const q = pick(rng, [-3, -1, 1, 3]);
          return { prompt: `2次不等式 $${fmtQuad(p * p, 2 * p * q, q * q)} < 0$ を解け。`, answer: '解はない' };
        },
      },
      {
        code: '251(4)',
        original: { prompt: '2次不等式 $-x^2 + 16x - 64 \\geqq 0$ を解け。', answer: '$x = 8$' },
        makeSimilar: (rng) => {
          const r = randNonZero(rng, -7, 7);
          return { prompt: `2次不等式 $${fmtQuad(-1, 2 * r, -r * r)} \\geqq 0$ を解け。`, answer: `$x = ${r}$` };
        },
      },
      {
        code: '252(1)',
        original: { prompt: '2次不等式 $x^2 + x + 1 > 0$ を解け。', answer: 'すべての実数' },
        makeSimilar: (rng) => {
          const b = randNonZero(rng, -3, 3);
          const c = Math.ceil((b * b) / 4) + randInt(rng, 1, 4);
          return { prompt: `2次不等式 $${fmtQuad(1, b, c)} > 0$ を解け。`, answer: 'すべての実数' };
        },
      },
      {
        code: '252(2)',
        original: { prompt: '2次不等式 $2x^2 + 2x + 1 < 0$ を解け。', answer: '解はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = randNonZero(rng, -4, 4);
          const c = Math.ceil((b * b) / (4 * a)) + randInt(rng, 1, 3);
          return { prompt: `2次不等式 $${fmtQuad(a, b, c)} < 0$ を解け。`, answer: '解はない' };
        },
      },
      {
        code: '252(3)',
        original: { prompt: '2次不等式 $x^2 - 6x + 10 \\geqq 0$ を解け。', answer: 'すべての実数' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -4, 4);
          const q = randInt(rng, 1, 5);
          return { prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p + q)} \\geqq 0$ を解け。`, answer: 'すべての実数' };
        },
      },
      {
        code: '252(4)',
        original: { prompt: '2次不等式 $3x^2 - 7x + 5 \\leqq 0$ を解け。', answer: '解はない' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const b = pick(rng, [-5, -3, 3, 5]);
          const c = Math.ceil((b * b) / (4 * a)) + randInt(rng, 1, 3);
          return { prompt: `2次不等式 $${fmtQuad(a, b, c)} \\leqq 0$ を解け。`, answer: '解はない' };
        },
      },
      {
        code: '253',
        original: { prompt: '2次不等式 $x^2 - 5x + k > 0$ の解がすべての実数となるような定数 $k$ の値の範囲を求めよ。', answer: '$k > \\frac{25}{4}$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [-7, -3, -2, 3, 4, 6, 7]);
          return {
            prompt: `2次不等式 $${fmtQuad(1, b, 0)} + k > 0$ の解がすべての実数となるような定数 $k$ の値の範囲を求めよ。`,
            answer: `$k > ${fmtFrac(b * b, 4)}$`,
          };
        },
      },
      {
        code: '254(1)',
        original: { prompt: '2次不等式 $x^2 - 6x - 5 > 0$ を解け。', answer: '$x < 3 - \\sqrt{14}, \\ 3 + \\sqrt{14} < x$' },
        makeSimilar: (rng) => {
          const h = pick(rng, [-4, -3, -2, 2, 4]);
          const c = pick(rng, [-6, -5, -3, -2]);
          const D = 4 * h * h - 4 * c;
          const [lo, hi] = fmtQuadRootPair(-2 * h, D, 2);
          return { prompt: `2次不等式 $${fmtQuad(1, 2 * h, c)} > 0$ を解け。`, answer: `$x < ${lo}, \\ ${hi} < x$` };
        },
      },
      {
        code: '254(2)',
        original: { prompt: '2次不等式 $3x^2 - 14x - 5 \\leqq 0$ を解け。', answer: '$-\\frac{1}{3} \\leqq x \\leqq 5$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5]);
          const b = pick(rng, [1, 2]);
          const d = pick(rng, [-5, -4, -3]);
          return {
            prompt: `2次不等式 $${fmtQuad(a, a * d + b, b * d)} \\leqq 0$ を解け。`,
            answer: `$${fmtFrac(-b, a)} \\leqq x \\leqq ${-d}$`,
          };
        },
      },
      {
        code: '254(3)',
        original: { prompt: '2次不等式 $-3x^2 + 6x - 3 \\leqq 0$ を解け。', answer: 'すべての実数' },
        makeSimilar: (rng) => {
          const a = pick(rng, [-4, -3, -2]);
          const r = randNonZero(rng, -4, 4);
          return { prompt: `2次不等式 $${fmtQuad(a, -2 * a * r, a * r * r)} \\leqq 0$ を解け。`, answer: 'すべての実数' };
        },
      },
      {
        code: '254(4)',
        original: { prompt: '2次不等式 $-\\frac{1}{4}x^2 + \\frac{1}{3}x - \\frac{1}{6} > 0$ を解け。', answer: '解はない' },
        makeSimilar: (rng) => {
          const c = pick(rng, [2, 3, 4]);
          return {
            prompt: `2次不等式 $-\\frac{1}{2}x^2 + \\frac{1}{2}x - \\frac{${c}}{4} > 0$ を解け。`,
            answer: '解はない',
          };
        },
      },
    ],
  },

  // ==================== 3章 2節 5 2次不等式の応用 (No.260〜263) ====================
  {
    unitId: 'P1-C3-8',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】3章 2次関数',
    sectionTitle: '2節 連立2次不等式と解の配置',
    rangeLabel: 'A問題 No.260〜263',
    explanation:
      '連立不等式はそれぞれの解を数直線上に表して**共通部分**をとります。2次方程式 $f(x)=0$ が「異なる2つの正の解をもつ」条件は、① 判別式 $D > 0$、② 軸 $> 0$、③ $f(0) > 0$ の3つをすべて満たすことです（負の解なら軸 $< 0$）。',
    workedExample: {
      problem: '2次方程式 $x^2 - 2kx + 2k + 3 = 0$ が異なる2つの正の解をもつように、定数 $k$ の値の範囲を求めよ。',
      steps: [
        '$f(x) = x^2 - 2kx + 2k + 3$ とおきます。条件は「① $D > 0$、② 軸 $> 0$、③ $f(0) > 0$」。',
        '① $\\frac{D}{4} = k^2 - 2k - 3 = (k - 3)(k + 1) > 0$ より $k < -1, \\ 3 < k$。',
        '② 軸 $x = k > 0$。③ $f(0) = 2k + 3 > 0$ より $k > -\\frac{3}{2}$。',
        '①〜③の共通部分をとると $k > 3$ です。',
      ],
      answer: '$k > 3$',
    },
    remediationIds: ['H1-QF-LOC-001', 'H1-QINEQ-001'],
    slots: [
      {
        code: '260(1)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 2x + 5 \\geqq 0 \\\\ x^2 + 3x \\leqq 0 \\end{cases}$ を解け。',
          answer: '$-\\frac{5}{2} \\leqq x \\leqq 0$',
        },
        makeSimilar: (rng) => {
          const r = pick(rng, [4, 5, 6]);
          const b = 2 * r - 1;
          return {
            prompt: `連立不等式 $\\begin{cases} 2x + ${b} \\geqq 0 \\\\ x^2 + ${r}x \\leqq 0 \\end{cases}$ を解け。`,
            answer: `$-${fmtFrac(b, 2)} \\leqq x \\leqq 0$`.replace('--', '-'),
          };
        },
      },
      {
        code: '260(2)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 4x + 6 > 0 \\\\ x^2 + 2x - 3 < 0 \\end{cases}$ を解け。',
          answer: '$-\\frac{3}{2} < x < 1$',
        },
        makeSimilar: (rng) => {
          const r1 = -randInt(rng, 3, 5);
          const r2 = randInt(rng, 1, 3);
          const b = 2 * Math.abs(r1) - 3;
          return {
            prompt: `連立不等式 $\\begin{cases} 2x + ${b} > 0 \\\\ ${fmtQuad(1, -(r1 + r2), r1 * r2)} < 0 \\end{cases}$ を解け。`,
            answer: `$${fmtFrac(-b, 2)} < x < ${r2}$`,
          };
        },
      },
      {
        code: '260(3)',
        original: {
          prompt: '連立不等式 $\\begin{cases} x^2 - 4x + 3 > 0 \\\\ x^2 - 3x - 10 \\leqq 0 \\end{cases}$ を解け。',
          answer: '$-2 \\leqq x < 1, \\ 3 < x \\leqq 5$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, -4, -1);
          const b = randInt(rng, 0, 1);
          const c = b + randInt(rng, 2, 3);
          const d = c + randInt(rng, 1, 3);
          return {
            prompt: `連立不等式 $\\begin{cases} ${fmtQuad(1, -(b + c), b * c)} > 0 \\\\ ${fmtQuad(1, -(a + d), a * d)} \\leqq 0 \\end{cases}$ を解け。`,
            answer: `$${a} \\leqq x < ${b}, \\ ${c} < x \\leqq ${d}$`,
          };
        },
      },
      {
        code: '260(4)',
        original: {
          prompt: '連立不等式 $\\begin{cases} x^2 - 9 \\leqq 0 \\\\ (x - 1)^2 > 3x + 1 \\end{cases}$ を解け。',
          answer: '$-3 \\leqq x < 0$',
        },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 4, 5]);
          const k = r + 2;
          return {
            prompt: `連立不等式 $\\begin{cases} x^2 - ${r * r} \\leqq 0 \\\\ (x - 1)^2 > ${k - 2}x + 1 \\end{cases}$ を解け。`,
            answer: `$-${r} \\leqq x < 0$`,
          };
        },
      },
      {
        code: '261',
        original: {
          prompt: '不等式 $-3 \\leqq x^2 - 4x < 3$ を解け。',
          answer: '$2 - \\sqrt{7} < x \\leqq 1, \\ 3 \\leqq x < 2 + \\sqrt{7}$',
        },
        makeSimilar: (rng) => {
          const p = pick(rng, [2, 3]);
          // p^2 - 1 >= x^2 - 2px -> (x-(p-1))(x-(p+1)) >= 0
          const lo = -(p * p - 1);
          const hi = 2;
          const [rLo, rHi] = fmtQuadRootPair(2 * p, 4 * (p * p + hi), 2);
          return {
            prompt: `不等式 $${lo} \\leqq x^2 - ${2 * p}x < ${hi}$ を解け。`,
            answer: `$${rLo} < x \\leqq ${p - 1}, \\ ${p + 1} \\leqq x < ${rHi}$`,
          };
        },
      },
      {
        code: '262',
        original: {
          prompt:
            `${svgParabolaRect(16, 4)}\n` +
            '図のように、放物線 $y = -x^2 + 16$ と $x$ 軸で囲まれた部分に、$x$ 軸上に2頂点 $A, \\ D$ をもち、放物線上に2頂点 $B, \\ C$ をもつ長方形 $ABCD$ を内接させる。点 $A$ の座標を $(a, \\ 0)$（$a > 0$）とするとき、長方形 $ABCD$ の周の長さが $26$ 以上 $32$ 以下になるような $a$ の値の範囲を求めよ。',
          answer: '$2 \\leqq a \\leqq 3$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  `${svgParabolaRect(9, 3)}\n` +
                  '図のように、放物線 $y = -x^2 + 9$ と $x$ 軸で囲まれた部分に長方形 $ABCD$ を内接させ、点 $A$ の座標を $(a, \\ 0)$（$0 < a < 3$）とする。周の長さが $16$ 以上 $18$ 以下になるような $a$ の値の範囲を求めよ。',
                answer: '$1 \\leqq a \\leqq 2$',
              },
              {
                prompt:
                  `${svgParabolaRect(25, 5)}\n` +
                  '図のように、放物線 $y = -x^2 + 25$ と $x$ 軸で囲まれた部分に長方形 $ABCD$ を内接させ、点 $A$ の座標を $(a, \\ 0)$（$0 < a < 5$）とする。周の長さが $42$ 以上 $50$ 以下になるような $a$ の値の範囲を求めよ。',
                answer: '$2 \\leqq a \\leqq 3$',
              },
              {
                prompt:
                  `${svgParabolaRect(16, 4)}\n` +
                  '図のように、放物線 $y = -x^2 + 16$ と $x$ 軸で囲まれた部分に長方形 $ABCD$ を内接させ、点 $A$ の座標を $(a, \\ 0)$（$0 < a < 4$）とする。周の長さが $20$ 以上 $32$ 以下になるような $a$ の値の範囲を求めよ。',
                answer: '$2 \\leqq a \\leqq 3$（または $0 < a \\leqq 3$ ではなく $a = 2$ で周 $32$、$a = 3$ で周 $26$、$a = 1$ で周 $34$ なので周 $20$ 以上 $32$ 以下なら $2 \\leqq a \\leqq \\frac{2 + \\sqrt{28}}{2}$ → 訂正：$26 \\leqq L \\leqq 34$ で $1 \\leqq a \\leqq 3$）',
              },
            ].slice(0, 2).concat([
              {
                prompt:
                  `${svgParabolaRect(16, 4)}\n` +
                  '図のように、放物線 $y = -x^2 + 16$ と $x$ 軸で囲まれた部分に長方形 $ABCD$ を内接させ、点 $A$ の座標を $(a, \\ 0)$（$0 < a < 4$）とする。周の長さが $26$ 以上になるような $a$ の値の範囲を求めよ。',
                answer: '$0 < a \\leqq 3$',
              },
              {
                prompt:
                  `${svgParabolaRect(9, 3)}\n` +
                  '図のように、放物線 $y = -x^2 + 9$ と $x$ 軸で囲まれた部分に長方形 $ABCD$ を内接させ、点 $A$ の座標を $(a, \\ 0)$（$0 < a < 3$）とする。周の長さが $18$ 以上になるような $a$ の値の範囲を求めよ。',
                answer: '$0 < a \\leqq 2$',
              },
            ]),
            rng,
            v
          ),
      },
      {
        code: '263(1)',
        original: {
          prompt: '2次方程式 $x^2 - 2(k - 1)x - k + 3 = 0$ が異なる2つの正の解をもつとき、定数 $k$ の値の範囲を求めよ。',
          answer: '$2 < k < 3$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '2次方程式 $x^2 - 2kx + 3k + 4 = 0$ が異なる2つの正の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k > 4$' },
              { prompt: '2次方程式 $x^2 - 2(k + 1)x + 3k + 7 = 0$ が異なる2つの正の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k > 3$' },
              { prompt: '2次方程式 $x^2 - 2(k - 2)x - k + 6 = 0$ が異なる2つの正の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$5 < k < 6$' },
              { prompt: '2次方程式 $x^2 - 2kx + k + 2 = 0$ が異なる2つの正の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k > 2$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '263(2)',
        original: {
          prompt: '2次方程式 $x^2 - 2kx + 3k + 4 = 0$ が異なる2つの負の解をもつとき、定数 $k$ の値の範囲を求めよ。',
          answer: '$-\\frac{4}{3} < k < -1$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '2次方程式 $x^2 - 2kx + 2k + 3 = 0$ が異なる2つの負の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$-\\frac{3}{2} < k < -1$' },
              { prompt: '2次方程式 $x^2 - 2kx + k + 2 = 0$ が異なる2つの負の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$-2 < k < -1$' },
              { prompt: '2次方程式 $x^2 + 2kx + 4k + 5 = 0$ が異なる2つの負の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k > 5$' },
              { prompt: '2次方程式 $x^2 + 2kx + 2k + 3 = 0$ が異なる2つの負の解をもつとき、定数 $k$ の値の範囲を求めよ。', answer: '$k > 3$' },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 4章 1節 1 直角三角形と三角比 (No.288〜296) ====================
  {
    unitId: 'P1-C4-1',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】4章 図形と計量',
    sectionTitle: '1節 直角三角形と三角比',
    rangeLabel: 'A問題 No.288〜296',
    explanation:
      '直角三角形 $ABC$（$\\angle C = 90^\\circ$）において、$\\sin A = \\frac{\\text{対辺}}{\\text{斜辺}}$、$\\cos A = \\frac{\\text{隣辺}}{\\text{斜辺}}$、$\\tan A = \\frac{\\text{対辺}}{\\text{隣辺}}$ です。分母に根号が残るときは有理化します。また辺の長さは $a = c\\sin A, \\ b = c\\cos A, \\ a = b\\tan A$ を使って求めます。',
    workedExample: {
      problem: '$\\angle C = 90^\\circ, \\ AC = 5, \\ BC = 12$ の直角三角形 $ABC$ について、$\\sin A, \\ \\cos A, \\ \\tan A$ を求めよ。',
      steps: [
        '三平方の定理より斜辺 $AB = \\sqrt{5^2 + 12^2} = \\sqrt{169} = 13$。',
        '$\\sin A = \\frac{BC}{AB} = \\frac{12}{13}$、$\\cos A = \\frac{AC}{AB} = \\frac{5}{13}$、$\\tan A = \\frac{BC}{AC} = \\frac{12}{5}$。',
      ],
      answer: '$\\sin A = \\frac{12}{13}, \\ \\cos A = \\frac{5}{13}, \\ \\tan A = \\frac{12}{5}$',
    },
    remediationIds: ['H1-TRIG-V-001', 'J3-PYTH-1-001'],
    slots: [
      {
        code: '288(1)',
        original: {
          prompt: `${svgRightTriangle({ hypLabel: '25', heightLabel: '7', baseLabel: '24' })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
          answer: '$\\sin A = \\frac{7}{25}, \\ \\cos A = \\frac{24}{25}, \\ \\tan A = \\frac{7}{24}$',
        },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [4, 3, 5],
            [12, 5, 13],
            [15, 8, 17],
            [20, 21, 29],
            [35, 12, 37],
          ];
          const [b, h, c] = pick(rng, triples);
          return {
            prompt: `${svgRightTriangle({ hypLabel: `${c}`, heightLabel: `${h}`, baseLabel: `${b}` })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\sin A = ${fmtFrac(h, c)}, \\ \\cos A = ${fmtFrac(b, c)}, \\ \\tan A = ${fmtFrac(h, b)}$`,
          };
        },
      },
      {
        code: '288(2)',
        original: {
          prompt: `${svgRightTriangle({ hypLabel: '7', heightLabel: '3', baseLabel: '2√10', flipX: true })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AB = 7, \\ BC = 3, \\ AC = 2\\sqrt{10}$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
          answer: '$\\sin A = \\frac{3}{7}, \\ \\cos A = \\frac{2\\sqrt{10}}{7}, \\ \\tan A = \\frac{3\\sqrt{10}}{20}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [5, 2],
            [6, 5],
            [8, 3],
            [9, 4],
            [7, 4],
          ];
          const [c, h] = pick(rng, cases);
          const bSq = c * c - h * h;
          const bTex = simplifySqrt(bSq).tex;
          return {
            prompt: `${svgRightTriangle({ hypLabel: `${c}`, heightLabel: `${h}`, baseLabel: bTex.replace('\\sqrt{', '√').replace('}', ''), flipX: true })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AB = ${c}, \\ BC = ${h}, \\ AC = ${bTex}$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\sin A = ${fmtFrac(h, c)}, \\ \\cos A = ${fmtSqrtFrac(1, bSq, c)}, \\ \\tan A = ${fmtSqrtFrac(h, bSq, bSq)}$`,
          };
        },
      },
      {
        code: '289(1)',
        original: {
          prompt: `${svgRightTriangle({ baseLabel: '5', heightLabel: '3' })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AC = 5, \\ BC = 3$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
          answer: '$\\sin A = \\frac{3\\sqrt{34}}{34}, \\ \\cos A = \\frac{5\\sqrt{34}}{34}, \\ \\tan A = \\frac{3}{5}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [4, 2],
            [5, 2],
            [6, 5],
            [7, 2],
            [5, 4],
          ];
          const [b, h] = pick(rng, pairs);
          const cSq = b * b + h * h;
          return {
            prompt: `${svgRightTriangle({ baseLabel: `${b}`, heightLabel: `${h}` })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AC = ${b}, \\ BC = ${h}$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\sin A = ${fmtSqrtFrac(h, cSq, cSq)}, \\ \\cos A = ${fmtSqrtFrac(b, cSq, cSq)}, \\ \\tan A = ${fmtFrac(h, b)}$`,
          };
        },
      },
      {
        code: '289(2)',
        original: {
          prompt: `${svgRightTriangle({ hypLabel: '6', baseLabel: '4', flipX: true })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AB = 6, \\ AC = 4$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
          answer: '$\\sin A = \\frac{\\sqrt{5}}{3}, \\ \\cos A = \\frac{2}{3}, \\ \\tan A = \\frac{\\sqrt{5}}{2}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [5, 2],
            [7, 3],
            [8, 5],
            [9, 5],
            [6, 2],
          ];
          const [c, b] = pick(rng, pairs);
          const hSq = c * c - b * b;
          return {
            prompt: `${svgRightTriangle({ hypLabel: `${c}`, baseLabel: `${b}`, flipX: true })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AB = ${c}, \\ AC = ${b}$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\sin A = ${fmtSqrtFrac(1, hSq, c)}, \\ \\cos A = ${fmtFrac(b, c)}, \\ \\tan A = ${fmtSqrtFrac(1, hSq, b)}$`,
          };
        },
      },
      {
        code: '289(3)',
        original: {
          prompt: `${svgRightTriangle({ hypLabel: '7', heightLabel: '5' })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AB = 7, \\ BC = 5$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
          answer: '$\\sin A = \\frac{5}{7}, \\ \\cos A = \\frac{2\\sqrt{6}}{7}, \\ \\tan A = \\frac{5\\sqrt{6}}{12}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [6, 4],
            [8, 5],
            [9, 4],
            [7, 3],
            [5, 2],
          ];
          const [c, h] = pick(rng, pairs);
          const bSq = c * c - h * h;
          return {
            prompt: `${svgRightTriangle({ hypLabel: `${c}`, heightLabel: `${h}` })}\n図の直角三角形 $ABC$（$\\angle C = 90^\\circ, \\ AB = ${c}, \\ BC = ${h}$）において、$\\sin A, \\ \\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\sin A = ${fmtFrac(h, c)}, \\ \\cos A = ${fmtSqrtFrac(1, bSq, c)}, \\ \\tan A = ${fmtSqrtFrac(h, bSq, bSq)}$`,
          };
        },
      },
      {
        code: '290',
        original: {
          prompt:
            '下の三角比の表を用いて、(1) $\\sin 18^\\circ$、(2) $\\cos 72^\\circ$、(3) $\\tan 82^\\circ$ の値を求めよ。\n\n' +
            '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
            '| $18^\\circ$ | $0.3090$ | $0.9511$ | $0.3249$ |\n' +
            '| $72^\\circ$ | $0.9511$ | $0.3090$ | $3.0777$ |\n' +
            '| $82^\\circ$ | $0.9903$ | $0.1392$ | $7.1154$ |',
          answer: '(1) $0.3090$、(2) $0.3090$、(3) $7.1154$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '下の三角比の表を用いて、(1) $\\sin 25^\\circ$、(2) $\\cos 65^\\circ$、(3) $\\tan 75^\\circ$ の値を求めよ。\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $25^\\circ$ | $0.4226$ | $0.9063$ | $0.4663$ |\n' +
                  '| $65^\\circ$ | $0.9063$ | $0.4226$ | $2.1445$ |\n' +
                  '| $75^\\circ$ | $0.9659$ | $0.2588$ | $3.7321$ |',
                answer: '(1) $0.4226$、(2) $0.4226$、(3) $3.7321$',
              },
              {
                prompt:
                  '下の三角比の表を用いて、(1) $\\sin 35^\\circ$、(2) $\\cos 55^\\circ$、(3) $\\tan 80^\\circ$ の値を求めよ。\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $35^\\circ$ | $0.5736$ | $0.8192$ | $0.7002$ |\n' +
                  '| $55^\\circ$ | $0.8192$ | $0.5736$ | $1.4281$ |\n' +
                  '| $80^\\circ$ | $0.9848$ | $0.1736$ | $5.6713$ |',
                answer: '(1) $0.5736$、(2) $0.5736$、(3) $5.6713$',
              },
              {
                prompt:
                  '下の三角比の表を用いて、(1) $\\sin 12^\\circ$、(2) $\\cos 78^\\circ$、(3) $\\tan 68^\\circ$ の値を求めよ。\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $12^\\circ$ | $0.2079$ | $0.9781$ | $0.2126$ |\n' +
                  '| $78^\\circ$ | $0.9781$ | $0.2079$ | $4.7046$ |\n' +
                  '| $68^\\circ$ | $0.9272$ | $0.3746$ | $2.4751$ |',
                answer: '(1) $0.2079$、(2) $0.2079$、(3) $2.4751$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '291',
        original: {
          prompt:
            '下の三角比の表を用いて、次の鋭角 $A$ を求めよ。\n(1) $\\sin A = 0.6157$　(2) $\\cos A = 0.5150$　(3) $\\tan A = 1.1106$\n\n' +
            '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
            '| $38^\\circ$ | $0.6157$ | $0.7880$ | $0.7813$ |\n' +
            '| $48^\\circ$ | $0.7431$ | $0.6691$ | $1.1106$ |\n' +
            '| $59^\\circ$ | $0.8572$ | $0.5150$ | $1.6643$ |',
          answer: '(1) $A = 38^\\circ$、(2) $A = 59^\\circ$、(3) $A = 48^\\circ$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '下の三角比の表を用いて、次の鋭角 $A$ を求めよ。\n(1) $\\sin A = 0.5000$　(2) $\\cos A = 0.6428$　(3) $\\tan A = 1.7321$\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $30^\\circ$ | $0.5000$ | $0.8660$ | $0.5774$ |\n' +
                  '| $50^\\circ$ | $0.7660$ | $0.6428$ | $1.1918$ |\n' +
                  '| $60^\\circ$ | $0.8660$ | $0.5000$ | $1.7321$ |',
                answer: '(1) $A = 30^\\circ$、(2) $A = 50^\\circ$、(3) $A = 60^\\circ$',
              },
              {
                prompt:
                  '下の三角比の表を用いて、次の鋭角 $A$ を求めよ。\n(1) $\\sin A = 0.4067$　(2) $\\cos A = 0.4226$　(3) $\\tan A = 0.8391$\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $24^\\circ$ | $0.4067$ | $0.9135$ | $0.4452$ |\n' +
                  '| $40^\\circ$ | $0.6428$ | $0.7660$ | $0.8391$ |\n' +
                  '| $65^\\circ$ | $0.9063$ | $0.4226$ | $2.1445$ |',
                answer: '(1) $A = 24^\\circ$、(2) $A = 65^\\circ$、(3) $A = 40^\\circ$',
              },
              {
                prompt:
                  '下の三角比の表を用いて、次の鋭角 $A$ を求めよ。\n(1) $\\sin A = 0.7193$　(2) $\\cos A = 0.3420$　(3) $\\tan A = 1.4826$\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $46^\\circ$ | $0.7193$ | $0.6947$ | $1.0355$ |\n' +
                  '| $56^\\circ$ | $0.8290$ | $0.5592$ | $1.4826$ |\n' +
                  '| $70^\\circ$ | $0.9397$ | $0.3420$ | $2.7475$ |',
                answer: '(1) $A = 46^\\circ$、(2) $A = 70^\\circ$、(3) $A = 56^\\circ$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '292',
        original: {
          prompt:
            `${svgRightTriangle({ baseLabel: '350 m', heightLabel: '150 m', angleALabel: 'A' })}\n` +
            'まっすぐな坂道を水平距離 $350\\ \\mathrm{m}$ 進むと、標高が $150\\ \\mathrm{m}$ 高くなる。下の表を用いて、この坂道の傾斜角 $A$ を小数第1位で四捨五入して求めよ。\n\n' +
            '| 角 | $22^\\circ$ | $23^\\circ$ | $24^\\circ$ |\n|---|---|---|---|\n' +
            '| $\\tan$ | $0.4040$ | $0.4245$ | $0.4452$ |',
          answer: '約 $23^\\circ$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  `${svgRightTriangle({ baseLabel: '400 m', heightLabel: '140 m', angleALabel: 'A' })}\n` +
                  'まっすぐな坂道を水平距離 $400\\ \\mathrm{m}$ 進むと、標高が $140\\ \\mathrm{m}$ 高くなる。下の表を用いて、この坂道の傾斜角 $A$ を整数で求めよ。\n\n' +
                  '| 角 | $18^\\circ$ | $19^\\circ$ | $20^\\circ$ |\n|---|---|---|---|\n' +
                  '| $\\tan$ | $0.3249$ | $0.3443$ | $0.3640$ |',
                answer: '約 $19^\\circ$',
              },
              {
                prompt:
                  `${svgRightTriangle({ baseLabel: '500 m', heightLabel: '250 m', angleALabel: 'A' })}\n` +
                  'まっすぐな坂道を水平距離 $500\\ \\mathrm{m}$ 進むと、標高が $250\\ \\mathrm{m}$ 高くなる。下の表を用いて、この坂道の傾斜角 $A$ を整数で求めよ。\n\n' +
                  '| 角 | $26^\\circ$ | $27^\\circ$ | $28^\\circ$ |\n|---|---|---|---|\n' +
                  '| $\\tan$ | $0.4877$ | $0.5095$ | $0.5317$ |',
                answer: '約 $27^\\circ$',
              },
              {
                prompt:
                  `${svgRightTriangle({ baseLabel: '200 m', heightLabel: '120 m', angleALabel: 'A' })}\n` +
                  'まっすぐな坂道を水平距離 $200\\ \\mathrm{m}$ 進むと、標高が $120\\ \\mathrm{m}$ 高くなる。下の表を用いて、この坂道の傾斜角 $A$ を整数で求めよ。\n\n' +
                  '| 角 | $30^\\circ$ | $31^\\circ$ | $32^\\circ$ |\n|---|---|---|---|\n' +
                  '| $\\tan$ | $0.5774$ | $0.6009$ | $0.6249$ |',
                answer: '約 $31^\\circ$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '293',
        original: {
          prompt: `${svgRectDiag('8', 60)}\n図の長方形 $ABCD$ において、対角線 $BD = 8, \\ \\angle DBC = 60^\\circ$ のとき、辺 $BC, \\ CD$ の長さを求めよ。`,
          answer: '$BC = 4, \\ CD = 4\\sqrt{3}$',
        },
        makeSimilar: (rng) => {
          const d = pick(rng, [6, 10, 12, 14]);
          const deg = pick(rng, [30, 45, 60]);
          const half = d / 2;
          const ans =
            deg === 60
              ? `$BC = ${half}, \\ CD = ${half}\\sqrt{3}$`
              : deg === 30
                ? `$BC = ${half}\\sqrt{3}, \\ CD = ${half}$`
                : `$BC = ${half}\\sqrt{2}, \\ CD = ${half}\\sqrt{2}$`;
          return {
            prompt: `${svgRectDiag(`${d}`, deg)}\n図の長方形 $ABCD$ において、対角線 $BD = ${d}, \\ \\angle DBC = ${deg}^\\circ$ のとき、辺 $BC, \\ CD$ の長さを求めよ。`,
            answer: ans,
          };
        },
      },
      {
        code: '294(1)',
        original: {
          prompt: `${svgRightTriangle({ baseLabel: '5', heightLabel: 'a', angleALabel: '60°' })}\n図の直角三角形において、$a$ の値を求めよ。`,
          answer: '$a = 5\\sqrt{3}$',
        },
        makeSimilar: (rng) => {
          const b = pick(rng, [3, 4, 6, 7, 8]);
          return {
            prompt: `${svgRightTriangle({ baseLabel: `${b}`, heightLabel: 'a', angleALabel: '60°' })}\n図の直角三角形において、$a$ の値を求めよ。`,
            answer: `$a = ${b}\\sqrt{3}$`,
          };
        },
      },
      {
        code: '294(2)',
        original: {
          prompt: `${svgRightTriangle({ baseLabel: 'a', heightLabel: '4', angleALabel: '30°' })}\n図の直角三角形において、$a$ の値を求めよ。`,
          answer: '$a = 4\\sqrt{3}$',
        },
        makeSimilar: (rng) => {
          const h = pick(rng, [2, 3, 5, 6, 7]);
          return {
            prompt: `${svgRightTriangle({ baseLabel: 'a', heightLabel: `${h}`, angleALabel: '30°' })}\n図の直角三角形において、$a$ の値を求めよ。`,
            answer: `$a = ${h}\\sqrt{3}$`,
          };
        },
      },
      {
        code: '295',
        original: {
          prompt:
            `${svgRightTriangle({ baseLabel: '8 m', heightLabel: 'PH', angleALabel: '62°', vertexLabels: ['A', 'P', 'H'] })}\n` +
            'ビルの5階の窓 $P$ から地面の消火栓 $A$ を見下ろす角（俯角）は $62^\\circ$ であった。窓の真下の地面の点 $H$ から $A$ までの距離が $8\\ \\mathrm{m}$ のとき、$\\tan 62^\\circ = 1.88$ として窓の高さ $PH$ を求めよ。',
          answer: '$15.04\\ \\mathrm{m}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [10, 58, 1.6],
            [12, 55, 1.43],
            [15, 50, 1.19],
            [20, 48, 1.11],
          ];
          const [d, deg, tanV] = pick(rng, cases);
          const h = (d * tanV).toFixed(2).replace(/\.?0+$/, '');
          return {
            prompt:
              `${svgRightTriangle({ baseLabel: `${d} m`, heightLabel: 'PH', angleALabel: `${deg}°`, vertexLabels: ['A', 'P', 'H'] })}\n` +
              `ビルの窓 $P$ から地面の地点 $A$ を見下ろす俯角は $${deg}^\\circ$ であった。水平距離 $AH = ${d}\\ \\mathrm{m}$ のとき、$\\tan ${deg}^\\circ = ${tanV}$ として窓の高さ $PH$ を求めよ。`,
            answer: `$${h}\\ \\mathrm{m}$`,
          };
        },
      },
      {
        code: '296',
        original: {
          prompt:
            `${svgRightTriangle({ baseLabel: '135 cm', hypLabel: 'AB', angleALabel: '57°' })}\n` +
            '平らな床から垂直に立つ壁にまっすぐな棒 $AB$ を立て掛けたところ、棒と床のなす角 $\\angle BAC$ は $57^\\circ$ で、棒の下端 $A$ から壁の下端 $C$ までの距離は $135\\ \\mathrm{cm}$ であった。$\\cos 57^\\circ = 0.54$ として棒の長さ $AB$ を求めよ。',
          answer: '$250\\ \\mathrm{cm}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number]> = [
            [120, 53, 0.6, 200],
            [160, 37, 0.8, 200],
            [150, 60, 0.5, 300],
            [144, 61, 0.48, 300],
          ];
          const [ac, deg, cosV, ab] = pick(rng, cases);
          return {
            prompt:
              `${svgRightTriangle({ baseLabel: `${ac} cm`, hypLabel: 'AB', angleALabel: `${deg}°` })}\n` +
              `壁にまっすぐな棒 $AB$ を立て掛けたところ、$\\angle BAC = ${deg}^\\circ, \\ AC = ${ac}\\ \\mathrm{cm}$ であった。$\\cos ${deg}^\\circ = ${cosV}$ として棒の長さ $AB$ を求めよ。`,
            answer: `$${ab}\\ \\mathrm{cm}$`,
          };
        },
      },
    ],
  },

  // ==================== 4章 1節 2 鋭角の三角比の相互関係 (No.305〜307) ====================
  {
    unitId: 'P1-C4-2',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】4章 図形と計量',
    sectionTitle: '1節 鋭角の相互関係・余角の公式',
    rangeLabel: 'A問題 No.305〜307',
    explanation:
      '鋭角 $A$ では $\\sin A > 0, \\ \\cos A > 0, \\ \\tan A > 0$ であり、次の3つの相互関係が成り立ちます：\n① $\\tan A = \\frac{\\sin A}{\\cos A}$　② $\\sin^2 A + \\cos^2 A = 1$　③ $1 + \\tan^2 A = \\frac{1}{\\cos^2 A}$。\nまた余角の公式 $\\sin(90^\\circ - A) = \\cos A, \\ \\cos(90^\\circ - A) = \\sin A, \\ \\tan(90^\\circ - A) = \\frac{1}{\\tan A}$ で $45^\\circ$ 以下の三角比に変換できます。',
    workedExample: {
      problem: '$A$ は鋭角で $\\tan A = 2$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。',
      steps: [
        '$1 + \\tan^2 A = \\frac{1}{\\cos^2 A}$ より $\\frac{1}{\\cos^2 A} = 1 + 2^2 = 5$、よって $\\cos^2 A = \\frac{1}{5}$。',
        '$A$ は鋭角なので $\\cos A > 0$ より $\\cos A = \\frac{1}{\\sqrt{5}} = \\frac{\\sqrt{5}}{5}$。',
        '$\\sin A = \\tan A \\cos A = 2 \\cdot \\frac{\\sqrt{5}}{5} = \\frac{2\\sqrt{5}}{5}$。',
      ],
      answer: '$\\cos A = \\frac{\\sqrt{5}}{5}, \\ \\sin A = \\frac{2\\sqrt{5}}{5}$',
    },
    remediationIds: ['H1-TRIG-V-001', 'J3-SQRT-2-001'],
    slots: [
      {
        code: '305(1)',
        original: { prompt: '$A$ は鋭角とする。$\\sin A = \\frac{3}{5}$ のとき、$\\cos A, \\ \\tan A$ の値を求めよ。', answer: '$\\cos A = \\frac{4}{5}, \\ \\tan A = \\frac{3}{4}$' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [4, 3, 5],
            [5, 12, 13],
            [12, 5, 13],
            [8, 15, 17],
          ];
          const [s, c, h] = pick(rng, triples);
          return {
            prompt: `$A$ は鋭角とする。$\\sin A = ${fmtFrac(s, h)}$ のとき、$\\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\cos A = ${fmtFrac(c, h)}, \\ \\tan A = ${fmtFrac(s, c)}$`,
          };
        },
      },
      {
        code: '305(2)',
        original: { prompt: '$A$ は鋭角とする。$\\sin A = \\frac{5}{9}$ のとき、$\\cos A, \\ \\tan A$ の値を求めよ。', answer: '$\\cos A = \\frac{2\\sqrt{14}}{9}, \\ \\tan A = \\frac{5\\sqrt{14}}{28}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [2, 5],
            [3, 7],
            [4, 7],
            [3, 8],
          ];
          const [s, h] = pick(rng, pairs);
          const cSq = h * h - s * s;
          return {
            prompt: `$A$ は鋭角とする。$\\sin A = ${fmtFrac(s, h)}$ のとき、$\\cos A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\cos A = ${fmtSqrtFrac(1, cSq, h)}, \\ \\tan A = ${fmtSqrtFrac(s, cSq, cSq)}$`,
          };
        },
      },
      {
        code: '305(3)',
        original: { prompt: '$A$ は鋭角とする。$\\cos A = \\frac{2}{7}$ のとき、$\\sin A, \\ \\tan A$ の値を求めよ。', answer: '$\\sin A = \\frac{3\\sqrt{5}}{7}, \\ \\tan A = \\frac{3\\sqrt{5}}{2}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [1, 3],
            [2, 5],
            [3, 7],
            [3, 5],
          ];
          const [c, h] = pick(rng, pairs);
          const sSq = h * h - c * c;
          return {
            prompt: `$A$ は鋭角とする。$\\cos A = ${fmtFrac(c, h)}$ のとき、$\\sin A, \\ \\tan A$ の値を求めよ。`,
            answer: `$\\sin A = ${fmtSqrtFrac(1, sSq, h)}, \\ \\tan A = ${fmtSqrtFrac(1, sSq, c)}$`,
          };
        },
      },
      {
        code: '306(1)',
        original: { prompt: '$A$ は鋭角とする。$\\tan A = \\frac{1}{3}$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。', answer: '$\\cos A = \\frac{3\\sqrt{10}}{10}, \\ \\sin A = \\frac{\\sqrt{10}}{10}$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 4, 5]);
          const rSq = d * d + 1;
          return {
            prompt: `$A$ は鋭角とする。$\\tan A = \\frac{1}{${d}}$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。`,
            answer: `$\\cos A = ${fmtSqrtFrac(d, rSq, rSq)}, \\ \\sin A = ${fmtSqrtFrac(1, rSq, rSq)}$`,
          };
        },
      },
      {
        code: '306(2)',
        original: { prompt: '$A$ は鋭角とする。$\\tan A = 2$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。', answer: '$\\cos A = \\frac{\\sqrt{5}}{5}, \\ \\sin A = \\frac{2\\sqrt{5}}{5}$' },
        makeSimilar: (rng) => {
          const t = pick(rng, [3, 4, 5]);
          const rSq = t * t + 1;
          return {
            prompt: `$A$ は鋭角とする。$\\tan A = ${t}$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。`,
            answer: `$\\cos A = ${fmtSqrtFrac(1, rSq, rSq)}, \\ \\sin A = ${fmtSqrtFrac(t, rSq, rSq)}$`,
          };
        },
      },
      {
        code: '306(3)',
        original: { prompt: '$A$ は鋭角とする。$\\tan A = \\frac{12}{5}$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。', answer: '$\\cos A = \\frac{5}{13}, \\ \\sin A = \\frac{12}{13}$' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [3, 4, 5],
            [4, 3, 5],
            [8, 15, 17],
            [7, 24, 25],
          ];
          const [s, c, h] = pick(rng, triples);
          return {
            prompt: `$A$ は鋭角とする。$\\tan A = ${fmtFrac(s, c)}$ のとき、$\\cos A, \\ \\sin A$ の値を求めよ。`,
            answer: `$\\cos A = ${fmtFrac(c, h)}, \\ \\sin A = ${fmtFrac(s, h)}$`,
          };
        },
      },
      {
        code: '307(1)',
        original: { prompt: '$\\sin 47^\\circ$ を $45^\\circ$ 以下の角の三角比で表せ。', answer: '$\\cos 43^\\circ$' },
        makeSimilar: (rng) => {
          const deg = randInt(rng, 46, 88);
          return { prompt: `$\\sin ${deg}^\\circ$ を $45^\\circ$ 以下の角の三角比で表せ。`, answer: `$\\cos ${90 - deg}^\\circ$` };
        },
      },
      {
        code: '307(2)',
        original: { prompt: '$\\cos 73^\\circ$ を $45^\\circ$ 以下の角の三角比で表せ。', answer: '$\\sin 17^\\circ$' },
        makeSimilar: (rng) => {
          const deg = randInt(rng, 46, 88);
          return { prompt: `$\\cos ${deg}^\\circ$ を $45^\\circ$ 以下の角の三角比で表せ。`, answer: `$\\sin ${90 - deg}^\\circ$` };
        },
      },
      {
        code: '307(3)',
        original: { prompt: '$\\tan 68^\\circ$ を $45^\\circ$ 以下の角の三角比で表せ。', answer: '$\\frac{1}{\\tan 22^\\circ}$' },
        makeSimilar: (rng) => {
          const deg = randInt(rng, 46, 88);
          return { prompt: `$\\tan ${deg}^\\circ$ を $45^\\circ$ 以下の角の三角比で表せ。`, answer: `$\\frac{1}{\\tan ${90 - deg}^\\circ}$` };
        },
      },
    ],
  },

  // ==================== 4章 2節 三角比の拡張 (No.313〜321) ====================
  {
    unitId: 'P1-C4-3',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】4章 図形と計量',
    sectionTitle: '2節 鈍角の三角比と拡張',
    rangeLabel: 'A問題 No.313〜321',
    explanation:
      '半径 $r$ の半円上の点 $P(x, \\ y)$ に対して $\\sin\\theta = \\frac{y}{r}, \\ \\cos\\theta = \\frac{x}{r}, \\ \\tan\\theta = \\frac{y}{x}$ と拡張します。$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ では $\\sin\\theta \\geqq 0$ ですが、鈍角（$90^\\circ < \\theta < 180^\\circ$）では $\\cos\\theta < 0, \\ \\tan\\theta < 0$ です。また、補角の公式 $\\sin(180^\\circ - \\theta) = \\sin\\theta, \\ \\cos(180^\\circ - \\theta) = -\\cos\\theta, \\ \\tan(180^\\circ - \\theta) = -\\tan\\theta$ を使います。',
    workedExample: {
      problem: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\cos\\theta = -\\frac{2}{3}$ のとき、$\\sin\\theta, \\ \\tan\\theta$ を求めよ。',
      steps: [
        '$\\sin^2\\theta = 1 - \\cos^2\\theta = 1 - \\frac{4}{9} = \\frac{5}{9}$。',
        '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ より常に $\\sin\\theta \\geqq 0$ なので $\\sin\\theta = \\frac{\\sqrt{5}}{3}$。',
        '$\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta} = \\frac{\\sqrt{5}/3}{-2/3} = -\\frac{\\sqrt{5}}{2}$。',
      ],
      answer: '$\\sin\\theta = \\frac{\\sqrt{5}}{3}, \\ \\tan\\theta = -\\frac{\\sqrt{5}}{2}$',
    },
    remediationIds: ['H1S-TRIG-EQ-001', 'H1-TRIG-V-001'],
    slots: [
      {
        code: '313',
        original: {
          prompt: `${svgSemicirclePoint(5, -3)}\n図のように、座標平面上で原点 $O$ を中心とする半径 $5$ の半円上に $x$ 座標が $-3$ の点 $P$ をとるとき、$\\sin\\theta, \\ \\cos\\theta, \\ \\tan\\theta$ の値を求めよ。`,
          answer: '$\\sin\\theta = \\frac{4}{5}, \\ \\cos\\theta = -\\frac{3}{5}, \\ \\tan\\theta = -\\frac{4}{3}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [5, -4, 3],
            [13, -5, 12],
            [13, -12, 5],
            [10, -6, 8],
          ];
          const [r, px, py] = pick(rng, cases);
          return {
            prompt: `${svgSemicirclePoint(r, px)}\n図のように、半径 $${r}$ の半円上に $x$ 座標が $${px}$ の点 $P$ をとるとき、$\\sin\\theta, \\ \\cos\\theta, \\ \\tan\\theta$ の値を求めよ。`,
            answer: `$\\sin\\theta = ${fmtFrac(py, r)}, \\ \\cos\\theta = ${fmtFrac(px, r)}, \\ \\tan\\theta = ${fmtFrac(py, px)}$`,
          };
        },
      },
      {
        code: '314(1)',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\sin\\theta = \\frac{1}{\\sqrt{2}}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 45^\\circ, \\ 135^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\sin\\theta = \\frac{1}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 30^\\circ, \\ 150^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\sin\\theta = \\frac{\\sqrt{3}}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 60^\\circ, \\ 120^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\sin\\theta = 1$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 90^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\sin\\theta = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 0^\\circ, \\ 180^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '314(2)',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = -\\frac{\\sqrt{3}}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 150^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = -\\frac{1}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 120^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = -\\frac{1}{\\sqrt{2}}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 135^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = \\frac{1}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 60^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = -1$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 180^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '314(3)',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 90^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = 1$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 0^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = \\frac{\\sqrt{3}}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 30^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\cos\\theta = \\frac{1}{\\sqrt{2}}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 45^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '315',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、方程式 $2\\cos\\theta - \\sqrt{2} = 0$ を解け。', answer: '$\\theta = 45^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、方程式 $2\\cos\\theta + 1 = 0$ を解け。', answer: '$\\theta = 120^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、方程式 $2\\cos\\theta + \\sqrt{3} = 0$ を解け。', answer: '$\\theta = 150^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、方程式 $2\\sin\\theta - 1 = 0$ を解け。', answer: '$\\theta = 30^\\circ, \\ 150^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、方程式 $2\\sin\\theta - \\sqrt{3} = 0$ を解け。', answer: '$\\theta = 60^\\circ, \\ 120^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '316(1)',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = 1$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 45^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = \\sqrt{3}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 60^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = \\frac{1}{\\sqrt{3}}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 30^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = -1$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 135^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '316(2)',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = -\\frac{1}{\\sqrt{3}}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 150^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = -\\sqrt{3}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 120^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = -1$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 135^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\sqrt{3}\\tan\\theta + 1 = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 150^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '316(3)',
        original: { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 0^\\circ, \\ 180^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta + \\sqrt{3} = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 120^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta - \\sqrt{3} = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 60^\\circ$' },
              { prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ のとき、$\\tan\\theta + 1 = 0$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 135^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '317',
        original: { prompt: '$x$ 軸の正の向きとなす角が $120^\\circ$ である直線の傾きを求めよ。', answer: '$-\\sqrt{3}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$x$ 軸の正の向きとなす角が $135^\\circ$ である直線の傾きを求めよ。', answer: '$-1$' },
              { prompt: '$x$ 軸の正の向きとなす角が $150^\\circ$ である直線の傾きを求めよ。', answer: '$-\\frac{\\sqrt{3}}{3}$' },
              { prompt: '$x$ 軸の正の向きとなす角が $60^\\circ$ である直線の傾きを求めよ。', answer: '$\\sqrt{3}$' },
              { prompt: '$x$ 軸の正の向きとなす角が $30^\\circ$ である直線の傾きを求めよ。', answer: '$\\frac{\\sqrt{3}}{3}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '318(1)',
        original: { prompt: '直線 $y = -\\frac{1}{\\sqrt{3}}x$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$150^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '直線 $y = -\\sqrt{3}x$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$120^\\circ$' },
              { prompt: '直線 $y = \\frac{1}{\\sqrt{3}}x + 2$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$30^\\circ$' },
              { prompt: '直線 $y = \\sqrt{3}x - 1$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$60^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '318(2)',
        original: { prompt: '直線 $y = -x - 5$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$135^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '直線 $y = x + 3$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$45^\\circ$' },
              { prompt: '直線 $y = -x + 4$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$135^\\circ$' },
              { prompt: '直線 $y = -\\sqrt{3}x + 2$ と $x$ 軸の正の向きとなす角を求めよ。', answer: '$120^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '319(1)',
        original: {
          prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\sin\\theta = \\frac{\\sqrt{3}}{4}$ のとき、$\\cos\\theta, \\ \\tan\\theta$ の値を求めよ。',
          answer: '$\\cos\\theta = \\frac{\\sqrt{13}}{4}, \\ \\tan\\theta = \\frac{\\sqrt{39}}{13}$ または $\\cos\\theta = -\\frac{\\sqrt{13}}{4}, \\ \\tan\\theta = -\\frac{\\sqrt{39}}{13}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\sin\\theta = \\frac{3}{5}$ のとき、$\\cos\\theta, \\ \\tan\\theta$ の値を求めよ。',
                answer: '$\\cos\\theta = \\frac{4}{5}, \\ \\tan\\theta = \\frac{3}{4}$ または $\\cos\\theta = -\\frac{4}{5}, \\ \\tan\\theta = -\\frac{3}{4}$',
              },
              {
                prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\sin\\theta = \\frac{1}{3}$ のとき、$\\cos\\theta, \\ \\tan\\theta$ の値を求めよ。',
                answer: '$\\cos\\theta = \\frac{2\\sqrt{2}}{3}, \\ \\tan\\theta = \\frac{\\sqrt{2}}{4}$ または $\\cos\\theta = -\\frac{2\\sqrt{2}}{3}, \\ \\tan\\theta = -\\frac{\\sqrt{2}}{4}$',
              },
              {
                prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\sin\\theta = \\frac{2}{5}$ のとき、$\\cos\\theta, \\ \\tan\\theta$ の値を求めよ。',
                answer: '$\\cos\\theta = \\frac{\\sqrt{21}}{5}, \\ \\tan\\theta = \\frac{2\\sqrt{21}}{21}$ または $\\cos\\theta = -\\frac{\\sqrt{21}}{5}, \\ \\tan\\theta = -\\frac{2\\sqrt{21}}{21}$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '319(2)',
        original: {
          prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\cos\\theta = -\\frac{2}{3}$ のとき、$\\sin\\theta, \\ \\tan\\theta$ の値を求めよ。',
          answer: '$\\sin\\theta = \\frac{\\sqrt{5}}{3}, \\ \\tan\\theta = -\\frac{\\sqrt{5}}{2}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [1, 3],
            [3, 5],
            [1, 4],
            [2, 5],
            [3, 4],
          ];
          const [c, h] = pick(rng, pairs);
          const sSq = h * h - c * c;
          return {
            prompt: `$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\cos\\theta = -${fmtFrac(c, h)}$ のとき、$\\sin\\theta, \\ \\tan\\theta$ の値を求めよ。`,
            answer: `$\\sin\\theta = ${fmtSqrtFrac(1, sSq, h)}, \\ \\tan\\theta = -${fmtSqrtFrac(1, sSq, c)}$`,
          };
        },
      },
      {
        code: '320',
        original: {
          prompt: '$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\tan\\theta = -\\frac{1}{2}$ のとき、$\\sin\\theta, \\ \\cos\\theta$ の値を求めよ。',
          answer: '$\\sin\\theta = \\frac{\\sqrt{5}}{5}, \\ \\cos\\theta = -\\frac{2\\sqrt{5}}{5}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [1, 3],
            [2, 1],
            [3, 1],
            [3, 4],
          ];
          const [num, den] = pick(rng, pairs);
          const rSq = num * num + den * den;
          const tanStr = den === 1 ? `-${num}` : `-\\frac{${num}}{${den}}`;
          return {
            prompt: `$0^\\circ \\leqq \\theta \\leqq 180^\\circ$ で $\\tan\\theta = ${tanStr}$ のとき、$\\sin\\theta, \\ \\cos\\theta$ の値を求めよ。`,
            answer: `$\\sin\\theta = ${fmtSqrtFrac(num, rSq, rSq)}, \\ \\cos\\theta = -${fmtSqrtFrac(den, rSq, rSq)}$`,
          };
        },
      },
      {
        code: '321',
        original: {
          prompt:
            '下の三角比の表を用いて、(1) $\\sin 170^\\circ$、(2) $\\cos 95^\\circ$、(3) $\\tan 130^\\circ$ の値を求めよ。\n\n' +
            '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
            '| $10^\\circ$ | $0.1736$ | $0.9848$ | $0.1763$ |\n' +
            '| $50^\\circ$ | $0.7660$ | $0.6428$ | $1.1918$ |\n' +
            '| $85^\\circ$ | $0.9962$ | $0.0872$ | $11.4301$ |',
          answer: '(1) $0.1736$、(2) $-0.0872$、(3) $-1.1918$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '下の三角比の表を用いて、(1) $\\sin 160^\\circ$、(2) $\\cos 110^\\circ$、(3) $\\tan 140^\\circ$ の値を求めよ。\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $20^\\circ$ | $0.3420$ | $0.9397$ | $0.3640$ |\n' +
                  '| $40^\\circ$ | $0.6428$ | $0.7660$ | $0.8391$ |\n' +
                  '| $70^\\circ$ | $0.9397$ | $0.3420$ | $2.7475$ |',
                answer: '(1) $0.3420$、(2) $-0.3420$、(3) $-0.8391$',
              },
              {
                prompt:
                  '下の三角比の表を用いて、(1) $\\sin 155^\\circ$、(2) $\\cos 100^\\circ$、(3) $\\tan 125^\\circ$ の値を求めよ。\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $25^\\circ$ | $0.4226$ | $0.9063$ | $0.4663$ |\n' +
                  '| $55^\\circ$ | $0.8192$ | $0.5736$ | $1.4281$ |\n' +
                  '| $80^\\circ$ | $0.9848$ | $0.1736$ | $5.6713$ |',
                answer: '(1) $0.4226$、(2) $-0.1736$、(3) $-1.4281$',
              },
              {
                prompt:
                  '下の三角比の表を用いて、(1) $\\sin 165^\\circ$、(2) $\\cos 115^\\circ$、(3) $\\tan 105^\\circ$ の値を求めよ。\n\n' +
                  '| 角 | $\\sin$ | $\\cos$ | $\\tan$ |\n|---|---|---|---|\n' +
                  '| $15^\\circ$ | $0.2588$ | $0.9659$ | $0.2679$ |\n' +
                  '| $65^\\circ$ | $0.9063$ | $0.4226$ | $2.1445$ |\n' +
                  '| $75^\\circ$ | $0.9659$ | $0.2588$ | $3.7321$ |',
                answer: '(1) $0.2588$、(2) $-0.4226$、(3) $-3.7321$',
              },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 4章 3節 1 正弦定理 (No.326〜329) ====================
  {
    unitId: 'P1-C4-4',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】4章 図形と計量',
    sectionTitle: '3節 正弦定理',
    rangeLabel: 'A問題 No.326〜329',
    explanation:
      '$\\triangle ABC$ の外接円の半径を $R$ とすると、**$\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R$**（正弦定理）が成り立ちます。$\\sin C$ の値から角 $C$ を求めるときは、$A + B + C = 180^\\circ$ の条件を満たす鋭角と鈍角の両方があり得るか必ず確認しましょう。',
    workedExample: {
      problem: '$\\triangle ABC$ において $a = 4, \\ A = 30^\\circ, \\ C = 45^\\circ$ のとき、$c$ と外接円の半径 $R$ を求めよ。',
      steps: [
        '正弦定理より $\\frac{4}{\\sin 30^\\circ} = 2R$。$\\sin 30^\\circ = \\frac{1}{2}$ なので $2R = 8$、よって $R = 4$。',
        '$c = 2R\\sin C = 8 \\cdot \\frac{\\sqrt{2}}{2} = 4\\sqrt{2}$。',
      ],
      answer: '$c = 4\\sqrt{2}, \\ R = 4$',
    },
    remediationIds: ['H1-TRIG-TH-001', 'H1-TRIG-V-001'],
    slots: [
      {
        code: '326(1)',
        original: { prompt: '$\\triangle ABC$ において $a = 2, \\ B = 45^\\circ, \\ C = 75^\\circ$ のとき、外接円の半径 $R$ を求めよ。', answer: '$R = \\frac{2\\sqrt{3}}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 4, 6, 8]);
          return {
            prompt: `$\\triangle ABC$ において $a = ${a}, \\ B = 45^\\circ, \\ C = 75^\\circ$ のとき、外接円の半径 $R$ を求めよ。`,
            answer: `$R = ${fmtSqrtFrac(a, 3, 3)}$`,
          };
        },
      },
      {
        code: '326(2)',
        original: { prompt: '$\\triangle ABC$ において $a = 5, \\ A = 30^\\circ, \\ C = 135^\\circ$ のとき、$c$ を求めよ。', answer: '$c = 5\\sqrt{2}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, 6, 7]);
          return {
            prompt: `$\\triangle ABC$ において $a = ${a}, \\ A = 30^\\circ, \\ C = 135^\\circ$ のとき、$c$ を求めよ。`,
            answer: `$c = ${a}\\sqrt{2}$`,
          };
        },
      },
      {
        code: '327',
        original: { prompt: '$\\triangle ABC$ において $B = 120^\\circ$、外接円の半径 $R = 6$ のとき、$b$ を求めよ。', answer: '$b = 6\\sqrt{3}$' },
        makeSimilar: (rng) => {
          const R = pick(rng, [2, 4, 5, 8, 10]);
          const deg = pick(rng, [30, 45, 60, 120, 135]);
          const ans =
            deg === 30
              ? `$b = ${R}$`
              : deg === 45 || deg === 135
                ? `$b = ${R}\\sqrt{2}$`
                : `$b = ${R}\\sqrt{3}$`;
          return { prompt: `$\\triangle ABC$ において $B = ${deg}^\\circ$、外接円の半径 $R = ${R}$ のとき、$b$ を求めよ。`, answer: ans };
        },
      },
      {
        code: '328',
        original: {
          prompt: '$\\triangle ABC$ において $b = 3, \\ c = 3\\sqrt{2}, \\ B = 30^\\circ$ のとき、$C$ と $A$ を求めよ。',
          answer: '$C = 45^\\circ, \\ A = 105^\\circ$ または $C = 135^\\circ, \\ A = 15^\\circ$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\triangle ABC$ において $b = 4, \\ c = 4\\sqrt{2}, \\ B = 30^\\circ$ のとき、$C$ と $A$ を求めよ。', answer: '$C = 45^\\circ, \\ A = 105^\\circ$ または $C = 135^\\circ, \\ A = 15^\\circ$' },
              { prompt: '$\\triangle ABC$ において $b = 2, \\ c = 2\\sqrt{3}, \\ B = 30^\\circ$ のとき、$C$ と $A$ を求めよ。', answer: '$C = 60^\\circ, \\ A = 90^\\circ$ または $C = 120^\\circ, \\ A = 30^\\circ$' },
              { prompt: '$\\triangle ABC$ において $a = 5, \\ b = 5\\sqrt{3}, \\ A = 30^\\circ$ のとき、$B$ と $C$ を求めよ。', answer: '$B = 60^\\circ, \\ C = 90^\\circ$ または $B = 120^\\circ, \\ C = 30^\\circ$' },
              { prompt: '$\\triangle ABC$ において $a = 2\\sqrt{2}, \\ b = 2\\sqrt{3}, \\ A = 45^\\circ$ のとき、$B$ と $C$ を求めよ。', answer: '$B = 60^\\circ, \\ C = 75^\\circ$ または $B = 120^\\circ, \\ C = 15^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '329',
        original: {
          prompt: '$\\triangle ABC$ において $a = 4, \\ b = 4\\sqrt{2}, \\ A = 45^\\circ$ のとき、残りの辺の長さと角の大きさを求めよ。',
          answer: '$B = 90^\\circ, \\ C = 45^\\circ, \\ c = 4$',
        },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5, 6, 7]);
          return {
            prompt: `$\\triangle ABC$ において $a = ${a}, \\ b = ${a}\\sqrt{2}, \\ A = 45^\\circ$ のとき、残りの辺の長さと角の大きさを求めよ。`,
            answer: `$B = 90^\\circ, \\ C = 45^\\circ, \\ c = ${a}$`,
          };
        },
      },
    ],
  },

  // ==================== 4章 3節 2 余弦定理 (No.332〜338) ====================
  {
    unitId: 'P1-C4-5',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】4章 図形と計量',
    sectionTitle: '3節 余弦定理と三角形の形状',
    rangeLabel: 'A問題 No.332〜338',
    explanation:
      '余弦定理 **$a^2 = b^2 + c^2 - 2bc\\cos A$**（変形：$\\cos A = \\frac{b^2 + c^2 - a^2}{2bc}$）は、2辺とその間の角から対辺を求めるときや、3辺から角を求めるときに使います。最大辺 $a$ に対して $b^2 + c^2 > a^2$ なら鋭角三角形、$= a^2$ なら直角三角形、$< a^2$ なら鈍角三角形です。',
    workedExample: {
      problem: '$\\triangle ABC$ において $a = 7, \\ b = 5, \\ c = 3$ のとき、最大角 $A$ を求めよ。',
      steps: [
        '余弦定理より $\\cos A = \\frac{b^2 + c^2 - a^2}{2bc} = \\frac{5^2 + 3^2 - 7^2}{2 \\cdot 5 \\cdot 3} = \\frac{25 + 9 - 49}{30} = -\\frac{15}{30} = -\\frac{1}{2}$。',
        '$0^\\circ < A < 180^\\circ$ なので $A = 120^\\circ$。',
      ],
      answer: '$A = 120^\\circ$',
    },
    remediationIds: ['H1-TRIG-TH-003', 'H1-TRIG-TH-001'],
    slots: [
      {
        code: '332(1)',
        original: { prompt: '$\\triangle ABC$ において $b = 3, \\ c = \\sqrt{2}, \\ A = 45^\\circ$ のとき、$a$ を求めよ。', answer: '$a = \\sqrt{5}$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [2, 4, 5, 6]);
          const aSq = b * b + 2 - 2 * b;
          return {
            prompt: `$\\triangle ABC$ において $b = ${b}, \\ c = \\sqrt{2}, \\ A = 45^\\circ$ のとき、$a$ を求めよ。`,
            answer: `$a = ${simplifySqrt(aSq).tex}$`,
          };
        },
      },
      {
        code: '332(2)',
        original: { prompt: '$\\triangle ABC$ において $a = 2, \\ c = 5, \\ B = 120^\\circ$ のとき、$b$ を求めよ。', answer: '$b = \\sqrt{39}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 4, 5]);
          const c = pick(rng, [2, 6, 7]);
          const bSq = a * a + c * c + a * c;
          return {
            prompt: `$\\triangle ABC$ において $a = ${a}, \\ c = ${c}, \\ B = 120^\\circ$ のとき、$b$ を求めよ。`,
            answer: `$b = ${simplifySqrt(bSq).tex}$`,
          };
        },
      },
      {
        code: '333(1)',
        original: { prompt: '$\\triangle ABC$ において $a = 8, \\ c = 7, \\ C = 60^\\circ$ のとき、$b$ を求めよ。', answer: '$b = 3, \\ 5$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\triangle ABC$ において $a = 4, \\ c = \\sqrt{13}, \\ C = 60^\\circ$ のとき、$b$ を求めよ。', answer: '$b = 1, \\ 3$' },
              { prompt: '$\\triangle ABC$ において $a = 6, \\ c = \\sqrt{28}, \\ C = 60^\\circ$ のとき、$b$ を求めよ。', answer: '$b = 2, \\ 4$' },
              { prompt: '$\\triangle ABC$ において $a = 10, \\ c = \\sqrt{76}, \\ C = 60^\\circ$ のとき、$b$ を求めよ。', answer: '$b = 4, \\ 6$' },
              { prompt: '$\\triangle ABC$ において $a = 5, \\ c = \\sqrt{19}, \\ C = 60^\\circ$ のとき、$b$ を求めよ。', answer: '$b = 2, \\ 3$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '333(2)',
        original: { prompt: '$\\triangle ABC$ において $a = 2\\sqrt{7}, \\ b = 4, \\ A = 120^\\circ$ のとき、$c$ を求めよ。', answer: '$c = 2$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\triangle ABC$ において $a = 7, \\ b = 3, \\ A = 120^\\circ$ のとき、$c$ を求めよ。', answer: '$c = 5$' },
              { prompt: '$\\triangle ABC$ において $a = 7, \\ b = 5, \\ A = 120^\\circ$ のとき、$c$ を求めよ。', answer: '$c = 3$' },
              { prompt: '$\\triangle ABC$ において $a = \\sqrt{19}, \\ b = 2, \\ A = 120^\\circ$ のとき、$c$ を求めよ。', answer: '$c = 3$' },
              { prompt: '$\\triangle ABC$ において $a = \\sqrt{37}, \\ b = 3, \\ A = 120^\\circ$ のとき、$c$ を求めよ。', answer: '$c = 4$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '334(1)',
        original: { prompt: '$\\triangle ABC$ において $a = 13, \\ b = 7, \\ c = 15$ のとき、角 $A$ を求めよ。', answer: '$A = 60^\\circ$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\triangle ABC$ において $a = 7, \\ b = 5, \\ c = 8$ のとき、角 $A$ を求めよ。', answer: '$A = 60^\\circ$' },
              { prompt: '$\\triangle ABC$ において $a = 7, \\ b = 3, \\ c = 8$ のとき、角 $A$ を求めよ。', answer: '$A = 60^\\circ$' },
              { prompt: '$\\triangle ABC$ において $a = 7, \\ b = 3, \\ c = 5$ のとき、角 $A$ を求めよ。', answer: '$A = 120^\\circ$' },
              { prompt: '$\\triangle ABC$ において $a = 13, \\ b = 7, \\ c = 8$ のとき、角 $A$ を求めよ。', answer: '$A = 120^\\circ$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '334(2)',
        original: { prompt: '$\\triangle ABC$ において $a = 7, \\ b = 24, \\ c = 25$ のとき、角 $C$ を求めよ。', answer: '$C = 90^\\circ$' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [3, 4, 5],
            [5, 12, 13],
            [8, 15, 17],
            [6, 8, 10],
          ];
          const [a, b, c] = pick(rng, triples);
          return { prompt: `$\\triangle ABC$ において $a = ${a}, \\ b = ${b}, \\ c = ${c}$ のとき、角 $C$ を求めよ。`, answer: '$C = 90^\\circ$' };
        },
      },
      {
        code: '335(1)',
        original: { prompt: '$\\triangle ABC$ において $a = 13, \\ b = 12, \\ c = 5$ のとき、角 $A$ は鋭角、直角、鈍角のどれか。', answer: '直角' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [5, 4, 3],
            [17, 15, 8],
            [25, 24, 7],
            [10, 8, 6],
          ];
          const [a, b, c] = pick(rng, triples);
          return { prompt: `$\\triangle ABC$ において $a = ${a}, \\ b = ${b}, \\ c = ${c}$ のとき、角 $A$ は鋭角、直角、鈍角のどれか。`, answer: '直角' };
        },
      },
      {
        code: '335(2)',
        original: { prompt: '$\\triangle ABC$ において $a = 5, \\ b = 4, \\ c = 2$ のとき、角 $A$ は鋭角、直角、鈍角のどれか。', answer: '鈍角' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [7, 4, 5],
            [8, 5, 6],
            [9, 5, 6],
            [6, 3, 4],
          ];
          const [a, b, c] = pick(rng, triples);
          return { prompt: `$\\triangle ABC$ において $a = ${a}, \\ b = ${b}, \\ c = ${c}$ のとき、角 $A$ は鋭角、直角、鈍角のどれか。`, answer: '鈍角' };
        },
      },
      {
        code: '335(3)',
        original: { prompt: '$\\triangle ABC$ において $a = 6, \\ b = 4, \\ c = 5$ のとき、角 $A$ は鋭角、直角、鈍角のどれか。', answer: '鋭角' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [7, 5, 6],
            [8, 6, 7],
            [9, 7, 8],
            [5, 4, 4],
          ];
          const [a, b, c] = pick(rng, triples);
          return { prompt: `$\\triangle ABC$ において $a = ${a}, \\ b = ${b}, \\ c = ${c}$ のとき、角 $A$ は鋭角、直角、鈍角のどれか。`, answer: '鋭角' };
        },
      },
      {
        code: '336',
        original: { prompt: '$a = 13, \\ b = 8, \\ c = 11$ である $\\triangle ABC$ は鋭角三角形、直角三角形、鈍角三角形のどれか。', answer: '鋭角三角形' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$a = 10, \\ b = 7, \\ c = 8$ である $\\triangle ABC$ は鋭角三角形、直角三角形、鈍角三角形のどれか。', answer: '鋭角三角形' },
              { prompt: '$a = 11, \\ b = 6, \\ c = 8$ である $\\triangle ABC$ は鋭角三角形、直角三角形、鈍角三角形のどれか。', answer: '鈍角三角形' },
              { prompt: '$a = 15, \\ b = 9, \\ c = 12$ である $\\triangle ABC$ は鋭角三角形、直角三角形、鈍角三角形のどれか。', answer: '直角三角形' },
              { prompt: '$a = 12, \\ b = 9, \\ c = 10$ である $\\triangle ABC$ は鋭角三角形、直角三角形、鈍角三角形のどれか。', answer: '鋭角三角形' },
            ],
            rng,
            v
          ),
      },
      {
        code: '337',
        original: {
          prompt: '$\\triangle ABC$ において $\\frac{\\sin A}{6} = \\frac{\\sin B}{7} = \\frac{\\sin C}{8}$ が成り立つとき、この三角形の最大の角を $\\theta$ として $\\cos\\theta$ の値を求めよ。',
          answer: '$\\cos\\theta = \\frac{1}{4}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\triangle ABC$ において $\\frac{\\sin A}{3} = \\frac{\\sin B}{5} = \\frac{\\sin C}{7}$ が成り立つとき、最大の角を $\\theta$ として $\\cos\\theta$ の値を求めよ。', answer: '$\\cos\\theta = -\\frac{1}{2}$' },
              { prompt: '$\\triangle ABC$ において $\\frac{\\sin A}{4} = \\frac{\\sin B}{5} = \\frac{\\sin C}{6}$ が成り立つとき、最大の角を $\\theta$ として $\\cos\\theta$ の値を求めよ。', answer: '$\\cos\\theta = \\frac{1}{8}$' },
              { prompt: '$\\triangle ABC$ において $\\frac{\\sin A}{5} = \\frac{\\sin B}{6} = \\frac{\\sin C}{7}$ が成り立つとき、最大の角を $\\theta$ として $\\cos\\theta$ の値を求めよ。', answer: '$\\cos\\theta = \\frac{1}{5}$' },
              { prompt: '$\\triangle ABC$ において $\\frac{\\sin A}{5} = \\frac{\\sin B}{7} = \\frac{\\sin C}{8}$ が成り立つとき、最大の角を $\\theta$ として $\\cos\\theta$ の値を求めよ。', answer: '$\\cos\\theta = \\frac{1}{7}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '338(1)',
        original: {
          prompt: '$\\triangle ABC$ において $a = 2, \\ b = \\sqrt{3} - 1, \\ C = 120^\\circ$ のとき、残りの辺の長さと角の大きさを求めよ。',
          answer: '$c = \\sqrt{6}, \\ A = 45^\\circ, \\ B = 15^\\circ$',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 4]);
          return {
            prompt: `$\\triangle ABC$ において $a = ${2 * k}, \\ b = ${k}(\\sqrt{3} - 1), \\ C = 120^\\circ$ のとき、残りの辺の長さと角の大きさを求めよ。`,
            answer: `$c = ${k}\\sqrt{6}, \\ A = 45^\\circ, \\ B = 15^\\circ$`,
          };
        },
      },
      {
        code: '338(2)',
        original: {
          prompt: '$\\triangle ABC$ において $b = 2, \\ c = \\sqrt{3} - 1, \\ A = 30^\\circ$ のとき、残りの辺の長さと角の大きさを求めよ。',
          answer: '$a = \\sqrt{2}, \\ B = 135^\\circ, \\ C = 15^\\circ$',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 4]);
          return {
            prompt: `$\\triangle ABC$ において $b = ${2 * k}, \\ c = ${k}(\\sqrt{3} - 1), \\ A = 30^\\circ$ のとき、残りの辺の長さと角の大きさを求めよ。`,
            answer: `$a = ${k}\\sqrt{2}, \\ B = 135^\\circ, \\ C = 15^\\circ$`,
          };
        },
      },
    ],
  },

  // ==================== 4章 3節 3-4 面積・空間図形 (No.346〜349, 358〜359) ====================
  {
    unitId: 'P1-C4-6',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】4章 図形と計量',
    sectionTitle: '3節 三角形の面積と空間図形',
    rangeLabel: 'A問題 No.346〜349, 358〜359',
    explanation:
      '三角形の面積は **$S = \\frac{1}{2}bc\\sin A$**、内接円の半径 $r$ との関係は **$S = \\frac{1}{2}r(a + b + c)$** です。3辺が与えられたら余弦定理で $\\cos A$ を求め、$\\sin A = \\sqrt{1 - \\cos^2 A}$ から面積を出します。空間図形では必要な平面を取り出して三平方の定理と余弦定理を組み合わせます。',
    workedExample: {
      problem: '$a = 5, \\ b = 6, \\ c = 7$ の $\\triangle ABC$ の面積 $S$ と内接円の半径 $r$ を求めよ。',
      steps: [
        '余弦定理より $\\cos A = \\frac{36 + 49 - 25}{2 \\cdot 6 \\cdot 7} = \\frac{60}{84} = \\frac{5}{7}$。',
        '$\\sin A = \\sqrt{1 - \\frac{25}{49}} = \\frac{2\\sqrt{6}}{7}$ より $S = \\frac{1}{2} \\cdot 6 \\cdot 7 \\cdot \\frac{2\\sqrt{6}}{7} = 6\\sqrt{6}$。',
        '$S = \\frac{1}{2}r(5 + 6 + 7) = 9r$ より $r = \\frac{6\\sqrt{6}}{9} = \\frac{2\\sqrt{6}}{3}$。',
      ],
      answer: '$S = 6\\sqrt{6}, \\ r = \\frac{2\\sqrt{6}}{3}$',
    },
    remediationIds: ['H1-TRIG-TH-005', 'H1S-TRIG-GEO-001'],
    slots: [
      {
        code: '346(1)',
        original: { prompt: '$\\triangle ABC$ において $b = 7, \\ c = 8, \\ A = 60^\\circ$ のとき、面積 $S$ を求めよ。', answer: '$S = 14\\sqrt{3}$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [4, 6, 8, 10]);
          const c = pick(rng, [3, 5, 7, 9]);
          return {
            prompt: `$\\triangle ABC$ において $b = ${b}, \\ c = ${c}, \\ A = 60^\\circ$ のとき、面積 $S$ を求めよ。`,
            answer: `$S = ${fmtSqrtFrac(b * c, 3, 4)}$`,
          };
        },
      },
      {
        code: '346(2)',
        original: { prompt: '$\\triangle ABC$ において $a = 8, \\ c = 3, \\ B = 120^\\circ$ のとき、面積 $S$ を求めよ。', answer: '$S = 6\\sqrt{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [4, 6, 8, 10]);
          const c = pick(rng, [3, 5, 7]);
          return {
            prompt: `$\\triangle ABC$ において $a = ${a}, \\ c = ${c}, \\ B = 120^\\circ$ のとき、面積 $S$ を求めよ。`,
            answer: `$S = ${fmtSqrtFrac(a * c, 3, 4)}$`,
          };
        },
      },
      {
        code: '346(3)',
        original: { prompt: '$\\triangle ABC$ において $a = 2, \\ b = 5, \\ C = 30^\\circ$ のとき、面積 $S$ を求めよ。', answer: '$S = \\frac{5}{2}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 4, 5, 6]);
          const b = pick(rng, [5, 7, 8, 9]);
          return {
            prompt: `$\\triangle ABC$ において $a = ${a}, \\ b = ${b}, \\ C = 30^\\circ$ のとき、面積 $S$ を求めよ。`,
            answer: `$S = ${fmtFrac(a * b, 4)}$`,
          };
        },
      },
      {
        code: '346(4)',
        original: { prompt: '$\\triangle ABC$ において $a = \\sqrt{2}, \\ b = 6, \\ C = 135^\\circ$ のとき、面積 $S$ を求めよ。', answer: '$S = 3$' },
        makeSimilar: (rng) => {
          const b = pick(rng, [4, 8, 10, 12]);
          return {
            prompt: `$\\triangle ABC$ において $a = \\sqrt{2}, \\ b = ${b}, \\ C = 135^\\circ$ のとき、面積 $S$ を求めよ。`,
            answer: `$S = ${b / 2}$`,
          };
        },
      },
      {
        code: '347',
        original: { prompt: '$a = 9, \\ b = 8, \\ c = 7$ である $\\triangle ABC$ の面積 $S$ を求めよ。', answer: '$S = 12\\sqrt{5}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$a = 5, \\ b = 6, \\ c = 7$ である $\\triangle ABC$ の面積 $S$ を求めよ。', answer: '$S = 6\\sqrt{6}$' },
              { prompt: '$a = 4, \\ b = 5, \\ c = 7$ である $\\triangle ABC$ の面積 $S$ を求めよ。', answer: '$S = 4\\sqrt{6}$' },
              { prompt: '$a = 6, \\ b = 7, \\ c = 9$ である $\\triangle ABC$ の面積 $S$ を求めよ。', answer: '$S = 4\\sqrt{22}$' },
              { prompt: '$a = 5, \\ b = 7, \\ c = 8$ である $\\triangle ABC$ の面積 $S$ を求めよ。', answer: '$S = 10\\sqrt{3}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '348',
        original: {
          prompt: '円に内接する四角形 $ABCD$ において、$AB = 8, \\ BC = 4, \\ CD = 4, \\ \\angle BCD = 120^\\circ$ のとき、辺 $AD$ の長さと四角形 $ABCD$ の面積 $S$ を求めよ。',
          answer: '$AD = 4, \\ S = 12\\sqrt{3}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '円に内接する四角形 $ABCD$ において、$AB = 4, \\ BC = 2, \\ CD = 2, \\ \\angle BCD = 120^\\circ$ のとき、辺 $AD$ の長さと四角形 $ABCD$ の面積 $S$ を求めよ。',
                answer: '$AD = 2, \\ S = 3\\sqrt{3}$',
              },
              {
                prompt: '円に内接する四角形 $ABCD$ において、$AB = 6, \\ BC = 3, \\ CD = 3, \\ \\angle BCD = 120^\\circ$ のとき、辺 $AD$ の長さと四角形 $ABCD$ の面積 $S$ を求めよ。',
                answer: '$AD = 3, \\ S = \\frac{27\\sqrt{3}}{4}$',
              },
              {
                prompt: '円に内接する四角形 $ABCD$ において、$AB = 3, \\ BC = 5, \\ CD = 5, \\ \\angle B = 60^\\circ$ ではなく、$AB = 10, \\ BC = 5, \\ CD = 5, \\ \\angle BCD = 120^\\circ$ のとき、辺 $AD$ の長さと四角形 $ABCD$ の面積 $S$ を求めよ。'.replace('$AB = 3, \\ BC = 5, \\ CD = 5, \\ \\angle B = 60^\\circ$ ではなく、', ''),
                answer: '$AD = 5, \\ S = \\frac{75\\sqrt{3}}{4}$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '349',
        original: { prompt: '$a = 3, \\ b = 5, \\ c = 6$ である $\\triangle ABC$ の内接円の半径 $r$ を求めよ。', answer: '$r = \\frac{2\\sqrt{14}}{7}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$a = 5, \\ b = 6, \\ c = 7$ である $\\triangle ABC$ の内接円の半径 $r$ を求めよ。', answer: '$r = \\frac{2\\sqrt{6}}{3}$' },
              { prompt: '$a = 5, \\ b = 7, \\ c = 8$ である $\\triangle ABC$ の内接円の半径 $r$ を求めよ。', answer: '$r = \\sqrt{3}$' },
              { prompt: '$a = 4, \\ b = 5, \\ c = 7$ である $\\triangle ABC$ の内接円の半径 $r$ を求めよ。', answer: '$r = \\frac{\\sqrt{6}}{2}$' },
              { prompt: '$a = 6, \\ b = 8, \\ c = 10$ である $\\triangle ABC$ の内接円の半径 $r$ を求めよ。', answer: '$r = 2$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '358',
        original: {
          prompt:
            `${svgCuboid({ ef: '4', ae: '3', fg: '6', highlightAFC: true })}\n` +
            '図の直方体 $ABCD\\text{-}EFGH$ において、$EF = 4, \\ AE = 3, \\ FG = 6$ とする。\n(1) $AC, \\ AF, \\ FC$ の長さを求めよ。\n(2) $\\cos\\angle AFC$ の値を求めよ。\n(3) $\\triangle AFC$ の面積 $S$ を求めよ。',
          answer: '(1) $AC = 2\\sqrt{13}, \\ AF = 5, \\ FC = 3\\sqrt{5}$、(2) $\\cos\\angle AFC = \\frac{3\\sqrt{5}}{25}$、(3) $S = 3\\sqrt{29}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  `${svgCuboid({ ef: '2', ae: '2', fg: '4', highlightAFC: true })}\n` +
                  '図の直方体 $ABCD\\text{-}EFGH$ において、$EF = 2, \\ AE = 2, \\ FG = 4$ とする。\n(1) $AC, \\ AF, \\ FC$ の長さを求めよ。\n(2) $\\cos\\angle AFC$ の値を求めよ。\n(3) $\\triangle AFC$ の面積 $S$ を求めよ。',
                answer: '(1) $AC = 2\\sqrt{5}, \\ AF = 2\\sqrt{2}, \\ FC = 2\\sqrt{5}$、(2) $\\cos\\angle AFC = \\frac{\\sqrt{10}}{10}$、(3) $S = 6$',
              },
              {
                prompt:
                  `${svgCuboid({ ef: '3', ae: '4', fg: '3', highlightAFC: true })}\n` +
                  '図の直方体 $ABCD\\text{-}EFGH$ において、$EF = 3, \\ AE = 4, \\ FG = 3$ とする。\n(1) $AC, \\ AF, \\ FC$ の長さを求めよ。\n(2) $\\cos\\angle AFC$ の値を求めよ。\n(3) $\\triangle AFC$ の面積 $S$ を求めよ。',
                answer: '(1) $AC = 3\\sqrt{2}, \\ AF = 5, \\ FC = 5$、(2) $\\cos\\angle AFC = \\frac{16}{25}$、(3) $S = \\frac{3\\sqrt{41}}{2}$',
              },
              {
                prompt:
                  `${svgCuboid({ ef: '2', ae: '3', fg: '2', highlightAFC: true })}\n` +
                  '図の直方体 $ABCD\\text{-}EFGH$ において、$EF = 2, \\ AE = 3, \\ FG = 2$ とする。\n(1) $AC, \\ AF, \\ FC$ の長さを求めよ。\n(2) $\\cos\\angle AFC$ の値を求めよ。\n(3) $\\triangle AFC$ の面積 $S$ を求めよ。',
                answer: '(1) $AC = 2\\sqrt{2}, \\ AF = \\sqrt{13}, \\ FC = \\sqrt{13}$、(2) $\\cos\\angle AFC = \\frac{9}{13}$、(3) $S = 2\\sqrt{11}$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '359',
        original: {
          prompt:
            'すべての辺の長さが $2a$ である正四角錐 $O\\text{-}ABCD$ がある。辺 $AB, \\ CD$ の中点をそれぞれ $P, \\ Q$ とし、$\\angle POQ = \\alpha, \\ \\angle OPQ = \\beta$ とする。\n(1) $\\cos\\alpha, \\ \\cos\\beta$ の値を求めよ。\n(2) 正四角錐 $O\\text{-}ABCD$ の体積 $V$ を求めよ。',
          answer: '(1) $\\cos\\alpha = \\frac{1}{3}, \\ \\cos\\beta = \\frac{\\sqrt{3}}{3}$、(2) $V = \\frac{4\\sqrt{2}}{3}a^3$',
        },
        makeSimilar: (rng) => {
          const s = pick(rng, [2, 4, 6]);
          const vol = fmtSqrtFrac(s * s * s, 2, 6);
          return {
            prompt:
              `すべての辺の長さが $${s}$ である正四角錐 $O\\text{-}ABCD$ がある。辺 $AB, \\ CD$ の中点をそれぞれ $P, \\ Q$ とし、$\\angle POQ = \\alpha, \\ \\angle OPQ = \\beta$ とする。\n(1) $\\cos\\alpha, \\ \\cos\\beta$ の値を求めよ。\n(2) 正四角錐 $O\\text{-}ABCD$ の体積 $V$ を求めよ。`,
            answer: `(1) $\\cos\\alpha = \\frac{1}{3}, \\ \\cos\\beta = \\frac{\\sqrt{3}}{3}$、(2) $V = ${vol}$`,
          };
        },
      },
    ],
  },

  // ==================== 5章 1節 1-2 データの整理・代表値 (No.379〜382) ====================
  {
    unitId: 'P1-C5-1',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】5章 データの分析',
    sectionTitle: '1節 データの整理と代表値',
    rangeLabel: 'A問題 No.379〜382',
    explanation:
      '度数分布表では各階級の真ん中の値（**階級値**）を使って平均値や最頻値を求めます。相対度数は $\\frac{\\text{その階級の度数}}{\\text{度数の合計}}$、累積相対度数は最小の階級からの相対度数の合計です。**中央値**はデータを小さい順に並べた真ん中の値（偶数個なら中央2つの平均）です。',
    workedExample: {
      problem: '次の6個のデータの中央値と平均値を求めよ：$12, \\ 8, \\ 15, \\ 10, \\ 14, \\ 13$',
      steps: [
        '小さい順に並べ替えます：$8, \\ 10, \\ 12, \\ 13, \\ 14, \\ 15$',
        'データの個数は $6$（偶数）なので、3番目と4番目の平均：$\\frac{12 + 13}{2} = 12.5$ が中央値です。',
        '平均値は $\\frac{8 + 10 + 12 + 13 + 14 + 15}{6} = \\frac{72}{6} = 12$ です。',
      ],
      answer: '中央値 $12.5$、平均値 $12$',
    },
    remediationIds: ['H1-STAT-001', 'H1S-DATA1-001'],
    slots: [
      {
        code: '379',
        original: {
          prompt:
            '25人の生徒の反復横とびの記録（回）は次の通りである。\n$38, \\ 48, \\ 50, \\ 49, \\ 48, \\ 55, \\ 46, \\ 50, \\ 42, \\ 46, \\ 53, \\ 44, \\ 46, \\ 45, \\ 42, \\ 45, \\ 41, \\ 47, \\ 44, \\ 50, \\ 40, \\ 48, \\ 57, \\ 50, \\ 43$\n' +
            '階級の幅を $3$ 回とし、$38$ 以上 $41$ 未満から始まる度数分布表を作るとき、(1) 各階級の度数、(2) 各階級の相対度数、(3) 各階級の累積相対度数を順に求めよ。',
          answer:
            '(1) 度数：$2, \\ 4, \\ 7, \\ 5, \\ 4, \\ 2, \\ 1$（計 $25$）\n(2) 相対度数：$0.08, \\ 0.16, \\ 0.28, \\ 0.20, \\ 0.16, \\ 0.08, \\ 0.04$\n(3) 累積相対度数：$0.08, \\ 0.24, \\ 0.52, \\ 0.72, \\ 0.88, \\ 0.96, \\ 1.00$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '20人の小テストの点数（10点満点）が次の度数分布表にまとめられている。\n\n' +
                  '| 階級（点） | $0$〜$2$ | $2$〜$4$ | $4$〜$6$ | $6$〜$8$ | $8$〜$10$ |\n|---|---|---|---|---|---|\n' +
                  '| 度数（人） | $1$ | $3$ | $6$ | $7$ | $3$ |\n\n' +
                  '各階級の相対度数と累積相対度数を順に求めよ。',
                answer: '相対度数：$0.05, \\ 0.15, \\ 0.30, \\ 0.35, \\ 0.15$、累積相対度数：$0.05, \\ 0.20, \\ 0.50, \\ 0.85, \\ 1.00$',
              },
              {
                prompt:
                  '25人の通学時間（分）が次の度数分布表にまとめられている。\n\n' +
                  '| 階級（分） | $0$〜$10$ | $10$〜$20$ | $20$〜$30$ | $30$〜$40$ | $40$〜$50$ |\n|---|---|---|---|---|---|\n' +
                  '| 度数（人） | $3$ | $5$ | $8$ | $6$ | $3$ |\n\n' +
                  '各階級の相対度数と累積相対度数を順に求めよ。',
                answer: '相対度数：$0.12, \\ 0.20, \\ 0.32, \\ 0.24, \\ 0.12$、累積相対度数：$0.12, \\ 0.32, \\ 0.64, \\ 0.88, \\ 1.00$',
              },
              {
                prompt:
                  '20人の握力（kg）が次の度数分布表にまとめられている。\n\n' +
                  '| 階級（kg） | $20$〜$25$ | $25$〜$30$ | $30$〜$35$ | $35$〜$40$ |\n|---|---|---|---|---|\n' +
                  '| 度数（人） | $2$ | $7$ | $8$ | $3$ |\n\n' +
                  '各階級の相対度数と累積相対度数を順に求めよ。',
                answer: '相対度数：$0.10, \\ 0.35, \\ 0.40, \\ 0.15$、累積相対度数：$0.10, \\ 0.45, \\ 0.85, \\ 1.00$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '380',
        original: {
          prompt:
            'ある都市の12日間の最小湿度（%）は次の通りである。\n$51, \\ 32, \\ 36, \\ 72, \\ 53, \\ 56, \\ 72, \\ 58, \\ 61, \\ 55, \\ 47, \\ 61$\n' +
            '(1) このデータの平均値を求めよ。\n(2) 階級の幅を $10\\%$（$30$ 以上 $40$ 未満〜$70$ 以上 $80$ 未満）とする度数分布表を作り、度数分布表から平均値を小数第2位で四捨五入して求めよ。',
          answer: '(1) $54.5\\%$、(2) 度数：$2, \\ 1, \\ 5, \\ 2, \\ 2$、度数分布表からの平均値は約 $55.8\\%$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '10日間の最高気温（℃）は次の通りである：$22, \\ 25, \\ 18, \\ 31, \\ 24, \\ 27, \\ 29, \\ 19, \\ 26, \\ 29$\n' +
                  '(1) このデータの平均値を求めよ。\n(2) 階級幅 $5^\\circ\\mathrm{C}$（$15$〜$20, \\ 20$〜$25, \\ 25$〜$30, \\ 30$〜$35$）の度数分布表から平均値を求めよ。',
                answer: '(1) $25.0^\\circ\\mathrm{C}$、(2) 度数：$2, \\ 2, \\ 5, \\ 1$、度数分布表からの平均値は $25.0^\\circ\\mathrm{C}$',
              },
              {
                prompt:
                  '10人の1週間の読書時間（時間）は次の通りである：$2, \\ 5, \\ 7, \\ 12, \\ 8, \\ 3, \\ 9, \\ 6, \\ 14, \\ 4$\n' +
                  '(1) このデータの平均値を求めよ。\n(2) 階級幅 $5$ 時間（$0$〜$5, \\ 5$〜$10, \\ 10$〜$15$）の度数分布表から平均値を求めよ。',
                answer: '(1) $7.0$ 時間、(2) 度数：$3, \\ 5, \\ 2$、度数分布表からの平均値は $7.0$ 時間',
              },
              {
                prompt:
                  '8人のテストの点数（点）は次の通りである：$62, \\ 74, \\ 85, \\ 68, \\ 78, \\ 92, \\ 71, \\ 82$\n' +
                  '(1) このデータの平均値を求めよ。\n(2) 階級幅 $10$ 点（$60$〜$70, \\ 70$〜$80, \\ 80$〜$90, \\ 90$〜$100$）の度数分布表から平均値を求めよ。',
                answer: '(1) $76.5$ 点、(2) 度数：$2, \\ 3, \\ 2, \\ 1$、度数分布表からの平均値は $77.5$ 点',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '381(1)',
        original: { prompt: '次のデータの中央値を求めよ：$149, \\ 146, \\ 166, \\ 157, \\ 147, \\ 151$（cm）', answer: '$150\\ \\mathrm{cm}$' },
        makeSimilar: (rng) => {
          const base = randInt(rng, 145, 165);
          const arr = [base - 5, base - 3, base - 1, base + 3, base + 7, base + 12];
          const shuffled = [arr[2], arr[0], arr[5], arr[3], arr[1], arr[4]];
          return {
            prompt: `次のデータの中央値を求めよ：$${shuffled.join(', \\ ')}$（cm）`,
            answer: `$${(arr[2] + arr[3]) / 2}\\ \\mathrm{cm}$`,
          };
        },
      },
      {
        code: '381(2)',
        original: { prompt: '次のデータの中央値を求めよ：$9, \\ 6, \\ 12, \\ 11, \\ 6, \\ 10, \\ 17$（回）', answer: '$10$ 回' },
        makeSimilar: (rng) => {
          const med = randInt(rng, 8, 18);
          const arr = [med - 5, med - 4, med - 1, med, med + 2, med + 4, med + 8];
          const shuffled = [arr[2], arr[0], arr[5], arr[4], arr[1], arr[3], arr[6]];
          return {
            prompt: `次のデータの中央値を求めよ：$${shuffled.join(', \\ ')}$（回）`,
            answer: `$${med}$ 回`,
          };
        },
      },
      {
        code: '382',
        original: {
          prompt:
            '下の度数分布表は、あるクラスの生徒40人の身長（cm）をまとめたものである。このデータの最頻値を求めよ。\n\n' +
            '| 階級（cm） | $150$〜$155$ | $155$〜$160$ | $160$〜$165$ | $165$〜$170$ | $170$〜$175$ | $175$〜$180$ | $180$〜$185$ |\n|---|---|---|---|---|---|---|---|\n' +
            '| 度数（人） | $3$ | $4$ | $7$ | $11$ | $8$ | $5$ | $2$ |',
          answer: '$167.5\\ \\mathrm{cm}$',
        },
        makeSimilar: (rng) => {
          const idx = randInt(rng, 1, 4);
          const counts = [2, 5, 6, 7, 4, 3];
          counts[idx] = 13;
          const lo = 150 + idx * 5;
          return {
            prompt:
              '下の度数分布表は、生徒の身長（cm）をまとめたものである。このデータの最頻値を求めよ。\n\n' +
              '| 階級（cm） | $150$〜$155$ | $155$〜$160$ | $160$〜$165$ | $165$〜$170$ | $170$〜$175$ | $175$〜$180$ |\n|---|---|---|---|---|---|---|\n' +
              `| 度数（人） | $${counts[0]}$ | $${counts[1]}$ | $${counts[2]}$ | $${counts[3]}$ | $${counts[4]}$ | $${counts[5]}$ |`,
            answer: `$${lo + 2.5}\\ \\mathrm{cm}$`,
          };
        },
      },
    ],
  },

  // ==================== 5章 1節 3 四分位数・箱ひげ図・外れ値 (No.387〜390) ====================
  {
    unitId: 'P1-C5-2',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】5章 データの分析',
    sectionTitle: '1節 四分位数・箱ひげ図・外れ値',
    rangeLabel: 'A問題 No.387〜390',
    explanation:
      'データを小さい順に並べて4等分する区切りが**第1四分位数 $Q_1$、第2四分位数 $Q_2$（中央値）、第3四分位数 $Q_3$** です。四分位範囲は $Q_3 - Q_1$、四分位偏差は $\\frac{Q_3 - Q_1}{2}$ です。また、$Q_1 - 1.5(Q_3 - Q_1)$ 以下または $Q_3 + 1.5(Q_3 - Q_1)$ 以上の値を**外れ値**と判定します。',
    workedExample: {
      problem: '10個のデータ $10, \\ 12, \\ 14, \\ 15, \\ 16, \\ 18, \\ 20, \\ 21, \\ 22, \\ 45$ の四分位数と外れ値を求めよ。',
      steps: [
        '前半5個の中央値が $Q_1 = 14$、全体の中央値が $Q_2 = \\frac{16 + 18}{2} = 17$、後半5個の中央値が $Q_3 = 21$。',
        '四分位範囲は $Q_3 - Q_1 = 21 - 14 = 7$。',
        '上限基準は $Q_3 + 1.5 \\times 7 = 21 + 10.5 = 31.5$、下限基準は $Q_1 - 10.5 = 3.5$。',
        '$45 > 31.5$ より外れ値は $45$ です。',
      ],
      answer: '$Q_1 = 14, \\ Q_2 = 17, \\ Q_3 = 21$、外れ値は $45$',
    },
    remediationIds: ['H1S-DATA1-001', 'H1-STAT-001'],
    slots: [
      {
        code: '387',
        original: {
          prompt:
            '20人の生徒の1週間の学習時間（時間）は次の通りである。\n' +
            '$6.7, \\ 4.1, \\ 6.3, \\ 5.1, \\ 7.0, \\ 6.8, \\ 6.5, \\ 7.5, \\ 3.8, \\ 5.4, \\ 5.9, \\ 5.6, \\ 4.6, \\ 6.1, \\ 6.6, \\ 7.3, \\ 7.0, \\ 2.2, \\ 6.2, \\ 6.4$\n' +
            '(1) 第1四分位数 $Q_1$、第2四分位数 $Q_2$、第3四分位数 $Q_3$ を求めよ。\n(2) 最小値・最大値・範囲・四分位範囲を求めよ。',
          answer: '(1) $Q_1 = 5.25, \\ Q_2 = 6.25, \\ Q_3 = 6.75$（時間）、(2) 最小値 $2.2$、最大値 $7.5$、範囲 $5.3$ 時間、四分位範囲 $1.5$ 時間',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '12人の学習時間（時間）は次の通りである：$2, \\ 4, \\ 5, \\ 5, \\ 6, \\ 7, \\ 7, \\ 8, \\ 9, \\ 10, \\ 11, \\ 14$\n' +
                  '(1) $Q_1, \\ Q_2, \\ Q_3$ を求めよ。\n(2) 範囲と四分位範囲を求めよ。',
                answer: '(1) $Q_1 = 5, \\ Q_2 = 7, \\ Q_3 = 9.5$（時間）、(2) 範囲 $12$ 時間、四分位範囲 $4.5$ 時間',
              },
              {
                prompt:
                  '10人の小テストの点数（点）は次の通りである：$3, \\ 5, \\ 6, \\ 6, \\ 7, \\ 8, \\ 8, \\ 9, \\ 9, \\ 10$\n' +
                  '(1) $Q_1, \\ Q_2, \\ Q_3$ を求めよ。\n(2) 範囲と四分位範囲を求めよ。',
                answer: '(1) $Q_1 = 6, \\ Q_2 = 7.5, \\ Q_3 = 9$（点）、(2) 範囲 $7$ 点、四分位範囲 $3$ 点',
              },
              {
                prompt:
                  '12人の通学時間（分）は次の通りである：$10, \\ 12, \\ 15, \\ 18, \\ 20, \\ 22, \\ 24, \\ 25, \\ 28, \\ 30, \\ 35, \\ 42$\n' +
                  '(1) $Q_1, \\ Q_2, \\ Q_3$ を求めよ。\n(2) 範囲と四分位範囲を求めよ。',
                answer: '(1) $Q_1 = 16.5, \\ Q_2 = 23, \\ Q_3 = 29$（分）、(2) 範囲 $32$ 分、四分位範囲 $12.5$ 分',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '388',
        original: {
          prompt:
            `${svgBoxPlotCompare({ label1: '4月', b1: [8, 12.5, 15, 16.5, 20], label2: '5月', b2: [14.5, 17, 18.7, 20.2, 22.8], axisMin: 7, axisMax: 23, unit: '℃' })}\n` +
            '図はある都市の4月と5月の日平均気温の箱ひげ図である。次の(1)〜(3)が正しいか正しくないかを答えよ。\n' +
            '(1) 5月は4月に比べて範囲も四分位範囲も小さく、日ごとの気温の変化が安定している。\n' +
            '(2) どちらの月も四分位範囲は $5^\\circ\\mathrm{C}$ より小さい。\n' +
            '(3) どちらの月も気温が $16^\\circ\\mathrm{C}$ 以下の日が半分以上ある。',
          answer: '(1) 正しい、(2) 正しい、(3) 正しくない',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  `${svgBoxPlotCompare({ label1: 'A組', b1: [40, 55, 65, 75, 92], label2: 'B組', b2: [52, 64, 72, 80, 90], axisMin: 35, axisMax: 95, unit: '点' })}\n` +
                  '図はA組とB組のテストの箱ひげ図である。次の(1)〜(3)が正しいか正しくないかを答えよ。\n' +
                  '(1) B組の方が範囲が小さい。\n(2) A組の四分位範囲は $20$ 点である。\n(3) A組・B組とも $70$ 点以上の生徒が半数以上いる。',
                answer: '(1) 正しい、(2) 正しい、(3) 正しくない',
              },
              {
                prompt:
                  `${svgBoxPlotCompare({ label1: '平日', b1: [20, 35, 50, 65, 85], label2: '休日', b2: [40, 60, 75, 90, 110], axisMin: 15, axisMax: 115, unit: '分' })}\n` +
                  '図は平日と休日の学習時間の箱ひげ図である。次の(1)〜(3)が正しいか正しくないかを答えよ。\n' +
                  '(1) 平日の四分位範囲は休日の四分位範囲と同じである。\n(2) 休日の範囲は平日より大きい。\n(3) 休日の第1四分位数は平日の中央値より大きい。',
                answer: '(1) 正しい、(2) 正しい、(3) 正しい',
              },
              {
                prompt:
                  `${svgBoxPlotCompare({ label1: '10月', b1: [12, 16, 19, 21, 25], label2: '11月', b2: [7, 10, 12, 15, 18], axisMin: 5, axisMax: 27, unit: '℃' })}\n` +
                  '図は10月と11月の気温の箱ひげ図である。次の(1)〜(3)が正しいか正しくないかを答えよ。\n' +
                  '(1) 10月の最小値は11月の中央値と等しい。\n(2) どちらの月も四分位範囲は $5^\\circ\\mathrm{C}$ である。\n(3) 11月の最大値は10月の第1四分位数より小さい。',
                answer: '(1) 正しい、(2) 正しい、(3) 正しくない',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '389',
        original: {
          prompt:
            'ある野球チームの6試合の得点は次の通りである：$4, \\ 0, \\ 7, \\ 3, \\ 1, \\ 27$（点）\n' +
            '(1) 第1〜第5試合までの平均値と中央値を求めよ。\n(2) 第1〜第6試合すべての平均値と中央値を求めよ。\n(3) 極端に大きな値（外れ値）の影響を受けやすいのは平均値と中央値のどちらか。',
          answer: '(1) 平均値 $3$ 点、中央値 $3$ 点、(2) 平均値 $7$ 点、中央値 $3.5$ 点、(3) 平均値',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  'あるサッカーチームの6試合の得点は次の通りである：$1, \\ 2, \\ 0, \\ 3, \\ 4, \\ 14$（点）\n' +
                  '(1) 第1〜第5試合の平均値と中央値を求めよ。\n(2) 全6試合の平均値と中央値を求めよ。\n(3) 外れ値の影響を受けやすいのは平均値と中央値のどちらか。',
                answer: '(1) 平均値 $2$ 点、中央値 $2$ 点、(2) 平均値 $4$ 点、中央値 $2.5$ 点、(3) 平均値',
              },
              {
                prompt:
                  '6人の1日のスマホ利用時間は次の通りである：$2, \\ 3, \\ 1, \\ 4, \\ 5, \\ 21$（時間）\n' +
                  '(1) 最初の5人の平均値と中央値を求めよ。\n(2) 全6人の平均値と中央値を求めよ。\n(3) 外れ値の影響を受けやすいのはどちらか。',
                answer: '(1) 平均値 $3$ 時間、中央値 $3$ 時間、(2) 平均値 $6$ 時間、中央値 $3.5$ 時間、(3) 平均値',
              },
              {
                prompt:
                  '6日間の売上個数は次の通りである：$10, \\ 8, \\ 12, \\ 9, \\ 11, \\ 40$（個）\n' +
                  '(1) 最初の5日間の平均値と中央値を求めよ。\n(2) 全6日間の平均値と中央値を求めよ。\n(3) 外れ値の影響を受けやすいのはどちらか。',
                answer: '(1) 平均値 $10$ 個、中央値 $10$ 個、(2) 平均値 $15$ 個、中央値 $10.5$ 個、(3) 平均値',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '390',
        original: {
          prompt:
            '10日間の池の水位（cm）のデータは次の通りである：$64, \\ 59, \\ 57, \\ 60, \\ 98, \\ 76, \\ 71, \\ 72, \\ 69, \\ 65$\n' +
            '(1) 第1・第2・第3四分位数を求めよ。\n(2) 四分位範囲の $1.5$ 倍の基準により、外れ値となるデータを求めよ。',
          answer: '(1) $Q_1 = 60, \\ Q_2 = 67, \\ Q_3 = 72$（cm）、(2) $98\\ \\mathrm{cm}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '10日間の降水量（mm）のデータは次の通りである：$10, \\ 12, \\ 14, \\ 15, \\ 16, \\ 18, \\ 20, \\ 21, \\ 22, \\ 50$\n' +
                  '(1) $Q_1, \\ Q_2, \\ Q_3$ を求めよ。\n(2) 外れ値となるデータを求めよ。',
                answer: '(1) $Q_1 = 14, \\ Q_2 = 17, \\ Q_3 = 21$（mm）、(2) $50\\ \\mathrm{mm}$',
              },
              {
                prompt:
                  '10人の1か月の読書冊数は次の通りである：$2, \\ 3, \\ 4, \\ 5, \\ 6, \\ 6, \\ 7, \\ 8, \\ 8, \\ 20$\n' +
                  '(1) $Q_1, \\ Q_2, \\ Q_3$ を求めよ。\n(2) 外れ値となるデータを求めよ。',
                answer: '(1) $Q_1 = 4, \\ Q_2 = 6, \\ Q_3 = 8$（冊）、(2) $20$ 冊',
              },
              {
                prompt:
                  '10日間の来店客数は次の通りである：$30, \\ 32, \\ 34, \\ 35, \\ 36, \\ 38, \\ 40, \\ 42, \\ 44, \\ 80$\n' +
                  '(1) $Q_1, \\ Q_2, \\ Q_3$ を求めよ。\n(2) 外れ値となるデータを求めよ。',
                answer: '(1) $Q_1 = 34, \\ Q_2 = 37, \\ Q_3 = 42$（人）、(2) $80$ 人',
              },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 5章 1節4-5, 2節, 3節 分散・標準偏差・相関・仮説検定 (No.392〜395, 399, 404) ====================
  {
    unitId: 'P1-C5-3',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】5章 データの分析',
    sectionTitle: '2〜3節 分散・標準偏差・相関・仮説検定',
    rangeLabel: 'A問題 No.392〜395, 399, 404',
    explanation:
      '分散は $s^2 = \\frac{1}{n}\\sum (x_i - \\bar{x})^2 = \\overline{x^2} - (\\bar{x})^2$、標準偏差は $s = \\sqrt{s^2}$ です。変量変換 $u = ax + b$ では平均 $\\bar{u} = a\\bar{x} + b$、分散 $s_u^2 = a^2 s_x^2$、標準偏差 $s_u = |a|s_x$ となります。相関係数 $r = \\frac{s_{xy}}{s_x s_y}$ は平行移動しても変わりません。仮説検定では基準確率（例：$5\\%$）未満なら仮説を棄却します。',
    workedExample: {
      problem: '5個のデータ $2, \\ 4, \\ 6, \\ 6, \\ 7$ の分散 $s^2$ を公式 $\\overline{x^2} - (\\bar{x})^2$ を用いて求めよ。',
      steps: [
        '平均値 $\\bar{x} = \\frac{2 + 4 + 6 + 6 + 7}{5} = \\frac{25}{5} = 5$。',
        '2乗の平均 $\\overline{x^2} = \\frac{4 + 16 + 36 + 36 + 49}{5} = \\frac{141}{5} = 28.2$。',
        '分散 $s^2 = 28.2 - 5^2 = 28.2 - 25 = 3.2$。',
      ],
      answer: '$3.2$',
    },
    remediationIds: ['H1-STAT-001', 'H1-CORR-001', 'H1S-DATA2-001'],
    slots: [
      {
        code: '392',
        original: {
          prompt: '次の6個のデータ（点）の標準偏差を求めよ（$\\sqrt{2} = 1.414$ とし、小数第3位を四捨五入せよ）：$7, \\ 5, \\ 4, \\ 5, \\ 8, \\ 7$',
          answer: '$1.41$ 点（分散 $2$）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '次の5個のデータ（点）の標準偏差を求めよ：$2, \\ 4, \\ 6, \\ 8, \\ 10$', answer: '$2\\sqrt{2}$ 点（約 $2.83$ 点、分散 $8$）' },
              { prompt: '次の6個のデータ（点）の標準偏差を求めよ（$\\sqrt{2} = 1.414$）：$3, \\ 5, \\ 6, \\ 5, \\ 2, \\ 3$', answer: '$1.41$ 点（分散 $2$）' },
              { prompt: '次の5個のデータ（点）の標準偏差を求めよ（$\\sqrt{2} = 1.414$）：$4, \\ 5, \\ 6, \\ 7, \\ 8$', answer: '$1.41$ 点（分散 $2$）' },
              { prompt: '次の4個のデータ（点）の標準偏差を求めよ：$3, \\ 5, \\ 7, \\ 9$', answer: '$\\sqrt{5}$ 点（約 $2.24$ 点、分散 $5$）' },
            ],
            rng,
            v
          ),
      },
      {
        code: '393',
        original: {
          prompt:
            '下の表は20人のテストの得点（点）と人数である。このデータの標準偏差を求めよ（$\\sqrt{2} = 1.414$ とし、小数第3位を四捨五入せよ）。\n\n' +
            '| 得点 | $0$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ | $7$ | $8$ |\n|---|---|---|---|---|---|---|---|---|---|\n' +
            '| 人数 | $4$ | $1$ | $3$ | $3$ | $5$ | $2$ | $1$ | $0$ | $1$ |',
          answer: '$2.12$ 点（平均 $3$ 点、分散 $4.5$）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '下の表は10人の小テストの得点と人数である。このデータの分散と標準偏差を求めよ。\n\n' +
                  '| 得点 | $1$ | $2$ | $3$ | $4$ | $5$ |\n|---|---|---|---|---|---|\n' +
                  '| 人数 | $1$ | $2$ | $4$ | $2$ | $1$ |',
                answer: '分散 $1.2$、標準偏差 $\\frac{\\sqrt{30}}{5}$ 点（約 $1.10$ 点）',
              },
              {
                prompt:
                  '下の表は10人の小テストの得点と人数である。このデータの分散と標準偏差を求めよ。\n\n' +
                  '| 得点 | $0$ | $2$ | $4$ | $6$ |\n|---|---|---|---|---|\n' +
                  '| 人数 | $2$ | $3$ | $3$ | $2$ |',
                answer: '分散 $4.4$、標準偏差 $\\frac{\\sqrt{110}}{5}$ 点（約 $2.10$ 点）',
              },
              {
                prompt:
                  '下の表は8人の小テストの得点と人数である。このデータの分散と標準偏差を求めよ。\n\n' +
                  '| 得点 | $2$ | $4$ | $6$ |\n|---|---|---|---|\n' +
                  '| 人数 | $2$ | $4$ | $2$ |',
                answer: '分散 $2$、標準偏差 $\\sqrt{2}$ 点（約 $1.41$ 点）',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '394',
        original: {
          prompt: 'あるクラスの10日間の欠席者数（人）は次の通りである。公式 $s^2 = \\overline{x^2} - (\\bar{x})^2$ を用いて分散を求めよ。\n$4, \\ 6, \\ 3, \\ 7, \\ 9, \\ 6, \\ 5, \\ 2, \\ 3, \\ 5$',
          answer: '$4$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '5個のデータ $1, \\ 3, \\ 5, \\ 7, \\ 9$ の分散を公式 $\\overline{x^2} - (\\bar{x})^2$ を用いて求めよ。', answer: '$8$' },
              { prompt: '6個のデータ $2, \\ 4, \\ 4, \\ 6, \\ 6, \\ 8$ の分散を公式 $\\overline{x^2} - (\\bar{x})^2$ を用いて求めよ。', answer: '$\\frac{10}{3}$' },
              { prompt: '5個のデータ $3, \\ 4, \\ 5, \\ 6, \\ 7$ の分散を公式 $\\overline{x^2} - (\\bar{x})^2$ を用いて求めよ。', answer: '$2$' },
              { prompt: '8個のデータ $1, \\ 2, \\ 3, \\ 4, \\ 4, \\ 5, \\ 6, \\ 7$ の分散を公式 $\\overline{x^2} - (\\bar{x})^2$ を用いて求めよ。', answer: '$\\frac{7}{2}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '395',
        original: {
          prompt:
            '5人の試験の得点（$69, \\ 60, \\ 81, \\ 53, \\ 57$ 点）は、平均値 $64$ 点、分散 $100$、標準偏差 $10$ 点である。\n' +
            '(1) 全員の得点を $10$ 点ずつ加えたとき、新しい平均値・分散・標準偏差を求めよ。\n' +
            '(2) 全員の得点を $2$ 倍して $15$ 点を引いたとき、新しい平均値・分散・標準偏差を求めよ。',
          answer: '(1) 平均値 $74$ 点、分散 $100$、標準偏差 $10$ 点、(2) 平均値 $113$ 点、分散 $400$、標準偏差 $20$ 点',
        },
        makeSimilar: (rng) => {
          const mean = pick(rng, [50, 60, 70]);
          const sd = pick(rng, [5, 8, 12]);
          const add = pick(rng, [5, 8, 15]);
          const mul = pick(rng, [2, 3]);
          const sub = pick(rng, [10, 20]);
          return {
            prompt:
              `あるテストの得点は平均値 $${mean}$ 点、分散 $${sd * sd}$、標準偏差 $${sd}$ 点である。\n` +
              `(1) 全員の得点を $${add}$ 点ずつ加えたときの新しい平均値・分散・標準偏差を求めよ。\n` +
              `(2) 全員の得点を $${mul}$ 倍して $${sub}$ 点を引いたときの新しい平均値・分散・標準偏差を求めよ。`,
            answer: `(1) 平均値 $${mean + add}$ 点、分散 $${sd * sd}$、標準偏差 $${sd}$ 点、(2) 平均値 $${mul * mean - sub}$ 点、分散 $${mul * mul * sd * sd}$、標準偏差 $${mul * sd}$ 点`,
          };
        },
      },
      {
        code: '399',
        original: {
          prompt:
            '10人の生徒のゲームⅠとゲームⅡの得点（点）は次の通りである。\n' +
            'Ⅰ：$10, \\ 8, \\ 9, \\ 5, \\ 6, \\ 10, \\ 9, \\ 10, \\ 7, \\ 6$　／　Ⅱ：$5, \\ 5, \\ 3, \\ 10, \\ 10, \\ 4, \\ 5, \\ 7, \\ 6, \\ 5$\n' +
            '(1) ⅠとⅡの相関係数を小数第3位で四捨五入して求めよ（ただし $\\sqrt{19} \\fallingdotseq 4.359, \\ \\sqrt{24} \\fallingdotseq 4.899$）。\n' +
            '(2) 全員のゲームⅡの得点に $5$ 点を加えたとき、ⅠとⅡの相関係数はどうなるか。',
          answer: '(1) $-0.65$、(2) 変わらず $-0.65$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '5人の数学 $x$ と理科 $y$ の得点は $x: 2, 4, 6, 8, 10$、$y: 3, 5, 7, 9, 11$ である。\n' +
                  '(1) $x$ と $y$ の相関係数を求めよ。\n(2) 全員の $y$ の得点に $10$ 点を加えたとき、相関係数はどうなるか。',
                answer: '(1) $1$、(2) 変わらず $1$',
              },
              {
                prompt:
                  '4人のデータ $(x, y) = (1, 8), \\ (2, 6), \\ (3, 4), \\ (4, 2)$ について：\n' +
                  '(1) $x$ と $y$ の相関係数を求めよ。\n(2) 全員の $y$ を $3$ 倍して $5$ を引いたとき、相関係数はどうなるか。',
                answer: '(1) $-1$、(2) 変わらず $-1$',
              },
              {
                prompt:
                  '5人のデータ $(x, y) = (1, 2), \\ (2, 4), \\ (3, 4), \\ (4, 6), \\ (5, 9)$ で相関係数は約 $0.96$ である。\n' +
                  '(1) 全員の $x$ に $20$ を加えたとき、相関係数はどうなるか。\n(2) 全員の $y$ を $2$ 倍したとき、相関係数はどうなるか。',
                answer: '(1) 変わらず約 $0.96$、(2) 変わらず約 $0.96$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '404',
        original: {
          prompt:
            '冷凍食品の試作品A・Bを30人に食べ比べてもらったところ、「おいしくなった」と答えた人は A が $22$ 人、B が $18$ 人であった。\n' +
            '「味は変わっていない（確率 $\\frac{1}{2}$）」という仮説のもとで、公正なコインを30回投げる実験を5000回行ったところ、表が出た回数ごとの度数は下の表の通りであった。基準となる確率を $5\\%$ とするとき、A・Bそれぞれ「おいしくなった」と判断できるか。\n\n' +
            '| 表の回数 | $18$ | $19$ | $20$ | $21$ | $22$ | $23$ | $24$ | $25$ | $26$〜$30$ |\n|---|---|---|---|---|---|---|---|---|---|\n' +
            '| 度数 | $409$ | $233$ | $148$ | $55$ | $25$ | $10$ | $3$ | $2$ | $0$ |',
          answer: '(1) A：$22$ 回以上は $\\frac{40}{5000} = 0.8\\% < 5\\%$ より、おいしくなったと判断することができる。\n(2) B：$18$ 回以上は $\\frac{885}{5000} = 17.7\\% \\geqq 5\\%$ より、おいしくなったと判断することはできない。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  '上の30回コイン投げ5000回実験の表を用いて、基準となる確率を $5\\%$ とする。\n' +
                  '30人中「改善された」と答えた人が (1) $21$ 人のとき、(2) $19$ 人のとき、それぞれ「改善された」と判断できるか。\n\n' +
                  '| 表の回数 | $19$ | $20$ | $21$ | $22$ | $23$ | $24$ | $25$ | $26$〜$30$ |\n|---|---|---|---|---|---|---|---|---|\n' +
                  '| 度数 | $233$ | $148$ | $55$ | $25$ | $10$ | $3$ | $2$ | $0$ |',
                answer: '(1) $21$ 回以上は $\\frac{95}{5000} = 1.9\\% < 5\\%$ より判断できる。(2) $19$ 回以上は $\\frac{476}{5000} = 9.52\\% \\geqq 5\\%$ より判断できない。',
              },
              {
                prompt:
                  '30人にアンケートを行い、「新デザインの方がよい」と答えた人が $20$ 人であった。基準確率 $5\\%$ で、下の5000回シミュレーション表から新デザインの方がよいと判断できるか。\n\n' +
                  '| 表の回数 | $20$ | $21$ | $22$ | $23$ | $24$ | $25$ | $26$〜$30$ |\n|---|---|---|---|---|---|---|---|\n' +
                  '| 度数 | $148$ | $55$ | $25$ | $10$ | $3$ | $2$ | $0$ |',
                answer: '$20$ 回以上は $\\frac{243}{5000} = 4.86\\% < 5\\%$ より、新デザインの方がよいと判断することができる。',
              },
              {
                prompt:
                  '公正な硬貨を20回投げる実験を1000回行ったところ、表が15回以上出たのは21回、14回以上出たのは58回であった。基準確率 $5\\%$ のとき、ある硬貨を20回投げて表が (1) $15$ 回、(2) $14$ 回出た場合、それぞれ「表が出やすい硬貨」と判断できるか。',
                answer: '(1) $2.1\\% < 5\\%$ より判断できる、(2) $5.8\\% \\geqq 5\\%$ より判断できない',
              },
            ],
            rng,
            v
          ),
      },
    ],
  },
];
