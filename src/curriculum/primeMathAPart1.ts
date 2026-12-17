import type { PrimeUnitDef } from './primeTypes';
import {
  divisorCount,
  fact,
  fmtFrac,
  nCr,
  nPr,
  pick,
  pickPool,
  randInt,
} from './primeHelpers';
import { svgGridPath } from './primeDiagrams';
import { gcd } from './mathEngine';

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/**
 * 改訂版 PRIME 数学A（1章 場合の数と確率）A問題 完全網羅 + 同型類題ジェネレータ
 * 対象A問題番号:
 *   1章: 1〜4, 9〜16, 19〜30, 40〜48, 66〜71, 74〜78, 87〜90, 94〜99, 109〜113, 120〜124 (64問)
 */
export const PRIME_MATHA_PART1: PrimeUnitDef[] = [
  // ==================== 1章 1節 1-2 集合の要素の個数・数え上げの原則 (No.1〜4, 9〜16) ====================
  {
    unitId: 'PA-1-1',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】1章 場合の数と確率',
    sectionTitle: '1節 集合の要素の個数・数え上げの原則',
    rangeLabel: 'A問題 No.1〜4, 9〜16',
    explanation:
      '和集合の個数は **$n(A \\cup B) = n(A) + n(B) - n(A \\cap B)$**、補集合は **$n(\\overline{A}) = n(U) - n(A)$** です。場合の数では、同時には起こらない分類を足す**和の法則**と、続けて起こる選び方を掛ける**積の法則**を使い分けます。正の約数の個数は素因数分解 $p^a q^b r^c$ から $(a+1)(b+1)(c+1)$ で求められます。',
    workedExample: {
      problem: '$1$ から $100$ までの自然数のうち、$3$ の倍数または $5$ の倍数である数は何個あるか。',
      steps: [
        '$3$ の倍数の集合を $A$、$5$ の倍数の集合を $B$ とすると、$n(A) = 33, \\ n(B) = 20$。',
        '$3$ の倍数かつ $5$ の倍数（$15$ の倍数）の個数は $n(A \\cap B) = 6$。',
        '$n(A \\cup B) = n(A) + n(B) - n(A \\cap B) = 33 + 20 - 6 = 47$ 個。',
      ],
      answer: '$47$ 個',
    },
    remediationIds: ['HAS-SETCNT-001', 'HAS-COUNT-001'],
    slots: [
      {
        code: '1(1)',
        original: { prompt: '集合 $A = \\{2, \\ 3, \\ 5, \\ 7, \\ 8, \\ 9\\}$ について、要素の個数 $n(A)$ を求めよ。', answer: '$6$' },
        makeSimilar: (rng) => {
          const len = randInt(rng, 4, 8);
          const start = randInt(rng, 1, 5);
          const elems = Array.from({ length: len }, (_, i) => start + i * 2);
          return { prompt: `集合 $A = \\{${elems.join(', \\ ')}\\}$ について、要素の個数 $n(A)$ を求めよ。`, answer: `$${len}$` };
        },
      },
      {
        code: '1(2)',
        original: { prompt: '$20$ の正の約数全体の集合を $B$ とするとき、$n(B)$ を求めよ。', answer: '$6$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [12, 18, 24, 28, 30, 36]);
          return { prompt: `$${n}$ の正の約数全体の集合を $B$ とするとき、$n(B)$ を求めよ。`, answer: `$${divisorCount(n)}$` };
        },
      },
      {
        code: '1(3)',
        original: { prompt: '$50$ 以下の正の整数で $4$ の倍数全体の集合を $C$ とするとき、$n(C)$ を求めよ。', answer: '$12$' },
        makeSimilar: (rng) => {
          const N = pick(rng, [40, 60, 70, 80, 90]);
          const k = pick(rng, [3, 4, 6, 7]);
          return { prompt: `$${N}$ 以下の正の整数で $${k}$ の倍数全体の集合を $C$ とするとき、$n(C)$ を求めよ。`, answer: `$${Math.floor(N / k)}$` };
        },
      },
      {
        code: '2(1)',
        original: { prompt: '$100$ 以下の自然数のうち、$3$ の倍数または $5$ の倍数である数は何個あるか。', answer: '$47$ 個' },
        makeSimilar: (rng) => {
          const N = pick(rng, [80, 100, 120, 150]);
          const [a, b] = pick(rng, [
            [2, 5],
            [3, 4],
            [4, 5],
            [3, 7],
            [2, 7],
          ]);
          const ans = Math.floor(N / a) + Math.floor(N / b) - Math.floor(N / lcm(a, b));
          return { prompt: `$${N}$ 以下の自然数のうち、$${a}$ の倍数または $${b}$ の倍数である数は何個あるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '2(2)',
        original: { prompt: '$100$ 以下の自然数のうち、$3$ の倍数または $35$ の倍数である数は何個あるか。', answer: '$35$ 個' },
        makeSimilar: (rng) => {
          const N = pick(rng, [100, 120, 150]);
          const [a, b] = pick(rng, [
            [4, 25],
            [5, 21],
            [3, 25],
            [7, 15],
          ]);
          const ans = Math.floor(N / a) + Math.floor(N / b) - Math.floor(N / lcm(a, b));
          return { prompt: `$${N}$ 以下の自然数のうち、$${a}$ の倍数または $${b}$ の倍数である数は何個あるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '2(3)',
        original: { prompt: '$100$ 以下の自然数のうち、$3$ の倍数または $9$ の倍数である数は何個あるか。', answer: '$33$ 個' },
        makeSimilar: (rng) => {
          const N = pick(rng, [100, 120, 150]);
          const [a, b] = pick(rng, [
            [2, 6],
            [3, 12],
            [4, 8],
            [5, 15],
          ]);
          return {
            prompt: `$${N}$ 以下の自然数のうち、$${a}$ の倍数または $${b}$ の倍数である数は何個あるか。`,
            answer: `$${Math.floor(N / a)}$ 個`,
          };
        },
      },
      {
        code: '3',
        original: { prompt: '$100$ 以下の自然数のうち、$7$ で割り切れない数は何個あるか。', answer: '$86$ 個' },
        makeSimilar: (rng) => {
          const N = pick(rng, [100, 120, 150, 200]);
          const k = pick(rng, [3, 6, 8, 9, 11]);
          return { prompt: `$${N}$ 以下の自然数のうち、$${k}$ で割り切れない数は何個あるか。`, answer: `$${N - Math.floor(N / k)}$ 個` };
        },
      },
      {
        code: '4(1)',
        original: { prompt: '$200$ 以下の自然数のうち、$9$ でも $12$ でも割り切れない数は何個あるか。', answer: '$167$ 個' },
        makeSimilar: (rng) => {
          const N = pick(rng, [100, 150, 200]);
          const [a, b] = pick(rng, [
            [4, 6],
            [6, 8],
            [6, 9],
            [8, 12],
          ]);
          const union = Math.floor(N / a) + Math.floor(N / b) - Math.floor(N / lcm(a, b));
          return { prompt: `$${N}$ 以下の自然数のうち、$${a}$ でも $${b}$ でも割り切れない数は何個あるか。`, answer: `$${N - union}$ 個` };
        },
      },
      {
        code: '4(2)',
        original: { prompt: '$200$ 以下の自然数のうち、$9$ の倍数であるが $12$ の倍数ではない数は何個あるか。', answer: '$17$ 個' },
        makeSimilar: (rng) => {
          const N = pick(rng, [100, 150, 200]);
          const [a, b] = pick(rng, [
            [4, 6],
            [6, 8],
            [6, 9],
            [8, 12],
          ]);
          const ans = Math.floor(N / a) - Math.floor(N / lcm(a, b));
          return { prompt: `$${N}$ 以下の自然数のうち、$${a}$ の倍数であるが $${b}$ の倍数ではない数は何個あるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '9',
        original: { prompt: '4個のさいころ $A, \\ B, \\ C, \\ D$ を同時に投げるとき、出る目の和が $6$ になる場合は何通りあるか。', answer: '$10$ 通り' },
        makeSimilar: (rng) => {
          const s = pick(rng, [5, 7, 8]);
          // 4 positive integers summing to s (each <= 6)
          let cnt = 0;
          for (let a = 1; a <= 6; a += 1)
            for (let b = 1; b <= 6; b += 1)
              for (let c = 1; c <= 6; c += 1) {
                const d = s - a - b - c;
                if (d >= 1 && d <= 6) cnt += 1;
              }
          return { prompt: `4個のさいころ $A, \\ B, \\ C, \\ D$ を同時に投げるとき、出る目の和が $${s}$ になる場合は何通りあるか。`, answer: `$${cnt}$ 通り` };
        },
      },
      {
        code: '10',
        original: { prompt: '$a, \\ a, \\ a, \\ b, \\ b, \\ c$ の6文字から3文字を選んで1列に並べるとき、並べ方は何通りあるか。', answer: '$19$ 通り' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$a, \\ a, \\ b, \\ b, \\ c$ の5文字から3文字を選んで1列に並べるとき、並べ方は何通りあるか。', answer: '$18$ 通り' },
              { prompt: '$a, \\ a, \\ a, \\ b, \\ c$ の5文字から3文字を選んで1列に並べるとき、並べ方は何通りあるか。', answer: '$13$ 通り' },
              { prompt: '$a, \\ a, \\ b, \\ b, \\ c, \\ c$ の6文字から3文字を選んで1列に並べるとき、並べ方は何通りあるか。', answer: '$24$ 通り' },
              { prompt: '$a, \\ a, \\ a, \\ b, \\ b$ の5文字から3文字を選んで1列に並べるとき、並べ方は何通りあるか。', answer: '$7$ 通り' },
            ],
            rng,
            v
          ),
      },
      {
        code: '11',
        original: { prompt: '大小2個のさいころを同時に投げるとき、出る目の和が $5$ の倍数になる場合は何通りあるか。', answer: '$7$ 通り' },
        makeSimilar: (rng) => {
          const m = pick(rng, [3, 4, 6]);
          let cnt = 0;
          for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if ((i + j) % m === 0) cnt += 1;
          return { prompt: `大小2個のさいころを同時に投げるとき、出る目の和が $${m}$ の倍数になる場合は何通りあるか。`, answer: `$${cnt}$ 通り` };
        },
      },
      {
        code: '12',
        original: { prompt: '大小2個のさいころを同時に投げるとき、出る目の積が $4$ 以下になる場合は何通りあるか。', answer: '$8$ 通り' },
        makeSimilar: (rng) => {
          const lim = pick(rng, [3, 5, 6, 8]);
          let cnt = 0;
          for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i * j <= lim) cnt += 1;
          return { prompt: `大小2個のさいころを同時に投げるとき、出る目の積が $${lim}$ 以下になる場合は何通りあるか。`, answer: `$${cnt}$ 通り` };
        },
      },
      {
        code: '13',
        original: { prompt: 'アイスクリームが $10$ 種類、容器が $3$ 種類ある。アイスと容器を1種類ずつ選ぶ方法は何通りあるか。', answer: '$30$ 通り' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 5, 12);
          const b = randInt(rng, 2, 5);
          return { prompt: `アイスクリームが $${a}$ 種類、容器が $${b}$ 種類ある。アイスと容器を1種類ずつ選ぶ方法は何通りあるか。`, answer: `$${a * b}$ 通り` };
        },
      },
      {
        code: '14(1)',
        original: { prompt: '$(a + b + c)(x + y + z)$ を展開したとき、項は何個できるか。', answer: '$9$ 個' },
        makeSimilar: (rng) => {
          const m = pick(rng, [3, 4]);
          const n = pick(rng, [3, 4, 5]);
          const L = ['a', 'b', 'c', 'd'].slice(0, m).join(' + ');
          const R = ['x', 'y', 'z', 'w', 'u'].slice(0, n).join(' + ');
          return { prompt: `$(${L})(${R})$ を展開したとき、項は何個できるか。`, answer: `$${m * n}$ 個` };
        },
      },
      {
        code: '14(2)',
        original: { prompt: '$(a + b)(p + q + r + s)$ を展開したとき、項は何個できるか。', answer: '$8$ 個' },
        makeSimilar: (rng) => {
          const m = pick(rng, [2, 3]);
          const n = pick(rng, [2, 3]);
          const k = pick(rng, [2, 3]);
          const L = ['a', 'b', 'c'].slice(0, m).join(' + ');
          const M = ['p', 'q', 'r'].slice(0, n).join(' + ');
          const R = ['x', 'y', 'z'].slice(0, k).join(' + ');
          return { prompt: `$(${L})(${M})(${R})$ を展開したとき、項は何個できるか。`, answer: `$${m * n * k}$ 個` };
        },
      },
      {
        code: '15',
        original: { prompt: '国語 $5$ 種類、数学 $6$ 種類、英語 $4$ 種類の参考書から、各教科1冊ずつ選ぶ方法は何通りあるか。', answer: '$120$ 通り' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 3, 6);
          const b = randInt(rng, 3, 7);
          const c = randInt(rng, 2, 5);
          return { prompt: `国語 $${a}$ 種類、数学 $${b}$ 種類、英語 $${c}$ 種類の参考書から、各教科1冊ずつ選ぶ方法は何通りあるか。`, answer: `$${a * b * c}$ 通り` };
        },
      },
      {
        code: '16(1)',
        original: { prompt: '$400$ の正の約数は何個あるか。', answer: '$15$ 個' },
        makeSimilar: (rng) => {
          const n = pick(rng, [144, 180, 200, 240, 300, 360]);
          return { prompt: `$${n}$ の正の約数は何個あるか。`, answer: `$${divisorCount(n)}$ 個` };
        },
      },
      {
        code: '16(2)',
        original: { prompt: '$648$ の正の約数は何個あるか。', answer: '$20$ 個' },
        makeSimilar: (rng) => {
          const n = pick(rng, [216, 324, 432, 500, 540]);
          return { prompt: `$${n}$ の正の約数は何個あるか。`, answer: `$${divisorCount(n)}$ 個` };
        },
      },
      {
        code: '16(3)',
        original: { prompt: '$756$ の正の約数は何個あるか。', answer: '$24$ 個' },
        makeSimilar: (rng) => {
          const n = pick(rng, [420, 480, 600, 720, 840]);
          return { prompt: `$${n}$ の正の約数は何個あるか。`, answer: `$${divisorCount(n)}$ 個` };
        },
      },
    ],
  },

  // ==================== 1章 1節 3 順列 (No.19〜30) ====================
  {
    unitId: 'PA-1-2',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】1章 場合の数と確率',
    sectionTitle: '1節 順列・円順列・重複順列',
    rangeLabel: 'A問題 No.19〜30',
    explanation:
      '異なる $n$ 個から $r$ 個を取って1列に並べる順列の総数は ${}_n\\mathrm{P}_r = n(n-1)\\cdots(n-r+1)$、$n$ 個すべては $n!$（$0!=1, \\ {}_n\\mathrm{P}_0=1$）です。隣り合うものは**1組にまとめて**並べ、円順列は $(n-1)!$、重複を許す順列は $n^r$ を用います。',
    workedExample: {
      problem: '$0, \\ 1, \\ 2, \\ 3, \\ 4, \\ 5$ の6個の数字から異なる3個を使って3桁の偶数を作るとき、何個できるか。',
      steps: [
        '一の位が $0$ のとき：残りの5個から百・十の位を選ぶので ${}_5\\mathrm{P}_2 = 20$ 個。',
        '一の位が $2$ または $4$ のとき（2通り）：百の位は $0$ と一の位以外の $4$ 通り、十の位は残りの $4$ 通りなので $2 \\times 4 \\times 4 = 32$ 個。',
        '合わせて $20 + 32 = 52$ 個。',
      ],
      answer: '$52$ 個',
    },
    remediationIds: ['HA-PC-001', 'HAS-PERM2-001'],
    slots: [
      {
        code: '19',
        original: { prompt: '$1, \\ 2, \\ 3, \\ 4, \\ 5, \\ 6$ の6枚のカードから3枚を取り出して1列に並べるとき、並べ方は何通りあるか。', answer: '$120$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 7, 8, 9]);
          const r = pick(rng, [2, 3]);
          return { prompt: `$1$ から $${n}$ までの $${n}$ 枚のカードから $${r}$ 枚を取り出して1列に並べるとき、並べ方は何通りあるか。`, answer: `$${nPr(n, r)}$ 通り` };
        },
      },
      {
        code: '20(1)',
        original: { prompt: '${}_5\\mathrm{P}_3$ の値を求めよ。', answer: '$60$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 6, 7, 8]);
          const r = pick(rng, [2, 3]);
          return { prompt: `$\{}_${n}\\mathrm{P}_${r}$ の値を求めよ。`.replace('\{}', '{}'), answer: `$${nPr(n, r)}$` };
        },
      },
      {
        code: '20(2)',
        original: { prompt: '${}_6\\mathrm{P}_2$ の値を求めよ。', answer: '$30$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 7, 8, 9, 10]);
          return { prompt: '${}_{' + n + '}\\mathrm{P}_2$ の値を求めよ。', answer: `$${nPr(n, 2)}$` };
        },
      },
      {
        code: '20(3)',
        original: { prompt: '${}_7\\mathrm{P}_4$ の値を求めよ。', answer: '$840$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 6, 8]);
          const r = pick(rng, [3, 4]);
          return { prompt: '${}_{' + n + '}\\mathrm{P}_{' + r + '}$ の値を求めよ。', answer: `$${nPr(n, r)}$` };
        },
      },
      {
        code: '20(4)',
        original: { prompt: '${}_8\\mathrm{P}_1$ の値を求めよ。', answer: '$8$' },
        makeSimilar: (rng) => {
          const n = randInt(rng, 4, 15);
          return { prompt: '${}_{' + n + '}\\mathrm{P}_1$ の値を求めよ。', answer: `$${n}$` };
        },
      },
      {
        code: '21(1)',
        original: { prompt: '${}_7\\mathrm{P}_7$ の値を求めよ。', answer: '$5040$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 6]);
          return { prompt: '${}_{' + n + '}\\mathrm{P}_{' + n + '}$ の値を求めよ。', answer: `$${fact(n)}$` };
        },
      },
      {
        code: '21(2)',
        original: { prompt: '$8!$ の値を求めよ。', answer: '$40320$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 6, 7]);
          return { prompt: `$${n}!$ の値を求めよ。`, answer: `$${fact(n)}$` };
        },
      },
      {
        code: '21(3)',
        original: { prompt: '$0!$ の値を求めよ。', answer: '$1$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$1!$ の値を求めよ。', answer: '$1$' },
              { prompt: '$0! + 3!$ の値を求めよ。', answer: '$7$' },
              { prompt: '$0! \\times 4!$ の値を求めよ。', answer: '$24$' },
              { prompt: '$0! + 2!$ の値を求めよ。', answer: '$3$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '21(4)',
        original: { prompt: '${}_{10}\\mathrm{P}_0$ の値を求めよ。', answer: '$1$' },
        makeSimilar: (rng) => {
          const n = randInt(rng, 3, 12);
          return { prompt: '${}_{' + n + '}\\mathrm{P}_0$ の値を求めよ。', answer: '$1$' };
        },
      },
      {
        code: '22',
        original: { prompt: '12人の中から議長、副議長、書記、会計を各1人選ぶ方法は何通りあるか（兼任はしない）。', answer: '$11880$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [7, 8, 9, 10]);
          const r = pick(rng, [3, 4]);
          const roles = r === 3 ? '委員長、副委員長、書記' : '議長、副議長、書記、会計';
          return { prompt: `$${n}$ 人の中から${roles}を各1人選ぶ方法は何通りあるか（兼任はしない）。`, answer: `$${nPr(n, r)}$ 通り` };
        },
      },
      {
        code: '23',
        original: { prompt: '大人2人、子ども5人が1列に並ぶとき、大人2人が隣り合う並び方は何通りあるか。', answer: '$1440$ 通り' },
        makeSimilar: (rng) => {
          const c = pick(rng, [3, 4, 6]);
          const ans = fact(c + 1) * 2;
          return { prompt: `大人2人、子ども $${c}$ 人が1列に並ぶとき、大人2人が隣り合う並び方は何通りあるか。`, answer: `$${ans}$ 通り` };
        },
      },
      {
        code: '24',
        original: { prompt: '$1, \\ 2, \\ 3, \\ 4, \\ 5, \\ 6, \\ 7$ の7個の数字をすべて使って7桁の整数を作るとき、両端がともに偶数である整数は何個あるか。', answer: '$720$ 個' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, string]> = [
            [5, 2, '偶数'],
            [5, 3, '奇数'],
            [6, 3, '偶数'],
            [7, 4, '奇数'],
          ];
          const [n, k, kind] = pick(rng, cases);
          const ans = nPr(k, 2) * fact(n - 2);
          return { prompt: `$1$ から $${n}$ までの $${n}$ 個の数字をすべて使って $${n}$ 桁の整数を作るとき、両端がともに${kind}である整数は何個あるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '25(1)',
        original: { prompt: '$0, \\ 1, \\ 2, \\ 3, \\ 4, \\ 5, \\ 6$ の7個の数字から異なる3個を使って3桁の整数を作るとき、奇数は何個できるか。', answer: '$75$ 個' },
        makeSimilar: (rng) => {
          const maxD = pick(rng, [4, 5, 7]);
          const odds = Math.floor((maxD + 1) / 2);
          // units: odds choices, hundreds: maxD - 1 choices (exclude 0 and units), tens: maxD - 1 choices
          const ans = odds * (maxD - 1) * (maxD - 1);
          return { prompt: `$0$ から $${maxD}$ までの $${maxD + 1}$ 個の数字から異なる3個を使って3桁の整数を作るとき、奇数は何個できるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '25(2)',
        original: { prompt: '$0, \\ 1, \\ 2, \\ 3, \\ 4, \\ 5, \\ 6$ の7個の数字から異なる3個を使って3桁の整数を作るとき、偶数は何個できるか。', answer: '$105$ 個' },
        makeSimilar: (rng) => {
          const maxD = pick(rng, [4, 5, 7]);
          const nonZeroEvens = Math.floor(maxD / 2);
          // units=0: maxD*(maxD-1); units=nonZeroEven: nonZeroEvens*(maxD-1)*(maxD-1)
          const ans = maxD * (maxD - 1) + nonZeroEvens * (maxD - 1) * (maxD - 1);
          return { prompt: `$0$ から $${maxD}$ までの $${maxD + 1}$ 個の数字から異なる3個を使って3桁の整数を作るとき、偶数は何個できるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '26',
        original: { prompt: '選手6人が円形に並ぶとき、並び方は何通りあるか。', answer: '$120$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 7, 8]);
          return { prompt: `選手 $${n}$ 人が円形に並ぶとき、並び方は何通りあるか。`, answer: `$${fact(n - 1)}$ 通り` };
        },
      },
      {
        code: '27(1)',
        original: { prompt: '高校生4人、中学生3人、小学生2人の合計9人が円卓を囲んで座るとき、小学生2人が隣り合う座り方は何通りあるか。', answer: '$10080$ 通り' },
        makeSimilar: (rng) => {
          const others = pick(rng, [4, 5, 6]);
          const ans = fact(others) * 2;
          return { prompt: `大人 $${others}$ 人と子ども2人の合計 $${others + 2}$ 人が円卓を囲んで座るとき、子ども2人が隣り合う座り方は何通りあるか。`, answer: `$${ans}$ 通り` };
        },
      },
      {
        code: '27(2)',
        original: { prompt: '高校生4人、中学生3人、小学生2人の合計9人が円卓を囲んで座るとき、中学生3人が続いて並ぶ座り方は何通りあるか。', answer: '$4320$ 通り' },
        makeSimilar: (rng) => {
          const others = pick(rng, [3, 4, 5]);
          const ans = fact(others) * fact(3);
          return { prompt: `高校生 $${others}$ 人と中学生3人の合計 $${others + 3}$ 人が円卓を囲んで座るとき、中学生3人が続いて並ぶ座り方は何通りあるか。`, answer: `$${ans}$ 通り` };
        },
      },
      {
        code: '28(1)',
        original: { prompt: '$1, \\ 2, \\ 3, \\ 4, \\ 5, \\ 6, \\ 7$ の7個の数字から重複を許して3桁の整数を作るとき、何個できるか。', answer: '$343$ 個' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 6, 8]);
          return { prompt: `$1$ から $${n}$ までの $${n}$ 個の数字から重複を許して3桁の整数を作るとき、何個できるか。`, answer: `$${n * n * n}$ 個` };
        },
      },
      {
        code: '28(2)',
        original: { prompt: '$0, \\ 1, \\ 2, \\ 3, \\ 4, \\ 5$ の6個の数字から重複を許して3桁の整数を作るとき、何個できるか。', answer: '$180$ 個' },
        makeSimilar: (rng) => {
          const maxD = pick(rng, [3, 4, 6, 7]);
          const ans = maxD * (maxD + 1) * (maxD + 1);
          return { prompt: `$0$ から $${maxD}$ までの $${maxD + 1}$ 個の数字から重複を許して3桁の整数を作るとき、何個できるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '29(1)',
        original: { prompt: '7人を A, B の2つの部屋に分けるとき、空き部屋があってもよいとすると何通りあるか。', answer: '$128$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 6, 8]);
          return { prompt: `$${n}$ 人を A, B の2つの部屋に分けるとき、空き部屋があってもよいとすると何通りあるか。`, answer: `$${Math.pow(2, n)}$ 通り` };
        },
      },
      {
        code: '29(2)',
        original: { prompt: '7人を A, B の2つの部屋に分けるとき、どちらの部屋にも少なくとも1人は入るようにすると何通りあるか。', answer: '$126$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 6, 8]);
          return { prompt: `$${n}$ 人を A, B の2つの部屋に分けるとき、どちらの部屋にも少なくとも1人は入るようにすると何通りあるか。`, answer: `$${Math.pow(2, n) - 2}$ 通り` };
        },
      },
      {
        code: '30',
        original: { prompt: '集合 $\\{a, \\ b, \\ c, \\ d, \\ e\\}$ の部分集合は全部で何個あるか。', answer: '$32$ 個' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 6, 7, 8]);
          return { prompt: `要素が $${n}$ 個の集合の部分集合は全部で何個あるか。`, answer: `$${Math.pow(2, n)}$ 個` };
        },
      },
    ],
  },

  // ==================== 1章 1節 4 組合せ (No.40〜48) ====================
  {
    unitId: 'PA-1-3',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】1章 場合の数と確率',
    sectionTitle: '1節 組合せ・同じものを含む順列',
    rangeLabel: 'A問題 No.40〜48',
    explanation:
      '異なる $n$ 個から $r$ 個を選ぶ組合せは ${}_n\\mathrm{C}_r = \\frac{{}_n\\mathrm{P}_r}{r!}$ で、${}_n\\mathrm{C}_r = {}_n\\mathrm{C}_{n-r}$ が成り立ちます。区別のない組分けでは同じ人数の組の個数の階乗で割ります。また $p, q, r$ 個ずつ同じものを含む順列は $\\frac{(p+q+r)!}{p!q!r!}$ で、格子状の最短経路にも応用されます。',
    workedExample: {
      problem: '$9$ 人を $3$ 人ずつ $3$ つの組に分けるとき、(1) A, B, C の組に分ける方法、(2) 区別のない3組に分ける方法を求めよ。',
      steps: [
        '(1) A組に3人、残り6人からB組に3人、残り3人をC組とするので ${}_9\\mathrm{C}_3 \\times {}_6\\mathrm{C}_3 \\times {}_3\\mathrm{C}_3 = 84 \\times 20 \\times 1 = 1680$ 通り。',
        '(2) A, B, C の区別をなくすと、3組の並び替え $3! = 6$ 通りずつ重複するため、$\\frac{1680}{3!} = 280$ 通り。',
      ],
      answer: '(1) $1680$ 通り、(2) $280$ 通り',
    },
    remediationIds: ['HA-PC-003', 'HAS-COMB2-001'],
    slots: [
      {
        code: '40(1)',
        original: { prompt: '${}_7\\mathrm{C}_2$ の値を求めよ。', answer: '$21$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 6, 8, 9, 10]);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_2$ の値を求めよ。', answer: `$${nCr(n, 2)}$` };
        },
      },
      {
        code: '40(2)',
        original: { prompt: '${}_8\\mathrm{C}_4$ の値を求めよ。', answer: '$70$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [6, 7, 9]);
          const r = pick(rng, [3, 4]);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_{' + r + '}$ の値を求めよ。', answer: `$${nCr(n, r)}$` };
        },
      },
      {
        code: '40(3)',
        original: { prompt: '${}_9\\mathrm{C}_9$ の値を求めよ。', answer: '$1$' },
        makeSimilar: (rng) => {
          const n = randInt(rng, 4, 15);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_{' + n + '}$ の値を求めよ。', answer: '$1$' };
        },
      },
      {
        code: '40(4)',
        original: { prompt: '${}_{10}\\mathrm{C}_0$ の値を求めよ。', answer: '$1$' },
        makeSimilar: (rng) => {
          const n = randInt(rng, 4, 15);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_0$ の値を求めよ。', answer: '$1$' };
        },
      },
      {
        code: '41',
        original: { prompt: 'A, B, C, D, E の5枚のカードから2枚を選ぶとき、選び方は何通りあるか。', answer: '$10$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [6, 7, 8, 9]);
          const r = pick(rng, [2, 3]);
          return { prompt: `異なる $${n}$ 枚のカードから $${r}$ 枚を選ぶとき、選び方は何通りあるか。`, answer: `$${nCr(n, r)}$ 通り` };
        },
      },
      {
        code: '42(1)',
        original: { prompt: '${}_6\\mathrm{C}_4$ の値を求めよ。', answer: '$15$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [7, 8, 9]);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_{' + (n - 2) + '}$ の値を求めよ。', answer: `$${nCr(n, 2)}$` };
        },
      },
      {
        code: '42(2)',
        original: { prompt: '${}_{10}\\mathrm{C}_7$ の値を求めよ。', answer: '$120$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [8, 9, 11]);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_{' + (n - 3) + '}$ の値を求めよ。', answer: `$${nCr(n, 3)}$` };
        },
      },
      {
        code: '42(3)',
        original: { prompt: '${}_{12}\\mathrm{C}_8$ の値を求めよ。', answer: '$495$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [9, 10, 11]);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_{' + (n - 4) + '}$ の値を求めよ。', answer: `$${nCr(n, 4)}$` };
        },
      },
      {
        code: '42(4)',
        original: { prompt: '${}_{100}\\mathrm{C}_{98}$ の値を求めよ。', answer: '$4950$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [20, 30, 50, 80]);
          return { prompt: '${}_{' + n + '}\\mathrm{C}_{' + (n - 2) + '}$ の値を求めよ。', answer: `$${nCr(n, 2)}$` };
        },
      },
      {
        code: '43',
        original: { prompt: '円周上に11個の点がある。これらの点のうち5個を頂点とする五角形は何個できるか。', answer: '$462$ 個' },
        makeSimilar: (rng) => {
          const n = pick(rng, [7, 8, 9, 10]);
          const k = pick(rng, [3, 4]);
          const name = k === 3 ? '三角形' : '四角形';
          return { prompt: `円周上に $${n}$ 個の点がある。これらの点のうち $${k}$ 個を頂点とする${name}は何個できるか。`, answer: `$${nCr(n, k)}$ 個` };
        },
      },
      {
        code: '44',
        original: { prompt: '正六角形の対角線の本数を求めよ。', answer: '$9$ 本' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 7, 8, 9, 10, 12]);
          const ans = nCr(n, 2) - n;
          return { prompt: `正 $${n}$ 角形の対角線の本数を求めよ。`, answer: `$${ans}$ 本` };
        },
      },
      {
        code: '45(1)',
        original: { prompt: '$1$ から $9$ までの9個の整数から異なる4個を選ぶとき、奇数2個・偶数2個を選ぶ方法は何通りあるか。', answer: '$60$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [7, 8, 10]);
          const odds = Math.ceil(n / 2);
          const evens = Math.floor(n / 2);
          return {
            prompt: `$1$ から $${n}$ までの $${n}$ 個の整数から異なる4個を選ぶとき、奇数2個・偶数2個を選ぶ方法は何通りあるか。`,
            answer: `$${nCr(odds, 2) * nCr(evens, 2)}$ 通り`,
          };
        },
      },
      {
        code: '45(2)',
        original: { prompt: '$1$ から $9$ までの9個の整数から異なる4個を選ぶとき、少なくとも1個は偶数を含む選び方は何通りあるか。', answer: '$121$ 通り' },
        makeSimilar: (rng) => {
          const n = pick(rng, [7, 8, 10]);
          const odds = Math.ceil(n / 2);
          const ans = nCr(n, 4) - nCr(odds, 4);
          return {
            prompt: `$1$ から $${n}$ までの $${n}$ 個の整数から異なる4個を選ぶとき、少なくとも1個は偶数を含む選び方は何通りあるか。`,
            answer: `$${ans}$ 通り`,
          };
        },
      },
      {
        code: '46(1)',
        original: { prompt: '9人を3人ずつ A, B, C の3つの組に分ける方法は何通りあるか。', answer: '$1680$ 通り' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [6, 2, 3],
            [8, 2, 4],
            [6, 3, 2],
          ];
          const [tot, sz, g] = pick(rng, cases);
          const ans = g === 2 ? nCr(tot, sz) : g === 3 ? nCr(tot, sz) * nCr(tot - sz, sz) : nCr(8, 2) * nCr(6, 2) * nCr(4, 2);
          const names = g === 2 ? 'A, B の2つ' : g === 3 ? 'A, B, C の3つ' : 'A, B, C, D の4つ';
          return { prompt: `$${tot}$ 人を $${sz}$ 人ずつ ${names}の組に分ける方法は何通りあるか。`, answer: `$${ans}$ 通り` };
        },
      },
      {
        code: '46(2)',
        original: { prompt: '9人を3人ずつ3つの組に分ける方法は何通りあるか（組に区別はない）。', answer: '$280$ 通り' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number]> = [
            [6, 2, 3, 15],
            [6, 3, 2, 10],
            [8, 4, 2, 35],
            [8, 2, 4, 105],
          ];
          const [tot, sz, g, ans] = pick(rng, cases);
          return { prompt: `$${tot}$ 人を $${sz}$ 人ずつ $${g}$ つの組に分ける方法は何通りあるか（組に区別はない）。`, answer: `$${ans}$ 通り` };
        },
      },
      {
        code: '47',
        original: { prompt: '7個の数字 $1, \\ 1, \\ 1, \\ 1, \\ 2, \\ 2, \\ 3$ をすべて使ってできる7桁の整数は何個あるか。', answer: '$105$ 個' },
        makeSimilar: (rng) => {
          const cases: Array<[string, number]> = [
            ['1, \\ 1, \\ 1, \\ 2, \\ 2, \\ 3', 60],
            ['1, \\ 1, \\ 2, \\ 2, \\ 2, \\ 3', 60],
            ['1, \\ 1, \\ 1, \\ 2, \\ 2, \\ 2', 20],
            ['1, \\ 1, \\ 1, \\ 1, \\ 2, \\ 3, \\ 3', 105],
          ];
          const [s, ans] = pick(rng, cases);
          const len = s.split(',').length;
          return { prompt: `$${len}$ 個の数字 $${s}$ をすべて使ってできる $${len}$ 桁の整数は何個あるか。`, answer: `$${ans}$ 個` };
        },
      },
      {
        code: '48',
        original: {
          prompt:
            `${svgGridPath({ cols: 5, rows: 5, pointC: [2, 2], pointD: [2, 3] })}\n` +
            '図のような5×5の格子状の道があり、$A(0,0)$ から $B(5,5)$ へ最短経路で進む。点 $C(2,2)$、点 $D(2,3)$ とするとき、次の道順は何通りあるか。\n' +
            '(1) $A$ から $B$ までのすべての最短経路\n(2) 点 $D$ を通る最短経路\n(3) 点 $D$ を通らない最短経路\n(4) 区間 $CD$ を通る最短経路',
          answer: '(1) $252$ 通り、(2) $100$ 通り、(3) $152$ 通り、(4) $60$ 通り',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, [number, number], [number, number]]> = [
            [4, 4, [2, 1], [2, 2]],
            [5, 4, [2, 2], [2, 3]],
            [4, 5, [1, 2], [2, 2]],
          ];
          const [W, H, C, D] = pick(rng, cases);
          const all = nCr(W + H, W);
          const viaD = nCr(D[0] + D[1], D[0]) * nCr(W - D[0] + H - D[1], W - D[0]);
          const noD = all - viaD;
          const viaCD = nCr(C[0] + C[1], C[0]) * nCr(W - D[0] + H - D[1], W - D[0]);
          return {
            prompt:
              `${svgGridPath({ cols: W, rows: H, pointC: C, pointD: D })}\n` +
              `図のような $${W}\\times ${H}$ の格子状の道で $A$ から $B$ へ最短経路で進むとき、次を求めよ。\n` +
              '(1) $A$ から $B$ までのすべての最短経路\n(2) 点 $D$ を通る最短経路\n(3) 点 $D$ を通らない最短経路\n(4) 区間 $CD$ を通る最短経路',
            answer: `(1) $${all}$ 通り、(2) $${viaD}$ 通り、(3) $${noD}$ 通り、(4) $${viaCD}$ 通り`,
          };
        },
      },
    ],
  },

  // ==================== 1章 2節 確率とその基本性質 (No.66〜71, 74〜78) ====================
  {
    unitId: 'PA-1-4',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】1章 場合の数と確率',
    sectionTitle: '2節 確率とその基本性質・余事象',
    rangeLabel: 'A問題 No.66〜71, 74〜78',
    explanation:
      '同様に確からしい全事象 $U$ に対して $P(A) = \\frac{n(A)}{n(U)}$ です。互いに排反な事象 $A, B$ では $P(A \\cup B) = P(A) + P(B)$、一般には $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$ が成り立ちます。「少なくとも1つ〜」は余事象の確率 **$P(\\overline{A}) = 1 - P(A)$** を使うと計算が速く正確です。',
    workedExample: {
      problem: '赤玉 $8$ 個と白玉 $7$ 個の入った袋から同時に $4$ 個取り出すとき、少なくとも $1$ 個は白玉が出る確率を求めよ。',
      steps: [
        '余事象「$4$ 個とも赤玉」の確率を求めます。',
        '$P(\\text{すべて赤}) = \\frac{{}_8\\mathrm{C}_4}{{}_{15}\\mathrm{C}_4} = \\frac{70}{1365} = \\frac{2}{39}$。',
        '求める確率は $1 - \\frac{2}{39} = \\frac{37}{39}$。',
      ],
      answer: '$\\frac{37}{39}$',
    },
    remediationIds: ['HA-PROB-001', 'HAS-PROB2-001'],
    slots: [
      {
        code: '66',
        original: {
          prompt: '$1$ から $10$ までの番号札から1枚引くとき、次の事象を根元事象の集まりで表せ。\n(1) 偶数の札を引く事象　(2) $6$ 以下の札を引く事象',
          answer: '(1) $\\{2\\}, \\ \\{4\\}, \\ \\{6\\}, \\ \\{8\\}, \\ \\{10\\}$、(2) $\\{1\\}, \\ \\{2\\}, \\ \\{3\\}, \\ \\{4\\}, \\ \\{5\\}, \\ \\{6\\}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$1$ から $10$ までの番号札から1枚引くとき、(1) 奇数の札を引く事象、(2) $3$ の倍数の札を引く事象を根元事象で表せ。', answer: '(1) $\\{1\\}, \\ \\{3\\}, \\ \\{5\\}, \\ \\{7\\}, \\ \\{9\\}$、(2) $\\{3\\}, \\ \\{6\\}, \\ \\{9\\}$' },
              { prompt: '$1$ から $8$ までの番号札から1枚引くとき、(1) 素数の札を引く事象、(2) $5$ 以上の札を引く事象を根元事象で表せ。', answer: '(1) $\\{2\\}, \\ \\{3\\}, \\ \\{5\\}, \\ \\{7\\}$、(2) $\\{5\\}, \\ \\{6\\}, \\ \\{7\\}, \\ \\{8\\}$' },
              { prompt: '$1$ から $12$ までの番号札から1枚引くとき、(1) $12$ の約数の札を引く事象、(2) $4$ の倍数の札を引く事象を根元事象で表せ。', answer: '(1) $\\{1\\}, \\ \\{2\\}, \\ \\{3\\}, \\ \\{4\\}, \\ \\{6\\}, \\ \\{12\\}$、(2) $\\{4\\}, \\ \\{8\\}, \\ \\{12\\}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '67(1)',
        original: { prompt: '1個のさいころを投げるとき、$4$ の約数の目が出る確率を求めよ。', answer: '$\\frac{1}{2}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '1個のさいころを投げるとき、$6$ の約数の目が出る確率を求めよ。', answer: '$\\frac{2}{3}$' },
              { prompt: '1個のさいころを投げるとき、素数の目が出る確率を求めよ。', answer: '$\\frac{1}{2}$' },
              { prompt: '1個のさいころを投げるとき、$3$ の倍数の目が出る確率を求めよ。', answer: '$\\frac{1}{3}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '67(2)',
        original: { prompt: '1個のさいころを投げるとき、$4$ 以下の目が出る確率を求めよ。', answer: '$\\frac{2}{3}$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 5]);
          return { prompt: `1個のさいころを投げるとき、$${k}$ 以下の目が出る確率を求めよ。`, answer: `$${fmtFrac(k, 6)}$` };
        },
      },
      {
        code: '68(1)',
        original: { prompt: '2個のさいころを同時に投げるとき、出る目の和が $8$ である確率を求めよ。', answer: '$\\frac{5}{36}$' },
        makeSimilar: (rng) => {
          const s = pick(rng, [5, 6, 7, 9, 10]);
          const cnt = 6 - Math.abs(7 - s);
          return { prompt: `2個のさいころを同時に投げるとき、出る目の和が $${s}$ である確率を求めよ。`, answer: `$${fmtFrac(cnt, 36)}$` };
        },
      },
      {
        code: '68(2)',
        original: { prompt: '2個のさいころを同時に投げるとき、出る目の差が $2$ である確率を求めよ。', answer: '$\\frac{2}{9}$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [1, 3, 4]);
          const cnt = 2 * (6 - d);
          return { prompt: `2個のさいころを同時に投げるとき、出る目の差が $${d}$ である確率を求めよ。`, answer: `$${fmtFrac(cnt, 36)}$` };
        },
      },
      {
        code: '68(3)',
        original: { prompt: '2個のさいころを同時に投げるとき、出る目の積が $6$ である確率を求めよ。', answer: '$\\frac{1}{9}$' },
        makeSimilar: (rng) => {
          const p = pick(rng, [4, 8, 12]);
          let cnt = 0;
          for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i * j === p) cnt += 1;
          return { prompt: `2個のさいころを同時に投げるとき、出る目の積が $${p}$ である確率を求めよ。`, answer: `$${fmtFrac(cnt, 36)}$` };
        },
      },
      {
        code: '68(4)',
        original: { prompt: '2個のさいころを同時に投げるとき、出る目の積が奇数である確率を求めよ。', answer: '$\\frac{1}{4}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '2個のさいころを同時に投げるとき、出る目の積が偶数である確率を求めよ。', answer: '$\\frac{3}{4}$' },
              { prompt: '2個のさいころを同時に投げるとき、出る目の和が偶数である確率を求めよ。', answer: '$\\frac{1}{2}$' },
              { prompt: '2個のさいころを同時に投げるとき、2個とも $4$ 以上の目が出る確率を求めよ。', answer: '$\\frac{1}{4}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '69(1)',
        original: { prompt: '赤玉 $4$ 個、白玉 $5$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、$3$ 個とも赤玉である確率を求めよ。', answer: '$\\frac{1}{21}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [3, 5, 6]);
          const w = pick(rng, [4, 5, 6]);
          return {
            prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、$3$ 個とも赤玉である確率を求めよ。`,
            answer: `$${fmtFrac(nCr(r, 3), nCr(r + w, 3))}$`,
          };
        },
      },
      {
        code: '69(2)',
        original: { prompt: '赤玉 $4$ 個、白玉 $5$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、$3$ 個とも白玉である確率を求めよ。', answer: '$\\frac{5}{42}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [3, 4, 5]);
          const w = pick(rng, [4, 6, 7]);
          return {
            prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、$3$ 個とも白玉である確率を求めよ。`,
            answer: `$${fmtFrac(nCr(w, 3), nCr(r + w, 3))}$`,
          };
        },
      },
      {
        code: '70(1)',
        original: { prompt: '大人4人、子ども2人が無作為に1列に並ぶとき、子ども2人が隣り合う確率を求めよ。', answer: '$\\frac{1}{3}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 5, 6, 7]);
          return { prompt: `大人 $${a}$ 人、子ども2人が無作為に1列に並ぶとき、子ども2人が隣り合う確率を求めよ。`, answer: `$${fmtFrac(2, a + 2)}$` };
        },
      },
      {
        code: '70(2)',
        original: { prompt: '大人4人、子ども2人が無作為に1列に並ぶとき、子ども2人が両端にくる確率を求めよ。', answer: '$\\frac{1}{15}$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 5, 6]);
          const tot = a + 2;
          return { prompt: `大人 $${a}$ 人、子ども2人が無作為に1列に並ぶとき、子ども2人が両端にくる確率を求めよ。`, answer: `$${fmtFrac(2, tot * (tot - 1))}$` };
        },
      },
      {
        code: '71(1)',
        original: { prompt: '$1$ から $9$ までの9個の数字から異なる4個を使って4桁の整数を作るとき、偶数である確率を求めよ。', answer: '$\\frac{4}{9}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 7, 8]);
          const evens = Math.floor(n / 2);
          return { prompt: `$1$ から $${n}$ までの $${n}$ 個の数字から異なる4個を使って4桁の整数を作るとき、偶数である確率を求めよ。`, answer: `$${fmtFrac(evens, n)}$` };
        },
      },
      {
        code: '71(2)',
        original: { prompt: '$1$ から $9$ までの9個の数字から異なる4個を使って4桁の整数を作るとき、$5$ の倍数である確率を求めよ。', answer: '$\\frac{1}{9}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 6, 7, 8]);
          return { prompt: `$1$ から $${n}$ までの $${n}$ 個の数字から異なる4個を使って4桁の整数を作るとき、$5$ の倍数である確率を求めよ。`, answer: `$${fmtFrac(1, n)}$` };
        },
      },
      {
        code: '74',
        original: {
          prompt: '$1$ から $9$ までの番号のついた球から1個取り出すとき、偶数の球を取り出す事象を $A$、$6$ の約数の球を取り出す事象を $B$ とする。$A \\cap B$ と $A \\cup B$ を集合で表せ。',
          answer: '$A \\cap B = \\{2, \\ 6\\}, \\ A \\cup B = \\{1, \\ 2, \\ 3, \\ 4, \\ 6, \\ 8\\}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$1$ から $8$ までの球から1個引くとき、$A$: 偶数、$B$: $8$ の約数 について $A \\cap B$ と $A \\cup B$ を表せ。', answer: '$A \\cap B = \\{2, \\ 4, \\ 8\\}, \\ A \\cup B = \\{1, \\ 2, \\ 4, \\ 6, \\ 8\\}$' },
              { prompt: '$1$ から $10$ までの球から1個引くとき、$A$: $3$ の倍数、$B$: 偶数 について $A \\cap B$ と $A \\cup B$ を表せ。', answer: '$A \\cap B = \\{6\\}, \\ A \\cup B = \\{2, \\ 3, \\ 4, \\ 6, \\ 8, \\ 9, \\ 10\\}$' },
              { prompt: '$1$ から $9$ までの球から1個引くとき、$A$: 奇数、$B$: $3$ の倍数 について $A \\cap B$ と $A \\cup B$ を表せ。', answer: '$A \\cap B = \\{3, \\ 9\\}, \\ A \\cup B = \\{1, \\ 3, \\ 5, \\ 6, \\ 7, \\ 9\\}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '75',
        original: {
          prompt: 'ジョーカーを除く52枚のトランプから1枚引くとき、$A$: 絵札（J, Q, K）、$B$: エース、$C$: スペード、$D$: ハート とする。互いに排反な2つの事象の組をすべて答えよ。',
          answer: '$A$ と $B$、$C$ と $D$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '1個のさいころを投げるとき、$A$: 偶数、$B$: 奇数、$C$: $3$ の倍数、$D$: $5$ 以上 とする。互いに排反な2つの事象の組をすべて答えよ。', answer: '$A$ と $B$' },
              { prompt: '1個のさいころを投げるとき、$A$: $2$ 以下、$B$: $4$ 以上、$C$: 偶数、$D$: $3$ の倍数 とする。互いに排反な2つの事象の組をすべて答えよ。', answer: '$A$ と $B$、$A$ と $D$' },
              { prompt: '52枚のトランプから1枚引くとき、$A$: ダイヤ、$B$: クラブ、$C$: 絵札、$D$: $2$ から $5$ の札 とする。互いに排反な2つの事象の組をすべて答えよ。', answer: '$A$ と $B$、$C$ と $D$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '76',
        original: { prompt: '白玉 $5$ 個、赤玉 $4$ 個、青玉 $2$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、$3$ 個とも同じ色である確率を求めよ。', answer: '$\\frac{14}{165}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [4, 3, 2],
            [5, 3, 2],
            [4, 4, 3],
            [5, 4, 3],
          ];
          const [w, r, b] = pick(rng, cases);
          const num = nCr(w, 3) + nCr(r, 3) + nCr(b, 3);
          const den = nCr(w + r + b, 3);
          return {
            prompt: `白玉 $${w}$ 個、赤玉 $${r}$ 個、青玉 $${b}$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、$3$ 個とも同じ色である確率を求めよ。`,
            answer: `$${fmtFrac(num, den)}$`,
          };
        },
      },
      {
        code: '77',
        original: { prompt: '$1$ から $100$ までの番号のついたカードから1枚引くとき、番号が $8$ の倍数または $12$ の倍数である確率を求めよ。', answer: '$\\frac{4}{25}$' },
        makeSimilar: (rng) => {
          const N = pick(rng, [60, 100, 120]);
          const [a, b] = pick(rng, [
            [4, 6],
            [6, 9],
            [6, 10],
            [5, 8],
          ]);
          const cnt = Math.floor(N / a) + Math.floor(N / b) - Math.floor(N / lcm(a, b));
          return { prompt: `$1$ から $${N}$ までのカードから1枚引くとき、番号が $${a}$ の倍数または $${b}$ の倍数である確率を求めよ。`, answer: `$${fmtFrac(cnt, N)}$` };
        },
      },
      {
        code: '78',
        original: { prompt: '赤玉 $8$ 個、白玉 $7$ 個が入った袋から同時に $4$ 個の玉を取り出すとき、少なくとも $1$ 個は白玉が出る確率を求めよ。', answer: '$\\frac{37}{39}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [5, 6, 7]);
          const w = pick(rng, [4, 5, 6]);
          const tot = nCr(r + w, 3);
          const allR = nCr(r, 3);
          return {
            prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、少なくとも $1$ 個は白玉が出る確率を求めよ。`,
            answer: `$${fmtFrac(tot - allR, tot)}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 3節 1-2 独立な試行・反復試行の確率 (No.87〜90, 94〜99) ====================
  {
    unitId: 'PA-1-5',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】1章 場合の数と確率',
    sectionTitle: '3節 独立な試行・反復試行の確率',
    rangeLabel: 'A問題 No.87〜90, 94〜99',
    explanation:
      '互いに影響を与えない2つの試行（独立な試行）では $P(A \\cap B) = P(A)P(B)$ です。1回の試行で確率 $p$ で起こる事象が $n$ 回中ちょうど $r$ 回起こる**反復試行の確率**は **${}_n\\mathrm{C}_r \\, p^r (1-p)^{n-r}$** です。優勝決定戦では「最後の回に必ず勝者が勝つ」点に注意しましょう。',
    workedExample: {
      problem: '1個のさいころを4回投げるとき、$4$ 以上の目がちょうど $3$ 回出る確率を求めよ。',
      steps: [
        '1回投げて $4$ 以上の目が出る確率は $p = \\frac{3}{6} = \\frac{1}{2}$、出ない確率は $1 - p = \\frac{1}{2}$。',
        '反復試行の公式より ${}_4\\mathrm{C}_3 \\left(\\frac{1}{2}\\right)^3 \\left(\\frac{1}{2}\\right)^1 = 4 \\cdot \\frac{1}{16} = \\frac{1}{4}$。',
      ],
      answer: '$\\frac{1}{4}$',
    },
    remediationIds: ['HA-PROB-003', 'HAS-PROB2-003'],
    slots: [
      {
        code: '87',
        original: {
          prompt: '次の2つの試行は互いに独立であるか、独立でないか答えよ。\n(1) 1枚の硬貨を2回投げるときの1回目と2回目\n(2) 赤玉3個・白玉2個の袋から1個引いて元に戻さずにもう1個引くときの1回目と2回目',
          answer: '(1) 独立である、(2) 独立でない',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '次の2つの試行は互いに独立か。(1) 1個のさいころを2回投げる1回目と2回目、(2) 10本のくじから引いたくじを元に戻してもう一度引く1回目と2回目', answer: '(1) 独立である、(2) 独立である' },
              { prompt: '次の2つの試行は互いに独立か。(1) トランプから1枚引いて戻さず2枚目を引く、(2) 硬貨とさいころを1回ずつ投げる', answer: '(1) 独立でない、(2) 独立である' },
              { prompt: '次の2つの試行は互いに独立か。(1) 袋から玉を1個取り出して戻してからもう1個取る、(2) 当たり2本を含む6本のくじを A, B が順に引く（戻さない）', answer: '(1) 独立である、(2) 独立でない' },
            ],
            rng,
            v
          ),
      },
      {
        code: '88',
        original: { prompt: '1個のさいころを2回投げるとき、1回目に $3$ の倍数、2回目に $4$ 以上の目が出る確率を求めよ。', answer: '$\\frac{1}{6}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '1個のさいころを2回投げるとき、1回目に偶数、2回目に $5$ 以上の目が出る確率を求めよ。', answer: '$\\frac{1}{6}$' },
              { prompt: '1個のさいころを2回投げるとき、1回目に $2$ 以下、2回目に奇数が出る確率を求めよ。', answer: '$\\frac{1}{6}$' },
              { prompt: '1個のさいころを2回投げるとき、1回目に $4$ 以下、2回目に $3$ の倍数が出る確率を求めよ。', answer: '$\\frac{2}{9}$' },
              { prompt: '1個のさいころを2回投げるとき、1回目に $3$ 以上、2回目に偶数が出る確率を求めよ。', answer: '$\\frac{1}{3}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '89(1)',
        original: { prompt: '赤玉 $3$ 個、白玉 $5$ 個が入った袋から1個取り出して元に戻す試行を2回行うとき、2回とも同じ色の玉が出る確率を求めよ。', answer: '$\\frac{17}{32}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3, 4]);
          const w = pick(rng, [3, 4, 5, 6]);
          const n = r + w;
          return {
            prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から1個取り出して元に戻す試行を2回行うとき、2回とも同じ色の玉が出る確率を求めよ。`,
            answer: `$${fmtFrac(r * r + w * w, n * n)}$`,
          };
        },
      },
      {
        code: '89(2)',
        original: { prompt: '赤玉 $3$ 個、白玉 $5$ 個が入った袋から1個取り出して元に戻す試行を2回行うとき、異なる色の玉が出る確率を求めよ。', answer: '$\\frac{15}{32}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3, 4]);
          const w = pick(rng, [3, 4, 5, 6]);
          const n = r + w;
          return {
            prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から1個取り出して元に戻す試行を2回行うとき、異なる色の玉が出る確率を求めよ。`,
            answer: `$${fmtFrac(2 * r * w, n * n)}$`,
          };
        },
      },
      {
        code: '90(1)',
        original: { prompt: '当たりくじ $2$ 本を含む $10$ 本のくじから、引いたくじを元に戻して A, B, C の3人が1本ずつ引くとき、3人とも当たる確率を求めよ。', answer: '$\\frac{1}{125}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [3, 12],
            [2, 8],
            [3, 9],
            [4, 12],
          ];
          const [w, tot] = pick(rng, cases);
          return {
            prompt: `当たりくじ $${w}$ 本を含む $${tot}$ 本のくじから、引いたくじを元に戻して A, B, C の3人が1本ずつ引くとき、3人とも当たる確率を求めよ。`,
            answer: `$${fmtFrac(w * w * w, tot * tot * tot)}$`,
          };
        },
      },
      {
        code: '90(2)',
        original: { prompt: '当たりくじ $2$ 本を含む $10$ 本のくじから、引いたくじを元に戻して A, B, C の3人が1本ずつ引くとき、1人だけ当たる確率を求めよ。', answer: '$\\frac{48}{125}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [1, 4],
            [1, 3],
            [2, 5],
            [1, 6],
          ];
          const [w, tot] = pick(rng, cases);
          const l = tot - w;
          return {
            prompt: `当たりくじ $${w}$ 本を含む $${tot}$ 本のくじから、引いたくじを元に戻して A, B, C の3人が1本ずつ引くとき、1人だけ当たる確率を求めよ。`,
            answer: `$${fmtFrac(3 * w * l * l, tot * tot * tot)}$`,
          };
        },
      },
      {
        code: '94',
        original: { prompt: '1個のさいころを4回投げるとき、$4$ 以上の目がちょうど $3$ 回出る確率を求めよ。', answer: '$\\frac{1}{4}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number]> = [
            [4, 2, 1, 2],
            [5, 3, 1, 2],
            [4, 3, 1, 3],
            [3, 2, 1, 3],
          ];
          const [n, r, pNum, pDen] = pick(rng, cases);
          const label = pDen === 2 ? '偶数' : '$5$ 以上';
          const num = nCr(n, r) * Math.pow(pNum, r) * Math.pow(pDen - pNum, n - r);
          const den = Math.pow(pDen, n);
          return { prompt: `1個のさいころを $${n}$ 回投げるとき、${label}の目がちょうど $${r}$ 回出る確率を求めよ。`, answer: `$${fmtFrac(num, den)}$` };
        },
      },
      {
        code: '95',
        original: { prompt: '当たりくじ $5$ 本を含む $20$ 本のくじから、1本引いて元に戻す試行を3回行うとき、ちょうど2回当たる確率を求めよ。', answer: '$\\frac{9}{64}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number, number]> = [
            [4, 12, 3, 2],
            [3, 15, 3, 2],
            [5, 15, 4, 2],
            [4, 16, 4, 3],
          ];
          const [w, tot, n, r] = pick(rng, cases);
          const g = gcd(w, tot);
          const p = w / g;
          const q = tot / g;
          const num = nCr(n, r) * Math.pow(p, r) * Math.pow(q - p, n - r);
          const den = Math.pow(q, n);
          return {
            prompt: `当たりくじ $${w}$ 本を含む $${tot}$ 本のくじから、1本引いて元に戻す試行を $${n}$ 回行うとき、ちょうど $${r}$ 回当たる確率を求めよ。`,
            answer: `$${fmtFrac(num, den)}$`,
          };
        },
      },
      {
        code: '96',
        original: { prompt: '1個のさいころを5回投げるとき、$5$ 以上の目が $4$ 回以上出る確率を求めよ。', answer: '$\\frac{11}{243}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '1個のさいころを4回投げるとき、$5$ 以上の目が $3$ 回以上出る確率を求めよ。', answer: '$\\frac{1}{9}$' },
              { prompt: '1個のさいころを5回投げるとき、偶数の目が $4$ 回以上出る確率を求めよ。', answer: '$\\frac{3}{16}$' },
              { prompt: '1個のさいころを4回投げるとき、$3$ の倍数の目が $3$ 回以上出る確率を求めよ。', answer: '$\\frac{1}{9}$' },
              { prompt: '1個のさいころを5回投げるとき、$3$ 以上の目が $4$ 回以上出る確率を求めよ。', answer: '$\\frac{112}{243}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '97',
        original: { prompt: '5枚の硬貨を同時に投げるとき、表がちょうど $3$ 枚出る確率を求めよ。', answer: '$\\frac{5}{16}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 6]);
          const r = pick(rng, [2, 3, 4]);
          return { prompt: `$${n}$ 枚の硬貨を同時に投げるとき、表がちょうど $${r}$ 枚出る確率を求めよ。`, answer: `$${fmtFrac(nCr(n, r), Math.pow(2, n))}$` };
        },
      },
      {
        code: '98(1)',
        original: {
          prompt: '数直線上の原点にある点 $P$ が、さいころを1回投げて $3$ 以上の目が出れば正の向きに $1$、$2$ 以下の目が出れば負の向きに $2$ だけ進む。さいころを $7$ 回投げたとき、点 $P$ が座標 $1$ にある確率を求めよ。',
          answer: '$\\frac{224}{729}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '原点にある点 $P$ が、硬貨を投げて表なら $+2$、裏なら $-1$ 進む。硬貨を $6$ 回投げたとき、点 $P$ が座標 $3$ にある確率を求めよ。', answer: '$\\frac{5}{16}$' },
              { prompt: '原点にある点 $P$ が、さいころを投げて $3$ 以上なら $+1$、$2$ 以下なら $-2$ 進む。さいころを $5$ 回投げたとき、点 $P$ が座標 $2$ にある確率を求めよ。', answer: '$\\frac{80}{243}$' },
              { prompt: '原点にある点 $P$ が、硬貨を投げて表なら $+1$、裏なら $-1$ 進む。硬貨を $6$ 回投げたとき、点 $P$ が座標 $2$ にある確率を求めよ。', answer: '$\\frac{15}{64}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '98(2)',
        original: {
          prompt: '数直線上の原点にある点 $P$ が、さいころを1回投げて $3$ 以上の目が出れば正の向きに $1$、$2$ 以下の目が出れば負の向きに $2$ だけ進む。さいころを $7$ 回投げたとき、点 $P$ が座標 $-5$ にある確率を求めよ。',
          answer: '$\\frac{280}{2187}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '原点にある点 $P$ が、さいころを投げて $3$ 以上なら $+1$、$2$ 以下なら $-2$ 進む。$6$ 回投げたとき、点 $P$ が原点にある確率を求めよ。', answer: '$\\frac{80}{243}$' },
              { prompt: '原点にある点 $P$ が、硬貨を投げて表なら $+2$、裏なら $-1$ 進む。$5$ 回投げたとき、点 $P$ が座標 $1$ にある確率を求めよ。', answer: '$\\frac{5}{16}$' },
              { prompt: '原点にある点 $P$ が、さいころを投げて $5$ 以上なら $+2$、$4$ 以下なら $-1$ 進む。$6$ 回投げたとき、点 $P$ が原点にある確率を求めよ。', answer: '$\\frac{80}{243}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '99(1)',
        original: {
          prompt: 'A, B の2人がそれぞれ1個ずつさいころを同時に投げ、同じ目が出たら A の勝ち、異なる目が出たら B の勝ちとする。先に $3$ 勝した方を優勝とするとき、$5$ 回目で A が優勝する確率を求めよ。',
          answer: '$\\frac{25}{1296}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: 'A が1回勝つ確率が $\\frac{1}{2}$、B が勝つ確率が $\\frac{1}{2}$ の勝負で、先に $3$ 勝した方を優勝とする。$5$ 回目で A が優勝する確率を求めよ。', answer: '$\\frac{3}{16}$' },
              { prompt: 'A が1回勝つ確率が $\\frac{1}{3}$、B が勝つ確率が $\\frac{2}{3}$ の勝負で、先に $3$ 勝した方を優勝とする。$5$ 回目で A が優勝する確率を求めよ。', answer: '$\\frac{8}{81}$' },
              { prompt: 'A が1回勝つ確率が $\\frac{2}{3}$、B が勝つ確率が $\\frac{1}{3}$ の勝負で、先に $3$ 勝した方を優勝とする。$4$ 回目で A が優勝する確率を求めよ。', answer: '$\\frac{8}{27}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '99(2)',
        original: {
          prompt: 'A, B の2人がそれぞれ1個ずつさいころを同時に投げ、同じ目が出たら A の勝ち、異なる目が出たら B の勝ちとする。先に $3$ 勝した方を優勝とするとき、A が優勝する確率を求めよ。',
          answer: '$\\frac{23}{648}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: 'A が1回勝つ確率が $\\frac{1}{3}$、B が勝つ確率が $\\frac{2}{3}$ の勝負で、先に $2$ 勝した方を優勝とする。A が優勝する確率を求めよ。', answer: '$\\frac{7}{27}$' },
              { prompt: 'A が1回勝つ確率が $\\frac{2}{3}$、B が勝つ確率が $\\frac{1}{3}$ の勝負で、先に $2$ 勝した方を優勝とする。A が優勝する確率を求めよ。', answer: '$\\frac{20}{27}$' },
              { prompt: 'A が1回勝つ確率が $\\frac{1}{4}$、B が勝つ確率が $\\frac{3}{4}$ の勝負で、先に $2$ 勝した方を優勝とする。A が優勝する確率を求めよ。', answer: '$\\frac{5}{32}$' },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 1章 3節 3-4 条件付き確率・期待値 (No.109〜113, 120〜124) ====================
  {
    unitId: 'PA-1-6',
    subject: '数学A',
    stage: '高校 数学A',
    category: '【PRIME】1章 場合の数と確率',
    sectionTitle: '3節 条件付き確率・乗法定理・期待値',
    rangeLabel: 'A問題 No.109〜113, 120〜124',
    explanation:
      '事象 $A$ が起こったのもとで $B$ が起こる**条件付き確率**は **$P_A(B) = \\frac{P(A \\cap B)}{P(A)} = \\frac{n(A \\cap B)}{n(A)}$** です。乗法定理 $P(A \\cap B) = P(A)P_A(B)$ は元に戻さないくじ引きや原因の確率（ベイズの定理型）で威力を発揮します。**期待値**は $E = x_1 p_1 + x_2 p_2 + \\cdots + x_n p_n$ で求めます。',
    workedExample: {
      problem: '当たりくじ $2$ 本を含む $5$ 本のくじから、元に戻さずに a, b の順に1本ずつ引くとき、b が当たる確率を求めよ。',
      steps: [
        '「a が当たり b も当たる」確率は $\\frac{2}{5} \\times \\frac{1}{4} = \\frac{1}{10}$。',
        '「a がはずれ b が当たる」確率は $\\frac{3}{5} \\times \\frac{2}{4} = \\frac{3}{10}$。',
        '互いに排反なので足して $\\frac{1}{10} + \\frac{3}{10} = \\frac{4}{10} = \\frac{2}{5}$。',
      ],
      answer: '$\\frac{2}{5}$',
    },
    remediationIds: ['HA-COND-001', 'HAS-BAYES-001'],
    slots: [
      {
        code: '109',
        original: {
          prompt:
            'バスの乗客50人の内訳は下の表の通りである。1人を選ぶとき、男性である事象を $A$、大人である事象を $B$ として、(1) $P_A(B)$、(2) $P_B(A)$ を求めよ。\n\n' +
            '|  | 大人 | 子ども | 計 |\n|---|---|---|---|\n' +
            '| 男性 | $25$ | $3$ | $28$ |\n' +
            '| 女性 | $13$ | $9$ | $22$ |\n' +
            '| 計 | $38$ | $12$ | $50$ |',
          answer: '(1) $P_A(B) = \\frac{25}{28}$、(2) $P_B(A) = \\frac{25}{38}$',
        },
        makeSimilar: (rng) => {
          const mA = pick(rng, [18, 20, 24]);
          const mC = pick(rng, [4, 6, 8]);
          const fA = pick(rng, [12, 16, 18]);
          const fC = pick(rng, [6, 8, 10]);
          return {
            prompt:
              `乗客 ${mA + mC + fA + fC} 人の内訳は下の表の通りである。男性を $A$、大人を $B$ として、(1) $P_A(B)$、(2) $P_B(A)$ を求めよ。\n\n` +
              '|  | 大人 | 子ども | 計 |\n|---|---|---|---|\n' +
              `| 男性 | $${mA}$ | $${mC}$ | $${mA + mC}$ |\n` +
              `| 女性 | $${fA}$ | $${fC}$ | $${fA + fC}$ |\n` +
              `| 計 | $${mA + fA}$ | $${mC + fC}$ | $${mA + mC + fA + fC}$ |`,
            answer: `(1) $P_A(B) = ${fmtFrac(mA, mA + mC)}$、(2) $P_B(A) = ${fmtFrac(mA, mA + fA)}$`,
          };
        },
      },
      {
        code: '110',
        original: {
          prompt: 'ある高校の生徒のうち、通学に自転車を利用している生徒は全体の $80\\%$、自転車と電車の両方を利用している生徒は全体の $20\\%$ である。無作為に選んだ1人が自転車を利用しているとき、その生徒が電車も利用している確率を求めよ。',
          answer: '$\\frac{1}{4}$',
        },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [60, 15],
            [75, 25],
            [80, 30],
            [50, 20],
          ];
          const [pA, pAB] = pick(rng, cases);
          return {
            prompt: `ある学校の生徒のうち、自転車通学は $${pA}\\%$、自転車と電車の両方の利用は $${pAB}\\%$ である。自転車通学の生徒から1人選んだとき、電車も利用している確率を求めよ。`,
            answer: `$${fmtFrac(pAB, pA)}$`,
          };
        },
      },
      {
        code: '111(1)',
        original: { prompt: 'ハートのトランプ13枚から、元に戻さずに a, b の順に1枚ずつ引くとき、2人とも絵札（J, Q, K）を引く確率を求めよ。', answer: '$\\frac{1}{26}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [4, 10],
            [3, 10],
            [4, 12],
            [5, 10],
          ];
          const [k, n] = pick(rng, cases);
          return {
            prompt: `当たりカード $${k}$ 枚を含む $${n}$ 枚のカードから、元に戻さずに a, b の順に1枚ずつ引くとき、2人とも当たりを引く確率を求めよ。`,
            answer: `$${fmtFrac(k * (k - 1), n * (n - 1))}$`,
          };
        },
      },
      {
        code: '111(2)',
        original: { prompt: 'ハートのトランプ13枚から、元に戻さずに a, b の順に1枚ずつ引くとき、a が絵札を引き b が絵札以外を引く確率を求めよ。', answer: '$\\frac{5}{26}$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number]> = [
            [4, 10],
            [3, 10],
            [4, 12],
            [5, 10],
          ];
          const [k, n] = pick(rng, cases);
          return {
            prompt: `当たりカード $${k}$ 枚を含む $${n}$ 枚のカードから、元に戻さずに a, b の順に1枚ずつ引くとき、a が当たりを引き b がはずれを引く確率を求めよ。`,
            answer: `$${fmtFrac(k * (n - k), n * (n - 1))}$`,
          };
        },
      },
      {
        code: '112(1)',
        original: { prompt: '当たりくじ $2$ 本を含む $5$ 本のくじから、元に戻さずに a, b の順に1本ずつ引くとき、a も b も当たる確率を求めよ。', answer: '$\\frac{1}{10}$' },
        makeSimilar: (rng) => {
          const w = pick(rng, [2, 3, 4]);
          const tot = pick(rng, [6, 7, 8, 9]);
          return {
            prompt: `当たりくじ $${w}$ 本を含む $${tot}$ 本のくじから、元に戻さずに a, b の順に1本ずつ引くとき、a も b も当たる確率を求めよ。`,
            answer: `$${fmtFrac(w * (w - 1), tot * (tot - 1))}$`,
          };
        },
      },
      {
        code: '112(2)',
        original: { prompt: '当たりくじ $2$ 本を含む $5$ 本のくじから、元に戻さずに a, b の順に1本ずつ引くとき、b が当たる確率を求めよ。', answer: '$\\frac{2}{5}$' },
        makeSimilar: (rng) => {
          const w = pick(rng, [2, 3, 4]);
          const tot = pick(rng, [7, 8, 9, 10]);
          return {
            prompt: `当たりくじ $${w}$ 本を含む $${tot}$ 本のくじから、元に戻さずに a, b の順に1本ずつ引くとき、b が当たる確率を求めよ。`,
            answer: `$${fmtFrac(w, tot)}$`,
          };
        },
      },
      {
        code: '113',
        original: {
          prompt:
            'ある工場の検査装置は、良品を誤って不良品と判定する確率が $3\\%$、不良品を誤って良品と判定する確率が $2\\%$ である。この工場の製品全体のうち $4\\%$ が不良品であるとき、1個を検査して：\n' +
            '(1) 良品と判定される確率を求めよ。\n(2) 良品と判定されたとき、それが実際には不良品である確率を求めよ。',
          answer: '(1) $\\frac{233}{250}$、(2) $\\frac{1}{1165}$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt:
                  'ある検査は、良品を不良と誤判定する確率が $5\\%$、不良品を良と誤判定する確率が $10\\%$ である。製品全体の $10\\%$ が不良品のとき、(1) 良品と判定される確率、(2) 良品と判定されて実は不良品である確率を求めよ。',
                answer: '(1) $\\frac{173}{200}$、(2) $\\frac{2}{173}$',
              },
              {
                prompt:
                  'ある工場の製品全体の $5\\%$ が不良品である。検査で良品を良と正しく判定する確率は $98\\%$、不良品を良と誤判定する確率は $4\\%$ である。(1) 良品と判定される確率、(2) 良品と判定されて実は不良品である確率を求めよ。',
                answer: '(1) $\\frac{933}{1000}$、(2) $\\frac{2}{933}$',
              },
              {
                prompt:
                  'ある病気の罹患率は全体の $2\\%$ である。検査で罹患者が陽性となる確率は $95\\%$、非罹患者が誤って陽性となる確率は $5\\%$ である。(1) 陽性と判定される確率、(2) 陽性と判定された人が実際に罹患している確率を求めよ。',
                answer: '(1) $\\frac{17}{250}$、(2) $\\frac{19}{68}$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '120',
        original: {
          prompt: '20本のくじの中に、1等 $10000$ 円が $1$ 本、2等 $1000$ 円が $3$ 本、3等 $100$ 円が $6$ 本入っている。このくじを1本引くとき、賞金の期待値を求めよ。',
          answer: '$680$ 円',
        },
        makeSimilar: (rng) => {
          const n2 = pick(rng, [2, 4, 5]);
          const n3 = pick(rng, [4, 5, 8]);
          const tot = 20;
          const sum = 10000 * 1 + 1000 * n2 + 100 * n3;
          return {
            prompt: `$${tot}$ 本のくじの中に、1等 $10000$ 円が $1$ 本、2等 $1000$ 円が $${n2}$ 本、3等 $100$ 円が $${n3}$ 本入っている。1本引くときの賞金の期待値を求めよ。`,
            answer: `$${fmtFrac(sum, tot)}$ 円`,
          };
        },
      },
      {
        code: '121',
        original: {
          prompt: '1個のさいころを投げて、$1$ の目が出たら $300$ 点、$3$ か $5$ の目が出たら $100$ 点、その他の目が出たら $50$ 点をもらえるとき、得点の期待値を求めよ。',
          answer: '$\\frac{325}{3}$ 点',
        },
        makeSimilar: (rng) => {
          const p1 = pick(rng, [180, 240, 360]);
          const p2 = pick(rng, [60, 120, 150]);
          const p3 = pick(rng, [30, 60]);
          const sum = p1 * 1 + p2 * 2 + p3 * 3;
          return {
            prompt: `1個のさいころを投げて、$1$ の目が出たら $${p1}$ 点、$3$ か $5$ の目が出たら $${p2}$ 点、その他の目が出たら $${p3}$ 点をもらえるとき、得点の期待値を求めよ。`,
            answer: `$${fmtFrac(sum, 6)}$ 点`,
          };
        },
      },
      {
        code: '122',
        original: { prompt: '白玉 $7$ 個、赤玉 $3$ 個が入った袋から同時に $3$ 個の玉を取り出すとき、取り出した白玉の個数の期待値を求めよ。', answer: '$\\frac{21}{10}$ 個' },
        makeSimilar: (rng) => {
          const w = pick(rng, [4, 5, 6]);
          const r = pick(rng, [3, 4, 5]);
          const k = pick(rng, [2, 3]);
          return {
            prompt: `白玉 $${w}$ 個、赤玉 $${r}$ 個が入った袋から同時に $${k}$ 個の玉を取り出すとき、取り出した白玉の個数の期待値を求めよ。`,
            answer: `$${fmtFrac(k * w, w + r)}$ 個`,
          };
        },
      },
      {
        code: '123',
        original: { prompt: '1個のさいころを3回投げるとき、$3$ 以下の目が出る回数の期待値を求めよ。', answer: '$\\frac{3}{2}$ 回' },
        makeSimilar: (rng) => {
          const n = pick(rng, [3, 4, 5, 6]);
          const [label, pNum, pDen] = pick(rng, [
            ['$4$ 以下の目', 2, 3],
            ['$2$ 以下の目', 1, 3],
            ['偶数の目', 1, 2],
          ]);
          return {
            prompt: `1個のさいころを $${n}$ 回投げるとき、${label}が出る回数の期待値を求めよ。`,
            answer: `$${fmtFrac(n * pNum, pDen)}$ 回`,
          };
        },
      },
      {
        code: '124',
        original: {
          prompt:
            '1個のさいころを1回投げ、$3$ の倍数の目が出たら $200$ 円、その他の目が出たら $100$ 円をもらえるゲームがある。参加料が $150$ 円のとき：\n' +
            '(1) 賞金の期待値から考えて、このゲームは得か損か。\n(2) 参加料を含めた収支の期待値を $0$ 円にするには、$3$ の倍数の目が出たときの賞金をいくらにすればよいか。',
          answer: '(1) 期待値は $\\frac{400}{3}$ 円（$< 150$ 円）なので損である、(2) $250$ 円',
        },
        makeSimilar: (rng) => {
          const other = pick(rng, [100, 120, 60]);
          const fee = other + 60;
          const mult3 = other + 120; // E = (mult3 + 2*other)/3 = other + 40 < fee
          const fair = 3 * fee - 2 * other;
          return {
            prompt:
              `1個のさいころを1回投げ、$3$ の倍数の目が出たら $${mult3}$ 円、その他の目が出たら $${other}$ 円をもらえるゲームがある。参加料が $${fee}$ 円のとき：\n` +
              '(1) 賞金の期待値から考えて、このゲームは得か損か。\n(2) 参加料を含めた収支の期待値を $0$ 円にするには、$3$ の倍数の目が出たときの賞金をいくらにすればよいか。',
            answer: `(1) 期待値は $${fmtFrac(mult3 + 2 * other, 3)}$ 円（$< ${fee}$ 円）なので損である、(2) $${fair}$ 円`,
          };
        },
      },
    ],
  },
];
