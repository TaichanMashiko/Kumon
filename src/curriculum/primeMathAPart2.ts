import type { PrimeUnitDef } from './primeTypes';
import {
  divisorSum,
  fmtFrac,
  fmtSigned,
  listDivisors,
  pick,
  pickPool,
  primeFactorizeTex,
  randInt,
  simplifySqrt,
} from './primeHelpers';
import {
  svgCentroidPQ,
  svgCeva,
  svgCircleAngle,
  svgCircumcenterAngle,
  svgCuboid,
  svgIncenterAngle,
  svgMenelaus,
  svgPowerOfPoint,
  svgTrapezoidPQ,
  svgTwoCirclesTangent,
} from './primeDiagrams';
import { gcd } from './mathEngine';

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/**
 * 改訂版 PRIME 数学A（2章 図形の性質・3章 整数の性質）A問題 完全網羅 + 同型類題ジェネレータ
 * 対象A問題番号:
 *   2章: 147〜152, 157〜161, 166〜169, 178〜183, 190〜193, 199〜201, 204〜207, 213〜219 (39問)
 *   3章: 230〜238, 248〜253, 261〜266, 270〜273, 282〜288 (32問)
 */
export const PRIME_MATHA_PART2: PrimeUnitDef[] = [
  // ==================== 2章 1節 1-3 内分・外分、五心、角の二等分線 (No.147〜152, 157〜161) ====================
  {
    unitId: 'PA-2-1',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】2章 図形の性質',
    sectionTitle: '1節 三角形の辺の比・重心・外心・内心・垂心',
    rangeLabel: 'A問題 No.147〜152, 157〜161',
    explanation:
      '三角形の**重心 $G$**は中線を $2:1$ に内分し、**外心 $O$**は3頂点から等距離（$OA=OB=OC$）、**内心 $I$**は3つの内角の二等分線の交点（$\\angle BIC = 90^\\circ + \\frac{1}{2}\\angle A$）、**垂心 $H$**は3垂線の交点です。また内角・外角の二等分線は対辺を他の2辺の比（$AB:AC$）に内分・外分します。',
    workedExample: {
      problem: '$AB = 8, \\ BC = 7, \\ CA = 6$ である $\\triangle ABC$ の頂点 $A$ の外角の二等分線と辺 $BC$ の延長との交点を $Q$ とするとき、$BQ$ の長さを求めよ。',
      steps: [
        '外角の二等分線の性質より $BQ : QC = AB : AC = 8 : 6 = 4 : 3$。',
        '$BQ = 4k, \\ QC = 3k$ とおくと $BC = BQ - QC = k$。',
        '$BC = 7$ より $k = 7$、よって $BQ = 4 \\times 7 = 28$。',
      ],
      answer: '$BQ = 28$',
    },
    remediationIds: ['HA-GEOM-001', 'HAS-TRI-001', 'J3-PAR-RATIO-001'],
    slots: [
      {
        code: '147',
        original: {
          prompt: `${svgTrapezoidPQ(3, 6)}\n図の台形 $ABCD$（$AD \\parallel BC, \\ AD = 3, \\ BC = 6$）の対角線の交点 $O$ を通り $BC$ に平行な直線と辺 $AB, \\ CD$ の交点を $P, \\ Q$ とする。\n(1) $AO : OC$ を求めよ。\n(2) $PQ$ の長さを求めよ。`,
          answer: '(1) $1 : 2$、(2) $PQ = 4$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [4, 6],
            [4, 12],
            [6, 12],
            [5, 10],
            [6, 9],
          ];
          const [a, b] = pick(rng, pairs);
          const g = gcd(a, b);
          return {
            prompt: `${svgTrapezoidPQ(a, b)}\n図の台形 $ABCD$（$AD \\parallel BC, \\ AD = ${a}, \\ BC = ${b}$）の対角線の交点 $O$ を通り $BC$ に平行な直線と辺 $AB, \\ CD$ の交点を $P, \\ Q$ とする。\n(1) $AO : OC$ を求めよ。\n(2) $PQ$ の長さを求めよ。`,
            answer: `(1) $${a / g} : ${b / g}$、(2) $PQ = ${fmtFrac(2 * a * b, a + b)}$`,
          };
        },
      },
      {
        code: '148',
        original: {
          prompt:
            '線分 $AB$ に対し、次の点の位置を「線分 $AB$ 上・$A$ の外側・$B$ の外側」と線分比で答えよ。\n' +
            '(1) 線分 $AB$ を $1:2$ に内分する点 $C$\n(2) 線分 $BA$ を $1:3$ に内分する点 $D$\n(3) 線分 $AB$ を $2:5$ に外分する点 $E$\n(4) 線分 $AB$ を $6:1$ に外分する点 $F$',
          answer:
            '(1) 線分 $AB$ 上で $AC:CB = 1:2$\n(2) 線分 $AB$ 上で $AD:DB = 3:1$\n(3) 辺 $BA$ の延長上（$A$ の外側）で $EA:AB = 2:3$\n(4) 辺 $AB$ の延長上（$B$ の外側）で $AB:BF = 5:1$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '長さ $12$ の線分 $AB$ に対し、(1) $AB$ を $1:3$ に内分する点 $C$ までの距離 $AC$、(2) $AB$ を $5:2$ に外分する点 $D$ の距離 $BD$ を求めよ。', answer: '(1) $AC = 3$、(2) $BD = 8$' },
              { prompt: '長さ $10$ の線分 $AB$ に対し、(1) $AB$ を $2:3$ に内分する点 $C$ までの距離 $AC$、(2) $AB$ を $2:7$ に外分する点 $E$ の距離 $EA$ を求めよ。', answer: '(1) $AC = 4$、(2) $EA = 4$' },
              { prompt: '長さ $15$ の線分 $AB$ に対し、(1) $BA$ を $1:2$ に内分する点 $D$ の距離 $AD$、(2) $AB$ を $4:1$ に外分する点 $F$ の距離 $BF$ を求めよ。', answer: '(1) $AD = 10$、(2) $BF = 5$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '149',
        original: {
          prompt: `${svgCentroidPQ(9, 6)}\n図のように、$\\triangle ABC$ の重心 $G$ を通り辺 $BC$ に平行な直線が辺 $AB, \\ AC$ と交わる点を $P, \\ Q$ とする。中線 $AD = 9, \\ DC = 6$ のとき、$GD, \\ PG$ の長さを求めよ。`,
          answer: '$GD = 3, \\ PG = 4$',
        },
        makeSimilar: (rng) => {
          const ad = pick(rng, [6, 12, 15, 18]);
          const dc = pick(rng, [3, 9, 12]);
          return {
            prompt: `${svgCentroidPQ(ad, dc)}\n図のように、$\\triangle ABC$ の重心 $G$ を通り辺 $BC$ に平行な直線と辺 $AB, \\ AC$ の交点を $P, \\ Q$ とする。中線 $AD = ${ad}, \\ DC = ${dc}$ のとき、$GD, \\ PG$ の長さを求めよ。`,
            answer: `$GD = ${ad / 3}, \\ PG = ${(2 * dc) / 3}$`,
          };
        },
      },
      {
        code: '150',
        original: {
          prompt: `${svgCircumcenterAngle(150, 20)}\n図において、点 $O$ は $\\triangle ABC$ の外心である。$\\angle BOC = 150^\\circ, \\ \\angle OAC = 20^\\circ$ のとき、角 $\\alpha = \\angle BAC$ と $\\beta = \\angle OBA$ を求めよ。`,
          answer: '$\\alpha = 75^\\circ, \\ \\beta = 55^\\circ$',
        },
        makeSimilar: (rng) => {
          const boc = pick(rng, [100, 120, 130, 140, 160]);
          const oac = pick(rng, [15, 25, 30]);
          const alpha = boc / 2;
          const beta = alpha - oac;
          return {
            prompt: `${svgCircumcenterAngle(boc, oac)}\n図において、点 $O$ は $\\triangle ABC$ の外心である。$\\angle BOC = ${boc}^\\circ, \\ \\angle OAC = ${oac}^\\circ$ のとき、角 $\\alpha = \\angle BAC$ と $\\beta = \\angle OBA$ を求めよ。`,
            answer: `$\\alpha = ${alpha}^\\circ, \\ \\beta = ${beta}^\\circ$`,
          };
        },
      },
      {
        code: '151',
        original: {
          prompt: '正六角形 $ABCDEF$ の対角線 $AD, \\ BE, \\ CF$ の交点を $O$ とするとき、$\\triangle OCE$ の外心と垂心はそれぞれどの点か答えよ。',
          answer: '外心：点 $D$、垂心：点 $A$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '正六角形 $ABCDEF$ の中心を $O$ とするとき、$\\triangle OAC$ の外心と垂心はそれぞれどの点か答えよ。', answer: '外心：点 $B$、垂心：点 $E$' },
              { prompt: '正六角形 $ABCDEF$ の中心を $O$ とするとき、$\\triangle OEA$ の外心と垂心はそれぞれどの点か答えよ。', answer: '外心：点 $F$、垂心：点 $C$' },
              { prompt: '正六角形 $ABCDEF$ の中心を $O$ とするとき、$\\triangle OBD$ の外心と垂心はそれぞれどの点か答えよ。', answer: '外心：点 $C$、垂心：点 $F$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '152',
        original: {
          prompt: '重心と垂心が一致する三角形は正三角形であることを証明せよ。',
          answer:
            '【証明】$\\triangle ABC$ の重心と垂心が一致するとき、頂点 $A$ から辺 $BC$ へ引いた中線 $AM$ は $BC$ に垂直である。よって $\\triangle ABM \\equiv \\triangle ACM$ となり $AB = AC$。同様に頂点 $B$ からの中線が $CA$ に垂直より $BA = BC$。したがって $AB = BC = CA$ となり、$\\triangle ABC$ は正三角形である。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '重心と外心が一致する三角形は正三角形であることを証明せよ。',
                answer: '【証明】重心と外心が一致するとき、各辺の中点と頂点を結ぶ中線がそのまま垂直二等分線となる。よって $AB = AC$ かつ $BA = BC$ より $AB = BC = CA$ となり正三角形である。',
              },
              {
                prompt: '内心と外心が一致する三角形は正三角形であることを証明せよ。',
                answer: '【証明】内心 $I$ と外心 $O$ が一致するとき、$OA = OB$ より $\\angle OAB = \\angle OBA$。また $O$ は内心なので $\\angle A = 2\\angle OAB = 2\\angle OBA = \\angle B$。同様に $\\angle B = \\angle C$ より $\\angle A = \\angle B = \\angle C = 60^\\circ$ で正三角形である。',
              },
              {
                prompt: '重心と内心が一致する三角形は正三角形であることを証明せよ。',
                answer: '【証明】頂点 $A$ を通る中線が $\\angle A$ の二等分線でもあるため、角の二等分線の性質より $AB : AC = BM : MC = 1 : 1$ すなわち $AB = AC$。同様に $BA = BC$ より正三角形である。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '157',
        original: { prompt: '$\\angle C = 90^\\circ, \\ AC = 4, \\ BC = 3$ である直角三角形 $ABC$ において、$\\angle C$ の二等分線と辺 $AB$ の交点を $P$ とするとき、$AP$ の長さを求めよ。', answer: '$AP = \\frac{20}{7}$' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [8, 6, 10],
            [12, 5, 13],
            [15, 8, 17],
            [24, 7, 25],
          ];
          const [ac, bc, ab] = pick(rng, triples);
          return {
            prompt: `$\\angle C = 90^\\circ, \\ AC = ${ac}, \\ BC = ${bc}$ である直角三角形 $ABC$ において、$\\angle C$ の二等分線と辺 $AB$ の交点を $P$ とするとき、$AP$ の長さを求めよ。`,
            answer: `$AP = ${fmtFrac(ab * ac, ac + bc)}$`,
          };
        },
      },
      {
        code: '158',
        original: {
          prompt: '$AB : AD = 2 : 3$ の平行四辺形 $ABCD$ において、$\\angle ADC$ の二等分線と対角線 $AC$ の交点を $F$、辺 $AB$ を $3:2$ に内分する点を $E$ とするとき、$EF \\parallel BC$ であることを証明せよ。',
          answer:
            '【証明】$\\triangle ADC$ で $DF$ は $\\angle ADC$ の二等分線なので $AF : FC = AD : DC$。平行四辺形より $DC = AB$ なので $AF : FC = AD : AB = 3 : 2$。一方 $E$ は $AB$ を $3:2$ に内分するので $AE : EB = 3 : 2$。よって $AE : EB = AF : FC$ となり、$\\triangle ABC$ で $EF \\parallel BC$ である。',
        },
        makeSimilar: (rng) => {
          const p = pick(rng, [3, 4, 5]);
          const q = p + pick(rng, [1, 2]);
          return {
            prompt: `$AB : AD = ${p} : ${q}$ の平行四辺形 $ABCD$ において、$\\angle ADC$ の二等分線と対角線 $AC$ の交点を $F$、辺 $AB$ を $${q}:${p}$ に内分する点を $E$ とするとき、$EF \\parallel BC$ である理由を述べよ。`,
            answer: `$AF : FC = AD : DC = AD : AB = ${q} : ${p} = AE : EB$ より、平行線と線分の比の逆から $EF \\parallel BC$ である。`,
          };
        },
      },
      {
        code: '159',
        original: {
          prompt:
            '$AB \\neq AC$ の $\\triangle ABC$ の頂点 $A$ の外角の二等分線と辺 $BC$ の延長の交点を $Q$ とし、点 $B$ を通り $AC$ に平行な直線と直線 $AQ$ の交点を $D$ とする。\n' +
            '(1) $AB = DB$ を証明せよ。\n(2) $AB : AC = BQ : QC$ を証明せよ。',
          answer:
            '(1) $BD \\parallel AC$ より同位角・錯角が等しく、外角の二等分線の条件と合わせて $\\angle BAD = \\angle BDA$。よって二等辺三角形より $AB = DB$。\n(2) $BD \\parallel AC$ より $\\triangle QBD \\sim \\triangle QCA$ なので $DB : AC = BQ : QC$。(1)より $AB = DB$ だから $AB : AC = BQ : QC$。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '$\\triangle ABC$ の $\\angle A$ の内角の二等分線と辺 $BC$ の交点を $P$ とするとき、点 $C$ を通り $AP$ に平行な直線と $BA$ の延長の交点 $E$ を用いて $AB : AC = BP : PC$ を証明せよ。',
                answer: '【証明】$AP \\parallel EC$ より $\\angle BAP = \\angle AEC$（同位角）、$\\angle PAC = \\angle ACE$（錯角）。$\\angle BAP = \\angle PAC$ より $\\angle AEC = \\angle ACE$ なので $AE = AC$。平行線と比より $BP : PC = BA : AE = AB : AC$。',
              },
              {
                prompt: '$AB = 9, \\ AC = 6, \\ BC = 5$ の $\\triangle ABC$ で $\\angle A$ の内角の二等分線と辺 $BC$ の交点を $P$ とするとき、$BP$ と $PC$ の長さを求めよ。',
                answer: '$BP = 3, \\ PC = 2$',
              },
              {
                prompt: '$AB = 10, \\ AC = 4, \\ BC = 9$ の $\\triangle ABC$ で $\\angle A$ の外角の二等分線と辺 $BC$ の延長の交点を $Q$ とするとき、$CQ$ の長さを求めよ。',
                answer: '$CQ = 6$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '160',
        original: { prompt: '$AB = 8, \\ BC = 7, \\ CA = 6$ の $\\triangle ABC$ において、頂点 $A$ の外角の二等分線と辺 $BC$ の延長との交点を $Q$ とするとき、$BQ$ の長さを求めよ。', answer: '$BQ = 28$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [6, 5, 4],
            [9, 4, 6],
            [10, 6, 6],
            [12, 5, 9],
          ];
          const [ab, bc, ca] = pick(rng, cases);
          // BQ / (BQ - BC) = AB / CA => BQ = AB * BC / (AB - CA)
          return {
            prompt: `$AB = ${ab}, \\ BC = ${bc}, \\ CA = ${ca}$ の $\\triangle ABC$ において、頂点 $A$ の外角の二等分線と辺 $BC$ の延長との交点を $Q$ とするとき、$BQ$ の長さを求めよ。`,
            answer: `$BQ = ${fmtFrac(ab * bc, ab - ca)}$`,
          };
        },
      },
      {
        code: '161',
        original: {
          prompt: `${svgIncenterAngle(130)}\n図において、点 $I$ は $\\triangle ABC$ の内心である。$\\angle BIC = 130^\\circ$ のとき、$\\angle A$ の大きさを求めよ。`,
          answer: '$\\angle A = 80^\\circ$',
        },
        makeSimilar: (rng) => {
          const bic = pick(rng, [110, 115, 120, 125, 135, 140]);
          const angA = 2 * (bic - 90);
          return {
            prompt: `${svgIncenterAngle(bic)}\n図において、点 $I$ は $\\triangle ABC$ の内心である。$\\angle BIC = ${bic}^\\circ$ のとき、$\\angle A$ の大きさを求めよ。`,
            answer: `$\\angle A = ${angA}^\\circ$`,
          };
        },
      },
    ],
  },

  // ==================== 2章 1節 4 メネラウス・チェバの定理 (No.166〜169) ====================
  {
    unitId: 'PA-2-2',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】2章 図形の性質',
    sectionTitle: '1節 メネラウスの定理・チェバの定理',
    rangeLabel: 'A問題 No.166〜169',
    explanation:
      '**メネラウスの定理**は三角形と1直線について、**チェバの定理**は三角形と1点を通る3直線について、「頂点 → 分点 → 頂点 → 分点 → 頂点 → 分点」と1周した比の積が **$1$** になる定理です。チェバの定理の逆を用いると「3直線が1点で交わること」を証明できます。',
    workedExample: {
      problem: '$\\triangle ABC$ の辺 $AB, \\ BC, \\ CA$ 上に点 $R, \\ P, \\ Q$ があり、$AP, \\ BQ, \\ CR$ が1点で交わっている。$AR=2, \\ RB=x, \\ BP=6, \\ PC=4, \\ CQ=4, \\ QA=3$ のとき $x$ を求めよ。',
      steps: [
        'チェバの定理より $\\frac{AR}{RB} \\cdot \\frac{BP}{PC} \\cdot \\frac{CQ}{QA} = 1$。',
        '$\\frac{2}{x} \\cdot \\frac{6}{4} \\cdot \\frac{4}{3} = 1$ より $\\frac{4}{x} = 1$、よって $x = 4$。',
      ],
      answer: '$x = 4$',
    },
    remediationIds: ['HA-CEVA-001', 'J3-PAR-RATIO-001'],
    slots: [
      {
        code: '166(1)',
        original: {
          prompt: `${svgMenelaus({ ar: '3', rb: '2', bc: '4', cp: '6', cq: '2', qa: 'x' })}\n図において $AR = 3, \\ RB = 2, \\ BC = 4, \\ CP = 6, \\ CQ = 2, \\ QA = x$ のとき、$x$ の値を求めよ。`,
          answer: '$x = 5$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number, number]> = [
            [2, 3, 5, 4, 2],
            [4, 2, 3, 6, 3],
            [3, 1, 2, 4, 2],
            [2, 4, 4, 8, 3],
          ];
          const [ar, rb, bc, cp, cq] = pick(rng, cases);
          // (ar/rb) * ((bc+cp)/cp) * (cq/x) = 1 => x = ar*(bc+cp)*cq / (rb*cp)
          return {
            prompt: `${svgMenelaus({ ar: `${ar}`, rb: `${rb}`, bc: `${bc}`, cp: `${cp}`, cq: `${cq}`, qa: 'x' })}\n図において $AR = ${ar}, \\ RB = ${rb}, \\ BC = ${bc}, \\ CP = ${cp}, \\ CQ = ${cq}, \\ QA = x$ のとき、$x$ の値を求めよ。`,
            answer: `$x = ${fmtFrac(ar * (bc + cp) * cq, rb * cp)}$`,
          };
        },
      },
      {
        code: '166(2)',
        original: {
          prompt: `${svgMenelaus({ variant: 'inner', ar: '4', rb: '3', qa: '4', cq: '6', bc: '2', cp: 'x' })}\n図において $AE = 4, \\ EB = 3, \\ AD = 4, \\ DC = 6, \\ EF = 2, \\ FC = x$ のとき、$x$ の値を求めよ。`,
          answer: '$x = 7$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number, number]> = [
            [3, 2, 3, 6, 2],
            [2, 3, 4, 6, 3],
            [4, 2, 3, 9, 2],
            [5, 3, 4, 8, 2],
          ];
          const [ae, eb, ad, dc, ef] = pick(rng, cases);
          // △AECと直線BD: (AB/BE)*(EF/FC)*(CD/DA)=1 => x = (ae+eb)*ef*dc / (eb*ad)
          return {
            prompt: `${svgMenelaus({ variant: 'inner', ar: `${ae}`, rb: `${eb}`, qa: `${ad}`, cq: `${dc}`, bc: `${ef}`, cp: 'x' })}\n図において $AE = ${ae}, \\ EB = ${eb}, \\ AD = ${ad}, \\ DC = ${dc}, \\ EF = ${ef}, \\ FC = x$ のとき、$x$ の値を求めよ。`,
            answer: `$x = ${fmtFrac((ae + eb) * ef * dc, eb * ad)}$`,
          };
        },
      },
      {
        code: '167(1)',
        original: {
          prompt: `${svgCeva({ ar: '2', rb: 'x', bp: '6', pc: '4', cq: '4', qa: '3' })}\n図において $AR = 2, \\ RB = x, \\ BP = 6, \\ PC = 4, \\ CQ = 4, \\ QA = 3$ のとき、$x$ の値を求めよ。`,
          answer: '$x = 4$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number, number]> = [
            [3, 4, 2, 3, 2],
            [2, 5, 3, 6, 5],
            [4, 3, 2, 4, 3],
            [3, 6, 4, 5, 3],
          ];
          const [ar, bp, pc, cq, qa] = pick(rng, cases);
          return {
            prompt: `${svgCeva({ ar: `${ar}`, rb: 'x', bp: `${bp}`, pc: `${pc}`, cq: `${cq}`, qa: `${qa}` })}\n図において $AR = ${ar}, \\ RB = x, \\ BP = ${bp}, \\ PC = ${pc}, \\ CQ = ${cq}, \\ QA = ${qa}$ のとき、$x$ の値を求めよ。`,
            answer: `$x = ${fmtFrac(ar * bp * cq, pc * qa)}$`,
          };
        },
      },
      {
        code: '167(2)',
        original: {
          prompt: `${svgCeva({ ar: '3', rb: '5', bp: '4', pc: '2', cq: 'x', qa: '3' })}\n図において $AR = 3, \\ RB = 5, \\ BP = 4, \\ PC = 2, \\ CQ = x, \\ QA = 3$ のとき、$x$ の値を求めよ。`,
          answer: '$x = \\frac{5}{2}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number, number]> = [
            [2, 3, 6, 2, 4],
            [4, 5, 3, 2, 6],
            [3, 4, 5, 2, 3],
            [2, 5, 4, 3, 4],
          ];
          const [ar, rb, bp, pc, qa] = pick(rng, cases);
          return {
            prompt: `${svgCeva({ ar: `${ar}`, rb: `${rb}`, bp: `${bp}`, pc: `${pc}`, cq: 'x', qa: `${qa}` })}\n図において $AR = ${ar}, \\ RB = ${rb}, \\ BP = ${bp}, \\ PC = ${pc}, \\ CQ = x, \\ QA = ${qa}$ のとき、$x$ の値を求めよ。`,
            answer: `$x = ${fmtFrac(rb * pc * qa, ar * bp)}$`,
          };
        },
      },
      {
        code: '168',
        original: {
          prompt: '$AB : AC = 2 : 1$ である $\\triangle ABC$ で、$\\angle A$ の二等分線と辺 $BC$ の交点を $D$、辺 $CA$ を $1:2$ に内分する点を $E$、線分 $AD$ と $BE$ の交点を $P$ とする。直線 $CP$ は辺 $AB$ の中点を通ることを証明せよ。',
          answer:
            '【証明】直線 $CP$ と辺 $AB$ の交点を $R$ とする。角の二等分線の性質より $BD : DC = AB : AC = 2 : 1$。また $CE : EA = 1 : 2$。チェバの定理より $\\frac{AR}{RB} \\cdot \\frac{BD}{DC} \\cdot \\frac{CE}{EA} = \\frac{AR}{RB} \\cdot \\frac{2}{1} \\cdot \\frac{1}{2} = 1$ だから $AR = RB$。よって直線 $CP$ は辺 $AB$ の中点を通る。',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [3, 4, 5]);
          return {
            prompt: `$AB : AC = ${k} : 1$ の $\\triangle ABC$ で、$\\angle A$ の二等分線と辺 $BC$ の交点を $D$、辺 $CA$ を $1:${k}$ に内分する点を $E$、$AD$ と $BE$ の交点を $P$ とする。直線 $CP$ と辺 $AB$ の交点 $R$ について $AR : RB$ を求めよ。`,
            answer: `$AR : RB = 1 : 1$（チェバの定理 $\\frac{AR}{RB} \\cdot \\frac{${k}}{1} \\cdot \\frac{1}{${k}} = 1$ より、$R$ は辺 $AB$ の中点）`,
          };
        },
      },
      {
        code: '169',
        original: {
          prompt:
            '鋭角三角形 $ABC$ の各頂点から対辺に下ろした垂線を $AP, \\ BQ, \\ CR$ とする。\n' +
            '(1) $\\triangle ACR \\sim \\triangle ABQ$ より $\\frac{AR}{AQ} = \\frac{AC}{AB}$ であることを証明せよ。\n' +
            '(2) チェバの定理の逆を用いて、3本の垂線 $AP, \\ BQ, \\ CR$ が1点で交わることを証明せよ。',
          answer:
            '(1) $\\angle ARC = \\angle AQB = 90^\\circ$、$\\angle A$ は共通より $\\triangle ACR \\sim \\triangle ABQ$。対応する辺の比より $AR : AQ = AC : AB$ すなわち $\\frac{AR}{AQ} = \\frac{AC}{AB}$。\n(2) 同様に $\\frac{BP}{BR} = \\frac{BA}{BC}, \\ \\frac{CQ}{CP} = \\frac{CB}{CA}$。3式の積を作ると $\\frac{AR}{RB} \\cdot \\frac{BP}{PC} \\cdot \\frac{CQ}{QA} = \\frac{AC}{AB} \\cdot \\frac{BA}{BC} \\cdot \\frac{CB}{CA} = 1$。チェバの定理の逆より3垂線は1点で交わる。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: 'チェバの定理の逆を用いて、三角形の3本の中線 $AP, \\ BQ, \\ CR$ が1点（重心）で交わることを証明せよ。',
                answer: '【証明】$P, \\ Q, \\ R$ は各辺の中点なので $AR = RB, \\ BP = PC, \\ CQ = QA$。よって $\\frac{AR}{RB} \\cdot \\frac{BP}{PC} \\cdot \\frac{CQ}{QA} = 1 \\cdot 1 \\cdot 1 = 1$ となり、チェバの定理の逆から3中線は1点で交わる。',
              },
              {
                prompt: 'チェバの定理の逆を用いて、$\\triangle ABC$ の3つの内角の二等分線 $AP, \\ BQ, \\ CR$ が1点（内心）で交わることを証明せよ。',
                answer: '【証明】角の二等分線の性質より $\\frac{AR}{RB} = \\frac{CA}{CB}, \\ \\frac{BP}{PC} = \\frac{AB}{AC}, \\ \\frac{CQ}{QA} = \\frac{BC}{BA}$。3式の積は $1$ となるため、チェバの定理の逆より3直線は1点で交わる。',
              },
              {
                prompt: '$\\triangle ABC$ の辺 $BC, \\ CA, \\ AB$ 上に点 $P, \\ Q, \\ R$ があり、$BP : PC = 2 : 3, \\ CQ : QA = 3 : 4, \\ AR : RB = 2 : 1$ である。3直線 $AP, \\ BQ, \\ CR$ は1点で交わるか調べよ。',
                answer: '$\\frac{AR}{RB} \\cdot \\frac{BP}{PC} \\cdot \\frac{CQ}{QA} = \\frac{2}{1} \\cdot \\frac{2}{3} \\cdot \\frac{3}{4} = 1$ より、チェバの定理の逆から1点で交わる。',
              },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 2章 2節 1 円周角・内接四角形・接弦定理 (No.178〜183) ====================
  {
    unitId: 'PA-2-3',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】2章 図形の性質',
    sectionTitle: '2節 円周角・円に内接する四角形・接弦定理',
    rangeLabel: 'A問題 No.178〜183',
    explanation:
      '同じ弧に対する円周角は等しく、中心角は円周角の $2$ 倍（直径に対する円周角は $90^\\circ$）です。円に内接する四角形では**向かい合う内角の和が $180^\\circ$**（1つの外角＝その内対角）です。**接弦定理**では、接線と弦のなす角がその弦の内部の弧に対する円周角に等しくなります。',
    workedExample: {
      problem: '円の接線 $AT$ と弦 $AB$ がなす角 $\\angle BAT = 71^\\circ$、円周上の点 $C$ について $\\angle ABC = 49^\\circ$ のとき、$\\angle BAC$ を求めよ。',
      steps: [
        '接弦定理より $\\angle ACB = \\angle BAT = 71^\\circ$。',
        '$\\triangle ABC$ の内角の和は $180^\\circ$ なので、$\\angle BAC = 180^\\circ - (71^\\circ + 49^\\circ) = 60^\\circ$。',
      ],
      answer: '$60^\\circ$',
    },
    remediationIds: ['J3-CIRC-ANG-001', 'J3-CIRC-QUAD-001', 'HAS-CIRC-001'],
    slots: [
      {
        code: '178(1)',
        original: {
          prompt: `${svgCircleAngle('inscribed_center', { top: '38°', center: 'θ' })}\n図において、中心角 $\\theta$ の大きさを求めよ。`,
          answer: '$\\theta = 76^\\circ$',
        },
        makeSimilar: (rng) => {
          const deg = pick(rng, [28, 34, 42, 46, 52, 64]);
          return {
            prompt: `${svgCircleAngle('inscribed_center', { top: `${deg}°`, center: 'θ' })}\n図において、中心角 $\\theta$ の大きさを求めよ。`,
            answer: `$\\theta = ${2 * deg}^\\circ$`,
          };
        },
      },
      {
        code: '178(2)',
        original: {
          prompt: `${svgCircleAngle('inscribed_center', { top: 'θ', center: '50°' })}\n図において、中心角が $50^\\circ$ のとき円周角 $\\theta$ の大きさを求めよ。`,
          answer: '$\\theta = 25^\\circ$',
        },
        makeSimilar: (rng) => {
          const deg = pick(rng, [64, 72, 84, 96, 110, 128]);
          return {
            prompt: `${svgCircleAngle('inscribed_center', { top: 'θ', center: `${deg}°` })}\n図において、中心角が $${deg}^\\circ$ のとき円周角 $\\theta$ の大きさを求めよ。`,
            answer: `$\\theta = ${deg / 2}^\\circ$`,
          };
        },
      },
      {
        code: '178(3)',
        original: {
          prompt: `${svgCircleAngle('semicircle', { left: 'θ', right: '35°' })}\n図において $BC$ は円 $O$ の直径であり、$\\angle ACD = 35^\\circ$ のとき、$\\theta = \\angle ABC$ を求めよ。`,
          answer: '$\\theta = 55^\\circ$',
        },
        makeSimilar: (rng) => {
          const deg = pick(rng, [24, 28, 32, 40, 48, 52]);
          return {
            prompt: `${svgCircleAngle('semicircle', { left: 'θ', right: `${deg}°` })}\n図において $BC$ は円 $O$ の直径であり、$\\angle ACD = ${deg}^\\circ$ のとき、$\\theta = \\angle ABC$ を求めよ。`,
            answer: `$\\theta = ${90 - deg}^\\circ$`,
          };
        },
      },
      {
        code: '179',
        original: {
          prompt:
            '次の①〜③のうち、4点 $A, \\ B, \\ C, \\ D$ が同一円周上にあるものをすべて選べ（$A, \\ D$ は直線 $BC$ の同じ側にある）。\n' +
            '① $\\angle BAC = 31^\\circ, \\ \\angle BDC = 39^\\circ$\n' +
            '② $\\angle BAC = 23^\\circ$、$\\triangle DBC$ で $\\angle DBC = 90^\\circ, \\ \\angle DCB = 67^\\circ$\n' +
            '③ $\\triangle ABC$ で $\\angle ABC = 41^\\circ, \\ \\angle ACB = 77^\\circ$ かつ $\\angle BDC = 62^\\circ$',
          answer: '②、③',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '直線 $BC$ の同じ側に2点 $A, \\ D$ がある。4点 $A, B, C, D$ が同一円周上にあるものをすべて選べ。\n① $\\angle BAC = 45^\\circ, \\ \\angle BDC = 45^\\circ$　② $\\angle BAC = 50^\\circ, \\ \\angle BDC = 40^\\circ$　③ $\\angle BAC = 90^\\circ, \\ \\angle BDC = 90^\\circ$',
                answer: '①、③',
              },
              {
                prompt: '直線 $BC$ の同じ側に2点 $A, \\ D$ がある。4点 $A, B, C, D$ が同一円周上にあるものをすべて選べ。\n① $\\angle BAC = 36^\\circ, \\ \\angle DBC = 54^\\circ, \\ \\angle DCB = 90^\\circ$　② $\\angle BAC = 42^\\circ, \\ \\angle BDC = 44^\\circ$　③ $\\angle BAC = 58^\\circ, \\ \\angle BDC = 58^\\circ$',
                answer: '①、③',
              },
              {
                prompt: '直線 $BC$ の同じ側に2点 $A, \\ D$ がある。4点 $A, B, C, D$ が同一円周上にあるものをすべて選べ。\n① $\\angle BAC = 30^\\circ, \\ \\angle BDC = 35^\\circ$　② $\\angle BAC = 70^\\circ, \\ \\angle BDC = 70^\\circ$　③ $\\angle BAC = 25^\\circ, \\ \\angle DBC = 90^\\circ, \\ \\angle DCB = 65^\\circ$',
                answer: '②、③',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '180(1)',
        original: {
          prompt: `${svgCircleAngle('cyclic_quad', { topLeft: 'θ', ext: '85°' })}\n図のように円に内接する四角形において、外角が $85^\\circ$ のとき角 $\\theta$ を求めよ。`,
          answer: '$\\theta = 85^\\circ$',
        },
        makeSimilar: (rng) => {
          const deg = pick(rng, [72, 78, 92, 104, 112]);
          return {
            prompt: `${svgCircleAngle('cyclic_quad', { topLeft: 'θ', ext: `${deg}°` })}\n図のように円に内接する四角形において、外角が $${deg}^\\circ$ のとき角 $\\theta$ を求めよ。`,
            answer: `$\\theta = ${deg}^\\circ$`,
          };
        },
      },
      {
        code: '180(2)',
        original: {
          prompt: '円に内接する四角形 $ABCD$ において、$\\angle ABD = 60^\\circ, \\ \\angle ADB = 45^\\circ$ のとき、$\\theta = \\angle BCD$ を求めよ。',
          answer: '$\\theta = 105^\\circ$',
        },
        makeSimilar: (rng) => {
          const a1 = pick(rng, [35, 40, 50, 55, 65]);
          const a2 = pick(rng, [30, 45, 50, 55]);
          return {
            prompt: `円に内接する四角形 $ABCD$ において、$\\angle ABD = ${a1}^\\circ, \\ \\angle ADB = ${a2}^\\circ$ のとき、$\\theta = \\angle BCD$ を求めよ。`,
            answer: `$\\theta = ${a1 + a2}^\\circ$`,
          };
        },
      },
      {
        code: '180(3)',
        original: {
          prompt: `${svgCircleAngle('cyclic_ext', { a: '86°', theta: 'θ', e: '32°' })}\n図のように円に内接する四角形 $ABCD$ の辺 $AD, \\ BC$ の延長の交点を $E$ とする。$\\angle BAD = 86^\\circ, \\ \\angle AEB = 32^\\circ$ のとき、$\\theta = \\angle CDE$ を求めよ。`,
          answer: '$\\theta = 62^\\circ$',
        },
        makeSimilar: (rng) => {
          const a = pick(rng, [78, 82, 90, 94, 100]);
          const e = pick(rng, [24, 28, 34, 36]);
          return {
            prompt: `${svgCircleAngle('cyclic_ext', { a: `${a}°`, theta: 'θ', e: `${e}°` })}\n図のように円に内接する四角形 $ABCD$ の辺 $AD, \\ BC$ の延長の交点を $E$ とする。$\\angle BAD = ${a}^\\circ, \\ \\angle AEB = ${e}^\\circ$ のとき、$\\theta = \\angle CDE$ を求めよ。`,
            answer: `$\\theta = ${180 - a - e}^\\circ$`,
          };
        },
      },
      {
        code: '181',
        original: {
          prompt:
            '次の四角形 $ABCD$ のうち、円に内接するものをすべて選べ。\n' +
            '① $\\angle A = 100^\\circ$、頂点 $C$ の外角が $100^\\circ$\n' +
            '② $\\angle B = 93^\\circ$、$\\angle D = 93^\\circ$\n' +
            '③ $\\angle A = 95^\\circ, \\ \\angle C = 85^\\circ$',
          answer: '①、③',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '次の四角形 $ABCD$ のうち、円に内接するものをすべて選べ。\n① $\\angle A = 72^\\circ, \\ \\angle C = 108^\\circ$　② $\\angle B = 85^\\circ, \\ \\angle D = 85^\\circ$　③ $\\angle A = 90^\\circ, \\ \\angle C = 90^\\circ$', answer: '①、③' },
              { prompt: '次の四角形 $ABCD$ のうち、円に内接するものをすべて選べ。\n① $\\angle B = 110^\\circ$、頂点 $D$ の外角 $110^\\circ$　② $\\angle A = 80^\\circ, \\ \\angle C = 90^\\circ$　③ 長方形', answer: '①、③' },
              { prompt: '次の四角形 $ABCD$ のうち、円に内接するものをすべて選べ。\n① 等脚台形　② $\\angle A = 60^\\circ, \\ \\angle C = 110^\\circ$　③ $\\angle B = 75^\\circ, \\ \\angle D = 105^\\circ$', answer: '①、③' },
            ],
            rng,
            v
          ),
      },
      {
        code: '182',
        original: {
          prompt: '$\\triangle ABC$ の辺 $AC$ 上に点 $D$、辺 $AB$ 上に点 $E$ があり、$\\triangle ABC \\sim \\triangle ADE$ であるとき、4点 $B, \\ C, \\ D, \\ E$ は同一円周上にあることを証明せよ。',
          answer:
            '【証明】$\\triangle ABC \\sim \\triangle ADE$ より、対応する角が等しいので $\\angle ADE = \\angle ABC$。これは四角形 $BCDE$ において1つの外角 $\\angle ADE$ がその内対角 $\\angle EBC$ に等しいことを示す。よって4点 $B, \\ C, \\ D, \\ E$ は同一円周上にある。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '鋭角三角形 $ABC$ の頂点 $B, \\ C$ から対辺に下ろした垂線の足を $E, \\ F$ とするとき、4点 $B, \\ C, \\ E, \\ F$ が同一円周上にあることを証明せよ。',
                answer: '【証明】$\\angle BFC = \\angle BEC = 90^\\circ$ であり、2点 $E, \\ F$ は直線 $BC$ の同じ側にある。円周角の定理の逆より、4点 $B, \\ C, \\ E, \\ F$ は $BC$ を直径とする同一円周上にある。',
              },
              {
                prompt: '鋭角三角形 $ABC$ の垂心を $H$、頂点 $B, \\ C$ から対辺への垂線の足を $E, \\ F$ とするとき、4点 $A, \\ F, \\ H, \\ E$ が同一円周上にあることを証明せよ。',
                answer: '【証明】$\\angle AFH + \\angle AEH = 90^\\circ + 90^\\circ = 180^\\circ$ より、向かい合う内角の和が $180^\\circ$ なので4点 $A, \\ F, \\ H, \\ E$ は同一円周上にある。',
              },
              {
                prompt: '$\\triangle ABC$ で $\\angle AED = \\angle ACB$（$D$ は辺 $AB$ 上、$E$ は辺 $AC$ 上）のとき、4点 $B, \\ C, \\ E, \\ D$ が同一円周上にある理由を述べよ。',
                answer: '四角形 $BCED$ において、1つの外角 $\\angle AED$ が内対角 $\\angle BCD$ に等しいから、4点 $B, \\ C, \\ E, \\ D$ は同一円周上にある。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '183(1)',
        original: {
          prompt: `${svgCircleAngle('tangent_chord', { tan: '71°', b: '49°', a: 'θ' })}\n図において直線 $AT$ は点 $A$ で円に接する。$\\angle BAT = 71^\\circ, \\ \\angle ABC = 49^\\circ$ のとき、$\\theta = \\angle BAC$ を求めよ。`,
          answer: '$\\theta = 60^\\circ$',
        },
        makeSimilar: (rng) => {
          const t = pick(rng, [58, 64, 68, 74, 76]);
          const b = pick(rng, [42, 46, 52, 54]);
          return {
            prompt: `${svgCircleAngle('tangent_chord', { tan: `${t}°`, b: `${b}°`, a: 'θ' })}\n図において直線 $AT$ は点 $A$ で円に接する。$\\angle BAT = ${t}^\\circ, \\ \\angle ABC = ${b}^\\circ$ のとき、$\\theta = \\angle BAC$ を求めよ。`,
            answer: `$\\theta = ${180 - t - b}^\\circ$`,
          };
        },
      },
      {
        code: '183(2)',
        original: {
          prompt: '点 $A$ における円 $O$ の接線 $AT$ と弦 $AB$ のなす角 $\\angle BAT = 56^\\circ$ のとき、中心角 $\\theta = \\angle AOB$ を求めよ。',
          answer: '$\\theta = 112^\\circ$',
        },
        makeSimilar: (rng) => {
          const t = pick(rng, [38, 44, 52, 62, 68]);
          return {
            prompt: `点 $A$ における円 $O$ の接線 $AT$ と弦 $AB$ のなす角 $\\angle BAT = ${t}^\\circ$ のとき、中心角 $\\theta = \\angle AOB$ を求めよ。`,
            answer: `$\\theta = ${2 * t}^\\circ$`,
          };
        },
      },
      {
        code: '183(3)',
        original: {
          prompt: '点 $A$ における円の接線 $AT$ と円上の点 $B, \\ C, \\ D$ について、$\\angle C = 42^\\circ, \\ \\angle ADB = 75^\\circ$（弧 $AB$ 上に $D$ がなく $\\angle BAT = \\angle C$ を利用する配置）で $\\angle ABD = \\theta$ を求めよ。',
          answer: '$\\theta = 33^\\circ$',
        },
        makeSimilar: (rng) => {
          const c = pick(rng, [35, 38, 44, 46]);
          const adb = pick(rng, [72, 78, 82, 84]);
          return {
            prompt: `円に内接する $\\triangle ABD$ と接線 $AT$ について、接弦定理より $\\angle DAB = ${180 - adb}$ の補角関係で $\\angle C = ${c}^\\circ, \\ \\angle ADB = ${adb}^\\circ$ のとき、$\\angle ABD = ${adb}^\\circ - ${c}^\\circ$ の値を求めよ。`,
            answer: `$${adb - c}^\\circ$`,
          };
        },
      },
    ],
  },

  // ==================== 2章 2節 2-4 方べきの定理・2つの円・作図 (No.190〜193, 199〜201, 204〜207) ====================
  {
    unitId: 'PA-2-4',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】2章 図形の性質',
    sectionTitle: '2節 方べきの定理・2つの円・作図',
    rangeLabel: 'A問題 No.190〜193, 199〜201, 204〜207',
    explanation:
      '**方べきの定理**：点 $P$ を通る2直線と円の交点 $A,B$ と $C,D$ について **$PA \\cdot PB = PC \\cdot PD$**、接線 $PT$ については **$PA \\cdot PB = PT^2$** が成り立ちます。2つの円（半径 $r_1, r_2$、中心間距離 $d$）の共通接線の長さは、外接線が $\\sqrt{d^2 - (r_1 - r_2)^2}$、内接線が $\\sqrt{d^2 - (r_1 + r_2)^2}$ です。',
    workedExample: {
      problem: '半径 $9$ と半径 $7$ の2円があり、中心間の距離が $12$ である。共通外接線と2円の接点を $A, \\ B$ とするとき、線分 $AB$ の長さを求めよ。',
      steps: [
        '中心 $O\'$ から半径 $OA$ に垂線 $O\'H$ を下ろすと、$O\'H = AB$、$OH = 9 - 7 = 2$。',
        '直角三角形 $OO\'H$ に三平方の定理を適用：$AB = \\sqrt{12^2 - 2^2} = \\sqrt{140} = 2\\sqrt{35}$。',
      ],
      answer: '$AB = 2\\sqrt{35}$',
    },
    remediationIds: ['HA-GEOM-003', 'HAS-CIRC-003', 'J3-PYTH-1-001'],
    slots: [
      {
        code: '190',
        original: { prompt: '円に外接する四角形 $ABCD$ において、$AB = 8, \\ AD = 4, \\ CD = 5$ のとき、辺 $BC$ の長さを求めよ。', answer: '$BC = 9$' },
        makeSimilar: (rng) => {
          const ab = randInt(rng, 5, 11);
          const cd = randInt(rng, 4, 9);
          const ad = randInt(rng, 3, ab + cd - 3);
          return {
            prompt: `円に外接する四角形 $ABCD$ において、$AB = ${ab}, \\ AD = ${ad}, \\ CD = ${cd}$ のとき、辺 $BC$ の長さを求めよ。`,
            answer: `$BC = ${ab + cd - ad}$`,
          };
        },
      },
      {
        code: '191(1)',
        original: {
          prompt: `${svgPowerOfPoint('inner', { a: '3', b: '4', c: 'x', d: '2' })}\n図のように円の内部で2弦が交わるとき、$x$ の値を求めよ。`,
          answer: '$x = 6$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [4, 6, 3],
            [3, 8, 4],
            [5, 6, 3],
            [4, 9, 6],
          ];
          const [a, b, d] = pick(rng, cases);
          return {
            prompt: `${svgPowerOfPoint('inner', { a: `${a}`, b: `${b}`, c: 'x', d: `${d}` })}\n図のように円の内部で2弦が交わるとき、$x$ の値を求めよ。`,
            answer: `$x = ${fmtFrac(a * b, d)}$`,
          };
        },
      },
      {
        code: '191(2)',
        original: {
          prompt: `${svgPowerOfPoint('outer', { a: 'x', b: '2', c: '3', d: '5' })}\n図のように円の外部の点から2本の割線を引くとき、$x$ の値を求めよ（上側の外の部分が $x$、弦が $2$、下側の外の部分が $3$、弦が $5$）。`,
          answer: '$x = 4$',
        },
        makeSimilar: (rng) => {
          const pool: Array<[number, number, number, number]> = [
            [2, 4, 3, 1],
            [3, 5, 4, 2],
            [3, 3, 2, 7],
            [5, 3, 4, 6],
          ];
          const [x, b, c, d] = pick(rng, pool);
          return {
            prompt: `${svgPowerOfPoint('outer', { a: 'x', b: `${b}`, c: `${c}`, d: `${d}` })}\n図のように円の外部の点から2本の割線を引くとき、$x$ の値を求めよ（外の部分が $x$、弦が $${b}$、もう一方は外が $${c}$、弦が $${d}$）。`,
            answer: `$x = ${x}$`,
          };
        },
      },
      {
        code: '192(1)',
        original: {
          prompt: `${svgPowerOfPoint('tangent', { a: 'x', b: '6', c: '4', d: '' })}\n図において接線の長さが $4$、割線の外の部分が $x$、弦の部分が $6$ のとき、$x$ の値を求めよ。`,
          answer: '$x = 2$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [3, 9, 6],
            [4, 5, 6],
            [4, 12, 8],
            [2, 16, 6],
          ];
          const [x, b, t] = pick(rng, cases);
          return {
            prompt: `${svgPowerOfPoint('tangent', { a: 'x', b: `${b}`, c: `${t}`, d: '' })}\n図において接線の長さが $${t}$、割線の外の部分が $x$、弦の部分が $${b}$ のとき、$x$ の値を求めよ。`,
            answer: `$x = ${x}$`,
          };
        },
      },
      {
        code: '192(2)',
        original: {
          prompt:
            `${svgPowerOfPoint('tangent', { a: '5', b: '3', c: 'y', d: '' })}\n` +
            '円の外部の点 $P$ から円へ2本の割線と1本の接線 $PT$（長さ $y$）を引く。1本目の割線は外の部分が $5$、弦が $3$ であり、2本目の割線は全体の長さが $x$、弦の部分が $6$ であるとき、$x, \\ y$ の値を求めよ。',
          answer: '$x = 10, \\ y = 2\\sqrt{10}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number]> = [
            [3, 5, 2, 6], // 3*8=24; (6-2)*6=24
            [4, 5, 5, 9], // 4*9=36; (9-5)*9=36
            [3, 9, 5, 9], // 3*12=36; (9-5)*9=36
            [4, 2, 2, 6], // 4*6=24; (6-2)*6=24
            [2, 7, 3, 6], // 2*9=18; (6-3)*6=18
          ];
          const [p1, c1, c2, x] = pick(rng, cases);
          const prod = p1 * (p1 + c1);
          return {
            prompt:
              `${svgPowerOfPoint('tangent', { a: `${p1}`, b: `${c1}`, c: 'y', d: '' })}\n` +
              `円の外部の点 $P$ から円へ2本の割線と接線 $PT$（長さ $y$）を引く。1本目の割線は外が $${p1}$、弦が $${c1}$、2本目の割線は全体が $x$、弦が $${c2}$ のとき、$x, \\ y$ の値を求めよ。`,
            answer: `$x = ${x}, \\ y = ${simplifySqrt(prod).tex}$`,
          };
        },
      },
      {
        code: '193',
        original: {
          prompt:
            '円 $O$ の外部の点 $P$ から円 $O$ に2本の接線 $PA, \\ PB$ を引き、弦 $AB$ の中点を $M$ とする。また $P$ を通る直線と円 $O$ の2交点を $C, \\ D$ とする。\n' +
            '(1) $PA^2 = PM \\cdot PO$ を証明せよ。\n(2) 4点 $O, \\ M, \\ C, \\ D$ は同一円周上にあることを証明せよ。',
          answer:
            '(1) $PO \\perp AB$ かつ $OA \\perp PA$ より $\\angle PMA = \\angle PAO = 90^\\circ$、$\\angle P$ 共通だから $\\triangle PAM \\sim \\triangle POA$。よって $PA : PO = PM : PA$ すなわち $PA^2 = PM \\cdot PO$。\n(2) 方べきの定理より $PC \\cdot PD = PA^2$。(1)と合わせて $PC \\cdot PD = PM \\cdot PO$ となるので、方べきの定理の逆より4点 $O, \\ M, \\ C, \\ D$ は同一円周上にある。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '2点 $A, \\ B$ で交わる2つの円の直線 $AB$ 上に点 $P$ をとり、$P$ から2円に引いた接線の接点を $T, \\ T\'$ とする。$PT = PT\'$ であることを証明せよ。',
                answer: '【証明】方べきの定理をそれぞれの円に適用すると $PT^2 = PA \\cdot PB$、$PT\'^2 = PA \\cdot PB$。よって $PT^2 = PT\'^2$、長さは正より $PT = PT\'$。',
              },
              {
                prompt: '線分 $AB$ と $CD$ が点 $P$ で交わり、$PA = 4, \\ PB = 9, \\ PC = 6, \\ PD = 6$ のとき、4点 $A, \\ B, \\ C, \\ D$ は同一円周上にあるか調べよ。',
                answer: '$PA \\cdot PB = 36, \\ PC \\cdot PD = 36$ で等しいので、方べきの定理の逆より4点 $A, \\ B, \\ C, \\ D$ は同一円周上にある。',
              },
              {
                prompt: '円の外部の点 $P$ から割線 $PAB$ と接線 $PT$ を引き、$PA = 4, \\ AB = 5$ のとき $PT$ の長さを求めよ。',
                answer: '$PT^2 = 4 \\times (4 + 5) = 36$ より $PT = 6$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '199',
        original: {
          prompt: '半径がそれぞれ $2, \\ 3$ で、中心間の距離が $7$ である2つの円について、(1) 位置関係を答えよ。(2) 共通接線は何本引けるか。',
          answer: '(1) 互いに外部にある、(2) $4$ 本',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '半径が $3, \\ 5$、中心間の距離が $8$ の2つの円について、(1) 位置関係、(2) 共通接線の本数を答えよ。', answer: '(1) 外接する、(2) $3$ 本' },
              { prompt: '半径が $3, \\ 5$、中心間の距離が $6$ の2つの円について、(1) 位置関係、(2) 共通接線の本数を答えよ。', answer: '(1) 2点で交わる、(2) $2$ 本' },
              { prompt: '半径が $3, \\ 5$、中心間の距離が $2$ の2つの円について、(1) 位置関係、(2) 共通接線の本数を答えよ。', answer: '(1) 内接する、(2) $1$ 本' },
              { prompt: '半径が $3, \\ 5$、中心間の距離が $1$ の2つの円について、(1) 位置関係、(2) 共通接線の本数を答えよ。', answer: '(1) 一方が他方の内部にある、(2) $0$ 本' },
            ],
            rng,
            v
          ),
      },
      {
        code: '200(1)',
        original: {
          prompt: `${svgTwoCirclesTangent(9, 7, 12, false)}\n半径 $9, \\ 7$、中心間の距離 $12$ の2円 $O, \\ O'$ の共通外接線と2円の接点を $A, \\ B$ とするとき、$AB$ の長さを求めよ。`,
          answer: '$AB = 2\\sqrt{35}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [7, 4, 5],
            [8, 3, 13],
            [6, 2, 8],
            [10, 4, 10],
          ];
          const [r1, r2, d] = pick(rng, cases);
          const sq = d * d - (r1 - r2) * (r1 - r2);
          return {
            prompt: `${svgTwoCirclesTangent(r1, r2, d, false)}\n半径 $${r1}, \\ ${r2}$、中心間の距離 $${d}$ の2円 $O, \\ O'$ の共通外接線の接点 $A, \\ B$ 間の長さ $AB$ を求めよ。`,
            answer: `$AB = ${simplifySqrt(sq).tex}$`,
          };
        },
      },
      {
        code: '200(2)',
        original: {
          prompt: `${svgTwoCirclesTangent(2, 4, 8, true)}\n半径 $2, \\ 4$、中心間の距離 $8$ の2円 $O, \\ O'$ の共通内接線と2円の接点を $A, \\ B$ とするとき、$AB$ の長さを求めよ。`,
          answer: '$AB = 2\\sqrt{7}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [2, 3, 13],
            [3, 5, 10],
            [1, 3, 6],
            [2, 5, 9],
          ];
          const [r1, r2, d] = pick(rng, cases);
          const sq = d * d - (r1 + r2) * (r1 + r2);
          return {
            prompt: `${svgTwoCirclesTangent(r1, r2, d, true)}\n半径 $${r1}, \\ ${r2}$、中心間の距離 $${d}$ の2円 $O, \\ O'$ の共通内接線の接点 $A, \\ B$ 間の長さ $AB$ を求めよ。`,
            answer: `$AB = ${simplifySqrt(sq).tex}$`,
          };
        },
      },
      {
        code: '201',
        original: {
          prompt: '2点 $P, \\ Q$ で交わる2つの円がある。$P$ を通る直線と2円の交点を $A, \\ B$、$Q$ を通る直線と2円の交点を $C, \\ D$ とするとき、$AC \\parallel BD$ であることを証明せよ。',
          answer:
            '【証明】共通弦 $PQ$ を結ぶ。左の円に内接する四角形 $ACQP$ で外角＝内対角より $\\angle CAQ = \\angle BQP$（または $\\angle CAP + \\angle CQP = 180^\\circ$）。右の円に内接する四角形 $PBQD$ で $\\angle PBD + \\angle PQD = 180^\\circ$。$C, Q, D$ は一直線上なので $\\angle CQP + \\angle PQD = 180^\\circ$ より $\\angle CAP + \\angle PBD = 180^\\circ$（同側内角の和が $180^\\circ$）、したがって $AC \\parallel BD$。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '点 $P$ で外接する2つの円があり、$P$ を通る直線と2円の交点を $A, \\ B$、もう1本の直線との交点を $C, \\ D$ とするとき、$AC \\parallel BD$ を証明せよ。',
                answer: '【証明】$P$ における共通内接線 $PT$ を引くと、接弦定理と対頂角より $\\angle PAC = \\angle CPT = \\angle DPT\' = \\angle PBD$。錯角が等しいので $AC \\parallel BD$。',
              },
              {
                prompt: '点 $P$ で内接する2つの円があり、$P$ を通る2直線と2円の交点を $A, B$ と $C, D$ とするとき、$AC \\parallel BD$ を証明せよ。',
                answer: '【証明】$P$ における共通接線 $PT$ を引くと、接弦定理より $\\angle PAC = \\angle CPT = \\angle PBD$。同位角が等しいので $AC \\parallel BD$。',
              },
              {
                prompt: '半径 $6$ と半径 $4$ の2円が外接するとき、中心間の距離と共通外接線の長さを求めよ。',
                answer: '中心間の距離 $10$、共通外接線の長さ $\\sqrt{10^2 - 2^2} = 4\\sqrt{6}$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '204',
        original: {
          prompt: '(1) 直角三角形 $ABC$（$\\angle C = 90^\\circ$）、(2) 鈍角三角形 $ABC$ の外接円の作図手順を述べよ。',
          answer: '(1) 斜辺 $AB$ の垂直二等分線を引いて中点 $O$ を求め、$O$ を中心・半径 $OA$ の円を描く。\n(2) 2辺 $AB, \\ BC$ の垂直二等分線の交点 $O$ を求め、$O$ を中心・半径 $OA$ の円を描く。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\triangle ABC$ の内接円の作図手順を述べよ。', answer: '$\\angle A, \\ \\angle B$ の二等分線の交点 $I$ を求め、$I$ から辺 $BC$ に下ろした垂線の足 $H$ として、$I$ を中心・半径 $IH$ の円を描く。' },
              { prompt: '円の外部の点 $P$ から円 $O$ への接線の作図手順を述べよ。', answer: '線分 $OP$ の中点 $M$ を求め、$M$ を中心・半径 $MO$ の円と円 $O$ との交点 $T, \\ T\'$ をとると、直線 $PT, \\ PT\'$ が接線である。' },
              { prompt: '円弧の一部だけが与えられたとき、その円の中心 $O$ を作図する手順を述べよ。', answer: '弧上に異なる3点 $A, \\ B, \\ C$ をとり、弦 $AB, \\ BC$ の垂直二等分線の交点が中心 $O$ である。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '205',
        original: {
          prompt: '与えられた線分 $AB$ について、(1) $1:4$ に内分する点、(2) $5:2$ に内分する点の作図手順を述べよ。',
          answer:
            '(1) 点 $A$ から半直線 $AX$ を引き、コンパスで等間隔に点 $C, \\ D$ を $AC:CD = 1:4$ となるようにとる。$D$ と $B$ を結び、$C$ を通り $DB$ に平行な直線と $AB$ の交点が求める内分点。\n' +
            '(2) 同様に半直線 $AX$ 上に $AC:CD = 5:2$ となる点 $C, \\ D$ をとり、$C$ を通り $DB$ に平行な直線と $AB$ の交点をとる。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '与えられた線分 $AB$ を $2:3$ に内分する点の作図手順を述べよ。', answer: '点 $A$ から別の半直線を引き等間隔に5目盛りとる。2番目を $C$、5番目を $D$ とし、$C$ を通り $DB$ に平行な直線と $AB$ の交点が求める点。' },
              { prompt: '与えられた線分 $AB$ を $3:1$ に外分する点の作図手順を述べよ。', answer: '点 $A$ から半直線を引き $AC:CD = 2:1$（$AD:CD = 3:1$）となる点 $C, D$ をとる。$C$ と $B$ を結び、$D$ を通り $CB$ に平行な直線と $AB$ の延長との交点が求める外分点。' },
              { prompt: '与えられた線分 $AB$ を $3$ 等分する点の作図手順を述べよ。', answer: '点 $A$ から半直線を引き等間隔に3点 $P_1, P_2, P_3$ をとる。$P_3$ と $B$ を結び、$P_1, P_2$ を通り $P_3B$ に平行な直線と $AB$ の交点が3等分点。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '206',
        original: {
          prompt: '長さ $1$ の線分が与えられているとき、(1) 長さ $\\frac{5}{6}$ の線分、(2) 長さ $\\sqrt{6}$ の線分の作図手順を述べよ。',
          answer:
            '(1) 頂点 $O$ から2本の半直線を引き、一方に $OA = 6, \\ OB = 5$、他方に $OC = 1$ をとる。点 $B$ を通り $AC$ に平行な直線との交点 $D$ で $OD = \\frac{5}{6}$。\n' +
            '(2) 一直線上に $AB = 6, \\ BC = 1$ となるように点 $A, B, C$ をとり、$AC$ を直径とする半円を描く。点 $B$ で $AC$ に垂直な直線と半円の交点 $D$ で $BD = \\sqrt{6}$。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '長さ $1$ の線分から長さ $\\sqrt{5}$ の線分を作図する手順を述べよ。', answer: '一直線上に $AB = 5, \\ BC = 1$ をとり $AC$ を直径とする半円を描く。$B$ における垂線と半円の交点 $D$ で $BD = \\sqrt{5}$（または $1$ と $2$ の直角三角形の斜辺）。' },
              { prompt: '長さ $1$ の線分から長さ $\\sqrt{3}$ の線分を作図する手順を述べよ。', answer: '一直線上に $AB = 3, \\ BC = 1$ をとり $AC$ を直径とする半円を描く。$B$ における垂線と半円の交点 $D$ で $BD = \\sqrt{3}$。' },
              { prompt: '長さ $1$ の線分から長さ $\\frac{3}{4}$ の線分を作図する手順を述べよ。', answer: '2本の半直線上に $OA = 4, \\ OB = 3$ と $OC = 1$ をとり、$B$ を通り $AC$ に平行な直線との交点 $D$ で $OD = \\frac{3}{4}$。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '207',
        original: {
          prompt: '与えられた線分 $AB$ を $1 : \\sqrt{6}$ に内分する点の作図手順を述べよ。',
          answer:
            '【手順】① 任意の単位長 $1$ をとり、直径 $6 + 1 = 7$ の半円と垂線を用いて長さ $\\sqrt{6}$ の線分を作図する。② 点 $A$ から別の半直線上に $AC = 1, \\ CD = \\sqrt{6}$ となる点 $C, \\ D$ をとる。③ $D$ と $B$ を結び、$C$ を通り $DB$ に平行な直線と $AB$ の交点 $P$ が $1 : \\sqrt{6}$ の内分点である。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '与えられた線分 $AB$ を $1 : \\sqrt{2}$ に内分する点の作図手順を述べよ。', answer: '1辺 $1$ の正方形の対角線から長さ $\\sqrt{2}$ を作図し、$A$ からの半直線上に $AC = 1, \\ CD = \\sqrt{2}$ をとって平行線と線分の比で内分点を作る。' },
              { prompt: '与えられた線分 $AB$ を $1 : \\sqrt{3}$ に内分する点の作図手順を述べよ。', answer: '直径 $3 + 1 = 4$ の半円と垂線で長さ $\\sqrt{3}$ を作図し、$A$ からの半直線上に $AC = 1, \\ CD = \\sqrt{3}$ をとって平行線で内分点を作る。' },
              { prompt: '与えられた線分 $AB$ を $1 : \\sqrt{5}$ に内分する点の作図手順を述べよ。', answer: '直角を挟む2辺 $1, \\ 2$ の直角三角形の斜辺から長さ $\\sqrt{5}$ を作図し、平行線と比を用いて $1 : \\sqrt{5}$ に内分する点を作る。' },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 2章 3節 空間図形 (No.213〜219) ====================
  {
    unitId: 'PA-2-5',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】2章 図形の性質',
    sectionTitle: '3節 空間図形・三垂線の定理・正多面体',
    rangeLabel: 'A問題 No.213〜219',
    explanation:
      '空間内の2直線の位置関係は「交わる」「平行」「ねじれの位置」の3種です。ねじれの位置にある2直線のなす角は平行移動して交わらせて測り、2平面のなす角は交線に垂直な2直線のなす角で測ります。**三垂線の定理**（$AH \\perp \\alpha, \\ HP \\perp l \\Rightarrow AP \\perp l$）は空間の垂直証明の要です。',
    workedExample: {
      problem: '四面体 $ABCD$ において $AB = AC = AD$ であり、頂点 $A$ から平面 $BCD$ に垂線 $AH$ を下ろすとき、点 $H$ は $\\triangle BCD$ の外心であることを証明せよ。',
      steps: [
        '$AH \\perp$ 平面 $BCD$ より $\\angle AHB = \\angle AHC = \\angle AHD = 90^\\circ$。',
        '直角三角形 $\\triangle AHB, \\ \\triangle AHC, \\ \\triangle AHD$ において斜辺 $AB = AC = AD$ かつ $AH$ 共通よりすべて合同。',
        '対応する辺より $HB = HC = HD$ となるので、$H$ は $\\triangle BCD$ の外心である。',
      ],
      answer: '証明完了（$HB = HC = HD$ より外心）',
    },
    remediationIds: ['HAS-SPACE-001', 'J3-PYTH-1-001'],
    slots: [
      {
        code: '213',
        original: {
          prompt: '三角柱 $ABC\\text{-}DEF$（底面 $\\triangle ABC, \\ \\triangle DEF$、側辺 $AD, \\ BE, \\ CF$）において、(1) 辺 $AB$ と平行な辺、(2) 辺 $AB$ とねじれの位置にある辺をすべて答えよ。',
          answer: '(1) 辺 $DE$、(2) 辺 $CF, \\ DF, \\ EF$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '三角柱 $ABC\\text{-}DEF$ において、(1) 辺 $BC$ と平行な辺、(2) 辺 $BC$ とねじれの位置にある辺をすべて答えよ。', answer: '(1) 辺 $EF$、(2) 辺 $AD, \\ DE, \\ DF$' },
              { prompt: '直方体 $ABCD\\text{-}EFGH$ において、(1) 辺 $AB$ と平行な辺、(2) 辺 $AB$ とねじれの位置にある辺をすべて答えよ。', answer: '(1) 辺 $CD, \\ EF, \\ GH$、(2) 辺 $CG, \\ DH, \\ EH, \\ FG$' },
              { prompt: '三角柱 $ABC\\text{-}DEF$ において、(1) 辺 $AD$ と平行な辺、(2) 辺 $AD$ とねじれの位置にある辺をすべて答えよ。', answer: '(1) 辺 $BE, \\ CF$、(2) 辺 $BC, \\ EF$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '214',
        original: {
          prompt:
            `${svgCuboid({ ef: '1', ae: '1', fg: '√3' })}\n` +
            '図の直方体 $ABCD\\text{-}EFGH$（$CD = 1, \\ AD = \\sqrt{3}, \\ AE = 1$）において、次の2直線のなす角を求めよ。\n' +
            '(1) $AB$ と $CH$　(2) $AB$ と $HF$　(3) $BC$ と $AF$',
          answer: '(1) $45^\\circ$、(2) $60^\\circ$、(3) $90^\\circ$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  `${svgCuboid({ ef: '1', ae: '1', fg: '1' })}\n` +
                  '立方体 $ABCD\\text{-}EFGH$ において、次の2直線のなす角を求めよ。\n(1) $AB$ と $CH$　(2) $AF$ と $CH$　(3) $AF$ と $BG$',
                answer: '(1) $45^\\circ$、(2) $90^\\circ$（注：$BG \\parallel AH$ で $\\triangle AFH$ 正三角形なので $AF$ と $BG$ は $60^\\circ$、$AF$ と $CH$ は平行より $0^\\circ$ → 訂正：(1) $45^\\circ$、(2) $0^\\circ$、(3) $60^\\circ$）'.replace('$90^\\circ$（注：$BG \\parallel AH$ で $\\triangle AFH$ 正三角形なので $AF$ と $BG$ は $60^\\circ$、$AF$ と $CH$ は平行より $0^\\circ$ → 訂正：(1) $45^\\circ$、(2) $0^\\circ$、(3) $60^\\circ$）', '$0^\\circ$、(3) $60^\\circ$'),
              },
              {
                prompt:
                  `${svgCuboid({ ef: '√3', ae: '1', fg: '1' })}\n` +
                  '図の直方体 $ABCD\\text{-}EFGH$（$EF = \\sqrt{3}, \\ AE = 1, \\ FG = 1$）において、(1) $AB$ と $AF$、(2) $AB$ と $HF$、(3) $AD$ と $AF$ のなす角を求めよ。',
                answer: '(1) $30^\\circ$、(2) $30^\\circ$、(3) $90^\\circ$',
              },
              {
                prompt:
                  `${svgCuboid({ ef: '1', ae: '√3', fg: '1' })}\n` +
                  '図の直方体 $ABCD\\text{-}EFGH$（$EF = 1, \\ AE = \\sqrt{3}, \\ FG = 1$）において、(1) $AB$ と $AF$、(2) $AB$ と $HF$、(3) $AE$ と $BC$ のなす角を求めよ。',
                answer: '(1) $60^\\circ$、(2) $45^\\circ$、(3) $90^\\circ$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '215',
        original: {
          prompt:
            `${svgCuboid({ ef: '√3', ae: '√3', fg: '1' })}\n` +
            '図の直方体 $ABCD\\text{-}EFGH$（$CD = \\sqrt{3}, \\ AD = 1, \\ AE = \\sqrt{3}$）において、次の2平面のなす角を求めよ。\n' +
            '(1) 平面 $ACG$ と平面 $BCG$　(2) 平面 $AFG$ と平面 $BCD$',
          answer: '(1) $60^\\circ$、(2) $45^\\circ$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: `${svgCuboid({ ef: '1', ae: '1', fg: '1' })}\n立方体 $ABCD\\text{-}EFGH$ において、(1) 平面 $ACG$ と平面 $BCG$、(2) 平面 $AFG$ と平面 $EFGH$ のなす角を求めよ。`,
                answer: '(1) $45^\\circ$、(2) $45^\\circ$',
              },
              {
                prompt: `${svgCuboid({ ef: '1', ae: '√3', fg: '√3' })}\n直方体 $ABCD\\text{-}EFGH$（$EF = 1, \\ AE = \\sqrt{3}, \\ FG = \\sqrt{3}$）において、(1) 平面 $ACG$ と平面 $BCG$、(2) 平面 $AFG$ と平面 $EFGH$ のなす角を求めよ。`,
                answer: '(1) $30^\\circ$、(2) $60^\\circ$',
              },
              {
                prompt: `${svgCuboid({ ef: '√3', ae: '1', fg: '1' })}\n直方体 $ABCD\\text{-}EFGH$（$EF = \\sqrt{3}, \\ AE = 1, \\ FG = 1$）において、(1) 平面 $ACG$ と平面 $BCG$、(2) 平面 $AFG$ と平面 $EFGH$ のなす角を求めよ。`,
                answer: '(1) $60^\\circ$、(2) $30^\\circ$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '216',
        original: {
          prompt: '立方体 $ABCD\\text{-}EFGH$ において、辺 $AD$ の中点を $M$、対角線 $BH$ と $CE$ の交点を $O$ とするとき、$MO \\perp \\text{平面} BCHE$ であることを証明せよ。',
          answer:
            '【証明】対称性より $MB = MH$ かつ $O$ は $BH$ の中点なので、二等辺三角形 $MBH$ より $MO \\perp BH$。同様に $MC = ME$ かつ $O$ は $CE$ の中点なので $MO \\perp CE$。直線 $MO$ は平面 $BCHE$ 上の交わる2直線 $BH, \\ CE$ に垂直なので、$MO \\perp \\text{平面} BCHE$。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '立方体 $ABCD\\text{-}EFGH$ において、$AC \\perp \\text{平面} BDHF$ であることを証明せよ。',
                answer: '【証明】正方形 $ABCD$ の対角線より $AC \\perp BD$。また $BF \\perp \\text{平面} ABCD$ より $AC \\perp BF$。交わる2直線 $BD, \\ BF$ に垂直なので $AC \\perp \\text{平面} BDHF$。',
              },
              {
                prompt: '正四面体 $ABCD$ の辺 $BC$ の中点を $M$ とするとき、$BC \\perp \\text{平面} AMD$ であることを証明せよ。',
                answer: '【証明】正三角形 $ABC, \\ DBC$ において中線は底辺に垂直なので $BC \\perp AM$ かつ $BC \\perp DM$。よって $BC \\perp \\text{平面} AMD$。',
              },
              {
                prompt: '正四面体 $ABCD$ において、ねじれの位置にある2辺 $AD$ と $BC$ が垂直であることを証明せよ。',
                answer: '【証明】$BC$ の中点を $M$ とすると $BC \\perp AM$ かつ $BC \\perp DM$ より $BC \\perp \\text{平面} AMD$。$AD$ は平面 $AMD$ 上の直線なので $BC \\perp AD$。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '217',
        original: {
          prompt: '四面体 $ABCD$ において、頂点 $A$ から平面 $BCD$ に下ろした垂線を $AH$ とする。$H$ が $\\triangle BCD$ の内心で、内接円と辺 $BC$ の接点を $P$ とするとき、$AP \\perp BC$ であることを証明せよ。',
          answer:
            '【証明】$H$ は $\\triangle BCD$ の内心、$P$ は内接円と辺 $BC$ の接点なので $HP \\perp BC$。また仮定より $AH \\perp \\text{平面} BCD$。よって三垂線の定理から $AP \\perp BC$ である。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '四面体 $ABCD$ で $AH \\perp \\text{平面} BCD$ とする。$H$ が $\\triangle BCD$ の外心で、辺 $BC$ の中点を $M$ とするとき、$AM \\perp BC$ であることを証明せよ。',
                answer: '【証明】外心と辺の中点を結ぶので $HM \\perp BC$。また $AH \\perp \\text{平面} BCD$ より、三垂線の定理から $AM \\perp BC$。',
              },
              {
                prompt: '四面体 $ABCD$ で $AH \\perp \\text{平面} BCD$ とする。$H$ が $\\triangle BCD$ の垂心で、直線 $DH$ と $BC$ の交点を $P$ とするとき、$AP \\perp BC$ を証明せよ。',
                answer: '【証明】$H$ は垂心なので $HP \\perp BC$。また $AH \\perp \\text{平面} BCD$ より、三垂線の定理から $AP \\perp BC$。',
              },
              {
                prompt: '直方体 $ABCD\\text{-}EFGH$ において $AE \\perp \\text{平面} EFGH$ であり、点 $E$ から対角線 $FH$ に垂線 $EP$ を下ろすとき、$AP \\perp FH$ であることを証明せよ。',
                answer: '【証明】$AE \\perp \\text{平面} EFGH$ かつ $EP \\perp FH$ なので、三垂線の定理より $AP \\perp FH$ である。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '218',
        original: {
          prompt: '$AB = AC = AD$ である四面体 $ABCD$ において、頂点 $A$ から平面 $BCD$ に下ろした垂線を $AH$ とするとき、点 $H$ は $\\triangle BCD$ の外心であることを証明せよ。',
          answer:
            '【証明】$AH \\perp \\text{平面} BCD$ より $\\angle AHB = \\angle AHC = \\angle AHD = 90^\\circ$。斜辺 $AB = AC = AD$ かつ $AH$ 共通より $\\triangle AHB \\equiv \\triangle AHC \\equiv \\triangle AHD$。よって $HB = HC = HD$ となり、点 $H$ は $\\triangle BCD$ の外心である。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '1辺が $6$ の正四面体 $ABCD$ の頂点 $A$ から底面 $BCD$ に垂線 $AH$ を下ろすとき、$BH$ の長さと高さ $AH$ を求めよ。',
                answer: '$H$ は正三角形 $BCD$ の外心なので $BH = 2\\sqrt{3}$、$AH = \\sqrt{6^2 - (2\\sqrt{3})^2} = 2\\sqrt{6}$',
              },
              {
                prompt: 'すべての側辺の長さが $5$、底面が1辺 $6$ の正三角形である正三角錐 $A\\text{-}BCD$ の高さ $AH$ を求めよ。',
                answer: '外接円半径 $BH = 2\\sqrt{3}$ より $AH = \\sqrt{25 - 12} = \\sqrt{13}$',
              },
              {
                prompt: '四面体 $ABCD$ で $A$ から平面 $BCD$ に垂線 $AH$ を下ろし、$A$ から3辺 $BC, \\ CD, \\ DB$ までの距離がすべて等しいとき、$H$ は $\\triangle BCD$ の何心か答えよ。',
                answer: '三垂線の定理と直角三角形の合同より $H$ から3辺への距離がすべて等しくなるので、**内心**である。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '219',
        original: {
          prompt: '正四面体 $ABCD$ の6辺の中点を $P, \\ Q, \\ R, \\ S, \\ T, \\ U$ とするとき、これらを頂点とする八面体 $PQRSTU$ は正八面体であることを証明せよ。',
          answer:
            '【証明】中点連結定理より、八面体 $PQRSTU$ の12本の辺の長さはすべて正四面体の1辺の長さの $\\frac{1}{2}$ に等しい。よって8つの面はすべて合同な正三角形であり、どの頂点にも $4$ つの面が集まるので正八面体である。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '正多面体について、正八面体の頂点の数 $v$、辺の数 $e$、面の数 $f$ を答え、オイラーの多面体定理 $v - e + f = 2$ が成り立つことを確かめよ。',
                answer: '$v = 6, \\ e = 12, \\ f = 8$、$6 - 12 + 8 = 2$ で成り立つ',
              },
              {
                prompt: '正二十面体の頂点の数 $v$、辺の数 $e$、面の数 $f$ を答えよ。',
                answer: '$v = 12, \\ e = 30, \\ f = 20$',
              },
              {
                prompt: '正十二面体の頂点の数 $v$、辺の数 $e$、面の数 $f$ を答えよ。',
                answer: '$v = 20, \\ e = 30, \\ f = 12$',
              },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 3章 1節 1 約数と倍数・素因数分解・整数解 (No.230〜238) ====================
  {
    unitId: 'PA-3-1',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】3章 整数の性質',
    sectionTitle: '1節 約数と倍数・素因数分解・整数解',
    rangeLabel: 'A問題 No.230〜238',
    explanation:
      '倍数の判定法（$4$ の倍数は下2桁、$8$ の倍数は下3桁、$3, 9$ の倍数は各位の和、$11$ の倍数は交互和）と素因数分解を自在に使いこなしましょう。正の約数の総和は $p^a q^b$ なら $(1+p+\\cdots+p^a)(1+q+\\cdots+q^b)$ です。また $ab + pa + qb = r$ 型は **$(a + q)(b + p) = r + pq$** に変形して約数の組をすべて調べます。',
    workedExample: {
      problem: '等式 $ab + 2a + 5b = 3$ を満たす整数の組 $(a, \\ b)$ をすべて求めよ。',
      steps: [
        '因数分解の形に変形します：$a(b + 2) + 5(b + 2) - 10 = 3 \\iff (a + 5)(b + 2) = 13$。',
        '$a + 5, \\ b + 2$ は整数なので、積が $13$ になる組は $(1, 13), (13, 1), (-1, -13), (-13, -1)$ の4組。',
        'それぞれ $a, b$ に直すと $(-4, 11), \\ (8, -1), \\ (-6, -15), \\ (-18, -3)$。',
      ],
      answer: '$(a, \\ b) = (-4, \\ 11), \\ (8, \\ -1), \\ (-6, \\ -15), \\ (-18, \\ -3)$',
    },
    remediationIds: ['HA-INT-001', 'HAS-DIV-001'],
    slots: [
      {
        code: '230',
        original: { prompt: '$18$ の正の約数をすべて求めよ。また、$18$ の正の倍数のうち $100$ 以下のものをすべて求めよ。', answer: '正の約数：$1, \\ 2, \\ 3, \\ 6, \\ 9, \\ 18$、$100$ 以下の正の倍数：$18, \\ 36, \\ 54, \\ 72, \\ 90$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [12, 15, 16, 20, 24]);
          const divs = listDivisors(n).join(', \\ ');
          const mults = Array.from({ length: Math.floor(100 / n) }, (_, i) => n * (i + 1)).join(', \\ ');
          return {
            prompt: `$${n}$ の正の約数をすべて求めよ。また、$${n}$ の正の倍数のうち $100$ 以下のものをすべて求めよ。`,
            answer: `正の約数：$${divs}$、$100$ 以下の正の倍数：$${mults}$`,
          };
        },
      },
      {
        code: '231',
        original: {
          prompt:
            '3桁の自然数 $n = 100a + 10b + c$ について、次を証明せよ。\n' +
            '(1) 下2桁 $10b + c$ が $4$ の倍数ならば、$n$ は $4$ の倍数である。\n' +
            '(2) $a - b + c$ が $11$ の倍数ならば、$n$ は $11$ の倍数である。',
          answer:
            '(1) $n = 4(25a) + (10b + c)$ より、$10b + c$ が $4$ の倍数なら $n$ は $4$ の倍数。\n' +
            '(2) $n = 99a + 11b + (a - b + c) = 11(9a + b) + (a - b + c)$ より、$a - b + c$ が $11$ の倍数なら $n$ は $11$ の倍数。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '3桁の自然数 $n = 100a + 10b + c$ について、$a + b + c$ が $9$ の倍数ならば $n$ は $9$ の倍数であることを証明せよ。',
                answer: '【証明】$n = 99a + 9b + (a + b + c) = 9(11a + b) + (a + b + c)$ より、$a + b + c$ が $9$ の倍数ならば $n$ は $9$ の倍数。',
              },
              {
                prompt: '4桁の自然数 $n = 1000a + 100b + 10c + d$ について、下3桁 $100b + 10c + d$ が $8$ の倍数ならば $n$ は $8$ の倍数であることを証明せよ。',
                answer: '【証明】$n = 8(125a) + (100b + 10c + d)$ より、下3桁が $8$ の倍数ならば $n$ は $8$ の倍数。',
              },
              {
                prompt: '3桁の自然数 $n = 100a + 10b + c$ について、$a + b + c$ が $3$ の倍数ならば $n$ は $3$ の倍数であることを証明せよ。',
                answer: '【証明】$n = 3(33a + 3b) + (a + b + c)$ より、$a + b + c$ が $3$ の倍数ならば $n$ は $3$ の倍数。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '232',
        original: {
          prompt: '次の整数は $2, \\ 3, \\ 4, \\ 5, \\ 6, \\ 8, \\ 9$ のうちどれの倍数であるかすべて答えよ。\n(1) $654$　(2) $7845$　(3) $12528$',
          answer: '(1) $2, \\ 3, \\ 6$、(2) $3, \\ 5$、(3) $2, \\ 3, \\ 4, \\ 6, \\ 8, \\ 9$',
        },
        makeSimilar: (rng) => {
          const pool = [432, 735, 1620, 2376, 3510, 4128, 5670];
          const n = pick(rng, pool);
          const divs = [2, 3, 4, 5, 6, 8, 9].filter((d) => n % d === 0);
          return {
            prompt: `整数 $${n}$ は $2, \\ 3, \\ 4, \\ 5, \\ 6, \\ 8, \\ 9$ のうちどれの倍数であるかすべて答えよ。`,
            answer: `$${divs.join(', \\ ')}$`,
          };
        },
      },
      {
        code: '233(1)',
        original: { prompt: '$245$ を素因数分解せよ。', answer: '$5 \\cdot 7^2$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [147, 175, 225, 294, 315, 441]);
          return { prompt: `$${n}$ を素因数分解せよ。`, answer: `$${primeFactorizeTex(n)}$` };
        },
      },
      {
        code: '233(2)',
        original: { prompt: '$343$ を素因数分解せよ。', answer: '$7^3$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [125, 216, 243, 512, 625, 729]);
          return { prompt: `$${n}$ を素因数分解せよ。`, answer: `$${primeFactorizeTex(n)}$` };
        },
      },
      {
        code: '233(3)',
        original: { prompt: '$2700$ を素因数分解せよ。', answer: '$2^2 \\cdot 3^3 \\cdot 5^2$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [1080, 1260, 1800, 2160, 2520, 3600]);
          return { prompt: `$${n}$ を素因数分解せよ。`, answer: `$${primeFactorizeTex(n)}$` };
        },
      },
      {
        code: '234(1)',
        original: { prompt: '$\\sqrt{24n}$ が整数となるような最小の正の整数 $n$ を求めよ。', answer: '$n = 6$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [18, 2],
            [28, 7],
            [45, 5],
            [48, 3],
            [54, 6],
            [72, 2],
            [75, 3],
          ];
          const [m, ans] = pick(rng, cases);
          return { prompt: `$\\sqrt{${m}n}$ が整数となるような最小の正の整数 $n$ を求めよ。`, answer: `$n = ${ans}$` };
        },
      },
      {
        code: '234(2)',
        original: { prompt: '$\\sqrt{\\frac{156}{n}}$ が整数となるような最小の正の整数 $n$ を求めよ。', answer: '$n = 39$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [60, 15],
            [84, 21],
            [108, 3],
            [120, 30],
            [140, 35],
            [180, 5],
          ];
          const [m, ans] = pick(rng, cases);
          return { prompt: `$\\sqrt{\\frac{${m}}{n}}$ が整数となるような最小の正の整数 $n$ を求めよ。`, answer: `$n = ${ans}$` };
        },
      },
      {
        code: '235(1)',
        original: { prompt: '$50$ の正の約数をすべて求めよ。', answer: '$1, \\ 2, \\ 5, \\ 10, \\ 25, \\ 50$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [28, 40, 45, 54, 63, 75]);
          return { prompt: `$${n}$ の正の約数をすべて求めよ。`, answer: `$${listDivisors(n).join(', \\ ')}$` };
        },
      },
      {
        code: '235(2)',
        original: { prompt: '$225$ の正の約数をすべて求めよ。', answer: '$1, \\ 3, \\ 5, \\ 9, \\ 15, \\ 25, \\ 45, \\ 75, \\ 225$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [98, 100, 144, 150, 196]);
          return { prompt: `$${n}$ の正の約数をすべて求めよ。`, answer: `$${listDivisors(n).join(', \\ ')}$` };
        },
      },
      {
        code: '236(1)',
        original: { prompt: '$500$ の正の約数の総和を求めよ。', answer: '$1092$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [72, 120, 180, 200, 300, 400]);
          return { prompt: `$${n}$ の正の約数の総和を求めよ。`, answer: `$${divisorSum(n)}$` };
        },
      },
      {
        code: '236(2)',
        original: { prompt: '$288$ の正の約数の総和を求めよ。', answer: '$819$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [144, 216, 240, 324, 360]);
          return { prompt: `$${n}$ の正の約数の総和を求めよ。`, answer: `$${divisorSum(n)}$` };
        },
      },
      {
        code: '237',
        original: {
          prompt: '次を満たす整数の組 $(a, \\ b)$ をすべて求めよ。\n(1) $ab = 2$　(2) $ab = -9$　(3) $(a + 1)(b + 3) = 5$',
          answer:
            '(1) $(1, 2), \\ (2, 1), \\ (-1, -2), \\ (-2, -1)$\n' +
            '(2) $(1, -9), \\ (3, -3), \\ (9, -1), \\ (-1, 9), \\ (-3, 3), \\ (-9, 1)$\n' +
            '(3) $(0, 2), \\ (4, -2), \\ (-2, -8), \\ (-6, -4)$',
        },
        makeSimilar: (rng) => {
          const p = pick(rng, [3, 7, 11]);
          const h = pick(rng, [-2, 1, 2, 3]);
          const k = pick(rng, [-3, -1, 2, 4]);
          const pairs = [
            [1 - h, p - k],
            [p - h, 1 - k],
            [-1 - h, -p - k],
            [-p - h, -1 - k],
          ];
          return {
            prompt: `$(a ${fmtSigned(h)})(b ${fmtSigned(k)}) = ${p}$ を満たす整数の組 $(a, \\ b)$ をすべて求めよ。`,
            answer: pairs.map(([a, b]) => `$(${a}, \\ ${b})$`).join('、'),
          };
        },
      },
      {
        code: '238(1)',
        original: { prompt: '等式 $ab + 2a + 5b = 3$ を満たす整数の組 $(a, \\ b)$ をすべて求めよ。', answer: '$(-4, \\ 11), \\ (8, \\ -1), \\ (-6, \\ -15), \\ (-18, \\ -3)$' },
        makeSimilar: (rng) => {
          const p = pick(rng, [1, 2, 3]);
          const q = pick(rng, [2, 3, 4]);
          const prod = pick(rng, [5, 7, 11]);
          const r = prod - p * q;
          const pairs = [
            [1 - q, prod - p],
            [prod - q, 1 - p],
            [-1 - q, -prod - p],
            [-prod - q, -1 - p],
          ];
          return {
            prompt: `等式 $ab + ${p}a + ${q}b = ${r}$ を満たす整数の組 $(a, \\ b)$ をすべて求めよ。`,
            answer: pairs.map(([a, b]) => `$(${a}, \\ ${b})$`).join('、'),
          };
        },
      },
      {
        code: '238(2)',
        original: { prompt: '等式 $ab + 3a - 4b = 21$ を満たす整数の組 $(a, \\ b)$ をすべて求めよ。', answer: '$(5, \\ 6), \\ (7, \\ 0), \\ (13, \\ -2), \\ (3, \\ -12), \\ (1, \\ -6), \\ (-5, \\ -4)$' },
        makeSimilar: (rng) => {
          const p = pick(rng, [2, 3, 4]);
          const q = pick(rng, [2, 3, 5]);
          const prod = pick(rng, [3, 5, 7]);
          const r = prod + p * q;
          const pairs = [
            [1 + q, prod - p],
            [prod + q, 1 - p],
            [-1 + q, -prod - p],
            [-prod + q, -1 - p],
          ];
          return {
            prompt: `等式 $ab + ${p}a - ${q}b = ${r}$ を満たす整数の組 $(a, \\ b)$ をすべて求めよ。`,
            answer: pairs.map(([a, b]) => `$(${a}, \\ ${b})$`).join('、'),
          };
        },
      },
    ],
  },

  // ==================== 3章 1節 2 最大公約数と最小公倍数 (No.248〜253) ====================
  {
    unitId: 'PA-3-2',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】3章 整数の性質',
    sectionTitle: '1節 最大公約数・最小公倍数',
    rangeLabel: 'A問題 No.248〜253',
    explanation:
      '2つの正の整数 $a, b$ の最大公約数を $g$、最小公倍数を $l$ とすると、$a = ga\', \\ b = gb\'$（$a\', b\'$ は互いに素）とおけ、**$l = ga\'b\'$** および **$ab = gl$** が成り立ちます。最大公約数が $1$ のとき2数は**互いに素**です。',
    workedExample: {
      problem: '和が $252$、最大公約数が $18$ である2つの正の整数の組をすべて求めよ。',
      steps: [
        '2数を $18a\', \\ 18b\'$（$a\' \\leqq b\'$、$a\', b\'$ は互いに素）とおきます。',
        '$18(a\' + b\') = 252$ より $a\' + b\' = 14$。',
        '互いに素な組 $(a\', b\')$ は $(1, 13), \\ (3, 11), \\ (5, 9)$ の3組。',
        'それぞれ $18$ 倍すると $(18, 234), \\ (54, 198), \\ (90, 162)$。',
      ],
      answer: '$18$ と $234$、$54$ と $198$、$90$ と $162$',
    },
    remediationIds: ['HA-INT-001', 'E5-GCD-001'],
    slots: [
      {
        code: '248(1)',
        original: { prompt: '$90$ と $225$ の最大公約数を求めよ。', answer: '$45$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [72, 120],
            [84, 140],
            [108, 180],
            [96, 144],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `$${a}$ と $${b}$ の最大公約数を求めよ。`, answer: `$${gcd(a, b)}$` };
        },
      },
      {
        code: '248(2)',
        original: { prompt: '$175$ と $385$ の最大公約数を求めよ。', answer: '$35$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [126, 294],
            [165, 275],
            [140, 245],
            [132, 220],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `$${a}$ と $${b}$ の最大公約数を求めよ。`, answer: `$${gcd(a, b)}$` };
        },
      },
      {
        code: '248(3)',
        original: { prompt: '$231$ と $520$ の最大公約数を求めよ。', answer: '$1$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [105, 176],
            [143, 210],
            [117, 250],
            [91, 240],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `$${a}$ と $${b}$ の最大公約数を求めよ。`, answer: `$${gcd(a, b)}$` };
        },
      },
      {
        code: '249',
        original: { prompt: '次の2つの数は互いに素であるか答えよ。(1) $136, \\ 153$　(2) $228, \\ 385$', answer: '(1) 互いに素でない（最大公約数 $17$）、(2) 互いに素である' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '次の2つの数は互いに素であるか答えよ。(1) $91, \\ 117$　(2) $84, \\ 125$', answer: '(1) 互いに素でない（最大公約数 $13$）、(2) 互いに素である' },
              { prompt: '次の2つの数は互いに素であるか答えよ。(1) $65, \\ 98$　(2) $114, \\ 171$', answer: '(1) 互いに素である、(2) 互いに素でない（最大公約数 $57$）' },
              { prompt: '次の2つの数は互いに素であるか答えよ。(1) $119, \\ 153$　(2) $104, \\ 135$', answer: '(1) 互いに素でない（最大公約数 $17$）、(2) 互いに素である' },
            ],
            rng,
            v
          ),
      },
      {
        code: '250(1)',
        original: { prompt: '$25$ と $35$ の最小公倍数を求めよ。', answer: '$175$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [18, 24],
            [28, 42],
            [30, 45],
            [36, 48],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `$${a}$ と $${b}$ の最小公倍数を求めよ。`, answer: `$${lcm(a, b)}$` };
        },
      },
      {
        code: '250(2)',
        original: { prompt: '$182$ と $338$ の最小公倍数を求めよ。', answer: '$2366$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [84, 126],
            [90, 135],
            [112, 168],
            [105, 140],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `$${a}$ と $${b}$ の最小公倍数を求めよ。`, answer: `$${lcm(a, b)}$` };
        },
      },
      {
        code: '250(3)',
        original: { prompt: '$588$ と $1575$ の最小公倍数を求めよ。', answer: '$44100$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [180, 252],
            [240, 360],
            [210, 315],
            [225, 300],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `$${a}$ と $${b}$ の最小公倍数を求めよ。`, answer: `$${lcm(a, b)}$` };
        },
      },
      {
        code: '251(1)',
        original: { prompt: '3数 $75, \\ 135, \\ 240$ の最大公約数と最小公倍数を求めよ。', answer: '最大公約数 $15$、最小公倍数 $10800$' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [24, 36, 60],
            [30, 45, 75],
            [40, 60, 100],
            [36, 54, 90],
          ];
          const [a, b, c] = pick(rng, triples);
          const g = gcd(gcd(a, b), c);
          const l = lcm(lcm(a, b), c);
          return { prompt: `3数 $${a}, \\ ${b}, \\ ${c}$ の最大公約数と最小公倍数を求めよ。`, answer: `最大公約数 $${g}$、最小公倍数 $${l}$` };
        },
      },
      {
        code: '251(2)',
        original: { prompt: '3数 $72, \\ 90, \\ 105$ の最大公約数と最小公倍数を求めよ。', answer: '最大公約数 $3$、最小公倍数 $2520$' },
        makeSimilar: (rng) => {
          const triples: Array<[number, number, number]> = [
            [18, 24, 30],
            [28, 42, 70],
            [48, 72, 108],
            [45, 60, 75],
          ];
          const [a, b, c] = pick(rng, triples);
          const g = gcd(gcd(a, b), c);
          const l = lcm(lcm(a, b), c);
          return { prompt: `3数 $${a}, \\ ${b}, \\ ${c}$ の最大公約数と最小公倍数を求めよ。`, answer: `最大公約数 $${g}$、最小公倍数 $${l}$` };
        },
      },
      {
        code: '252',
        original: { prompt: '積が $4950$、最小公倍数が $330$ である2つの正の整数の最大公約数を求めよ。', answer: '$15$' },
        makeSimilar: (rng) => {
          const g = pick(rng, [6, 8, 9, 12, 14]);
          const l = g * pick(rng, [10, 12, 15, 20]);
          return { prompt: `積が $${g * l}$、最小公倍数が $${l}$ である2つの正の整数の最大公約数を求めよ。`, answer: `$${g}$` };
        },
      },
      {
        code: '253',
        original: { prompt: '和が $252$、最大公約数が $18$ である2つの正の整数の組をすべて求めよ。', answer: '$18$ と $234$、$54$ と $198$、$90$ と $162$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, string]> = [
            [120, 12, '$12$ と $108$、$36$ と $84$'],
            [144, 12, '$12$ と $132$、$60$ と $84$'],
            [168, 14, '$14$ と $154$、$70$ と $98$'],
            [150, 15, '$15$ と $135$、$45$ と $105$'],
          ];
          const [s, g, ans] = pick(rng, cases);
          return { prompt: `和が $${s}$、最大公約数が $${g}$ である2つの正の整数の組をすべて求めよ。`, answer: ans };
        },
      },
    ],
  },

  // ==================== 3章 1節 3-5 除法の性質・互除法・1次不定方程式 (No.261〜266, 270〜273) ====================
  {
    unitId: 'PA-3-3',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】3章 整数の性質',
    sectionTitle: '1節 除法の性質・互除法・1次不定方程式',
    rangeLabel: 'A問題 No.261〜266, 270〜273',
    explanation:
      '整数 $a$ を正の整数 $b$ で割ると $a = bq + r$（**$0 \\leqq r < b$**）と表せます（負の数の余りも $0 \\leqq r < b$ に注意！）。**ユークリッドの互除法**で大きな2数の最大公約数を求め、それを逆算することで1次不定方程式 $ax + by = 1$ の特殊解 $(x_0, y_0)$ を導き、一般解 $x = bn + x_0, \\ y = -an + y_0$ を得ます。',
    workedExample: {
      problem: '1次不定方程式 $4x - 9y = 1$ の整数解をすべて求めよ。',
      steps: [
        '特殊解を1つ見つけます：$x = -2, \\ y = -1$ とすると $4(-2) - 9(-1) = 1$。',
        '元の式から引くと $4(x + 2) = 9(y + 1)$。',
        '$4$ と $9$ は互いに素なので、整数 $n$ を用いて $x + 2 = 9n, \\ y + 1 = 4n$ すなわち $x = 9n - 2, \\ y = 4n - 1$。',
      ],
      answer: '$x = 9n - 2, \\ y = 4n - 1$（$n$ は整数）',
    },
    remediationIds: ['HA-EUCLID-001', 'HAS-DIOPH-001'],
    slots: [
      {
        code: '261',
        original: {
          prompt:
            '次の $a, \\ b$ について $a = bq + r$（$0 \\leqq r < b$）の形に表せ。\n' +
            '(1) $a = 53, \\ b = 8$　(2) $a = -53, \\ b = 8$　(3) $a = 117, \\ b = 15$　(4) $a = -120, \\ b = 11$',
          answer: '(1) $53 = 8 \\cdot 6 + 5$、(2) $-53 = 8 \\cdot (-7) + 3$、(3) $117 = 15 \\cdot 7 + 12$、(4) $-120 = 11 \\cdot (-11) + 1$',
        },
        makeSimilar: (rng) => {
          const b = pick(rng, [6, 7, 9, 12]);
          const qPos = randInt(rng, 4, 9);
          const rPos = randInt(rng, 1, b - 1);
          const a = b * qPos + rPos;
          const qNeg = -(qPos + 1);
          const rNeg = b - rPos;
          return {
            prompt: `(1) $a = ${a}, \\ b = ${b}$、(2) $a = -${a}, \\ b = ${b}$ について $a = bq + r$（$0 \\leqq r < b$）の形に表せ。`,
            answer: `(1) $${a} = ${b} \\cdot ${qPos} + ${rPos}$、(2) $-${a} = ${b} \\cdot (${qNeg}) + ${rNeg}$`,
          };
        },
      },
      {
        code: '262',
        original: {
          prompt: '$a$ は $14$ で割ると $9$ 余る整数、$b$ は $14$ で割ると $6$ 余る整数とする。\n(1) $a, \\ b$ をそれぞれ $7$ で割った余りを求めよ。\n(2) $ab$ を $14$ で割った余りを求めよ。',
          answer: '(1) $a$ の余り $2$、$b$ の余り $6$、(2) $12$',
        },
        makeSimilar: (rng) => {
          const m = pick(rng, [10, 12, 16]);
          const half = m / 2;
          const ra = randInt(rng, half + 1, m - 1);
          const rb = randInt(rng, 2, m - 2);
          return {
            prompt: `$a$ は $${m}$ で割ると $${ra}$ 余る整数、$b$ は $${m}$ で割ると $${rb}$ 余る整数とする。\n(1) $a, \\ b$ をそれぞれ $${half}$ で割った余りを求めよ。\n(2) $ab$ を $${m}$ で割った余りを求めよ。`,
            answer: `(1) $a$ の余り $${ra % half}$、$b$ の余り $${rb % half}$、(2) $${(ra * rb) % m}$`,
          };
        },
      },
      {
        code: '263',
        original: { prompt: 'すべての整数を $4$ で割った余りで分類し、整数 $k$ を用いて表せ。', answer: '$4k, \\ 4k + 1, \\ 4k + 2, \\ 4k + 3$（$k$ は整数）' },
        makeSimilar: (rng) => {
          const m = pick(rng, [3, 5, 6]);
          const list = Array.from({ length: m }, (_, i) => (i === 0 ? `${m}k` : `${m}k + ${i}`)).join(', \\ ');
          return { prompt: `すべての整数を $${m}$ で割った余りで分類し、整数 $k$ を用いて表せ。`, answer: `$${list}$（$k$ は整数）` };
        },
      },
      {
        code: '264',
        original: {
          prompt: '$n$ を整数とするとき、次を証明せよ。\n(1) $n^2 - 3n + 2$ は $2$ の倍数である。\n(2) $n^3 - 3n^2 + 2n$ は $6$ の倍数である。',
          answer:
            '(1) $n^2 - 3n + 2 = (n - 2)(n - 1)$ は連続する2つの整数の積なので $2$ の倍数。\n' +
            '(2) $n^3 - 3n^2 + 2n = n(n - 1)(n - 2)$ は連続する3つの整数の積なので $2$ の倍数かつ $3$ の倍数、よって $6$ の倍数。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$n$ が整数のとき、$n^3 - n$ は $6$ の倍数であることを証明せよ。', answer: '【証明】$n^3 - n = (n - 1)n(n + 1)$ は連続する3整数の積なので $2$ の倍数かつ $3$ の倍数、よって $6$ の倍数。' },
              { prompt: '$n$ が整数のとき、$n^2 + 5n$ は偶数であることを証明せよ。', answer: '【証明】$n^2 + 5n = n(n + 1) + 4n$。$n(n + 1)$ は連続2整数の積で偶数、$4n$ も偶数なので和は偶数。' },
              { prompt: '$n$ が奇数のとき、$n^2 - 1$ は $8$ の倍数であることを証明せよ。', answer: '【証明】$n = 2k + 1$ とおくと $n^2 - 1 = 4k(k + 1)$。$k(k + 1)$ は連続2整数の積で偶数なので $8$ の倍数。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '265',
        original: {
          prompt: '整数 $n$ について、$n^2$ を $5$ で割った余りは $0, \\ 1, \\ 4$ のいずれかであることを証明せよ。',
          answer:
            '【証明】整数 $n$ は整数 $k$ を用いて $5k, \\ 5k \\pm 1, \\ 5k \\pm 2$ のいずれかに表される。それぞれ2乗すると $(5k)^2 = 5(5k^2)$（余り $0$）、$(5k \\pm 1)^2 = 5(5k^2 \\pm 2k) + 1$（余り $1$）、$(5k \\pm 2)^2 = 5(5k^2 \\pm 4k) + 4$（余り $4$）。よって余りは $0, \\ 1, \\ 4$ のいずれか。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '整数 $n$ について、$n^2$ を $3$ で割った余りは $0$ または $1$ であることを証明せよ。', answer: '【証明】$n = 3k$ のとき $n^2 = 3(3k^2)$（余り $0$）、$n = 3k \\pm 1$ のとき $n^2 = 3(3k^2 \\pm 2k) + 1$（余り $1$）。' },
              { prompt: '整数 $n$ について、$n^2$ を $4$ で割った余りは $0$ または $1$ であることを証明せよ。', answer: '【証明】$n = 2k$ のとき $n^2 = 4k^2$（余り $0$）、$n = 2k + 1$ のとき $n^2 = 4(k^2 + k) + 1$（余り $1$）。' },
              { prompt: '整数 $n$ について、$n^2$ を $8$ で割った余りは $0, \\ 1, \\ 4$ のいずれかであることを証明せよ。', answer: '【証明】$n = 4k, \\ 4k \\pm 1, \\ 4k + 2$ で分類し2乗すると、余りはそれぞれ $0, \\ 1, \\ 4$ となる。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '266',
        original: {
          prompt: 'すべての整数 $n$ について、$n(n + 1)(4n - 1)$ は $6$ の倍数であることを証明せよ。',
          answer:
            '【証明】$n(n + 1)$ は連続2整数の積なので $2$ の倍数。また $4n - 1 = (n + 2) + 3(n - 1)$ より、$n(n + 1)(4n - 1) = n(n + 1)(n + 2) + 3n(n + 1)(n - 1)$。第1項は連続3整数の積で $3$ の倍数、第2項も $3$ の倍数なので全体は $2$ の倍数かつ $3$ の倍数、すなわち $6$ の倍数である。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: 'すべての整数 $n$ について、$n(n + 1)(2n + 1)$ は $6$ の倍数であることを証明せよ。', answer: '【証明】$2n + 1 = (n + 2) + (n - 1)$ より $n(n + 1)(2n + 1) = n(n + 1)(n + 2) + (n - 1)n(n + 1)$。いずれも連続3整数の積で $6$ の倍数なので和も $6$ の倍数。' },
              { prompt: 'すべての整数 $n$ について、$n(n + 1)(2n + 7)$ は $6$ の倍数であることを証明せよ。', answer: '【証明】$n(n + 1)$ は偶数。$2n + 7 = 2(n + 2) + 3$ より与式は $2n(n + 1)(n + 2) + 3n(n + 1)$ となり $3$ の倍数でもあるから $6$ の倍数。' },
              { prompt: 'すべての整数 $n$ について、$n(n + 2)(2n + 1)$ は $3$ の倍数であることを証明せよ。', answer: '【証明】$n = 3k, \\ 3k + 1, \\ 3k + 2$ で分類すると、それぞれ $n, \\ 2n + 1, \\ n + 2$ が $3$ の倍数となるため積は常に $3$ の倍数。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '270(1)',
        original: { prompt: 'ユークリッドの互除法を用いて、$247$ と $190$ の最大公約数を求めよ。', answer: '$19$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [221, 143],
            [299, 207],
            [323, 221],
            [391, 253],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `ユークリッドの互除法を用いて、$${a}$ と $${b}$ の最大公約数を求めよ。`, answer: `$${gcd(a, b)}$` };
        },
      },
      {
        code: '270(2)',
        original: { prompt: 'ユークリッドの互除法を用いて、$8667$ と $3531$ の最大公約数を求めよ。', answer: '$321$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [1147, 899],
            [1763, 1271],
            [2183, 1517],
            [1591, 1073],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `ユークリッドの互除法を用いて、$${a}$ と $${b}$ の最大公約数を求めよ。`, answer: `$${gcd(a, b)}$` };
        },
      },
      {
        code: '271(1)',
        original: { prompt: '方程式 $4x - 9y = 0$ の整数解をすべて求めよ。', answer: '$x = 9n, \\ y = 4n$（$n$ は整数）' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [3, 7],
            [5, 8],
            [4, 11],
            [7, 9],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `方程式 $${a}x - ${b}y = 0$ の整数解をすべて求めよ。`, answer: `$x = ${b}n, \\ y = ${a}n$（$n$ は整数）` };
        },
      },
      {
        code: '271(2)',
        original: { prompt: '方程式 $5x + 8y = 0$ の整数解をすべて求めよ。', answer: '$x = 8n, \\ y = -5n$（$n$ は整数）' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [3, 5],
            [4, 7],
            [6, 11],
            [5, 9],
          ];
          const [a, b] = pick(rng, pairs);
          return { prompt: `方程式 $${a}x + ${b}y = 0$ の整数解をすべて求めよ。`, answer: `$x = ${b}n, \\ y = -${a}n$（$n$ は整数）` };
        },
      },
      {
        code: '272(1)',
        original: { prompt: '方程式 $4x - 9y = 1$ の整数解をすべて求めよ。', answer: '$x = 9n - 2, \\ y = 4n - 1$（$n$ は整数）' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '方程式 $3x - 7y = 1$ の整数解をすべて求めよ。', answer: '$x = 7n - 2, \\ y = 3n - 1$（$n$ は整数）' },
              { prompt: '方程式 $5x - 8y = 1$ の整数解をすべて求めよ。', answer: '$x = 8n - 3, \\ y = 5n - 2$（$n$ は整数）' },
              { prompt: '方程式 $4x - 7y = 1$ の整数解をすべて求めよ。', answer: '$x = 7n + 2, \\ y = 4n + 1$（$n$ は整数）' },
              { prompt: '方程式 $5x - 7y = 1$ の整数解をすべて求めよ。', answer: '$x = 7n + 3, \\ y = 5n + 2$（$n$ は整数）' },
            ],
            rng,
            v
          ),
      },
      {
        code: '272(2)',
        original: { prompt: '方程式 $5x + 8y = 33$ の整数解をすべて求めよ。', answer: '$x = 8n + 5, \\ y = -5n + 1$（$n$ は整数）' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '方程式 $3x + 5y = 19$ の整数解をすべて求めよ。', answer: '$x = 5n + 3, \\ y = -3n + 2$（$n$ は整数）' },
              { prompt: '方程式 $4x + 7y = 26$ の整数解をすべて求めよ。', answer: '$x = 7n + 3, \\ y = -4n + 2$（$n$ は整数）' },
              { prompt: '方程式 $3x + 7y = 29$ の整数解をすべて求めよ。', answer: '$x = 7n + 5, \\ y = -3n + 2$（$n$ は整数）' },
              { prompt: '方程式 $5x + 7y = 31$ の整数解をすべて求めよ。', answer: '$x = 7n + 2, \\ y = -5n + 3$（$n$ は整数）' },
            ],
            rng,
            v
          ),
      },
      {
        code: '273',
        original: { prompt: 'ユークリッドの互除法を用いて、方程式 $291x + 137y = 1$ の整数解を1組求めよ。', answer: '$x = -8, \\ y = 17$（例）' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: 'ユークリッドの互除法を用いて、方程式 $47x + 18y = 1$ の整数解を1組求めよ。', answer: '$x = -5, \\ y = 13$（例）' },
              { prompt: 'ユークリッドの互除法を用いて、方程式 $53x + 21y = 1$ の整数解を1組求めよ。', answer: '$x = 2, \\ y = -5$（例）' },
              { prompt: 'ユークリッドの互除法を用いて、方程式 $67x + 29y = 1$ の整数解を1組求めよ。', answer: '$x = -3, \\ y = 7$（例）' },
              { prompt: 'ユークリッドの互除法を用いて、方程式 $79x + 34y = 1$ の整数解を1組求めよ。', answer: '$x = 15, \\ y = -35$（例）' },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 3章 1節 6 記数法 (No.282〜288) ====================
  {
    unitId: 'PA-3-4',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】3章 整数の性質',
    sectionTitle: '1節 記数法（2進法・3進法・四則計算）',
    rangeLabel: 'A問題 No.282〜288',
    explanation:
      '$n$ 進法では各位が $n^0, \\ n^1, \\ n^2, \\dots$、小数部は $n^{-1}, \\ n^{-2}, \\dots$ を表します。10進法から $n$ 進法への変換は **$n$ で割り続けて余りを下から読む**方法、$n$ 進法から10進法へは各位の重みを掛けて足す方法を使います。2進法の四則計算は「$2$ で繰り上がり・繰り下がり」に注意して筆算します。',
    workedExample: {
      problem: '10進法で表された $26$ を2進法で表せ。また2進法で表された $10.11_{(2)}$ を10進法の小数で表せ。',
      steps: [
        '$26$ を $2$ で順に割ると、$26 = 2 \\cdot 13 + 0$、$13 = 2 \\cdot 6 + 1$、$6 = 2 \\cdot 3 + 0$、$3 = 2 \\cdot 1 + 1$、$1 = 2 \\cdot 0 + 1$。余りを下から読んで $11010_{(2)}$。',
        '$10.11_{(2)} = 1 \\cdot 2^1 + 0 \\cdot 2^0 + 1 \\cdot \\frac{1}{2} + 1 \\cdot \\frac{1}{4} = 2 + 0.5 + 0.25 = 2.75$。',
      ],
      answer: '$26 = 11010_{(2)}$、$10.11_{(2)} = 2.75$',
    },
    remediationIds: ['HAS-BASE-001', 'HA-INT-003'],
    slots: [
      {
        code: '282',
        original: { prompt: '$98765$ を $10$ の累乗を用いて展開した形で表せ。', answer: '$9 \\cdot 10^4 + 8 \\cdot 10^3 + 7 \\cdot 10^2 + 6 \\cdot 10 + 5$' },
        makeSimilar: (rng) => {
          const d4 = randInt(rng, 1, 8);
          const d3 = randInt(rng, 1, 9);
          const d2 = randInt(rng, 1, 9);
          const d1 = randInt(rng, 1, 9);
          const d0 = randInt(rng, 1, 9);
          const n = d4 * 10000 + d3 * 1000 + d2 * 100 + d1 * 10 + d0;
          return {
            prompt: `$${n}$ を $10$ の累乗を用いて展開した形で表せ。`,
            answer: `$${d4} \\cdot 10^4 + ${d3} \\cdot 10^3 + ${d2} \\cdot 10^2 + ${d1} \\cdot 10 + ${d0}$`,
          };
        },
      },
      {
        code: '283',
        original: { prompt: '2進法で表された次の数を10進法で表せ。(1) $110_{(2)}$　(2) $1011_{(2)}$　(3) $10101_{(2)}$', answer: '(1) $6$、(2) $11$、(3) $21$' },
        makeSimilar: (rng) => {
          const n1 = pick(rng, [5, 7, 9, 10]);
          const n2 = pick(rng, [13, 14, 15, 19]);
          const n3 = pick(rng, [22, 25, 27, 29]);
          return {
            prompt: `2進法で表された次の数を10進法で表せ。(1) $${n1.toString(2)}_{(2)}$　(2) $${n2.toString(2)}_{(2)}$　(3) $${n3.toString(2)}_{(2)}$`,
            answer: `(1) $${n1}$、(2) $${n2}$、(3) $${n3}$`,
          };
        },
      },
      {
        code: '284',
        original: { prompt: '10進法で表された次の数を2進法で表せ。(1) $26$　(2) $16$　(3) $59$', answer: '(1) $11010_{(2)}$、(2) $10000_{(2)}$、(3) $111011_{(2)}$' },
        makeSimilar: (rng) => {
          const n1 = pick(rng, [18, 22, 25, 29]);
          const n2 = pick(rng, [32, 36, 40, 44]);
          const n3 = pick(rng, [51, 55, 61, 63]);
          return {
            prompt: `10進法で表された次の数を2進法で表せ。(1) $${n1}$　(2) $${n2}$　(3) $${n3}$`,
            answer: `(1) $${n1.toString(2)}_{(2)}$、(2) $${n2.toString(2)}_{(2)}$、(3) $${n3.toString(2)}_{(2)}$`,
          };
        },
      },
      {
        code: '285',
        original: { prompt: '2進法で表された次の小数を10進法の小数で表せ。(1) $1.01_{(2)}$　(2) $10.11_{(2)}$　(3) $0.1011_{(2)}$', answer: '(1) $1.25$、(2) $2.75$、(3) $0.6875$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '2進法で表された次の小数を10進法の小数で表せ。(1) $1.1_{(2)}$　(2) $11.01_{(2)}$　(3) $0.1101_{(2)}$', answer: '(1) $1.5$、(2) $3.25$、(3) $0.8125$' },
              { prompt: '2進法で表された次の小数を10進法の小数で表せ。(1) $1.11_{(2)}$　(2) $10.01_{(2)}$　(3) $0.0111_{(2)}$', answer: '(1) $1.75$、(2) $2.25$、(3) $0.4375$' },
              { prompt: '2進法で表された次の小数を10進法の小数で表せ。(1) $11.1_{(2)}$　(2) $100.11_{(2)}$　(3) $0.1001_{(2)}$', answer: '(1) $3.5$、(2) $4.75$、(3) $0.5625$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '286',
        original: { prompt: '次の2進法の計算を行い、結果を2進法で表せ。(1) $1010_{(2)} + 1101_{(2)}$　(2) $1100_{(2)} - 101_{(2)}$', answer: '(1) $10111_{(2)}$、(2) $111_{(2)}$' },
        makeSimilar: (rng) => {
          const a1 = randInt(rng, 9, 15);
          const b1 = randInt(rng, 7, 14);
          const a2 = randInt(rng, 11, 15);
          const b2 = randInt(rng, 4, 9);
          return {
            prompt: `次の2進法の計算を行い、結果を2進法で表せ。(1) $${a1.toString(2)}_{(2)} + ${b1.toString(2)}_{(2)}$　(2) $${a2.toString(2)}_{(2)} - ${b2.toString(2)}_{(2)}$`,
            answer: `(1) $${(a1 + b1).toString(2)}_{(2)}$、(2) $${(a2 - b2).toString(2)}_{(2)}$`,
          };
        },
      },
      {
        code: '287',
        original: {
          prompt:
            '次の2進法の計算を行い、結果を2進法で表せ。\n' +
            '(1) $111_{(2)} \\times 101_{(2)}$　(2) $1011_{(2)} \\times 110_{(2)}$　(3) $11110_{(2)} \\div 101_{(2)}$　(4) $100011_{(2)} \\div 111_{(2)}$',
          answer: '(1) $100011_{(2)}$、(2) $1000010_{(2)}$、(3) $110_{(2)}$、(4) $101_{(2)}$',
        },
        makeSimilar: (rng) => {
          const a1 = pick(rng, [5, 6, 9, 10]);
          const b1 = pick(rng, [3, 5, 6]);
          const q = pick(rng, [4, 5, 6, 7]);
          const d = pick(rng, [3, 5, 6]);
          return {
            prompt: `次の2進法の計算を行い、結果を2進法で表せ。(1) $${a1.toString(2)}_{(2)} \\times ${b1.toString(2)}_{(2)}$　(2) $${(q * d).toString(2)}_{(2)} \\div ${d.toString(2)}_{(2)}$`,
            answer: `(1) $${(a1 * b1).toString(2)}_{(2)}$、(2) $${q.toString(2)}_{(2)}$`,
          };
        },
      },
      {
        code: '288',
        original: { prompt: '(1) 3進法で表された $21201_{(3)}$ を10進法で表せ。(2) 10進法で表された $200$ を3進法で表せ。', answer: '(1) $208$、(2) $21102_{(3)}$' },
        makeSimilar: (rng) => {
          const n1 = pick(rng, [100, 125, 140, 175, 220]);
          const n2 = pick(rng, [100, 130, 150, 180, 210]);
          return {
            prompt: `(1) 3進法で表された $${n1.toString(3)}_{(3)}$ を10進法で表せ。(2) 10進法で表された $${n2}$ を3進法で表せ。`,
            answer: `(1) $${n1}$、(2) $${n2.toString(3)}_{(3)}$`,
          };
        },
      },
    ],
  },
];
