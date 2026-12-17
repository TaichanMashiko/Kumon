import type { PrimeUnitDef } from './primeTypes';
import {
  fmtFactorLin,
  fmtFrac,
  fmtLin,
  fmtQuad,
  fmtSigned,
  fmtSqrtFrac,
  fmtTerm,
  fmtTerms,
  pick,
  pickPool,
  randInt,
  randNonZero,
  simplifySqrt,
} from './primeHelpers';
import { gcd } from './mathEngine';

/**
 * 改訂版 PRIME 数学Ⅰ（1章 数と式・2章 集合と論証）A問題 完全網羅 + 同型類題ジェネレータ
 * 対象A問題番号:
 *   1章: 1〜5, 7〜19, 26〜35, 47〜55, 57〜65, 77〜79, 83〜86, 90〜95
 *   2章: 116〜126, 134〜140, 147〜150
 */
export const PRIME_MATH1_PART1: PrimeUnitDef[] = [
  // ==================== 1章 1節 1 単項式と多項式 (No.1〜5) ====================
  {
    unitId: 'P1-1-1',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 単項式と多項式',
    rangeLabel: 'A問題 No.1〜5',
    explanation:
      '単項式では掛け合わされた文字の個数が**次数**、数の部分が**係数**です。特定の文字に着目するときは、それ以外の文字を定数とみなします。多項式は同類項をまとめ、次数の高い項から並べる（**降べきの順**）と整理しやすくなります。',
    workedExample: {
      problem: '多項式 $3x^2y^2 + 4xy - y^2 + 2x - 5$ について、$y$ に着目したときの次数と定数項を求めよ。',
      steps: [
        '$y$ 以外の文字（$x$）を定数と考えて $y$ について降べきの順に整理します：$(3x^2 - 1)y^2 + 4xy + (2x - 5)$',
        '$y$ の最も高い次数は $y^2$ の **$2$** です。',
        '$y$ を含まない部分が定数項なので **$2x - 5$** となります。',
      ],
      answer: '次数 $2$、定数項 $2x - 5$',
    },
    remediationIds: ['J2-POLY-ADD-001', 'J1-SGN-MUL-001'],
    slots: [
      {
        code: '1(1)',
        original: { prompt: '単項式 $4x^3$ の次数と係数を答えよ。', answer: '次数 $3$、係数 $4$' },
        makeSimilar: (rng) => {
          const c = randNonZero(rng, 2, 9);
          const d = randInt(rng, 2, 6);
          const v = pick(rng, ['x', 'y', 'a', 't']);
          return { prompt: `単項式 $${c}${v}^${d}$ の次数と係数を答えよ。`, answer: `次数 $${d}$、係数 $${c}$` };
        },
      },
      {
        code: '1(2)',
        original: { prompt: '単項式 $-a$ の次数と係数を答えよ。', answer: '次数 $1$、係数 $-1$' },
        makeSimilar: (rng) => {
          const c = pick(rng, [-1, 1, -3, -5, -7]);
          const v = pick(rng, ['x', 'y', 'b', 'm']);
          const expr = c === -1 ? `-${v}` : c === 1 ? `${v}` : `${c}${v}`;
          return { prompt: `単項式 $${expr}$ の次数と係数を答えよ。`, answer: `次数 $1$、係数 $${c}$` };
        },
      },
      {
        code: '1(3)',
        original: { prompt: '単項式 $2a^2bc^3$ の次数と係数を答えよ。', answer: '次数 $6$、係数 $2$' },
        makeSimilar: (rng) => {
          const c = pick(rng, [-5, -3, 3, 4, 5, 7]);
          const p = randInt(rng, 2, 4);
          const q = randInt(rng, 1, 3);
          const r = randInt(rng, 2, 4);
          const qStr = q === 1 ? 'b' : `b^${q}`;
          return {
            prompt: `単項式 $${c}a^${p}${qStr}c^${r}$ の次数と係数を答えよ。`,
            answer: `次数 $${p + q + r}$、係数 $${c}$`,
          };
        },
      },
      {
        code: '2(1)',
        original: { prompt: '$x$ に着目したとき、単項式 $3ax^2$ の次数と係数を答えよ。', answer: '次数 $2$、係数 $3a$' },
        makeSimilar: (rng) => {
          const c = pick(rng, [2, 4, 5, -3, -6]);
          const p = randInt(rng, 2, 5);
          return {
            prompt: `$x$ に着目したとき、単項式 $${c}ax^${p}$ の次数と係数を答えよ。`,
            answer: `次数 $${p}$、係数 $${c}a$`,
          };
        },
      },
      {
        code: '2(2)',
        original: { prompt: '$a$ に着目したとき、単項式 $6a^2b^3c^3$ の次数と係数を答えよ。', answer: '次数 $2$、係数 $6b^3c^3$' },
        makeSimilar: (rng) => {
          const c = pick(rng, [3, 4, 5, 7, -2]);
          const p = randInt(rng, 2, 4);
          const q = randInt(rng, 2, 4);
          const r = randInt(rng, 2, 4);
          return {
            prompt: `$a$ に着目したとき、単項式 $${c}a^${p}b^${q}c^${r}$ の次数と係数を答えよ。`,
            answer: `次数 $${p}$、係数 $${c}b^${q}c^${r}$`,
          };
        },
      },
      {
        code: '2(3)',
        original: { prompt: '$x$ と $y$ に着目したとき、単項式 $-2kxy$ の次数と係数を答えよ。', answer: '次数 $2$、係数 $-2k$' },
        makeSimilar: (rng) => {
          const c = pick(rng, [-5, -4, -3, 3, 5]);
          const p = randInt(rng, 1, 3);
          const q = randInt(rng, 1, 3);
          const xp = p === 1 ? 'x' : `x^${p}`;
          const yq = q === 1 ? 'y' : `y^${q}`;
          return {
            prompt: `$x$ と $y$ に着目したとき、単項式 $${c}k${xp}${yq}$ の次数と係数を答えよ。`,
            answer: `次数 $${p + q}$、係数 $${c}k$`,
          };
        },
      },
      {
        code: '2(4)',
        original: { prompt: '$x$ と $y$ に着目したとき、単項式 $-ab^2x^3y$ の次数と係数を答えよ。', answer: '次数 $4$、係数 $-ab^2$' },
        makeSimilar: (rng) => {
          const c = pick(rng, [-3, -2, -1, 2, 4]);
          const bPow = randInt(rng, 2, 4);
          const xPow = randInt(rng, 2, 4);
          const yPow = randInt(rng, 1, 3);
          const cStr = c === -1 ? '-' : `${c}`;
          const yStr = yPow === 1 ? 'y' : `y^${yPow}`;
          return {
            prompt: `$x$ と $y$ に着目したとき、単項式 $${cStr}ab^${bPow}x^${xPow}${yStr}$ の次数と係数を答えよ。`,
            answer: `次数 $${xPow + yPow}$、係数 $${cStr}ab^${bPow}$`,
          };
        },
      },
      {
        code: '3(1)',
        original: { prompt: '多項式 $3xy + 4x + 5xy - 2x$ を整理せよ。', answer: '$8xy + 2x$' },
        makeSimilar: (rng) => {
          const a1 = randInt(rng, 2, 6);
          const a2 = randInt(rng, 2, 6);
          const b1 = randInt(rng, 3, 8);
          const b2 = randInt(rng, 1, b1 - 1);
          return {
            prompt: `多項式 $${a1}xy + ${b1}x + ${a2}xy - ${b2}x$ を整理せよ。`,
            answer: `$${fmtTerms([[a1 + a2, 'xy'], [b1 - b2, 'x']])}$`,
          };
        },
      },
      {
        code: '3(2)',
        original: { prompt: '多項式 $-2xy^3 + 5xy^2 + xy^3 - 4xy^2 - 1$ を整理せよ。', answer: '$-xy^3 + xy^2 - 1$' },
        makeSimilar: (rng) => {
          const a1 = randInt(rng, -5, -2);
          const a2 = randInt(rng, 1, 4);
          const b1 = randInt(rng, 3, 7);
          const b2 = randInt(rng, -6, -1);
          const k = randNonZero(rng, -5, 5);
          const expr = fmtTerms([
            [a1, 'xy^3'],
            [b1, 'xy^2'],
            [a2, 'xy^3'],
            [b2, 'xy^2'],
            [k, ''],
          ]);
          const ans = fmtTerms([
            [a1 + a2, 'xy^3'],
            [b1 + b2, 'xy^2'],
            [k, ''],
          ]);
          return { prompt: `多項式 $${expr}$ を整理せよ。`, answer: `$${ans}$` };
        },
      },
      {
        code: '4(1)',
        original: {
          prompt: '多項式 $3x^3y^2 - 2xy^5 + y^4 + 5$ について、$x$ に着目したときの次数と定数項、および $y$ に着目したときの次数と定数項を答えよ。',
          answer: '$x$ について $3$ 次式、定数項 $y^4 + 5$ ／ $y$ について $5$ 次式、定数項 $5$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = randInt(rng, 2, 5);
          const k = randInt(rng, 1, 9);
          const dx = randInt(rng, 2, 4);
          const dy = randInt(rng, 4, 6);
          return {
            prompt: `多項式 $${a}x^${dx}y^2 - ${b}xy^${dy} + y^3 + ${k}$ について、$x$ に着目したときの次数と定数項、および $y$ に着目したときの次数と定数項を答えよ。`,
            answer: `$x$ について $${dx}$ 次式、定数項 $y^3 + ${k}$ ／ $y$ について $${dy}$ 次式、定数項 $${k}$`,
          };
        },
      },
      {
        code: '4(2)',
        original: {
          prompt: '多項式 $x^3 + 4x^2y - 3y^4 + 2x + 3y - 5$ について、$x$ に着目したときの次数と定数項、および $y$ に着目したときの次数と定数項を答えよ。',
          answer: '$x$ について $3$ 次式、定数項 $-3y^4 + 3y - 5$ ／ $y$ について $4$ 次式、定数項 $x^3 + 2x - 5$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = randInt(rng, 2, 5);
          const c = randInt(rng, 2, 5);
          const d = randInt(rng, 2, 6);
          const k = randInt(rng, 1, 8);
          return {
            prompt: `多項式 $x^3 + ${a}x^2y - ${b}y^4 + ${c}x + ${d}y - ${k}$ について、$x$ に着目したときの次数と定数項、および $y$ に着目したときの次数と定数項を答えよ。`,
            answer: `$x$ について $3$ 次式、定数項 $-${b}y^4 + ${d}y - ${k}$ ／ $y$ について $4$ 次式、定数項 $x^3 + ${c}x - ${k}$`,
          };
        },
      },
      {
        code: '5(1)',
        original: { prompt: '多項式 $-3x^2 + 1 - x + 2x^3$ を $x$ について降べきの順に整理せよ。', answer: '$2x^3 - 3x^2 - x + 1$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randNonZero(rng, -5, 5);
          const c = randNonZero(rng, -5, 5);
          const d = randNonZero(rng, -6, 6);
          const raw = fmtTerms([
            [b, 'x^2'],
            [d, ''],
            [c, 'x'],
            [a, 'x^3'],
          ]);
          const ans = fmtTerms([
            [a, 'x^3'],
            [b, 'x^2'],
            [c, 'x'],
            [d, ''],
          ]);
          return { prompt: `多項式 $${raw}$ を $x$ について降べきの順に整理せよ。`, answer: `$${ans}$` };
        },
      },
      {
        code: '5(2)',
        original: {
          prompt: '多項式 $x^2 + y^2 - xy + 3x - y + 10$ を $x$ について降べきの順に整理せよ。',
          answer: '$x^2 + (-y + 3)x + (y^2 - y + 10)$',
        },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 6);
          const q = randInt(rng, 2, 6);
          const r = randInt(rng, 1, 9);
          return {
            prompt: `多項式 $x^2 + y^2 - ${p}xy + ${q}x - 2y + ${r}$ を $x$ について降べきの順に整理せよ。`,
            answer: `$x^2 + (-${p}y + ${q})x + (y^2 - 2y + ${r})$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 1節 2 多項式の加減・指数法則 (No.7〜10) ====================
  {
    unitId: 'P1-1-2A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 多項式の加減・指数法則',
    rangeLabel: 'A問題 No.7〜10',
    explanation:
      '多項式の加減では同類項をまとめます。$A, B$ に代入する前に式を $A, B$ について整理すると計算ミスを防げます。指数法則 $a^m a^n = a^{m+n}, \\ (a^m)^n = a^{mn}, \\ (ab)^n = a^n b^n$ を正確に適用しましょう。',
    workedExample: {
      problem: '$A = 2x^2 - 3x + 5, \\ B = -3x + 7$ のとき、$2(A + 3B) - 8B$ を計算せよ。',
      steps: [
        'まず $A, B$ について整理します：$2A + 6B - 8B = 2A - 2B$',
        '代入します：$2(2x^2 - 3x + 5) - 2(-3x + 7) = 4x^2 - 6x + 10 + 6x - 14$',
        '同類項をまとめて $4x^2 - 4$',
      ],
      answer: '$4x^2 - 4$',
    },
    remediationIds: ['P1-1-1-A', 'J2-POLY-ADD-001'],
    slots: [
      {
        code: '7(1)',
        original: {
          prompt: '$A = 2x^2 + x - 3, \\ B = x^2 + 2x + 5$ について、$A + B$ と $A - B$ を求めよ。',
          answer: '$A + B = 3x^2 + 3x + 2, \\quad A - B = x^2 - x - 8$',
        },
        makeSimilar: (rng) => {
          const a1 = randInt(rng, 2, 5);
          const a2 = randNonZero(rng, -4, 4);
          const a3 = randNonZero(rng, -5, 5);
          const b1 = randInt(rng, 1, 4);
          const b2 = randNonZero(rng, -4, 4);
          const b3 = randNonZero(rng, -5, 5);
          return {
            prompt: `$A = ${fmtQuad(a1, a2, a3)}, \\ B = ${fmtQuad(b1, b2, b3)}$ について、$A + B$ と $A - B$ を求めよ。`,
            answer: `$A + B = ${fmtQuad(a1 + b1, a2 + b2, a3 + b3)}, \\quad A - B = ${fmtQuad(a1 - b1, a2 - b2, a3 - b3)}$`,
          };
        },
      },
      {
        code: '7(2)',
        original: {
          prompt: '$A = 2x^2 - 4y^2, \\ B = -5x^2 + 3xy - y^2$ について、$A + B$ と $A - B$ を求めよ。',
          answer: '$A + B = -3x^2 + 3xy - 5y^2, \\quad A - B = 7x^2 - 3xy - 3y^2$',
        },
        makeSimilar: (rng) => {
          const a1 = randInt(rng, 2, 5);
          const a3 = randInt(rng, -5, -2);
          const b1 = randInt(rng, -5, -2);
          const b2 = randInt(rng, 2, 5);
          const b3 = randInt(rng, -4, -1);
          const A = fmtTerms([[a1, 'x^2'], [a3, 'y^2']]);
          const B = fmtTerms([[b1, 'x^2'], [b2, 'xy'], [b3, 'y^2']]);
          const sum = fmtTerms([[a1 + b1, 'x^2'], [b2, 'xy'], [a3 + b3, 'y^2']]);
          const diff = fmtTerms([[a1 - b1, 'x^2'], [-b2, 'xy'], [a3 - b3, 'y^2']]);
          return {
            prompt: `$A = ${A}, \\ B = ${B}$ について、$A + B$ と $A - B$ を求めよ。`,
            answer: `$A + B = ${sum}, \\quad A - B = ${diff}$`,
          };
        },
      },
      {
        code: '7(3)',
        original: {
          prompt: '$A = x^3 + 2x^2 + 2, \\ B = x^2 - x + 2$ について、$A + B$ と $A - B$ を求めよ。',
          answer: '$A + B = x^3 + 3x^2 - x + 4, \\quad A - B = x^3 + x^2 + x$',
        },
        makeSimilar: (rng) => {
          const a2 = randInt(rng, 2, 5);
          const a0 = randInt(rng, 1, 5);
          const b2 = randInt(rng, 1, 3);
          const b1 = randInt(rng, -4, -1);
          const b0 = randInt(rng, 1, 5);
          const A = fmtTerms([[1, 'x^3'], [a2, 'x^2'], [a0, '']]);
          const B = fmtTerms([[b2, 'x^2'], [b1, 'x'], [b0, '']]);
          const sum = fmtTerms([[1, 'x^3'], [a2 + b2, 'x^2'], [b1, 'x'], [a0 + b0, '']]);
          const diff = fmtTerms([[1, 'x^3'], [a2 - b2, 'x^2'], [-b1, 'x'], [a0 - b0, '']]);
          return {
            prompt: `$A = ${A}, \\ B = ${B}$ について、$A + B$ と $A - B$ を求めよ。`,
            answer: `$A + B = ${sum}, \\quad A - B = ${diff}$`,
          };
        },
      },
      {
        code: '8(1)',
        original: {
          prompt: '$A = -2x^2 + x + 3, \\ B = x^2 - 3x + 5$ のとき、$A - 2B$ を計算せよ。',
          answer: '$-4x^2 + 7x - 7$',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3]);
          const a = [randNonZero(rng, -3, 3), randNonZero(rng, -3, 3), randNonZero(rng, -4, 4)];
          const b = [randNonZero(rng, 1, 3), randNonZero(rng, -4, 4), randNonZero(rng, -4, 4)];
          return {
            prompt: `$A = ${fmtQuad(a[0], a[1], a[2])}, \\ B = ${fmtQuad(b[0], b[1], b[2])}$ のとき、$A - ${k}B$ を計算せよ。`,
            answer: `$${fmtQuad(a[0] - k * b[0], a[1] - k * b[1], a[2] - k * b[2])}$`,
          };
        },
      },
      {
        code: '8(2)',
        original: {
          prompt: '$A = -2x^2 + x + 3, \\ B = x^2 - 3x + 5$ のとき、$3B - 2A$ を計算せよ。',
          answer: '$7x^2 - 11x + 9$',
        },
        makeSimilar: (rng) => {
          const m = randInt(rng, 2, 4);
          const n = randInt(rng, 2, 3);
          const a = [randNonZero(rng, -3, 3), randNonZero(rng, -3, 3), randNonZero(rng, -4, 4)];
          const b = [randNonZero(rng, 1, 3), randNonZero(rng, -4, 4), randNonZero(rng, -4, 4)];
          return {
            prompt: `$A = ${fmtQuad(a[0], a[1], a[2])}, \\ B = ${fmtQuad(b[0], b[1], b[2])}$ のとき、$${m}B - ${n}A$ を計算せよ。`,
            answer: `$${fmtQuad(m * b[0] - n * a[0], m * b[1] - n * a[1], m * b[2] - n * a[2])}$`,
          };
        },
      },
      {
        code: '8(3)',
        original: {
          prompt: '$A = -2x^2 + x + 3, \\ B = x^2 - 3x + 5$ のとき、$7B - 3(B - A)$ を計算せよ。',
          answer: '$-2x^2 - 9x + 29$',
        },
        makeSimilar: (rng) => {
          const p = randInt(rng, 5, 8);
          const q = randInt(rng, 2, 4);
          const cB = p - q;
          const cA = q;
          const a = [randNonZero(rng, -3, 2), randNonZero(rng, -3, 3), randNonZero(rng, 1, 4)];
          const b = [randInt(rng, 1, 3), randNonZero(rng, -4, -1), randInt(rng, 1, 5)];
          return {
            prompt: `$A = ${fmtQuad(a[0], a[1], a[2])}, \\ B = ${fmtQuad(b[0], b[1], b[2])}$ のとき、$${p}B - ${q}(B - A)$ を計算せよ。`,
            answer: `$${fmtQuad(cB * b[0] + cA * a[0], cB * b[1] + cA * a[1], cB * b[2] + cA * a[2])}$`,
          };
        },
      },
      {
        code: '9(1)',
        original: { prompt: '$x^3 \\times x^2$ を計算せよ。', answer: '$x^5$' },
        makeSimilar: (rng) => {
          const m = randInt(rng, 2, 6);
          const n = randInt(rng, 2, 6);
          const v = pick(rng, ['x', 'a', 'y']);
          return { prompt: `$${v}^${m} \\times ${v}^${n}$ を計算せよ。`, answer: `$${v}^{${m + n}}$` };
        },
      },
      {
        code: '9(2)',
        original: { prompt: '$(x^2y)^3$ を計算せよ。', answer: '$x^6y^3$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 4);
          const q = randInt(rng, 1, 3);
          const n = randInt(rng, 2, 4);
          const yq = q === 1 ? 'y' : `y^${q}`;
          return { prompt: `$(x^${p}${yq})^${n}$ を計算せよ。`, answer: `$x^{${p * n}}y^{${q * n}}$` };
        },
      },
      {
        code: '9(3)',
        original: { prompt: '$a \\times (a^2)^3$ を計算せよ。', answer: '$a^7$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 1, 3);
          const q = randInt(rng, 2, 4);
          const r = randInt(rng, 2, 4);
          const first = p === 1 ? 'a' : `a^${p}`;
          return { prompt: `$${first} \\times (a^${q})^${r}$ を計算せよ。`, answer: `$a^{${p + q * r}}$` };
        },
      },
      {
        code: '9(4)',
        original: { prompt: '$a^2 \\times (a^3b^4)^4 \\times b^3$ を計算せよ。', answer: '$a^{14}b^{19}$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 4);
          const q = randInt(rng, 2, 4);
          const r = randInt(rng, 2, 4);
          const k = randInt(rng, 2, 4);
          const s = randInt(rng, 2, 5);
          return {
            prompt: `$a^${p} \\times (a^${q}b^${r})^${k} \\times b^${s}$ を計算せよ。`,
            answer: `$a^{${p + q * k}}b^{${r * k + s}}$`,
          };
        },
      },
      {
        code: '10(1)',
        original: { prompt: '$4a^3 \\times (-6a^2)$ を計算せよ。', answer: '$-24a^5$' },
        makeSimilar: (rng) => {
          const c1 = randInt(rng, 2, 7);
          const c2 = -randInt(rng, 2, 7);
          const p = randInt(rng, 2, 5);
          const q = randInt(rng, 2, 4);
          return { prompt: `$${c1}a^${p} \\times (${c2}a^${q})$ を計算せよ。`, answer: `$${c1 * c2}a^{${p + q}}$` };
        },
      },
      {
        code: '10(2)',
        original: { prompt: '$9a^2b^3 \\times \\dfrac{1}{3}a^5b$ を計算せよ。', answer: '$3a^7b^4$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 3, 4, 5]);
          const c1 = d * randInt(rng, 2, 4);
          const p = randInt(rng, 2, 4);
          const q = randInt(rng, 2, 4);
          const r = randInt(rng, 2, 5);
          return {
            prompt: `$${c1}a^${p}b^${q} \\times \\dfrac{1}{${d}}a^${r}b$ を計算せよ。`,
            answer: `$${c1 / d}a^{${p + r}}b^{${q + 1}}$`,
          };
        },
      },
      {
        code: '10(3)',
        original: { prompt: '$(2x^2)^3 \\times (3x)^2$ を計算せよ。', answer: '$72x^8$' },
        makeSimilar: (rng) => {
          const c1 = pick(rng, [2, 3]);
          const p = randInt(rng, 2, 3);
          const k1 = pick(rng, [2, 3]);
          const c2 = pick(rng, [2, 3, 4]);
          const k2 = 2;
          return {
            prompt: `$(${c1}x^${p})^${k1} \\times (${c2}x)^${k2}$ を計算せよ。`,
            answer: `$${Math.pow(c1, k1) * Math.pow(c2, k2)}x^{${p * k1 + k2}}$`,
          };
        },
      },
      {
        code: '10(4)',
        original: { prompt: '$(-2xy^2)^3 \\times \\left(-\\dfrac{1}{4}x^3y\\right)^2$ を計算せよ。', answer: '$-\\dfrac{1}{2}x^9y^8$' },
        makeSimilar: (rng) => {
          const c1 = pick(rng, [-2, -3]);
          const d = pick(rng, [2, 3, 4, 6]);
          const py = randInt(rng, 2, 3);
          const px2 = randInt(rng, 2, 3);
          const num = c1 * c1 * c1;
          const den = d * d;
          return {
            prompt: `$(${c1}xy^${py})^3 \\times \\left(-\\dfrac{1}{${d}}x^${px2}y\\right)^2$ を計算せよ。`,
            answer: `$${fmtFrac(num, den)}x^{${3 + 2 * px2}}y^{${3 * py + 2}}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 1節 2 式の展開・基本 (No.11〜15) ====================
  {
    unitId: 'P1-1-2B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 式の展開（分配法則・乗法公式）',
    rangeLabel: 'A問題 No.11〜15',
    explanation:
      '分配法則および基本の乗法公式 $(a\\pm b)^2 = a^2\\pm 2ab+b^2, \\ (a+b)(a-b) = a^2-b^2, \\ (ax+b)(cx+d) = acx^2 + (ad+bc)x + bd$ を正確・迅速に展開します。',
    workedExample: {
      problem: '$(3x - 2)(x^2 + 2x - 4)$ を展開せよ。',
      steps: [
        '$3x(x^2 + 2x - 4) - 2(x^2 + 2x - 4)$ と分配します。',
        '$= 3x^3 + 6x^2 - 12x - 2x^2 - 4x + 8$',
        '同類項をまとめて $3x^3 + 4x^2 - 16x + 8$',
      ],
      answer: '$3x^3 + 4x^2 - 16x + 8$',
    },
    remediationIds: ['P1-1-2A-A', 'J3-EXP-1-001'],
    slots: [
      {
        code: '11(1)',
        original: { prompt: '$2x(4x - 3)$ を展開せよ。', answer: '$8x^2 - 6x$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 2, 6);
          const c = randNonZero(rng, -5, 5);
          return { prompt: `$${a}x(${fmtLin(b, c)})$ を展開せよ。`, answer: `$${fmtQuad(a * b, a * c, 0)}$` };
        },
      },
      {
        code: '11(2)',
        original: { prompt: '$(a^2 + 4a - 1) \\times (-3a^2)$ を展開せよ。', answer: '$-3a^4 - 12a^3 + 3a^2$' },
        makeSimilar: (rng) => {
          const b = randNonZero(rng, -5, 5);
          const c = randNonZero(rng, -4, 4);
          const k = -randInt(rng, 2, 5);
          return {
            prompt: `$(${fmtQuad(1, b, c, 'a')}) \\times (${k}a^2)$ を展開せよ。`,
            answer: `$${fmtTerms([[k, 'a^4'], [k * b, 'a^3'], [k * c, 'a^2']])}$`,
          };
        },
      },
      {
        code: '11(3)',
        original: { prompt: '$-\\dfrac{1}{2}xy(5x^2 - 6xy - 4y^2)$ を展開せよ。', answer: '$-\\dfrac{5}{2}x^3y + 3x^2y^2 + 2xy^3$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 5, 7]);
          const b = -2 * randInt(rng, 2, 4);
          const c = -2 * randInt(rng, 1, 4);
          const inner = fmtTerms([[a, 'x^2'], [b, 'xy'], [c, 'y^2']]);
          const bAns = -b / 2;
          const cAns = -c / 2;
          return {
            prompt: `$-\\dfrac{1}{2}xy(${inner})$ を展開せよ。`,
            answer: `$-\\dfrac{${a}}{2}x^3y + ${bAns}x^2y^2 + ${cAns}xy^3$`,
          };
        },
      },
      {
        code: '11(4)',
        original: {
          prompt: '$12ab\\left(\\dfrac{1}{3}a^2 - \\dfrac{1}{4}ab + \\dfrac{1}{6}b^2\\right)$ を展開せよ。',
          answer: '$4a^3b - 3a^2b^2 + 2ab^3$',
        },
        makeSimilar: (rng) => {
          const m = pick(rng, [12, 24]);
          const c1 = m === 12 ? 3 : 4;
          const c2 = m === 12 ? 4 : 6;
          const c3 = m === 12 ? 2 : 8;
          return {
            prompt: `$${m}ab\\left(\\dfrac{1}{${c1}}a^2 - \\dfrac{1}{${c2}}ab + \\dfrac{1}{${c3}}b^2\\right)$ を展開せよ。`,
            answer: `$${fmtTerms([[m / c1, 'a^3b'], [-m / c2, 'a^2b^2'], [m / c3, 'ab^3']])}$`,
          };
        },
      },
      {
        code: '12(1)',
        original: { prompt: '$(x + 3)(2x - 1)$ を展開せよ。', answer: '$2x^2 + 5x - 3$' },
        makeSimilar: (rng) => {
          const b = randNonZero(rng, -5, 5);
          const c = randInt(rng, 2, 4);
          const d = randNonZero(rng, -5, 5);
          return {
            prompt: `$(${fmtLin(1, b)})(${fmtLin(c, d)})$ を展開せよ。`,
            answer: `$${fmtQuad(c, d + b * c, b * d)}$`,
          };
        },
      },
      {
        code: '12(2)',
        original: { prompt: '$(3x - 2)(2x - 5)$ を展開せよ。', answer: '$6x^2 - 19x + 10$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const b = randNonZero(rng, -5, 5);
          const c = randInt(rng, 2, 4);
          const d = randNonZero(rng, -5, 5);
          return {
            prompt: `$(${fmtLin(a, b)})(${fmtLin(c, d)})$ を展開せよ。`,
            answer: `$${fmtQuad(a * c, a * d + b * c, b * d)}$`,
          };
        },
      },
      {
        code: '12(3)',
        original: { prompt: '$(x + 2)(5x^2 - 3x - 2)$ を展開せよ。', answer: '$5x^3 + 7x^2 - 8x - 4$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -3, 3);
          const a = randInt(rng, 2, 5);
          const b = randNonZero(rng, -4, 4);
          const c = randNonZero(rng, -4, 4);
          return {
            prompt: `$(${fmtLin(1, p)})(${fmtQuad(a, b, c)})$ を展開せよ。`,
            answer: `$${fmtTerms([[a, 'x^3'], [b + p * a, 'x^2'], [c + p * b, 'x'], [p * c, '']])}$`,
          };
        },
      },
      {
        code: '12(4)',
        original: { prompt: '$(3x - 4)(2x^2 - 4x + 3)$ を展開せよ。', answer: '$6x^3 - 20x^2 + 25x - 12$' },
        makeSimilar: (rng) => {
          const m = randInt(rng, 2, 3);
          const p = randNonZero(rng, -4, 4);
          const a = randInt(rng, 2, 3);
          const b = randNonZero(rng, -4, 4);
          const c = randNonZero(rng, -4, 4);
          return {
            prompt: `$(${fmtLin(m, p)})(${fmtQuad(a, b, c)})$ を展開せよ。`,
            answer: `$${fmtTerms([[m * a, 'x^3'], [m * b + p * a, 'x^2'], [m * c + p * b, 'x'], [p * c, '']])}$`,
          };
        },
      },
      {
        code: '13(1)',
        original: { prompt: '$(2x + y)^2$ を展開せよ。', answer: '$4x^2 + 4xy + y^2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 1, 5);
          const bStr = b === 1 ? 'y' : `${b}y`;
          return {
            prompt: `$(${a}x + ${bStr})^2$ を展開せよ。`,
            answer: `$${fmtTerms([[a * a, 'x^2'], [2 * a * b, 'xy'], [b * b, 'y^2']])}$`,
          };
        },
      },
      {
        code: '13(2)',
        original: { prompt: '$(5x - 2y)^2$ を展開せよ。', answer: '$25x^2 - 20xy + 4y^2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 2, 5);
          return {
            prompt: `$(${a}x - ${b}y)^2$ を展開せよ。`,
            answer: `$${fmtTerms([[a * a, 'x^2'], [-2 * a * b, 'xy'], [b * b, 'y^2']])}$`,
          };
        },
      },
      {
        code: '13(3)',
        original: { prompt: '$(3x + 7y)(3x - 7y)$ を展開せよ。', answer: '$9x^2 - 49y^2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 2, 8);
          return {
            prompt: `$(${a}x + ${b}y)(${a}x - ${b}y)$ を展開せよ。`,
            answer: `$${a * a}x^2 - ${b * b}y^2$`,
          };
        },
      },
      {
        code: '13(4)',
        original: { prompt: '$(x - 1)(x + 3)$ を展開せよ。', answer: '$x^2 + 2x - 3$' },
        makeSimilar: (rng) => {
          const a = randNonZero(rng, -7, 7);
          let b = randNonZero(rng, -7, 7);
          if (b === -a) b += 1;
          return {
            prompt: `$(${fmtLin(1, a)})(${fmtLin(1, b)})$ を展開せよ。`,
            answer: `$${fmtQuad(1, a + b, a * b)}$`,
          };
        },
      },
      {
        code: '14(1)',
        original: { prompt: '$(3x + 1)(4x + 3)$ を展開せよ。', answer: '$12x^2 + 13x + 3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = randInt(rng, 1, 5);
          const c = randInt(rng, 2, 5);
          const d = randInt(rng, 1, 5);
          return {
            prompt: `$(${a}x + ${b})(${c}x + ${d})$ を展開せよ。`,
            answer: `$${fmtQuad(a * c, a * d + b * c, b * d)}$`,
          };
        },
      },
      {
        code: '14(2)',
        original: { prompt: '$(2x - 7)(3x + 2)$ を展開せよ。', answer: '$6x^2 - 17x - 14$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = -randInt(rng, 2, 7);
          const c = randInt(rng, 2, 5);
          const d = randInt(rng, 1, 6);
          return {
            prompt: `$(${fmtLin(a, b)})(${fmtLin(c, d)})$ を展開せよ。`,
            answer: `$${fmtQuad(a * c, a * d + b * c, b * d)}$`,
          };
        },
      },
      {
        code: '15(1)',
        original: { prompt: '$(7x + 3y)(5x - 2y)$ を展開せよ。', answer: '$35x^2 + xy - 6y^2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 7);
          const b = randInt(rng, 1, 5);
          const c = randInt(rng, 2, 6);
          const d = -randInt(rng, 1, 5);
          return {
            prompt: `$(${fmtTerms([[a, 'x'], [b, 'y']])})(${fmtTerms([[c, 'x'], [d, 'y']])})$ を展開せよ。`,
            answer: `$${fmtTerms([[a * c, 'x^2'], [a * d + b * c, 'xy'], [b * d, 'y^2']])}$`,
          };
        },
      },
      {
        code: '15(2)',
        original: { prompt: '$(5x - 3y)(2x - 9y)$ を展開せよ。', answer: '$10x^2 - 51xy + 27y^2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = -randInt(rng, 2, 6);
          const c = randInt(rng, 2, 5);
          const d = -randInt(rng, 2, 7);
          return {
            prompt: `$(${fmtTerms([[a, 'x'], [b, 'y']])})(${fmtTerms([[c, 'x'], [d, 'y']])})$ を展開せよ。`,
            answer: `$${fmtTerms([[a * c, 'x^2'], [a * d + b * c, 'xy'], [b * d, 'y^2']])}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 1節 2 式の展開・工夫 (No.16〜19) ====================
  {
    unitId: 'P1-1-2C',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 式の展開（置き換え・3項の2乗・順序の工夫）',
    rangeLabel: 'A問題 No.16〜19',
    explanation:
      '共通部分を1文字に置く置き換え、3項の2乗公式 $(a+b+c)^2 = a^2+b^2+c^2+2ab+2bc+2ca$、そして積の順序を変えて共通部分を作る工夫や指数法則 $A^2B^2 = (AB)^2$ を活用します。',
    workedExample: {
      problem: '$(x - 2)(x - 1)(x + 3)(x + 4)$ を展開せよ。',
      steps: [
        '$-2 + 4 = -1 + 3 = 2$ に着目し、$\\{(x-2)(x+4)\\}\\{(x-1)(x+3)\\}$ と組み替えます。',
        '$= (x^2 + 2x - 8)(x^2 + 2x - 3)$ となり、$x^2 + 2x$ をひとまとめにします。',
        '$= (x^2 + 2x)^2 - 11(x^2 + 2x) + 24 = x^4 + 4x^3 - 7x^2 - 22x + 24$',
      ],
      answer: '$x^4 + 4x^3 - 7x^2 - 22x + 24$',
    },
    remediationIds: ['P1-1-2B-A', 'H1-EXP-001'],
    slots: [
      {
        code: '16(1)',
        original: { prompt: '$(x + y)(x + y - 3)$ を展開せよ。', answer: '$x^2 + 2xy + y^2 - 3x - 3y$' },
        makeSimilar: (rng) => {
          const k = randNonZero(rng, -6, 6);
          return {
            prompt: `$(x + y)(x + y ${fmtSigned(k)})$ を展開せよ。`,
            answer: `$${fmtTerms([[1, 'x^2'], [2, 'xy'], [1, 'y^2'], [k, 'x'], [k, 'y']])}$`,
          };
        },
      },
      {
        code: '16(2)',
        original: { prompt: '$(x - y - 5)(x - y + 7)$ を展開せよ。', answer: '$x^2 - 2xy + y^2 + 2x - 2y - 35$' },
        makeSimilar: (rng) => {
          const a = -randInt(rng, 2, 6);
          const b = randInt(rng, 2, 8);
          const s = a + b;
          const p = a * b;
          return {
            prompt: `$(x - y ${fmtSigned(a)})(x - y ${fmtSigned(b)})$ を展開せよ。`,
            answer: `$${fmtTerms([[1, 'x^2'], [-2, 'xy'], [1, 'y^2'], [s, 'x'], [-s, 'y'], [p, '']])}$`,
          };
        },
      },
      {
        code: '16(3)',
        original: { prompt: '$(a + 2b + c)(a - 2b + c)$ を展開せよ。', answer: '$a^2 + 2ac + c^2 - 4b^2$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          return {
            prompt: `$(a + ${k}b + c)(a - ${k}b + c)$ を展開せよ。`,
            answer: `$a^2 + 2ac + c^2 - ${k * k}b^2$`,
          };
        },
      },
      {
        code: '16(4)',
        original: { prompt: '$(a - 2b + 3c)(a + 2b - 3c)$ を展開せよ。', answer: '$a^2 - 4b^2 + 12bc - 9c^2$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 4);
          const q = randInt(rng, 2, 5);
          return {
            prompt: `$(a - ${p}b + ${q}c)(a + ${p}b - ${q}c)$ を展開せよ。`,
            answer: `$a^2 - ${p * p}b^2 + ${2 * p * q}bc - ${q * q}c^2$`,
          };
        },
      },
      {
        code: '17(1)',
        original: { prompt: '$(a - b + c)^2$ を展開せよ。', answer: '$a^2 + b^2 + c^2 - 2ab - 2bc + 2ca$' },
        makeSimilar: (rng) => {
          const s1 = pick(rng, [1, -1]);
          const s2 = pick(rng, [1, -1]);
          const expr = fmtTerms([[1, 'a'], [s1, 'b'], [s2, 'c']]);
          const ans = fmtTerms([
            [1, 'a^2'],
            [1, 'b^2'],
            [1, 'c^2'],
            [2 * s1, 'ab'],
            [2 * s1 * s2, 'bc'],
            [2 * s2, 'ca'],
          ]);
          return { prompt: `$(${expr})^2$ を展開せよ。`, answer: `$${ans}$` };
        },
      },
      {
        code: '17(2)',
        original: { prompt: '$(a + b + 3)^2$ を展開せよ。', answer: '$a^2 + 2ab + b^2 + 6a + 6b + 9$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          const s = pick(rng, [1, -1]);
          const expr = fmtTerms([[1, 'a'], [s, 'b'], [k, '']]);
          const ans = fmtTerms([
            [1, 'a^2'],
            [2 * s, 'ab'],
            [1, 'b^2'],
            [2 * k, 'a'],
            [2 * s * k, 'b'],
            [k * k, ''],
          ]);
          return { prompt: `$(${expr})^2$ を展開せよ。`, answer: `$${ans}$` };
        },
      },
      {
        code: '17(3)',
        original: { prompt: '$(3x - 2y - 4z)^2$ を展開せよ。', answer: '$9x^2 + 4y^2 + 16z^2 - 12xy + 16yz - 24zx$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const b = -randInt(rng, 2, 4);
          const c = pick(rng, [-3, -2, 2, 3]);
          const expr = fmtTerms([[a, 'x'], [b, 'y'], [c, 'z']]);
          const ans = fmtTerms([
            [a * a, 'x^2'],
            [b * b, 'y^2'],
            [c * c, 'z^2'],
            [2 * a * b, 'xy'],
            [2 * b * c, 'yz'],
            [2 * c * a, 'zx'],
          ]);
          return { prompt: `$(${expr})^2$ を展開せよ。`, answer: `$${ans}$` };
        },
      },
      {
        code: '18(1)',
        original: { prompt: '$(x - 2)(x - 1)(x + 1)(x + 2)$ を展開せよ。', answer: '$x^4 - 5x^2 + 4$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 1, 2);
          const b = randInt(rng, a + 1, 4);
          const p = a * a;
          const q = b * b;
          return {
            prompt: `$(x - ${b})(x - ${a})(x + ${a})(x + ${b})$ を展開せよ。`,
            answer: `$x^4 - ${p + q}x^2 + ${p * q}$`,
          };
        },
      },
      {
        code: '18(2)',
        original: { prompt: '$(x - 1)(x - 3)(x - 5)(x - 7)$ を展開せよ。', answer: '$x^4 - 16x^3 + 86x^2 - 176x + 105$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [-1, 1, 2]);
          const r1 = d;
          const r2 = d + 1;
          const r3 = d + 2;
          const r4 = d + 3;
          // (x+r1)(x+r4) = x^2 + S x + P1, (x+r2)(x+r3) = x^2 + S x + P2
          const S = r1 + r4;
          const P1 = r1 * r4;
          const P2 = r2 * r3;
          // x^4 + 2Sx^3 + (S^2 + P1 + P2)x^2 + S(P1+P2)x + P1*P2
          const c3 = 2 * S;
          const c2 = S * S + P1 + P2;
          const c1 = S * (P1 + P2);
          const c0 = P1 * P2;
          const pStr = [r1, r2, r3, r4].map((r) => `(${fmtLin(1, r)})`).join('');
          const ans = fmtTerms([[1, 'x^4'], [c3, 'x^3'], [c2, 'x^2'], [c1, 'x'], [c0, '']]);
          return { prompt: `$${pStr}$ を展開せよ。`, answer: `$${ans}$` };
        },
      },
      {
        code: '18(3)',
        original: { prompt: '$(3a - 1)^2(3a + 1)^2$ を展開せよ。', answer: '$81a^4 - 18a^2 + 1$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 4]);
          const m = pick(rng, [1, 2]);
          if (k === 3 && m === 1) {
            return { prompt: '$(2a - 3)^2(2a + 3)^2$ を展開せよ。', answer: '$16a^4 - 72a^2 + 81$' };
          }
          const k2 = k * k;
          const m2 = m * m;
          return {
            prompt: `$(${k}a - ${m})^2(${k}a + ${m})^2$ を展開せよ。`,
            answer: `$${k2 * k2}a^4 - ${2 * k2 * m2}a^2 + ${m2 * m2}$`,
          };
        },
      },
      {
        code: '18(4)',
        original: { prompt: '$(3x + 2y)^2(3x - 2y)^2$ を展開せよ。', answer: '$81x^4 - 72x^2y^2 + 16y^4$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const b = pick(rng, [1, 3]);
          const a2 = a * a;
          const b2 = b * b;
          const bStr = b === 1 ? 'y' : `${b}y`;
          return {
            prompt: `$(${a}x + ${bStr})^2(${a}x - ${bStr})^2$ を展開せよ。`,
            answer: `$${fmtTerms([[a2 * a2, 'x^4'], [-2 * a2 * b2, 'x^2y^2'], [b2 * b2, 'y^4']])}$`,
          };
        },
      },
      {
        code: '19',
        original: { prompt: '$(x^2 + 4)(x + 2)(x - 2)$ を展開せよ。', answer: '$x^4 - 16$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [3, 4, 5, 6]);
          return {
            prompt: `$(x^2 + ${k * k})(x + ${k})(x - ${k})$ を展開せよ。`,
            answer: `$x^4 - ${k * k * k * k}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 1節 3 因数分解・共通因数と公式 (No.26〜29) ====================
  {
    unitId: 'P1-1-3A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 因数分解（共通因数・公式）',
    rangeLabel: 'A問題 No.26〜29',
    explanation:
      '因数分解の基本はまず**共通因数をくくり出す**ことです。$(2-y) = -(y-2)$ のように符号を調整して共通因数を作り、その後で公式 $a^2\\pm 2ab+b^2=(a\\pm b)^2, \\ a^2-b^2=(a+b)(a-b)$ を使います。',
    workedExample: {
      problem: '$12x^3 - 75xy^2$ を因数分解せよ。',
      steps: [
        'まず共通因数 $3x$ をくくり出します：$3x(4x^2 - 25y^2)$',
        'かっこ内が $(2x)^2 - (5y)^2$ なので2乗の差の公式を使います。',
        '$= 3x(2x + 5y)(2x - 5y)$',
      ],
      answer: '$3x(2x + 5y)(2x - 5y)$',
    },
    remediationIds: ['J3-FAC-1-001', 'P1-1-2B-A'],
    slots: [
      {
        code: '26(1)',
        original: { prompt: '$4ac + 6bc^2$ を因数分解せよ。', answer: '$2c(2a + 3bc)$' },
        makeSimilar: (rng) => {
          const g = randInt(rng, 2, 5);
          const p = pick(rng, [2, 3, 5]);
          const q = pick(rng, [3, 4, 7]);
          return {
            prompt: `$${g * p}ac + ${g * q}bc^2$ を因数分解せよ。`,
            answer: `$${g}c(${p}a + ${q}bc)$`,
          };
        },
      },
      {
        code: '26(2)',
        original: { prompt: '$ab^2 + abc - bc^2$ を因数分解せよ。', answer: '$b(ab + ac - c^2)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          return {
            prompt: `$${k}ab^2 + abc - bc^2$ を因数分解せよ。`,
            answer: `$b(${k}ab + ac - c^2)$`,
          };
        },
      },
      {
        code: '26(3)',
        original: { prompt: '$a^2b - 3a^2b^2 + 4ab^2$ を因数分解せよ。', answer: '$ab(a - 3ab + 4b)$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 5);
          const q = randInt(rng, 2, 6);
          return {
            prompt: `$a^2b - ${p}a^2b^2 + ${q}ab^2$ を因数分解せよ。`,
            answer: `$ab(a - ${p}ab + ${q}b)$`,
          };
        },
      },
      {
        code: '26(4)',
        original: { prompt: '$-4x^2yz + 8x^3y^3z^2 - 6xy^2z^3$ を因数分解せよ。', answer: '$-2xyz(2x - 4x^2y^2z + 3yz^2)$' },
        makeSimilar: (rng) => {
          const g = pick(rng, [2, 3]);
          const a = randInt(rng, 2, 3);
          const b = randInt(rng, 3, 5);
          const c = pick(rng, [2, 3, 5]);
          return {
            prompt: `$-${g * a}x^2yz + ${g * b}x^3y^3z^2 - ${g * c}xy^2z^3$ を因数分解せよ。`,
            answer: `$-${g}xyz(${a}x - ${b}x^2y^2z + ${c}yz^2)$`,
          };
        },
      },
      {
        code: '27(1)',
        original: { prompt: '$(a - 2b)c - (a - 2b)d$ を因数分解せよ。', answer: '$(a - 2b)(c - d)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          return {
            prompt: `$(a - ${k}b)c + (a - ${k}b)d$ を因数分解せよ。`,
            answer: `$(a - ${k}b)(c + d)$`,
          };
        },
      },
      {
        code: '27(2)',
        original: { prompt: '$2y(x + 1) - x - 1$ を因数分解せよ。', answer: '$(x + 1)(2y - 1)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          const m = randInt(rng, 1, 4);
          return {
            prompt: `$${k}y(x + ${m}) - x - ${m}$ を因数分解せよ。`,
            answer: `$(x + ${m})(${k}y - 1)$`,
          };
        },
      },
      {
        code: '27(3)',
        original: { prompt: '$a(3x - y) - 2y + 6x$ を因数分解せよ。', answer: '$(a + 2)(3x - y)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 4);
          const m = randInt(rng, 2, 4);
          return {
            prompt: `$a(${k}x - y) - ${m}y + ${k * m}x$ を因数分解せよ。`,
            answer: `$(a + ${m})(${k}x - y)$`,
          };
        },
      },
      {
        code: '27(4)',
        original: { prompt: '$ay - ax - x + y$ を因数分解せよ。', answer: '$-(a + 1)(x - y)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          return {
            prompt: `$ay - ax - ${k}x + ${k}y$ を因数分解せよ。`,
            answer: `$-(a + ${k})(x - y)$`,
          };
        },
      },
      {
        code: '28(1)',
        original: { prompt: '$4x^2 + 12x + 9$ を因数分解せよ。', answer: '$(2x + 3)^2$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4, 5]);
          const b = pick(rng, [1, 3, 5]);
          return {
            prompt: `$${a * a}x^2 + ${2 * a * b}x + ${b * b}$ を因数分解せよ。`,
            answer: `$(${a}x + ${b})^2$`,
          };
        },
      },
      {
        code: '28(2)',
        original: { prompt: '$36x^2 - 12xy + y^2$ を因数分解せよ。', answer: '$(6x - y)^2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 7);
          const b = pick(rng, [1, 2, 3]);
          if (gcd(a, b) !== 1) return { prompt: '$25x^2 - 20xy + 4y^2$ を因数分解せよ。', answer: '$(5x - 2y)^2$' };
          const bStr = b === 1 ? 'y' : `${b}y`;
          return {
            prompt: `$${fmtTerms([[a * a, 'x^2'], [-2 * a * b, 'xy'], [b * b, 'y^2']])}$ を因数分解せよ。`,
            answer: `$(${a}x - ${bStr})^2$`,
          };
        },
      },
      {
        code: '28(3)',
        original: { prompt: '$4a^2 - 25b^2$ を因数分解せよ。', answer: '$(2a + 5b)(2a - 5b)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [3, 4, 5, 7]);
          const b = pick(rng, [2, 4, 6]);
          if (gcd(a, b) !== 1) return { prompt: '$9a^2 - 16b^2$ を因数分解せよ。', answer: '$(3a + 4b)(3a - 4b)$' };
          return {
            prompt: `$${a * a}a^2 - ${b * b}b^2$ を因数分解せよ。`,
            answer: `$(${a}a + ${b}b)(${a}a - ${b}b)$`,
          };
        },
      },
      {
        code: '28(4)',
        original: { prompt: '$a^2 - 3ab - 10b^2$ を因数分解せよ。', answer: '$(a + 2b)(a - 5b)$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 1, 5);
          const q = -randInt(rng, p + 1, p + 5);
          return {
            prompt: `$${fmtTerms([[1, 'a^2'], [p + q, 'ab'], [p * q, 'b^2']])}$ を因数分解せよ。`,
            answer: `$(a + ${p}b)(a - ${Math.abs(q)}b)$`,
          };
        },
      },
      {
        code: '29(1)',
        original: { prompt: '$12x^3 - 75xy^2$ を因数分解せよ。', answer: '$3x(2x + 5y)(2x - 5y)$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 5]);
          const a = pick(rng, [2, 3]);
          const b = pick(rng, [3, 4, 5]);
          if (gcd(a, b) !== 1) return { prompt: '$2x^3 - 18xy^2$ を因数分解せよ。', answer: '$2x(x + 3y)(x - 3y)$' };
          return {
            prompt: `$${k * a * a}x^3 - ${k * b * b}xy^2$ を因数分解せよ。`,
            answer: `$${k}x(${a}x + ${b}y)(${a}x - ${b}y)$`,
          };
        },
      },
      {
        code: '29(2)',
        original: { prompt: '$a^2x - 14abx + 49b^2x$ を因数分解せよ。', answer: '$x(a - 7b)^2$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 6);
          return {
            prompt: `$a^2x - ${2 * k}abx + ${k * k}b^2x$ を因数分解せよ。`,
            answer: `$x(a - ${k}b)^2$`,
          };
        },
      },
      {
        code: '29(3)',
        original: { prompt: '$x^3 + x^2 - 6x$ を因数分解せよ。', answer: '$x(x - 2)(x + 3)$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 6);
          const q = -randInt(rng, 1, p - 1);
          return {
            prompt: `$${fmtTerms([[1, 'x^3'], [p + q, 'x^2'], [p * q, 'x']])}$ を因数分解せよ。`,
            answer: `$x(x ${fmtSigned(q)})(x + ${p})$`,
          };
        },
      },
      {
        code: '29(4)',
        original: { prompt: '$c^2(a - b) + 9(b - a)$ を因数分解せよ。', answer: '$(a - b)(c + 3)(c - 3)$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 4, 5, 6]);
          return {
            prompt: `$c^2(a - b) + ${k * k}(b - a)$ を因数分解せよ。`,
            answer: `$(a - b)(c + ${k})(c - ${k})$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 1節 3 因数分解・たすき掛け (No.30〜31) ====================
  {
    unitId: 'P1-1-3B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 因数分解（たすき掛け）',
    rangeLabel: 'A問題 No.30〜31',
    explanation:
      '$acx^2 + (ad+bc)x + bd = (ax+b)(cx+d)$ のたすき掛けを行います。$x$ と $y$ の2文字を含む同次2次式も、$y$ を係数の一部とみなして同じ手順でたすき掛けします。',
    workedExample: {
      problem: '$6x^2 - 17x + 12$ を因数分解せよ。',
      steps: [
        '掛けて $6$ になる組 $(2, 3)$ と、掛けて $12$ になる組 $(-3, -4)$ を試します。',
        'たすき掛け：$2 \\times (-4) + 3 \\times (-3) = -8 - 9 = -17$ で一致！',
        '横に読んで $(2x - 3)(3x - 4)$',
      ],
      answer: '$(2x - 3)(3x - 4)$',
    },
    remediationIds: ['P1-1-3A-A', 'H1-EXP-003'],
    slots: [
      {
        code: '30(1)',
        original: { prompt: '$2x^2 + 7x + 3$ を因数分解せよ。', answer: '$(x + 3)(2x + 1)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = randInt(rng, 1, 4);
          const d = randInt(rng, 2, 5);
          if (gcd(a, b) !== 1) return { prompt: '$3x^2 + 7x + 2$ を因数分解せよ。', answer: '$(x + 2)(3x + 1)$' };
          return {
            prompt: `$${fmtQuad(a, a * d + b, b * d)}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(1, d)}${fmtFactorLin(a, b)}$`,
          };
        },
      },
      {
        code: '30(2)',
        original: { prompt: '$3x^2 + 8x - 3$ を因数分解せよ。', answer: '$(x + 3)(3x - 1)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 5]);
          const b = -pick(rng, [1, 2]);
          const d = randInt(rng, 2, 5);
          if (gcd(a, Math.abs(b)) !== 1) return { prompt: '$2x^2 + 5x - 3$ を因数分解せよ。', answer: '$(x + 3)(2x - 1)$' };
          return {
            prompt: `$${fmtQuad(a, a * d + b, b * d)}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(1, d)}${fmtFactorLin(a, b)}$`,
          };
        },
      },
      {
        code: '30(3)',
        original: { prompt: '$6x^2 + 13x + 6$ を因数分解せよ。', answer: '$(2x + 3)(3x + 2)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [2, 1, 3, 2],
            [2, 3, 3, 5],
            [2, 5, 3, 1],
            [3, 2, 4, 3],
            [2, 1, 5, 3],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtQuad(a * c, a * d + b * c, b * d)}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b)}${fmtFactorLin(c, d)}$`,
          };
        },
      },
      {
        code: '30(4)',
        original: { prompt: '$2x^2 - 17x + 15$ を因数分解せよ。', answer: '$(x - 1)(2x - 15)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [1, -2, 2, -7],
            [1, -3, 3, -5],
            [1, -4, 2, -5],
            [1, -2, 3, -8],
            [1, -5, 2, -3],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtQuad(a * c, a * d + b * c, b * d)}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b)}${fmtFactorLin(c, d)}$`,
          };
        },
      },
      {
        code: '30(5)',
        original: { prompt: '$4x^2 - 4x - 15$ を因数分解せよ。', answer: '$(2x + 3)(2x - 5)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [2, 1, 2, -5],
            [2, 3, 2, -7],
            [3, 2, 3, -5],
            [2, 5, 3, -2],
            [3, 1, 2, -5],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtQuad(a * c, a * d + b * c, b * d)}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b)}${fmtFactorLin(c, d)}$`,
          };
        },
      },
      {
        code: '30(6)',
        original: { prompt: '$6x^2 - 17x + 12$ を因数分解せよ。', answer: '$(2x - 3)(3x - 4)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [2, -5, 3, -2],
            [2, -3, 4, -5],
            [3, -2, 4, -3],
            [2, -1, 3, -5],
            [3, -4, 2, -5],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtQuad(a * c, a * d + b * c, b * d)}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b)}${fmtFactorLin(c, d)}$`,
          };
        },
      },
      {
        code: '31(1)',
        original: { prompt: '$2x^2 + 15xy + 18y^2$ を因数分解せよ。', answer: '$(2x + 3y)(x + 6y)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [2, 3, 1, 4],
            [2, 5, 1, 3],
            [3, 2, 1, 5],
            [2, 1, 3, 4],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtTerms([[a * c, 'x^2'], [a * d + b * c, 'xy'], [b * d, 'y^2']])}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b, 'x', 'y')}${fmtFactorLin(c, d, 'x', 'y')}$`,
          };
        },
      },
      {
        code: '31(2)',
        original: { prompt: '$4x^2 + 5xy - 6y^2$ を因数分解せよ。', answer: '$(4x - 3y)(x + 2y)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [3, -2, 1, 4],
            [4, -1, 1, 3],
            [3, -4, 1, 2],
            [5, -2, 1, 3],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtTerms([[a * c, 'x^2'], [a * d + b * c, 'xy'], [b * d, 'y^2']])}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b, 'x', 'y')}${fmtFactorLin(c, d, 'x', 'y')}$`,
          };
        },
      },
      {
        code: '31(3)',
        original: { prompt: '$6x^2 - 7xy - 3y^2$ を因数分解せよ。', answer: '$(3x + y)(2x - 3y)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [2, 1, 3, -4],
            [3, 2, 2, -5],
            [4, 1, 2, -3],
            [3, 1, 2, -5],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtTerms([[a * c, 'x^2'], [a * d + b * c, 'xy'], [b * d, 'y^2']])}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b, 'x', 'y')}${fmtFactorLin(c, d, 'x', 'y')}$`,
          };
        },
      },
      {
        code: '31(4)',
        original: { prompt: '$8x^2 - 22xy + 15y^2$ を因数分解せよ。', answer: '$(4x - 5y)(2x - 3y)$' },
        makeSimilar: (rng) => {
          const pairs = [
            [3, -2, 2, -5],
            [4, -3, 2, -5],
            [3, -4, 2, -3],
            [5, -3, 2, -3],
          ];
          const [a, b, c, d] = pick(rng, pairs);
          return {
            prompt: `$${fmtTerms([[a * c, 'x^2'], [a * d + b * c, 'xy'], [b * d, 'y^2']])}$ を因数分解せよ。`,
            answer: `$${fmtFactorLin(a, b, 'x', 'y')}${fmtFactorLin(c, d, 'x', 'y')}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 1節 3 因数分解・置き換えと多文字整理 (No.32〜35) ====================
  {
    unitId: 'P1-1-3C',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '1節 因数分解（置き換え・最低次数の文字整理・交代式）',
    rangeLabel: 'A問題 No.32〜35',
    explanation:
      '共通部分を1文字に置く方法、複数文字の式で**最も次数の低い文字について整理**する方法、$x, y$ の2次式を $x$ について降べきの順に整理して定数項からたすき掛けする方法をマスターします。',
    workedExample: {
      problem: '$x^2 + 4xy + 3y^2 - 4x - 14y - 5$ を因数分解せよ。',
      steps: [
        '$x$ について降べきの順に整理します：$x^2 + (4y - 4)x + (3y^2 - 14y - 5)$',
        '定数項を因数分解します：$3y^2 - 14y - 5 = (y - 5)(3y + 1)$',
        '和が $(y - 5) + (3y + 1) = 4y - 4$ なので $(x + y - 5)(x + 3y + 1)$',
      ],
      answer: '$(x + y - 5)(x + 3y + 1)$',
    },
    remediationIds: ['P1-1-3B-A', 'H1S-FAC2-003'],
    slots: [
      {
        code: '32(1)',
        original: { prompt: '$(a + 2b)^2 - c^2$ を因数分解せよ。', answer: '$(a + 2b + c)(a + 2b - c)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 5);
          const m = pick(rng, [1, 2, 3]);
          const mStr = m === 1 ? 'c' : `${m}c`;
          const m2 = m === 1 ? 'c^2' : `${m * m}c^2`;
          return {
            prompt: `$(a + ${k}b)^2 - ${m2}$ を因数分解せよ。`,
            answer: `$(a + ${k}b + ${mStr})(a + ${k}b - ${mStr})$`,
          };
        },
      },
      {
        code: '32(2)',
        original: { prompt: '$16x^2 - (3x - 2y)^2$ を因数分解せよ。', answer: '$(7x - 2y)(x + 2y)$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [4, 5, 6]);
          const b = randInt(rng, 2, a - 1);
          const c = randInt(rng, 1, 4);
          const cStr = c === 1 ? 'y' : `${c}y`;
          return {
            prompt: `$${a * a}x^2 - (${b}x - ${cStr})^2$ を因数分解せよ。`,
            answer: `$(${a + b}x - ${cStr})(${fmtTerms([[a - b, 'x'], [c, 'y']])})$`,
          };
        },
      },
      {
        code: '32(3)',
        original: { prompt: '$(a + b)^2 - 3(a + b) + 2$ を因数分解せよ。', answer: '$(a + b - 1)(a + b - 2)$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -5, 5);
          let q = randNonZero(rng, -5, 5);
          if (q === p) q += 1;
          return {
            prompt: `$(a + b)^2 ${fmtTerm(p + q, '(a + b)')} ${fmtSigned(p * q)}$ を因数分解せよ。`,
            answer: `$(a + b ${fmtSigned(p)})(a + b ${fmtSigned(q)})$`,
          };
        },
      },
      {
        code: '32(4)',
        original: { prompt: '$(x + 3y)(x + 3y - 7) + 12$ を因数分解せよ。', answer: '$(x + 3y - 3)(x + 3y - 4)$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 4);
          const p = randInt(rng, 1, 4);
          const q = randInt(rng, p + 1, 6);
          return {
            prompt: `$(x + ${k}y)(x + ${k}y - ${p + q}) + ${p * q}$ を因数分解せよ。`,
            answer: `$(x + ${k}y - ${p})(x + ${k}y - ${q})$`,
          };
        },
      },
      {
        code: '33(1)',
        original: { prompt: '$xy^2 + y + 2 - 4x$ を因数分解せよ。', answer: '$(y + 2)(xy - 2x + 1)$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 4]);
          return {
            prompt: `$xy^2 + y + ${k} - ${k * k}x$ を因数分解せよ。`,
            answer: `$(y + ${k})(xy - ${k}x + 1)$`,
          };
        },
      },
      {
        code: '33(2)',
        original: { prompt: '$a^2b - ac^2 - bc^2 + a^3$ を因数分解せよ。', answer: '$(a + c)(a - c)(a + b)$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [1, 2, 3]);
          const k2 = k === 1 ? '' : `${k * k}`;
          const kStr = k === 1 ? 'c' : `${k}c`;
          return {
            prompt: `$a^2b - ${k2}ac^2 - ${k2}bc^2 + a^3$ を因数分解せよ。`,
            answer: `$(a + ${kStr})(a - ${kStr})(a + b)$`,
          };
        },
      },
      {
        code: '34(1)',
        original: { prompt: '$x^2 + 2xy + y^2 + 3x + 3y + 2$ を因数分解せよ。', answer: '$(x + y + 1)(x + y + 2)$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 1, 4);
          const q = randInt(rng, p + 1, 6);
          return {
            prompt: `$x^2 + 2xy + y^2 + ${p + q}x + ${p + q}y + ${p * q}$ を因数分解せよ。`,
            answer: `$(x + y + ${p})(x + y + ${q})$`,
          };
        },
      },
      {
        code: '34(2)',
        original: { prompt: '$2x^2 - xy - y^2 + 8x + y + 6$ を因数分解せよ。', answer: '$(x - y + 3)(2x + y + 2)$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 1, 4);
          const q = randInt(rng, 1, 4);
          // (x - y + p)(2x + y + q) = 2x^2 - xy - y^2 + (2p+q)x + (p-q)y + pq
          const expr = fmtTerms([
            [2, 'x^2'],
            [-1, 'xy'],
            [-1, 'y^2'],
            [2 * p + q, 'x'],
            [p - q, 'y'],
            [p * q, ''],
          ]);
          return {
            prompt: `$${expr}$ を因数分解せよ。`,
            answer: `$(x - y + ${p})(2x + y + ${q})$`,
          };
        },
      },
      {
        code: '34(3)',
        original: { prompt: '$2x^2 + xy - 3y^2 - 4x - y + 2$ を因数分解せよ。', answer: '$(x - y - 1)(2x + 3y - 2)$' },
        makeSimilar: (rng) => {
          const p = randNonZero(rng, -3, 3);
          const q = randNonZero(rng, -3, 3);
          // (x - y + p)(2x + 3y + q) = 2x^2 + xy - 3y^2 + (2p+q)x + (3p-q)y + pq
          const expr = fmtTerms([
            [2, 'x^2'],
            [1, 'xy'],
            [-3, 'y^2'],
            [2 * p + q, 'x'],
            [3 * p - q, 'y'],
            [p * q, ''],
          ]);
          return {
            prompt: `$${expr}$ を因数分解せよ。`,
            answer: `$(x - y ${fmtSigned(p)})(2x + 3y ${fmtSigned(q)})$`,
          };
        },
      },
      {
        code: '35',
        original: { prompt: '$bc(b - c) + ca(c - a) + ab(a - b)$ を因数分解せよ。', answer: '$-(a - b)(b - c)(c - a)$' },
        makeSimilar: (rng, variant) =>
          pickPool(
            [
              { prompt: '$a^2(b - c) + b^2(c - a) + c^2(a - b)$ を因数分解せよ。', answer: '$-(a - b)(b - c)(c - a)$' },
              { prompt: '$bc(c - b) + ca(a - c) + ab(b - a)$ を因数分解せよ。', answer: '$(a - b)(b - c)(c - a)$' },
              { prompt: '$a(b^2 - c^2) + b(c^2 - a^2) + c(a^2 - b^2)$ を因数分解せよ。', answer: '$(a - b)(b - c)(c - a)$' },
              { prompt: '$xy(x - y) + yz(y - z) + zx(z - x)$ を因数分解せよ。', answer: '$-(x - y)(y - z)(z - x)$' },
            ],
            rng,
            variant
          ),
      },
    ],
  },

  // ==================== 1章 2節 1 実数・循環小数と分類 (No.47〜51) ====================
  {
    unitId: 'P1-2-1A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '2節 実数（小数・循環小数・有理数と無理数）',
    rangeLabel: 'A問題 No.47〜51',
    explanation:
      '整数と $0$ でない整数の分数で表せる数が**有理数**（有限小数または循環小数）、そうでない実数が**無理数**（循環しない無限小数）です。循環小数は $r$ とおいて循環節の桁数分 $10^k$ 倍して引き、分数へ直します。',
    workedExample: {
      problem: '循環小数 $0.\\dot{3}2\\dot{4}$ を既約分数で表せ。',
      steps: [
        '$r = 0.324324\\cdots$ とおきます。循環する数字が $3$ 個なので両辺を $1000$ 倍します。',
        '$1000r - r = 324$ より $999r = 324$',
        '$r = \\dfrac{324}{999} = \\dfrac{12}{37}$',
      ],
      answer: '$\\dfrac{12}{37}$',
    },
    remediationIds: ['E5-RED-001', 'H1S-REAL-001'],
    slots: [
      {
        code: '47(1)',
        original: { prompt: '小数 $0.28$ を既約分数で表せ。', answer: '$\\dfrac{7}{25}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [12, 16, 24, 32, 36, 44, 48, 64, 72, 84]);
          return { prompt: `小数 $0.${n}$ を既約分数で表せ。`, answer: `$${fmtFrac(n, 100)}$` };
        },
      },
      {
        code: '47(2)',
        original: { prompt: '小数 $3.125$ を既約分数で表せ。', answer: '$\\dfrac{25}{8}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[string, number, number]> = [
            ['1.375', 1375, 1000],
            ['2.625', 2625, 1000],
            ['1.875', 1875, 1000],
            ['4.125', 4125, 1000],
            ['2.375', 2375, 1000],
          ];
          const [s, num, den] = pick(rng, pairs);
          return { prompt: `小数 $${s}$ を既約分数で表せ。`, answer: `$${fmtFrac(num, den)}$` };
        },
      },
      {
        code: '48(1)',
        original: { prompt: '分数 $\\dfrac{5}{9}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{5}$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [1, 2, 4, 7, 8]);
          return { prompt: `分数 $\\dfrac{${k}}{9}$ を循環小数の記号 $\\cdot$ を用いて表せ。`, answer: `$0.\\dot{${k}}$` };
        },
      },
      {
        code: '48(2)',
        original: { prompt: '分数 $\\dfrac{7}{15}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.4\\dot{6}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '分数 $\\dfrac{1}{6}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.1\\dot{6}$' },
              { prompt: '分数 $\\dfrac{5}{6}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.8\\dot{3}$' },
              { prompt: '分数 $\\dfrac{11}{15}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.7\\dot{3}$' },
              { prompt: '分数 $\\dfrac{13}{15}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.8\\dot{6}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '48(3)',
        original: { prompt: '分数 $\\dfrac{13}{27}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{4}8\\dot{1}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '分数 $\\dfrac{4}{27}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{1}4\\dot{8}$' },
              { prompt: '分数 $\\dfrac{7}{27}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{2}5\\dot{9}$' },
              { prompt: '分数 $\\dfrac{10}{27}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{3}7\\dot{0}$' },
              { prompt: '分数 $\\dfrac{5}{37}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{1}3\\dot{5}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '48(4)',
        original: { prompt: '分数 $\\dfrac{53}{44}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$1.20\\dot{4}\\dot{5}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '分数 $\\dfrac{7}{11}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.\\dot{6}\\dot{3}$' },
              { prompt: '分数 $\\dfrac{17}{11}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$1.\\dot{5}\\dot{4}$' },
              { prompt: '分数 $\\dfrac{19}{44}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$0.43\\dot{1}\\dot{8}$' },
              { prompt: '分数 $\\dfrac{25}{22}$ を循環小数の記号 $\\cdot$ を用いて表せ。', answer: '$1.1\\dot{3}\\dot{6}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '49(1)',
        original: { prompt: '循環小数 $0.\\dot{3}$ を既約分数で表せ。', answer: '$\\dfrac{1}{3}$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [2, 4, 6, 7, 8]);
          return { prompt: `循環小数 $0.\\dot{${d}}$ を既約分数で表せ。`, answer: `$${fmtFrac(d, 9)}$` };
        },
      },
      {
        code: '49(2)',
        original: { prompt: '循環小数 $0.\\dot{1}\\dot{6}$ を既約分数で表せ。', answer: '$\\dfrac{16}{99}$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [12, 15, 24, 27, 35, 42, 54, 72]);
          return { prompt: `循環小数 $0.\\dot{${Math.floor(d / 10)}}\\dot{${d % 10}}$ を既約分数で表せ。`, answer: `$${fmtFrac(d, 99)}$` };
        },
      },
      {
        code: '49(3)',
        original: { prompt: '循環小数 $1.2\\dot{3}\\dot{4}$ を既約分数で表せ。', answer: '$\\dfrac{611}{495}$' },
        makeSimilar: (rng) => {
          const w = randInt(rng, 1, 2);
          const a = randInt(rng, 1, 6);
          const b = randInt(rng, 1, 8);
          const c = randInt(rng, 1, 8);
          // w.a(bc) = (w*1000 + a*100 + b*10 + c - (w*10 + a)) / 990
          const num = w * 1000 + a * 100 + b * 10 + c - (w * 10 + a);
          return {
            prompt: `循環小数 $${w}.${a}\\dot{${b}}\\dot{${c}}$ を既約分数で表せ。`,
            answer: `$${fmtFrac(num, 990)}$`,
          };
        },
      },
      {
        code: '49(4)',
        original: { prompt: '循環小数 $2.\\dot{6}4\\dot{5}$ を既約分数で表せ。', answer: '$\\dfrac{881}{333}$' },
        makeSimilar: (rng) => {
          const w = randInt(rng, 1, 3);
          const a = randInt(rng, 1, 8);
          const b = randInt(rng, 1, 8);
          const c = randInt(rng, 1, 8);
          const num = w * 999 + a * 100 + b * 10 + c;
          return {
            prompt: `循環小数 $${w}.\\dot{${a}}${b}\\dot{${c}}$ を既約分数で表せ。`,
            answer: `$${fmtFrac(num, 999)}$`,
          };
        },
      },
      {
        code: '50',
        original: {
          prompt: '次の数を有理数と無理数に分類せよ。$\\sqrt{3}, \\ 0.234, \\ -\\sqrt{6}, \\ 1.2\\dot{9}, \\ \\dfrac{\\sqrt{16}}{2}, \\ \\dfrac{2}{13}, \\ \\pi - 3$',
          answer: '有理数：$0.234, \\ 1.2\\dot{9}, \\ \\dfrac{\\sqrt{16}}{2}, \\ \\dfrac{2}{13}$ ／ 無理数：$\\sqrt{3}, \\ -\\sqrt{6}, \\ \\pi - 3$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '次の数を有理数と無理数に分類せよ。$\\sqrt{5}, \\ 0.75, \\ -\\sqrt{9}, \\ 0.\\dot{7}, \\ \\pi + 1, \\ -\\dfrac{5}{7}$',
                answer: '有理数：$0.75, \\ -\\sqrt{9}, \\ 0.\\dot{7}, \\ -\\dfrac{5}{7}$ ／ 無理数：$\\sqrt{5}, \\ \\pi + 1$',
              },
              {
                prompt: '次の数を有理数と無理数に分類せよ。$-\\sqrt{2}, \\ \\dfrac{\\sqrt{25}}{5}, \\ 2.1\\dot{4}, \\ 2\\pi, \\ \\sqrt{8}, \\ 0$',
                answer: '有理数：$\\dfrac{\\sqrt{25}}{5}, \\ 2.1\\dot{4}, \\ 0$ ／ 無理数：$-\\sqrt{2}, \\ 2\\pi, \\ \\sqrt{8}$',
              },
              {
                prompt: '次の数を有理数と無理数に分類せよ。$\\sqrt{49}, \\ \\sqrt{7}, \\ -0.12, \\ \\dfrac{\\pi}{2}, \\ 3.\\dot{1}\\dot{2}, \\ -\\sqrt{10}$',
                answer: '有理数：$\\sqrt{49}, \\ -0.12, \\ 3.\\dot{1}\\dot{2}$ ／ 無理数：$\\sqrt{7}, \\ \\dfrac{\\pi}{2}, \\ -\\sqrt{10}$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '51(1)',
        original: { prompt: '数直線上に点 $\\mathrm{A}(3)$ をとれ（原点 $\\mathrm{O}$ からの向きと距離を確認せよ）。', answer: '原点 $\\mathrm{O}$ の右へ $3$ の位置（$3$ の目盛り）' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 7);
          return {
            prompt: `数直線上に点 $\\mathrm{A}(${k})$ をとれ（原点 $\\mathrm{O}$ からの向きと距離を確認せよ）。`,
            answer: `原点 $\\mathrm{O}$ の右へ $${k}$ の位置（$${k}$ の目盛り）`,
          };
        },
      },
      {
        code: '51(2)',
        original: { prompt: '数直線上に点 $\\mathrm{B}\\!\\left(\\dfrac{3}{2}\\right)$ をとれ（どの整数と整数の間か確認せよ）。', answer: '$1$ と $2$ のちょうど中点（$1.5$ の位置）' },
        makeSimilar: (rng) => {
          const k = pick(rng, [5, 7, 9]);
          const lo = Math.floor(k / 2);
          return {
            prompt: `数直線上に点 $\\mathrm{B}\\!\\left(\\dfrac{${k}}{2}\\right)$ をとれ（どの整数と整数の間か確認せよ）。`,
            answer: `$${lo}$ と $${lo + 1}$ のちょうど中点（$${(k / 2).toFixed(1)}$ の位置）`,
          };
        },
      },
      {
        code: '51(3)',
        original: { prompt: '数直線上に点 $\\mathrm{C}\\!\\left(-\\dfrac{3}{4}\\right)$ をとれ（どの整数と整数の間か確認せよ）。', answer: '$-1$ と $0$ の間を $4$ 等分した左から $1$ つ目（$-0.75$ の位置）' },
        makeSimilar: (rng) => {
          const n = pick(rng, [1, 3, 5]);
          const lo = -Math.ceil(n / 4);
          return {
            prompt: `数直線上に点 $\\mathrm{C}\\!\\left(-\\dfrac{${n}}{4}\\right)$ をとれ（小数で表して位置を確認せよ）。`,
            answer: `$${lo}$ と $${lo + 1}$ の間（$-${n / 4}$ の位置）`,
          };
        },
      },
      {
        code: '51(4)',
        original: { prompt: '数直線上に点 $\\mathrm{D}(2.625)$ をとれ（分数で表し位置を確認せよ）。', answer: '$2.625 = \\dfrac{21}{8} = 2 + \\dfrac{5}{8}$ より $2$ と $3$ の間を $8$ 等分した左から $5$ つ目' },
        makeSimilar: (rng) => {
          const pairs: Array<[string, string]> = [
            ['1.375', '$1.375 = \\dfrac{11}{8} = 1 + \\dfrac{3}{8}$ より $1$ と $2$ の間を $8$ 等分した左から $3$ つ目'],
            ['2.125', '$2.125 = \\dfrac{17}{8} = 2 + \\dfrac{1}{8}$ より $2$ と $3$ の間を $8$ 等分した左から $1$ つ目'],
            ['1.875', '$1.875 = \\dfrac{15}{8} = 1 + \\dfrac{7}{8}$ より $1$ と $2$ の間を $8$ 等分した左から $7$ つ目'],
          ];
          const [d, a] = pick(rng, pairs);
          return { prompt: `数直線上に点 $\\mathrm{D}(${d})$ をとれ（分数で表し位置を確認せよ）。`, answer: a };
        },
      },
    ],
  },

  // ==================== 1章 2節 1 実数・絶対値と距離 (No.52〜55) ====================
  {
    unitId: 'P1-2-1B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '2節 実数（絶対値と数直線上の距離）',
    rangeLabel: 'A問題 No.52〜55',
    explanation:
      '絶対値は $a \\ge 0$ のとき $|a| = a$、$a < 0$ のとき $|a| = -a$ です。根号を含むときは2乗して大小を比べ、中身が負ならマイナスを付けて外します。2点 $\\mathrm{A}(a), \\mathrm{B}(b)$ 間の距離は $|b - a|$ です。',
    workedExample: {
      problem: '$|\\sqrt{3} - 2|$ の値を求めよ。',
      steps: [
        '$\\sqrt{3}$ と $2 = \\sqrt{4}$ を比べると $\\sqrt{3} - 2 < 0$ です。',
        '中身が負なのでマイナスを付けて外します：$-(\\sqrt{3} - 2) = 2 - \\sqrt{3}$',
      ],
      answer: '$2 - \\sqrt{3}$',
    },
    remediationIds: ['J1-SGN-ADD-001', 'J3-SQRT-1-001'],
    slots: [
      {
        code: '52(1)',
        original: { prompt: '$|-1.5|$ の値を答えよ。', answer: '$1.5$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [0.5, 2.5, 3.2, 4.7, 1.8]);
          return { prompt: `$|-${d}|$ の値を答えよ。`, answer: `$${d}$` };
        },
      },
      {
        code: '52(2)',
        original: { prompt: '$|2\\pi|$ の値を答えよ。', answer: '$2\\pi$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 3, 6);
          const neg = pick(rng, [true, false]);
          return { prompt: `$|${neg ? '-' : ''}${k}\\pi|$ の値を答えよ。`, answer: `$${k}\\pi$` };
        },
      },
      {
        code: '52(3)',
        original: { prompt: '$|-\\sqrt{5}|$ の値を答えよ。', answer: '$\\sqrt{5}$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 6, 7, 11, 13]);
          return { prompt: `$|-\\sqrt{${k}}|$ の値を答えよ。`, answer: `$\\sqrt{${k}}$` };
        },
      },
      {
        code: '53(1)',
        original: { prompt: '$|-3 + 2|$ の値を求めよ。', answer: '$1$' },
        makeSimilar: (rng) => {
          const a = -randInt(rng, 4, 9);
          const b = randInt(rng, 1, 7);
          return { prompt: `$|${a} + ${b}|$ の値を求めよ。`, answer: `$${Math.abs(a + b)}$` };
        },
      },
      {
        code: '53(2)',
        original: { prompt: '$\\left|\\dfrac{1}{5} - \\dfrac{1}{6}\\right|$ の値を求めよ。', answer: '$\\dfrac{1}{30}$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, a + 1, 8);
          const flip = pick(rng, [true, false]);
          const prompt = flip
            ? `$\\left|\\dfrac{1}{${b}} - \\dfrac{1}{${a}}\\right|$ の値を求めよ。`
            : `$\\left|\\dfrac{1}{${a}} - \\dfrac{1}{${b}}\\right|$ の値を求めよ。`;
          return { prompt, answer: `$${fmtFrac(b - a, a * b)}$` };
        },
      },
      {
        code: '53(3)',
        original: { prompt: '$|\\sqrt{6} - 3|$ の値を求めよ。', answer: '$3 - \\sqrt{6}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [5, 3],
            [7, 3],
            [10, 4],
            [11, 4],
            [15, 4],
            [2, 2],
          ];
          const [rad, int] = pick(rng, pairs);
          return { prompt: `$|\\sqrt{${rad}} - ${int}|$ の値を求めよ。`, answer: `$${int} - \\sqrt{${rad}}$` };
        },
      },
      {
        code: '54(1)',
        original: { prompt: '数直線上の2点 $\\mathrm{A}(7), \\ \\mathrm{B}(1)$ 間の距離 $\\mathrm{AB}$ を求めよ。', answer: '$6$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 4, 12);
          const b = randInt(rng, 1, a - 1);
          return { prompt: `数直線上の2点 $\\mathrm{A}(${a}), \\ \\mathrm{B}(${b})$ 間の距離 $\\mathrm{AB}$ を求めよ。`, answer: `$${a - b}$` };
        },
      },
      {
        code: '54(2)',
        original: { prompt: '数直線上の2点 $\\mathrm{A}(-6), \\ \\mathrm{B}(2)$ 間の距離 $\\mathrm{AB}$ を求めよ。', answer: '$8$' },
        makeSimilar: (rng) => {
          const a = -randInt(rng, 2, 9);
          const b = randInt(rng, 1, 8);
          return { prompt: `数直線上の2点 $\\mathrm{A}(${a}), \\ \\mathrm{B}(${b})$ 間の距離 $\\mathrm{AB}$ を求めよ。`, answer: `$${Math.abs(b - a)}$` };
        },
      },
      {
        code: '54(3)',
        original: { prompt: '数直線上の2点 $\\mathrm{A}(-5), \\ \\mathrm{B}(-12)$ 間の距離 $\\mathrm{AB}$ を求めよ。', answer: '$7$' },
        makeSimilar: (rng) => {
          const a = -randInt(rng, 2, 8);
          const b = -randInt(rng, 9, 16);
          return { prompt: `数直線上の2点 $\\mathrm{A}(${a}), \\ \\mathrm{B}(${b})$ 間の距離 $\\mathrm{AB}$ を求めよ。`, answer: `$${Math.abs(b - a)}$` };
        },
      },
      {
        code: '55',
        original: {
          prompt: '$a = -5, \\ b = -3$ のとき、$|-a| = |a|, \\ |a|^2 = a^2, \\ |ab| = |a||b|, \\ \\left|\\dfrac{a}{b}\\right| = \\dfrac{|a|}{|b|}$ が成り立つことを両辺の値で確かめよ。',
          answer: '$|-(-5)| = |-5| = 5$、$|-5|^2 = (-5)^2 = 25$、$|15| = 5 \\cdot 3 = 15$、$\\left|\\dfrac{5}{3}\\right| = \\dfrac{5}{3}$ よりすべて成立',
        },
        makeSimilar: (rng) => {
          const a = -pick(rng, [4, 6, 7]);
          const b = -pick(rng, [2, 3, 5]);
          const aAbs = Math.abs(a);
          const bAbs = Math.abs(b);
          return {
            prompt: `$a = ${a}, \\ b = ${b}$ のとき、$|-a| = |a|, \\ |a|^2 = a^2, \\ |ab| = |a||b|, \\ \\left|\\dfrac{a}{b}\\right| = \\dfrac{|a|}{|b|}$ が成り立つことを両辺の値で確かめよ。`,
            answer: `$|${aAbs}| = |${a}| = ${aAbs}$、$|${a}|^2 = (${a})^2 = ${a * a}$、$|${a * b}| = ${aAbs} \\cdot ${bAbs} = ${aAbs * bAbs}$、$\\left|${fmtFrac(a, b)}\\right| = ${fmtFrac(aAbs, bAbs)}$ よりすべて成立`,
          };
        },
      },
    ],
  },

  // ==================== 1章 2節 2 根号を含む式の計算・基本 (No.57〜61) ====================
  {
    unitId: 'P1-2-2A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '2節 根号を含む式の計算（平方根・√A²=|A|・単項有理化）',
    rangeLabel: 'A問題 No.57〜61',
    explanation:
      '$a$ の平方根は $\\pm\\sqrt{a}$ の2つ、$\\sqrt{a}$ は正の方のみを表します。**$\\sqrt{A^2} = |A|$** なので、$A < 0$ のときは $-A$ になります。分母の有理化は分母・分子に同じ根号を掛けて簡単にします。',
    workedExample: {
      problem: '$a - 2 < 0$ のとき、$\\sqrt{a^2 - 4a + 4}$ を簡単にせよ。',
      steps: [
        '根号の中を因数分解します：$a^2 - 4a + 4 = (a - 2)^2$',
        '$\\sqrt{(a - 2)^2} = |a - 2|$ となります。',
        '$a - 2 < 0$ なのでマイナスを付けて外し、$-(a - 2) = -a + 2$',
      ],
      answer: '$-a + 2$',
    },
    remediationIds: ['J3-SQRT-1-001', 'J3-SQRT-2-001'],
    slots: [
      {
        code: '57(1)',
        original: { prompt: '$7$ の平方根を求めよ。', answer: '$\\sqrt{7}$ と $-\\sqrt{7}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [3, 5, 11, 13, 17]);
          return { prompt: `$${n}$ の平方根を求めよ。`, answer: `$\\sqrt{${n}}$ と $-\\sqrt{${n}}$` };
        },
      },
      {
        code: '57(2)',
        original: { prompt: '$\\sqrt{121}$ の値を求めよ。', answer: '$11$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [9, 12, 13, 14, 15]);
          return { prompt: `$\\sqrt{${n * n}}$ の値を求めよ。`, answer: `$${n}$` };
        },
      },
      {
        code: '57(3)',
        original: { prompt: '$0.64$ の平方根を求めよ。', answer: '$0.8$ と $-0.8$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [3, 4, 6, 7, 9]);
          const sq = (n * n) / 100;
          return { prompt: `$${sq.toFixed(2)}$ の平方根を求めよ。`, answer: `$0.${n}$ と $-0.${n}$` };
        },
      },
      {
        code: '57(4)',
        original: { prompt: '$\\dfrac{1}{25}$ の平方根を求めよ。', answer: '$\\dfrac{1}{5}$ と $-\\dfrac{1}{5}$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [3, 4, 6, 7, 9]);
          return { prompt: `$\\dfrac{1}{${d * d}}$ の平方根を求めよ。`, answer: `$\\dfrac{1}{${d}}$ と $-\\dfrac{1}{${d}}$` };
        },
      },
      {
        code: '57(5)',
        original: { prompt: '$-\\sqrt{0.04}$ の値を求めよ。', answer: '$-0.2$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [1, 3, 4, 5, 6]);
          const sq = (n * n) / 100;
          return { prompt: `$-\\sqrt{${sq.toFixed(2)}}$ の値を求めよ。`, answer: `$-0.${n}$` };
        },
      },
      {
        code: '58(1)',
        original: { prompt: '$a - 2 < 0$ のとき、$\\sqrt{a^2 - 4a + 4}$ を簡単にせよ。', answer: '$-a + 2$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 3, 7);
          return {
            prompt: `$a - ${k} < 0$ のとき、$\\sqrt{a^2 - ${2 * k}a + ${k * k}}$ を簡単にせよ。`,
            answer: `$-a + ${k}$`,
          };
        },
      },
      {
        code: '58(2)',
        original: { prompt: '$\\sqrt{(2\\pi - 7)^2}$ を簡単にせよ。', answer: '$7 - 2\\pi$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\sqrt{(\\pi - 4)^2}$ を簡単にせよ。', answer: '$4 - \\pi$' },
              { prompt: '$\\sqrt{(2\\pi - 5)^2}$ を簡単にせよ。', answer: '$2\\pi - 5$' },
              { prompt: '$\\sqrt{(3 - \\pi)^2}$ を簡単にせよ。', answer: '$\\pi - 3$' },
              { prompt: '$\\sqrt{(1 - \\sqrt{5})^2}$ を簡単にせよ。', answer: '$\\sqrt{5} - 1$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '59(1)',
        original: { prompt: '$\\sqrt{8}$ を簡単にせよ。', answer: '$2\\sqrt{2}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [12, 18, 20, 24, 28, 32, 45, 50]);
          return { prompt: `$\\sqrt{${n}}$ を簡単にせよ。`, answer: `$${simplifySqrt(n).tex}$` };
        },
      },
      {
        code: '59(2)',
        original: { prompt: '$\\sqrt{1500}$ を簡単にせよ。', answer: '$10\\sqrt{15}$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [5, 6, 8, 10, 12]);
          const r = pick(rng, [2, 3, 5, 7]);
          const n = k * k * r;
          return { prompt: `$\\sqrt{${n}}$ を簡単にせよ。`, answer: `$${simplifySqrt(n).tex}$` };
        },
      },
      {
        code: '59(3)',
        original: { prompt: '$\\sqrt{27} - \\sqrt{75} + \\sqrt{12}$ を簡単にせよ。', answer: '$0$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3, 5]);
          const a = randInt(rng, 2, 4);
          const b = randInt(rng, 3, 6);
          const c = randInt(rng, 2, 4);
          const coef = a - b + c;
          const ans = coef === 0 ? '0' : coef === 1 ? `\\sqrt{${r}}` : coef === -1 ? `-\\sqrt{${r}}` : `${coef}\\sqrt{${r}}`;
          return {
            prompt: `$\\sqrt{${a * a * r}} - \\sqrt{${b * b * r}} + \\sqrt{${c * c * r}}$ を簡単にせよ。`,
            answer: `$${ans}$`,
          };
        },
      },
      {
        code: '59(4)',
        original: { prompt: '$\\sqrt{18} - \\sqrt{\\dfrac{2}{25}} + \\sqrt{32} - 2\\sqrt{50}$ を簡単にせよ。', answer: '$-\\dfrac{16\\sqrt{2}}{5}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3]);
          const d = pick(rng, [3, 5]);
          const a = 3;
          const b = 4;
          const c = 2;
          const e = 5;
          // a*sqrt(r) - (1/d)*sqrt(r) + b*sqrt(r) - c*e*sqrt(r)
          const num = (a + b - c * e) * d - 1;
          return {
            prompt: `$\\sqrt{${a * a * r}} - \\sqrt{\\dfrac{${r}}{${d * d}}} + \\sqrt{${b * b * r}} - ${c}\\sqrt{${e * e * r}}$ を簡単にせよ。`,
            answer: `$${fmtSqrtFrac(num, r, d)}$`,
          };
        },
      },
      {
        code: '60(1)',
        original: { prompt: '$(3 + \\sqrt{7})(3 - \\sqrt{7})$ を簡単にせよ。', answer: '$2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 3, 6);
          const b = pick(rng, [2, 3, 5, 6, 7, 10]);
          return { prompt: `$(${a} + \\sqrt{${b}})(${a} - \\sqrt{${b}})$ を簡単にせよ。`, answer: `$${a * a - b}$` };
        },
      },
      {
        code: '60(2)',
        original: { prompt: '$(\\sqrt{6} - \\sqrt{3})^2$ を簡単にせよ。', answer: '$9 - 6\\sqrt{2}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [6, 2],
            [10, 2],
            [10, 5],
            [15, 3],
            [14, 2],
            [5, 3],
          ];
          const [a, b] = pick(rng, pairs);
          const sq = simplifySqrt(a * b);
          const mid = 2 * sq.out;
          return {
            prompt: `$(\\sqrt{${a}} - \\sqrt{${b}})^2$ を簡単にせよ。`,
            answer: `$${a + b} - ${mid}\\sqrt{${sq.inside}}$`,
          };
        },
      },
      {
        code: '61(1)',
        original: { prompt: '$\\dfrac{1}{\\sqrt{50}}$ の分母を有理化せよ。', answer: '$\\dfrac{\\sqrt{2}}{10}$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 3, 4, 6]);
          const r = pick(rng, [2, 3, 5]);
          return {
            prompt: `$\\dfrac{1}{\\sqrt{${k * k * r}}}$ の分母を有理化せよ。`,
            answer: `$${fmtSqrtFrac(1, r, k * r)}$`,
          };
        },
      },
      {
        code: '61(2)',
        original: { prompt: '$\\dfrac{\\sqrt{2}}{\\sqrt{7}}$ の分母を有理化せよ。', answer: '$\\dfrac{\\sqrt{14}}{7}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [3, 5],
            [2, 5],
            [3, 7],
            [5, 7],
            [2, 11],
          ];
          const [a, b] = pick(rng, pairs);
          return {
            prompt: `$\\dfrac{\\sqrt{${a}}}{\\sqrt{${b}}}$ の分母を有理化せよ。`,
            answer: `$${fmtSqrtFrac(1, a * b, b)}$`,
          };
        },
      },
      {
        code: '61(3)',
        original: { prompt: '$\\dfrac{10}{\\sqrt{5}}$ の分母を有理化せよ。', answer: '$2\\sqrt{5}$' },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3, 5, 7]);
          const k = randInt(rng, 2, 5);
          return { prompt: `$\\dfrac{${k * r}}{\\sqrt{${r}}}$ の分母を有理化せよ。`, answer: `$${k}\\sqrt{${r}}$` };
        },
      },
      {
        code: '61(4)',
        original: { prompt: '$\\dfrac{6}{\\sqrt{18}}$ の分母を有理化せよ。', answer: '$\\sqrt{2}$' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [6, 12],
            [10, 20],
            [12, 24],
            [15, 45],
            [8, 32],
          ];
          const [n, d] = pick(rng, pairs);
          return { prompt: `$\\dfrac{${n}}{\\sqrt{${d}}}$ の分母を有理化せよ。`, answer: `$${fmtSqrtFrac(n, d, d)}$` };
        },
      },
    ],
  },

  // ==================== 1章 2節 2 有理化・対称式・整数小数部分 (No.62〜65) ====================
  {
    unitId: 'P1-2-2B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '2節 多項分母の有理化・式の値・整数部分と小数部分',
    rangeLabel: 'A問題 No.62〜65',
    explanation:
      '分母が $\\sqrt{a}\\pm\\sqrt{b}$ のときは符号を変えた式を分母・分子に掛けます。式の値は $x+y, \\ xy$ を先に求めると簡潔です。実数 $A$ の整数部分 $n$ は $n \\le A < n+1$、小数部分は $A - n$ です。',
    workedExample: {
      problem: '$\\dfrac{3}{4 - \\sqrt{13}}$ の整数部分と小数部分を求めよ。',
      steps: [
        'まず分母を有理化します：$\\dfrac{3(4 + \\sqrt{13})}{16 - 13} = 4 + \\sqrt{13}$',
        '$3^2 < 13 < 4^2$ より $3 < \\sqrt{13} < 4$、よって $7 < 4 + \\sqrt{13} < 8$',
        'したがって整数部分は $7$、小数部分は $(4 + \\sqrt{13}) - 7 = \\sqrt{13} - 3$',
      ],
      answer: '整数部分 $7$、小数部分 $\\sqrt{13} - 3$',
    },
    remediationIds: ['P1-2-2A-A', 'H1-SYM-001'],
    slots: [
      {
        code: '62(1)',
        original: { prompt: '$\\dfrac{1}{\\sqrt{3} + \\sqrt{2}}$ の分母を有理化せよ。', answer: '$\\sqrt{3} - \\sqrt{2}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [4, 5, 6, 7]);
          const b = n - 1;
          const bTex = simplifySqrt(b).tex;
          const nTex = simplifySqrt(n).tex;
          return {
            prompt: `$\\dfrac{1}{${nTex} + ${bTex}}$ の分母を有理化せよ。`,
            answer: `$${nTex} - ${bTex}$`,
          };
        },
      },
      {
        code: '62(2)',
        original: { prompt: '$\\dfrac{1}{2\\sqrt{2} - \\sqrt{5}}$ の分母を有理化せよ。', answer: '$\\dfrac{2\\sqrt{2} + \\sqrt{5}}{3}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\dfrac{1}{2\\sqrt{3} - \\sqrt{7}}$ の分母を有理化せよ。', answer: '$\\dfrac{2\\sqrt{3} + \\sqrt{7}}{5}$' },
              { prompt: '$\\dfrac{1}{2\\sqrt{2} - \\sqrt{3}}$ の分母を有理化せよ。', answer: '$\\dfrac{2\\sqrt{2} + \\sqrt{3}}{5}$' },
              { prompt: '$\\dfrac{1}{3\\sqrt{2} - \\sqrt{11}}$ の分母を有理化せよ。', answer: '$\\dfrac{3\\sqrt{2} + \\sqrt{11}}{7}$' },
              { prompt: '$\\dfrac{1}{2\\sqrt{3} + \\sqrt{5}}$ の分母を有理化せよ。', answer: '$\\dfrac{2\\sqrt{3} - \\sqrt{5}}{7}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '62(3)',
        original: { prompt: '$\\dfrac{2}{\\sqrt{6} - 2}$ の分母を有理化せよ。', answer: '$\\sqrt{6} + 2$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\dfrac{3}{\\sqrt{7} - 2}$ の分母を有理化せよ。', answer: '$\\sqrt{7} + 2$' },
              { prompt: '$\\dfrac{2}{\\sqrt{11} - 3}$ の分母を有理化せよ。', answer: '$\\sqrt{11} + 3$' },
              { prompt: '$\\dfrac{4}{\\sqrt{13} - 3}$ の分母を有理化せよ。', answer: '$\\sqrt{13} + 3$' },
              { prompt: '$\\dfrac{2}{\\sqrt{5} - \\sqrt{3}}$ の分母を有理化せよ。', answer: '$\\sqrt{5} + \\sqrt{3}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '62(4)',
        original: { prompt: '$\\dfrac{\\sqrt{2}}{\\sqrt{7} - 3}$ の分母を有理化せよ。', answer: '$-\\dfrac{\\sqrt{14} + 3\\sqrt{2}}{2}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\dfrac{\\sqrt{2}}{\\sqrt{5} - 3}$ の分母を有理化せよ。', answer: '$-\\dfrac{\\sqrt{10} + 3\\sqrt{2}}{4}$' },
              { prompt: '$\\dfrac{\\sqrt{3}}{\\sqrt{7} - 3}$ の分母を有理化せよ。', answer: '$-\\dfrac{\\sqrt{21} + 3\\sqrt{3}}{2}$' },
              { prompt: '$\\dfrac{\\sqrt{2}}{\\sqrt{3} - 2}$ の分母を有理化せよ。', answer: '$-\\sqrt{6} - 2\\sqrt{2}$' },
              { prompt: '$\\dfrac{\\sqrt{5}}{\\sqrt{6} - 3}$ の分母を有理化せよ。', answer: '$-\\dfrac{\\sqrt{30} + 3\\sqrt{5}}{3}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '62(5)',
        original: { prompt: '$\\dfrac{\\sqrt{3}}{3 + \\sqrt{6}}$ の分母を有理化せよ。', answer: '$\\sqrt{3} - \\sqrt{2}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\dfrac{\\sqrt{2}}{2 + \\sqrt{6}}$ の分母を有理化せよ。', answer: '$\\sqrt{3} - \\sqrt{2}$' },
              { prompt: '$\\dfrac{\\sqrt{5}}{5 + \\sqrt{15}}$ の分母を有理化せよ。', answer: '$\\dfrac{\\sqrt{5} - \\sqrt{3}}{2}$' },
              { prompt: '$\\dfrac{\\sqrt{2}}{2 + \\sqrt{2}}$ の分母を有理化せよ。', answer: '$\\sqrt{2} - 1$' },
              { prompt: '$\\dfrac{\\sqrt{3}}{3 - \\sqrt{6}}$ の分母を有理化せよ。', answer: '$\\sqrt{3} + \\sqrt{2}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '62(6)',
        original: { prompt: '$\\dfrac{\\sqrt{7} - \\sqrt{5}}{\\sqrt{7} + \\sqrt{5}}$ の分母を有理化せよ。', answer: '$6 - \\sqrt{35}$' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$\\dfrac{\\sqrt{5} - \\sqrt{3}}{\\sqrt{5} + \\sqrt{3}}$ の分母を有理化せよ。', answer: '$4 - \\sqrt{15}$' },
              { prompt: '$\\dfrac{\\sqrt{5} + \\sqrt{3}}{\\sqrt{5} - \\sqrt{3}}$ の分母を有理化せよ。', answer: '$4 + \\sqrt{15}$' },
              { prompt: '$\\dfrac{\\sqrt{7} + \\sqrt{5}}{\\sqrt{7} - \\sqrt{5}}$ の分母を有理化せよ。', answer: '$6 + \\sqrt{35}$' },
              { prompt: '$\\dfrac{\\sqrt{3} - \\sqrt{2}}{\\sqrt{3} + \\sqrt{2}}$ の分母を有理化せよ。', answer: '$5 - 2\\sqrt{6}$' },
            ],
            rng,
            v
          ),
      },
      {
        code: '63(1)',
        original: {
          prompt: '$x = \\dfrac{1}{\\sqrt{6} + \\sqrt{3}}, \\ y = \\dfrac{1}{\\sqrt{6} - \\sqrt{3}}$ のとき、$x + y$ の値を求めよ。',
          answer: '$\\dfrac{2\\sqrt{6}}{3}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [5, 3],
            [7, 5],
            [7, 3],
            [10, 6],
          ];
          const [a, b] = pick(rng, pairs);
          return {
            prompt: `$x = \\dfrac{1}{\\sqrt{${a}} + \\sqrt{${b}}}, \\ y = \\dfrac{1}{\\sqrt{${a}} - \\sqrt{${b}}}$ のとき、$x + y$ の値を求めよ。`,
            answer: `$${fmtSqrtFrac(2, a, a - b)}$`,
          };
        },
      },
      {
        code: '63(2)',
        original: {
          prompt: '$x = \\dfrac{1}{\\sqrt{6} + \\sqrt{3}}, \\ y = \\dfrac{1}{\\sqrt{6} - \\sqrt{3}}$ のとき、$xy$ の値を求めよ。',
          answer: '$\\dfrac{1}{3}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [5, 3],
            [7, 5],
            [7, 3],
            [11, 6],
          ];
          const [a, b] = pick(rng, pairs);
          return {
            prompt: `$x = \\dfrac{1}{\\sqrt{${a}} + \\sqrt{${b}}}, \\ y = \\dfrac{1}{\\sqrt{${a}} - \\sqrt{${b}}}$ のとき、$xy$ の値を求めよ。`,
            answer: `$${fmtFrac(1, a - b)}$`,
          };
        },
      },
      {
        code: '63(3)',
        original: {
          prompt: '$x = \\dfrac{1}{\\sqrt{6} + \\sqrt{3}}, \\ y = \\dfrac{1}{\\sqrt{6} - \\sqrt{3}}$ のとき、$x^2 + y^2$ の値を求めよ。',
          answer: '$2$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [5, 3],
            [7, 5],
            [7, 3],
            [5, 2],
          ];
          const [a, b] = pick(rng, pairs);
          const d = a - b;
          // (x+y)^2 - 2xy = 4a/d^2 - 2/d = (4a - 2d)/d^2 = 2(a+b)/d^2
          return {
            prompt: `$x = \\dfrac{1}{\\sqrt{${a}} + \\sqrt{${b}}}, \\ y = \\dfrac{1}{\\sqrt{${a}} - \\sqrt{${b}}}$ のとき、$x^2 + y^2$ の値を求めよ。`,
            answer: `$${fmtFrac(2 * (a + b), d * d)}$`,
          };
        },
      },
      {
        code: '63(4)',
        original: {
          prompt: '$x = \\dfrac{1}{\\sqrt{6} + \\sqrt{3}}, \\ y = \\dfrac{1}{\\sqrt{6} - \\sqrt{3}}$ のとき、$x^2y + xy^2$ の値を求めよ。',
          answer: '$\\dfrac{2\\sqrt{6}}{9}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number]> = [
            [5, 3],
            [7, 5],
            [7, 3],
            [5, 2],
          ];
          const [a, b] = pick(rng, pairs);
          const d = a - b;
          // xy(x+y) = (1/d)*(2*sqrt(a)/d) = 2*sqrt(a)/d^2
          return {
            prompt: `$x = \\dfrac{1}{\\sqrt{${a}} + \\sqrt{${b}}}, \\ y = \\dfrac{1}{\\sqrt{${a}} - \\sqrt{${b}}}$ のとき、$x^2y + xy^2$ の値を求めよ。`,
            answer: `$${fmtSqrtFrac(2, a, d * d)}$`,
          };
        },
      },
      {
        code: '64',
        original: { prompt: '$\\sqrt{17}$ の整数部分と小数部分を求めよ。', answer: '整数部分 $4$、小数部分 $\\sqrt{17} - 4$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [7, 10, 11, 13, 19, 21, 23, 29, 31]);
          const k = Math.floor(Math.sqrt(n));
          return {
            prompt: `$\\sqrt{${n}}$ の整数部分と小数部分を求めよ。`,
            answer: `整数部分 $${k}$、小数部分 $\\sqrt{${n}} - ${k}$`,
          };
        },
      },
      {
        code: '65',
        original: { prompt: '$\\dfrac{3}{4 - \\sqrt{13}}$ の整数部分と小数部分を求めよ。', answer: '整数部分 $7$、小数部分 $\\sqrt{13} - 3$' },
        makeSimilar: (rng) => {
          const cases: Array<[number, number, number]> = [
            [2, 3, 7], // 2/(3-sqrt(7)) = 3+sqrt(7), int=5, dec=sqrt(7)-2
            [3, 3, 6], // 3/(3-sqrt(6)) = 3+sqrt(6), int=5, dec=sqrt(6)-2
            [2, 4, 14], // 2/(4-sqrt(14)) = 4+sqrt(14), int=7, dec=sqrt(14)-3
            [5, 4, 11], // 5/(4-sqrt(11)) = 4+sqrt(11), int=7, dec=sqrt(11)-3
            [4, 5, 21], // 4/(5-sqrt(21)) = 5+sqrt(21), int=9, dec=sqrt(21)-4
          ];
          const [num, a, r] = pick(rng, cases);
          const k = Math.floor(Math.sqrt(r));
          return {
            prompt: `$\\dfrac{${num}}{${a} - \\sqrt{${r}}}$ の整数部分と小数部分を求めよ。`,
            answer: `整数部分 $${a + k}$、小数部分 $\\sqrt{${r}} - ${k}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 3節 1 不等式とその性質 (No.77〜79) ====================
  {
    unitId: 'P1-3-1',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '3節 不等式とその性質',
    rangeLabel: 'A問題 No.77〜79',
    explanation:
      '不等式の両辺に同じ数を足し引きしても、同じ**正の数**を掛けたり割ったりしても不等号の向きは変わりません。同じ**負の数**を掛けたり割ったりすると**不等号の向きが逆転**します。',
    workedExample: {
      problem: '$a < b$ のとき、$-2a + 3 \\ \\square \\ -2b + 3$ の $\\square$ に当てはまる不等号を入れよ。',
      steps: [
        '$a < b$ の両辺に負の数 $-2$ を掛けると不等号の向きが変わり、$-2a > -2b$',
        '両辺に $3$ を加えても向きは変わらないので $-2a + 3 > -2b + 3$',
      ],
      answer: '$>$',
    },
    remediationIds: ['J1-SGN-MUL-001', 'J1-EQ-4-001'],
    slots: [
      {
        code: '77(1)',
        original: { prompt: '「$x$ を $5$ 倍して $3$ を加えた数は、$8$ より小さい」を不等式で表せ。', answer: '$5x + 3 < 8$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 7);
          const b = randInt(rng, 1, 9);
          const c = randInt(rng, 10, 25);
          return {
            prompt: `「$x$ を $${a}$ 倍して $${b}$ を加えた数は、$${c}$ より小さい」を不等式で表せ。`,
            answer: `$${a}x + ${b} < ${c}$`,
          };
        },
      },
      {
        code: '77(2)',
        original: {
          prompt: '「$1$ 個 $x$ 円のみかんを $10$ 個と、$1$ 個 $y$ 円のりんごを $5$ 個購入すると、代金は $1000$ 円以下になる」を不等式で表せ。',
          answer: '$10x + 5y \\le 1000$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 3, 8);
          const b = randInt(rng, 2, 7);
          const tot = pick(rng, [800, 1200, 1500, 2000]);
          return {
            prompt: `「$1$ 個 $x$ 円のパンを $${a}$ 個と、$1$ 本 $y$ 円のジュースを $${b}$ 本購入すると、代金は $${tot}$ 円以下になる」を不等式で表せ。`,
            answer: `$${a}x + ${b}y \\le ${tot}$`,
          };
        },
      },
      {
        code: '77(3)',
        original: {
          prompt: '「$x\\,\\mathrm{m}$ の道のりを毎分 $60\\,\\mathrm{m}$ の速さで歩いたら、$30$ 分以内で着いた」を不等式で表せ。',
          answer: '$\\dfrac{x}{60} \\le 30$',
        },
        makeSimilar: (rng) => {
          const v = pick(rng, [50, 70, 80, 90]);
          const t = pick(rng, [15, 20, 25, 40]);
          return {
            prompt: `「$x\\,\\mathrm{m}$ の道のりを毎分 $${v}\\,\\mathrm{m}$ の速さで歩いたら、$${t}$ 分以内で着いた」を不等式で表せ。`,
            answer: `$\\dfrac{x}{${v}} \\le ${t}$`,
          };
        },
      },
      {
        code: '78(1)',
        original: { prompt: '$a < b$ のとき、$a - \\dfrac{1}{3} \\ \\square \\ b - \\dfrac{1}{3}$ の $\\square$ に当てはまる不等号を答えよ。', answer: '$<$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 7);
          return { prompt: `$a < b$ のとき、$a - \\dfrac{1}{${k}} \\ \\square \\ b - \\dfrac{1}{${k}}$ の $\\square$ に当てはまる不等号を答えよ。`, answer: '$<$' };
        },
      },
      {
        code: '78(2)',
        original: { prompt: '$a < b$ のとき、$\\dfrac{3}{5}a \\ \\square \\ \\dfrac{3}{5}b$ の $\\square$ に当てはまる不等号を答えよ。', answer: '$<$' },
        makeSimilar: (rng) => {
          const d = pick(rng, [3, 4, 7]);
          return { prompt: `$a < b$ のとき、$\\dfrac{2}{${d}}a \\ \\square \\ \\dfrac{2}{${d}}b$ の $\\square$ に当てはまる不等号を答えよ。`, answer: '$<$' };
        },
      },
      {
        code: '78(3)',
        original: { prompt: '$a < b$ のとき、$2a + 3 \\ \\square \\ 2b + 3$ の $\\square$ に当てはまる不等号を答えよ。', answer: '$<$' },
        makeSimilar: (rng) => {
          const m = randInt(rng, 3, 7);
          const n = randNonZero(rng, -5, 5);
          return {
            prompt: `$a < b$ のとき、$${m}a ${fmtSigned(n)} \\ \\square \\ ${m}b ${fmtSigned(n)}$ の $\\square$ に当てはまる不等号を答えよ。`,
            answer: '$<$',
          };
        },
      },
      {
        code: '79(1)',
        original: { prompt: '$a < b$ のとき、$(-4)a \\ \\square \\ (-4)b$ の $\\square$ に当てはまる不等号を答えよ。', answer: '$>$' },
        makeSimilar: (rng) => {
          const m = randInt(rng, 2, 8);
          return { prompt: `$a < b$ のとき、$(-${m})a \\ \\square \\ (-${m})b$ の $\\square$ に当てはまる不等号を答えよ。`, answer: '$>$' };
        },
      },
      {
        code: '79(2)',
        original: {
          prompt: '$a < b$ のとき、$a \\div \\left(-\\dfrac{2}{3}\\right) \\ \\square \\ b \\div \\left(-\\dfrac{2}{3}\\right)$ の $\\square$ に当てはまる不等号を答えよ。',
          answer: '$>$',
        },
        makeSimilar: (rng) => {
          const d = pick(rng, [4, 5, 7]);
          return {
            prompt: `$a < b$ のとき、$a \\div \\left(-\\dfrac{3}{${d}}\\right) \\ \\square \\ b \\div \\left(-\\dfrac{3}{${d}}\\right)$ の $\\square$ に当てはまる不等号を答えよ。`,
            answer: '$>$',
          };
        },
      },
      {
        code: '79(3)',
        original: { prompt: '$a < b$ のとき、$-2a + 3 \\ \\square \\ -2b + 3$ の $\\square$ に当てはまる不等号を答えよ。', answer: '$>$' },
        makeSimilar: (rng) => {
          const m = randInt(rng, 3, 6);
          const n = randInt(rng, 1, 7);
          return {
            prompt: `$a < b$ のとき、$-${m}a + ${n} \\ \\square \\ -${m}b + ${n}$ の $\\square$ に当てはまる不等号を答えよ。`,
            answer: '$>$',
          };
        },
      },
      {
        code: '79(4)',
        original: { prompt: '$a < b$ のとき、$\\dfrac{2 - a}{5} \\ \\square \\ \\dfrac{2 - b}{5}$ の $\\square$ に当てはまる不等号を答えよ。', answer: '$>$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 3, 8);
          const d = randInt(rng, 2, 6);
          return {
            prompt: `$a < b$ のとき、$\\dfrac{${k} - a}{${d}} \\ \\square \\ \\dfrac{${k} - b}{${d}}$ の $\\square$ に当てはまる不等号を答えよ。`,
            answer: '$>$',
          };
        },
      },
    ],
  },

  // ==================== 1章 3節 2 1次不等式の解法① (No.83〜84) ====================
  {
    unitId: 'P1-3-2A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '3節 1次不等式の解法（基本）',
    rangeLabel: 'A問題 No.83〜84',
    explanation:
      '1次不等式は1次方程式と同様に移項して $ax > b$ などの形に整理します。最後に両辺を $x$ の係数で割るとき、**負の数で割る場合のみ不等号の向きが逆になる**ことに注意しましょう。',
    workedExample: {
      problem: '不等式 $-3x + 4 < 19$ を解け。',
      steps: [
        '$4$ を右辺に移項します：$-3x < 19 - 4$ すなわち $-3x < 15$',
        '両辺を負の数 $-3$ で割ると不等号の向きが変わります：$x > -5$',
      ],
      answer: '$x > -5$',
    },
    remediationIds: ['P1-3-1-A', 'J1-EQ-4-001'],
    slots: [
      {
        code: '83',
        original: {
          prompt: '$x = -2, \\ -1, \\ 0, \\ 1, \\ 2$ のうち、不等式 $4x + 1 < 5$ を満たすものをすべて求めよ。',
          answer: '$x = -2, \\ -1, \\ 0$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = randInt(rng, 1, 4);
          const c = a * pick(rng, [0, 1]) + b + 1;
          const ok = [-2, -1, 0, 1, 2].filter((x) => a * x + b < c);
          return {
            prompt: `$x = -2, \\ -1, \\ 0, \\ 1, \\ 2$ のうち、不等式 $${a}x + ${b} < ${c}$ を満たすものをすべて求めよ。`,
            answer: `$x = ${ok.join(', \\ ')}$`,
          };
        },
      },
      {
        code: '84(1)',
        original: { prompt: '不等式 $x - 5 > 4$ を解け。', answer: '$x > 9$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 8);
          const b = randInt(rng, 1, 9);
          return { prompt: `不等式 $x - ${a} > ${b}$ を解け。`, answer: `$x > ${a + b}$` };
        },
      },
      {
        code: '84(2)',
        original: { prompt: '不等式 $x + 6 < -2$ を解け。', answer: '$x < -8$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 8);
          const b = -randInt(rng, 1, 6);
          return { prompt: `不等式 $x + ${a} < ${b}$ を解け。`, answer: `$x < ${b - a}$` };
        },
      },
      {
        code: '84(3)',
        original: { prompt: '不等式 $3x - 2 \\le -2$ を解け。', answer: '$x \\le 0$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 1, 5);
          const k = randInt(rng, -2, 3);
          return { prompt: `不等式 $${a}x - ${b} \\le ${a * k - b}$ を解け。`, answer: `$x \\le ${k}$` };
        },
      },
      {
        code: '84(4)',
        original: { prompt: '不等式 $1 + 2x > 7$ を解け。', answer: '$x > 3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 1, 5);
          const k = randInt(rng, 1, 5);
          return { prompt: `不等式 $${b} + ${a}x > ${a * k + b}$ を解け。`, answer: `$x > ${k}$` };
        },
      },
      {
        code: '84(5)',
        original: { prompt: '不等式 $-4x + 3 \\ge -9$ を解け。', answer: '$x \\le 3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 1, 5);
          const k = randInt(rng, 1, 5);
          return { prompt: `不等式 $-${a}x + ${b} \\ge ${-a * k + b}$ を解け。`, answer: `$x \\le ${k}$` };
        },
      },
      {
        code: '84(6)',
        original: { prompt: '不等式 $-3x + 4 < 19$ を解け。', answer: '$x > -5$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randInt(rng, 1, 6);
          const k = -randInt(rng, 2, 6);
          return { prompt: `不等式 $-${a}x + ${b} < ${-a * k + b}$ を解け。`, answer: `$x > ${k}$` };
        },
      },
    ],
  },

  // ==================== 1章 3節 2 1次不等式の解法② (No.85〜86) ====================
  {
    unitId: 'P1-3-2B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '3節 1次不等式の解法（移項・かっこ・分数）',
    rangeLabel: 'A問題 No.85〜86',
    explanation:
      'かっこがあるときは展開してから移項し、分数があるときは分母の**最小公倍数（正の数）**を両辺に掛けて整数係数に直してから解きます。',
    workedExample: {
      problem: '不等式 $\\dfrac{x - 5}{3} \\ge \\dfrac{x - 8}{2} + x$ を解け。',
      steps: [
        '両辺に正の数 $6$ を掛けます：$2(x - 5) \\ge 3(x - 8) + 6x$',
        '展開して整理します：$2x - 10 \\ge 9x - 24$',
        '$-7x \\ge -14$ より、両辺を $-7$ で割って $x \\le 2$',
      ],
      answer: '$x \\le 2$',
    },
    remediationIds: ['P1-3-2A-A', 'J1-EQ-5-001'],
    slots: [
      {
        code: '85(1)',
        original: { prompt: '不等式 $7x - 4 < 3x + 12$ を解け。', answer: '$x < 4$' },
        makeSimilar: (rng) => {
          const c = randInt(rng, 2, 5);
          const a = c + randInt(rng, 2, 5);
          const k = randInt(rng, 1, 6);
          const b = randInt(rng, 1, 7);
          const d = (a - c) * k - b;
          return { prompt: `不等式 $${a}x - ${b} < ${c}x ${fmtSigned(d)}$ を解け。`, answer: `$x < ${k}$` };
        },
      },
      {
        code: '85(2)',
        original: { prompt: '不等式 $2x - 7 \\ge 5x + 2$ を解け。', answer: '$x \\le -3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const c = a + randInt(rng, 2, 4);
          const k = -randInt(rng, 1, 5);
          const d = randInt(rng, 1, 6);
          const b = (c - a) * k + d;
          return { prompt: `不等式 $${fmtLin(a, b)} \\ge ${c}x + ${d}$ を解け。`, answer: `$x \\le ${k}$` };
        },
      },
      {
        code: '85(3)',
        original: { prompt: '不等式 $2x + 14 > 2 - x$ を解け。', answer: '$x > -4$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const c = randInt(rng, 1, 3);
          const k = -randInt(rng, 1, 5);
          const d = randInt(rng, 1, 6);
          const b = d - (a + c) * k;
          return { prompt: `不等式 $${a}x + ${b} > ${d} - ${c === 1 ? '' : c}x$ を解け。`, answer: `$x > ${k}$` };
        },
      },
      {
        code: '85(4)',
        original: { prompt: '不等式 $8 - 3x < 2 - 5x$ を解け。', answer: '$x < -3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const c = a + randInt(rng, 2, 3);
          const k = -randInt(rng, 1, 5);
          const d = randInt(rng, 1, 6);
          const b = d - (c - a) * k;
          return { prompt: `不等式 $${b} - ${a}x < ${d} - ${c}x$ を解け。`, answer: `$x < ${k}$` };
        },
      },
      {
        code: '85(5)',
        original: { prompt: '不等式 $4x - 1 < 5x - 9$ を解け。', answer: '$x > 8$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const c = a + 1;
          const k = randInt(rng, 3, 9);
          const b = randInt(rng, 1, 5);
          const d = -b - k;
          return { prompt: `不等式 $${a}x - ${b} < ${c}x ${fmtSigned(d)}$ を解け。`, answer: `$x > ${k}$` };
        },
      },
      {
        code: '85(6)',
        original: { prompt: '不等式 $4 - 4x \\ge 5 - x$ を解け。', answer: '$x \\le -\\dfrac{1}{3}$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 3, 6);
          const c = randInt(rng, 1, a - 2);
          const b = randInt(rng, 2, 6);
          const d = b + randInt(rng, 1, 5);
          return {
            prompt: `不等式 $${b} - ${a}x \\ge ${d} - ${c === 1 ? '' : c}x$ を解け。`,
            answer: `$x \\le ${fmtFrac(b - d, a - c)}$`,
          };
        },
      },
      {
        code: '86(1)',
        original: { prompt: '不等式 $3(x + 1) < x - 7$ を解け。', answer: '$x < -5$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const p = randInt(rng, 1, 4);
          const k = -randInt(rng, 2, 6);
          const d = (a - 1) * k + a * p;
          return { prompt: `不等式 $${a}(x + ${p}) < x ${fmtSigned(d)}$ を解け。`, answer: `$x < ${k}$` };
        },
      },
      {
        code: '86(2)',
        original: { prompt: '不等式 $5x - 3(2 - x) \\ge -7(4 - x)$ を解け。', answer: '$x \\ge -22$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 3, 6);
          const b = randInt(rng, 2, 4);
          const c = a + b - 1;
          const p = randInt(rng, 1, 3);
          const q = randInt(rng, 2, 5);
          // ax - b(p-x) >= -c(q-x) => (a+b-c)x >= bp - cq => x >= bp - cq
          return {
            prompt: `不等式 $${a}x - ${b}(${p} - x) \\ge -${c}(${q} - x)$ を解け。`,
            answer: `$x \\ge ${b * p - c * q}$`,
          };
        },
      },
      {
        code: '86(3)',
        original: { prompt: '不等式 $2x - 3(1 - x) \\le 2 + 7(x - 1)$ を解け。', answer: '$x \\ge 1$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const b = randInt(rng, 2, 4);
          const c = a + b + 2;
          const k = randInt(rng, 1, 4);
          // ax - b(1-x) <= d + c(x-1) => (a+b-c)x <= d - c + b => -2x <= d - c + b => x >= (c - b - d)/2
          const d = c - b - 2 * k;
          return {
            prompt: `不等式 $${a}x - ${b}(1 - x) \\le ${d} + ${c}(x - 1)$ を解け。`,
            answer: `$x \\ge ${k}$`,
          };
        },
      },
      {
        code: '86(4)',
        original: { prompt: '不等式 $\\dfrac{1}{2}x - 3 > \\dfrac{4(x - 3)}{5}$ を解け。', answer: '$x < -2$' },
        makeSimilar: (rng) => {
          const c = randInt(rng, 2, 4);
          // 5x - 10c > 8(x - c) => -3x > 2c => x < -2c/3
          return {
            prompt: `不等式 $\\dfrac{1}{2}x - ${c} > \\dfrac{4(x - ${c})}{5}$ を解け。`,
            answer: `$x < ${fmtFrac(-2 * c, 3)}$`,
          };
        },
      },
      {
        code: '86(5)',
        original: { prompt: '不等式 $\\dfrac{3x + 4}{2} \\le \\dfrac{1}{3} - x$ を解け。', answer: '$x \\le -\\dfrac{2}{3}$' },
        makeSimilar: (rng) => {
          const b = randInt(rng, 2, 6);
          const c = pick(rng, [1, 2, 4]);
          // 3(3x+b) <= 2c - 6x => 15x <= 2c - 3b
          return {
            prompt: `不等式 $\\dfrac{3x + ${b}}{2} \\le \\dfrac{${c}}{3} - x$ を解け。`,
            answer: `$x \\le ${fmtFrac(2 * c - 3 * b, 15)}$`,
          };
        },
      },
      {
        code: '86(6)',
        original: { prompt: '不等式 $\\dfrac{x - 5}{3} \\ge \\dfrac{x - 8}{2} + x$ を解け。', answer: '$x \\le 2$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 6);
          const q = randInt(rng, 4, 9);
          // 2(x-p) >= 3(x-q) + 6x => -7x >= 2p - 3q => x <= (3q-2p)/7
          return {
            prompt: `不等式 $\\dfrac{x - ${p}}{3} \\ge \\dfrac{x - ${q}}{2} + x$ を解け。`,
            answer: `$x \\le ${fmtFrac(3 * q - 2 * p, 7)}$`,
          };
        },
      },
    ],
  },

  // ==================== 1章 3節 3 不等式の応用 (No.90〜95) ====================
  {
    unitId: 'P1-3-3',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】1章 数と式',
    sectionTitle: '3節 連立1次不等式・文章題・絶対値の方程式と不等式',
    rangeLabel: 'A問題 No.90〜95',
    explanation:
      '連立不等式は各不等式の解の**共通範囲**を求めます。$A \\le B < C$ は $A \\le B$ かつ $B < C$ に分けます。絶対値は $c>0$ のとき $|X|=c \\iff X=\\pm c$、$|X|<c \\iff -c<X<c$、$|X|>c \\iff X<-c, \\ c<X$ です。',
    workedExample: {
      problem: '不等式 $|2x - 7| > 3$ を解け。',
      steps: [
        '$|A| > c$ は「外側」なので $2x - 7 < -3$ または $3 < 2x - 7$',
        '$2x < 4$ より $x < 2$、$10 < 2x$ より $5 < x$',
      ],
      answer: '$x < 2, \\ 5 < x$',
    },
    remediationIds: ['P1-3-2B-A', 'H1-ABS-001'],
    slots: [
      {
        code: '90(1)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 10 - x > x - 6 \\\\ 2x > 3(5 - x) \\end{cases}$ を解け。',
          answer: '$3 < x < 8$',
        },
        makeSimilar: (rng) => {
          const lo = randInt(rng, 1, 4);
          const hi = randInt(rng, lo + 2, lo + 6);
          // 2x < 2*hi => hi*2 - x > x; 5x > 5*lo => 2x > 3*(lo*5/3 - x) -> use 3x > 2(lo*5/2 - x)
          return {
            prompt: `連立不等式 $\\begin{cases} ${2 * hi} - x > x \\\\ 2x > 3(${lo} - x) + ${2 * lo} \\end{cases}$ を解け。`,
            answer: `$${lo} < x < ${hi}$`,
          };
        },
      },
      {
        code: '90(2)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 4(x - 2) \\ge 5(2x - 3) \\\\ \\dfrac{x}{2} + 3x > 3 \\end{cases}$ を解け。',
          answer: '$\\dfrac{6}{7} < x \\le \\dfrac{7}{6}$',
        },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 4);
          // 4(x-1) >= 5(2x-k) => 6x <= 5k-4; x/2 + 2x > 1 => 5x > 2 => x > 2/5
          return {
            prompt: `連立不等式 $\\begin{cases} 4(x - 1) \\ge 5(2x - ${k}) \\\\ \\dfrac{x}{2} + 2x > 1 \\end{cases}$ を解け。`,
            answer: `$\\dfrac{2}{5} < x \\le ${fmtFrac(5 * k - 4, 6)}$`,
          };
        },
      },
      {
        code: '90(3)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 2x + 5 \\ge 5x + 2 \\\\ 3(x + 3) \\ge 2(1 - x) \\end{cases}$ を解け。',
          answer: '$-\\dfrac{7}{5} \\le x \\le 1$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const hi = randInt(rng, 1, 3);
          // 2x + (3hi+2) >= 5x + 2 => x <= hi; 3(x+a) >= 2(1-x) => 5x >= 2 - 3a
          return {
            prompt: `連立不等式 $\\begin{cases} 2x + ${3 * hi + 2} \\ge 5x + 2 \\\\ 3(x + ${a}) \\ge 2(1 - x) \\end{cases}$ を解け。`,
            answer: `$${fmtFrac(2 - 3 * a, 5)} \\le x \\le ${hi}$`,
          };
        },
      },
      {
        code: '91(1)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 2x - 3 \\le 5x - 6 \\\\ 3x - 10 \\ge -x + 2 \\end{cases}$ を解け。',
          answer: '$x \\ge 3$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 1, 3);
          const b = a + randInt(rng, 2, 4);
          return {
            prompt: `連立不等式 $\\begin{cases} 2x - 1 \\le 5x - ${3 * a + 1} \\\\ 3x - ${4 * b - 2} \\ge -x + 2 \\end{cases}$ を解け。`,
            answer: `$x \\ge ${b}$`,
          };
        },
      },
      {
        code: '91(2)',
        original: {
          prompt: '連立不等式 $\\begin{cases} 3x + 1 \\le -2(x - 3) \\\\ 3x - 2(3x + 5) > 5 \\end{cases}$ を解け。',
          answer: '$x < -5$',
        },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const b = randInt(rng, 2, 5);
          // 3x + 1 <= -2(x - a) => 5x <= 2a-1; 3x - 2(3x + b) > b => -3x > 3b => x < -b
          return {
            prompt: `連立不等式 $\\begin{cases} 3x + 1 \\le -2(x - ${a}) \\\\ 3x - 2(3x + ${b}) > ${b} \\end{cases}$ を解け。`,
            answer: `$x < -${b}$`,
          };
        },
      },
      {
        code: '92',
        original: { prompt: '不等式 $2x + 1 \\le 4x - 9 < 6x + 5$ を解け。', answer: '$x \\ge 5$' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 6);
          // 2x + 1 <= 4x - (2k-1) => x >= k; 4x - (2k-1) < 6x + 5 => x > -k - 2
          const c = 2 * k - 1;
          return {
            prompt: `不等式 $2x + 1 \\le 4x - ${c} < 6x + 5$ を解け。`,
            answer: `$x \\ge ${k}$`,
          };
        },
      },
      {
        code: '93',
        original: {
          prompt: '$1$ 個 $150$ 円のりんごと $1$ 個 $80$ 円のみかんを合わせて $15$ 個購入し、$100$ 円の箱に入れて、代金が $1800$ 円以下になるようにしたい。りんごの個数をなるべく多くするには、りんごとみかんをそれぞれ何個購入すればよいか。',
          answer: 'りんごを $7$ 個、みかんを $8$ 個',
        },
        makeSimilar: (rng) => {
          const total = pick(rng, [12, 14, 16, 18]);
          const pA = pick(rng, [140, 160, 180]);
          const pB = pick(rng, [80, 90, 100]);
          const box = 100;
          const xMax = Math.floor(total / 2);
          const budget = box + pA * xMax + pB * (total - xMax) + randInt(rng, 10, pA - pB - 10);
          return {
            prompt: `$1$ 個 $${pA}$ 円のりんごと $1$ 個 $${pB}$ 円のみかんを合わせて $${total}$ 個購入し、$${box}$ 円の箱に入れて、代金が $${budget}$ 円以下になるようにしたい。りんごの個数をなるべく多くするには、りんごとみかんをそれぞれ何個購入すればよいか。`,
            answer: `りんごを $${xMax}$ 個、みかんを $${total - xMax}$ 個`,
          };
        },
      },
      {
        code: '94(1)',
        original: { prompt: '方程式 $|x - 3| = 5$ を解け。', answer: '$x = 8, \\ -2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 1, 6);
          const c = randInt(rng, 2, 7);
          return { prompt: `方程式 $|x - ${a}| = ${c}$ を解け。`, answer: `$x = ${a + c}, \\ ${a - c}$` };
        },
      },
      {
        code: '94(2)',
        original: { prompt: '方程式 $|x + 5| = 3$ を解け。', answer: '$x = -2, \\ -8$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 7);
          const c = randInt(rng, 1, 6);
          return { prompt: `方程式 $|x + ${a}| = ${c}$ を解け。`, answer: `$x = ${-a + c}, \\ ${-a - c}$` };
        },
      },
      {
        code: '94(3)',
        original: { prompt: '方程式 $|7 - 3x| = 4$ を解け。', answer: '$x = 1, \\ \\dfrac{11}{3}$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 4);
          const b = randInt(rng, 4, 9);
          const c = randInt(rng, 1, b - 1);
          return {
            prompt: `方程式 $|${b} - ${a}x| = ${c}$ を解け。`,
            answer: `$x = ${fmtFrac(b - c, a)}, \\ ${fmtFrac(b + c, a)}$`,
          };
        },
      },
      {
        code: '95(1)',
        original: { prompt: '不等式 $|3x| \\ge 9$ を解け。', answer: '$x \\le -3, \\ 3 \\le x$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 5);
          const k = randInt(rng, 2, 5);
          return { prompt: `不等式 $|${a}x| \\ge ${a * k}$ を解け。`, answer: `$x \\le -${k}, \\ ${k} \\le x$` };
        },
      },
      {
        code: '95(2)',
        original: { prompt: '不等式 $|x + 4| < 5$ を解け。', answer: '$-9 < x < 1$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 1, 6);
          const c = randInt(rng, 2, 7);
          return { prompt: `不等式 $|x + ${a}| < ${c}$ を解け。`, answer: `$${-a - c} < x < ${-a + c}$` };
        },
      },
      {
        code: '95(3)',
        original: { prompt: '不等式 $|2x - 7| > 3$ を解け。', answer: '$x < 2, \\ 5 < x$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3]);
          const b = randInt(rng, 3, 8);
          const c = randInt(rng, 1, 5);
          return {
            prompt: `不等式 $|${a}x - ${b}| > ${c}$ を解け。`,
            answer: `$x < ${fmtFrac(b - c, a)}, \\ ${fmtFrac(b + c, a)} < x$`,
          };
        },
      },
      {
        code: '95(4)',
        original: { prompt: '不等式 $|3x + 4| \\le 1$ を解け。', answer: '$-\\dfrac{5}{3} \\le x \\le -1$' },
        makeSimilar: (rng) => {
          const a = pick(rng, [2, 3, 4]);
          const b = randInt(rng, 3, 7);
          const c = randInt(rng, 1, 4);
          return {
            prompt: `不等式 $|${a}x + ${b}| \\le ${c}$ を解け。`,
            answer: `$${fmtFrac(-b - c, a)} \\le x \\le ${fmtFrac(-b + c, a)}$`,
          };
        },
      },
    ],
  },

  // ==================== 2章 1節 集合① (No.116〜123) ====================
  {
    unitId: 'P1-4-1A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】2章 集合と論証',
    sectionTitle: '1節 集合（要素・表し方・部分集合・共通部分と和集合）',
    rangeLabel: 'A問題 No.116〜123',
    explanation:
      '要素の所属は $\\in, \\notin$、包含関係は $\\subset$ で表します。空集合 $\\varnothing$ はすべての集合の部分集合です。共通部分 $A\\cap B$ は両方、和集合 $A\\cup B$ は少なくとも一方に属する要素全体です。',
    workedExample: {
      problem: '$A = \\{1, 3, 5, 7, 9\\}, \\ B = \\{3, 6, 9\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。',
      steps: [
        '共通部分 $A \\cap B$ は両方に含まれる要素なので $\\{3, 9\\}$',
        '和集合 $A \\cup B$ はどちらか一方にでも含まれる要素なので $\\{1, 3, 5, 6, 7, 9\\}$',
      ],
      answer: '$A \\cap B = \\{3, 9\\}, \\ A \\cup B = \\{1, 3, 5, 6, 7, 9\\}$',
    },
    remediationIds: ['P1-3-3-A', 'H1S-SET-001'],
    slots: [
      {
        code: '116(1)',
        original: {
          prompt: '$8$ の正の倍数全体の集合を $A$ とするとき、$12 \\ \\square \\ A, \\ 24 \\ \\square \\ A$ の $\\square$ に $\\in, \\notin$ のどちらか適切なものを入れよ。',
          answer: '$12 \\notin A, \\ 24 \\in A$',
        },
        makeSimilar: (rng) => {
          const m = pick(rng, [6, 7, 9]);
          const x1 = m * 2 + 2;
          const x2 = m * 3;
          return {
            prompt: `$${m}$ の正の倍数全体の集合を $A$ とするとき、$${x1} \\ \\square \\ A, \\ ${x2} \\ \\square \\ A$ の $\\square$ に $\\in, \\notin$ のどちらか適切なものを入れよ。`,
            answer: `$${x1} \\notin A, \\ ${x2} \\in A$`,
          };
        },
      },
      {
        code: '116(2)',
        original: {
          prompt: '素数全体の集合を $B$ とするとき、$2 \\ \\square \\ B, \\ 6 \\ \\square \\ B$ の $\\square$ に $\\in, \\notin$ のどちらか適切なものを入れよ。',
          answer: '$2 \\in B, \\ 6 \\notin B$',
        },
        makeSimilar: (rng) => {
          const p = pick(rng, [3, 5, 7, 11, 13]);
          const np = pick(rng, [1, 4, 9, 15, 21]);
          return {
            prompt: `素数全体の集合を $B$ とするとき、$${p} \\ \\square \\ B, \\ ${np} \\ \\square \\ B$ の $\\square$ に $\\in, \\notin$ のどちらか適切なものを入れよ。`,
            answer: `$${p} \\in B, \\ ${np} \\notin B$`,
          };
        },
      },
      {
        code: '117(1)',
        original: { prompt: '「$5$ 以下の自然数全体」の集合を、要素を書き並べる方法で表せ。', answer: '$\\{1, 2, 3, 4, 5\\}$' },
        makeSimilar: (rng) => {
          const n = randInt(rng, 4, 7);
          const list = Array.from({ length: n }, (_, i) => i + 1).join(', ');
          return { prompt: `「$${n}$ 以下の自然数全体」の集合を、要素を書き並べる方法で表せ。`, answer: `$\\{${list}\\}$` };
        },
      },
      {
        code: '117(2)',
        original: { prompt: '「$100$ 以下の $4$ の正の倍数全体」の集合を、要素を書き並べる方法で表せ。', answer: '$\\{4, 8, 12, \\cdots, 100\\}$' },
        makeSimilar: (rng) => {
          const m = pick(rng, [3, 5, 6, 7]);
          const max = Math.floor(100 / m) * m;
          return {
            prompt: `「$100$ 以下の $${m}$ の正の倍数全体」の集合を、要素を書き並べる方法で表せ。`,
            answer: `$\\{${m}, ${2 * m}, ${3 * m}, \\cdots, ${max}\\}$`,
          };
        },
      },
      {
        code: '117(3)',
        original: { prompt: '集合 $\\{x \\mid x^2 = 9\\}$ を、要素を書き並べる方法で表せ。', answer: '$\\{-3, 3\\}$' },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 4, 5, 6, 7]);
          return { prompt: `集合 $\\{x \\mid x^2 = ${k * k}\\}$ を、要素を書き並べる方法で表せ。`, answer: `$\\{-${k}, ${k}\\}$` };
        },
      },
      {
        code: '117(4)',
        original: { prompt: '集合 $\\{7x \\mid x \\text{ は整数}, \\ x \\ge 3\\}$ を、要素を書き並べる方法で表せ。', answer: '$\\{21, 28, 35, \\cdots\\}$' },
        makeSimilar: (rng) => {
          const m = pick(rng, [4, 5, 6, 8]);
          const s = randInt(rng, 2, 4);
          return {
            prompt: `集合 $\\{${m}x \\mid x \\text{ は整数}, \\ x \\ge ${s}\\}$ を、要素を書き並べる方法で表せ。`,
            answer: `$\\{${m * s}, ${m * (s + 1)}, ${m * (s + 2)}, \\cdots\\}$`,
          };
        },
      },
      {
        code: '118(1)',
        original: { prompt: '集合 $\\{3, 6, 9, 12, 15, 18\\}$ を、要素の条件を述べる方法で表せ。', answer: '$\\{3x \\mid x \\text{ は整数}, \\ 1 \\le x \\le 6\\}$' },
        makeSimilar: (rng) => {
          const m = pick(rng, [2, 4, 5, 6]);
          const n = randInt(rng, 4, 6);
          const list = Array.from({ length: n }, (_, i) => m * (i + 1)).join(', ');
          return {
            prompt: `集合 $\\{${list}\\}$ を、要素の条件を述べる方法で表せ。`,
            answer: `$\\{${m}x \\mid x \\text{ は整数}, \\ 1 \\le x \\le ${n}\\}$`,
          };
        },
      },
      {
        code: '118(2)',
        original: { prompt: '集合 $\\{1, 4, 9, 16, 25, 36, 49\\}$ を、要素の条件を述べる方法で表せ。', answer: '$\\{x^2 \\mid x \\text{ は整数}, \\ 1 \\le x \\le 7\\}$' },
        makeSimilar: (rng) => {
          const n = pick(rng, [5, 6, 8]);
          const list = Array.from({ length: n }, (_, i) => (i + 1) * (i + 1)).join(', ');
          return {
            prompt: `集合 $\\{${list}\\}$ を、要素の条件を述べる方法で表せ。`,
            answer: `$\\{x^2 \\mid x \\text{ は整数}, \\ 1 \\le x \\le ${n}\\}$`,
          };
        },
      },
      {
        code: '119',
        original: {
          prompt: '5つの集合 $A = \\{2, 3, 6\\}, \\ B = \\{1, 3, 5\\}, \\ C = \\{6\\}, \\ D = \\{x \\mid x \\text{ は } 30 \\text{ の正の約数}\\}, \\ E = \\{x \\mid x \\text{ は } 36 \\text{ の正の約数}\\}$ のうち、$F = \\{1, 2, 3, 5, 6, 10, 15, 30\\}$ の部分集合であるものはどれか。',
          answer: '$A, \\ B, \\ C, \\ D$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '4つの集合 $A = \\{2, 4, 6\\}, \\ B = \\{1, 3, 8\\}, \\ C = \\{x \\mid x \\text{ は } 12 \\text{ の正の約数}\\}, \\ D = \\{x \\mid x \\text{ は } 18 \\text{ の正の約数}\\}$ のうち、$F = \\{1, 2, 3, 4, 6, 8, 12, 24\\}$ の部分集合であるものはどれか。',
                answer: '$A, \\ B, \\ C$',
              },
              {
                prompt: '4つの集合 $A = \\{1, 5\\}, \\ B = \\{2, 4, 10\\}, \\ C = \\{3, 6\\}, \\ D = \\{x \\mid x \\text{ は } 10 \\text{ の正の約数}\\}$ のうち、$F = \\{1, 2, 4, 5, 10, 20\\}$ の部分集合であるものはどれか。',
                answer: '$A, \\ B, \\ D$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '120',
        original: {
          prompt: '次の集合のうち、集合 $\\{-2, -1\\}$ に等しいものはどれか。$A = \\{x \\mid x \\text{ は負の整数}, \\ x \\ge -3\\}, \\ B = \\{x \\mid x^2 + 3x + 2 = 0\\}, \\ C = \\{2x \\mid x = 0, -1\\}$',
          answer: '$B$',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '次の集合のうち、集合 $\\{1, 2\\}$ に等しいものはどれか。$A = \\{x \\mid x \\text{ は自然数}, \\ x \\le 3\\}, \\ B = \\{x \\mid x^2 - 3x + 2 = 0\\}, \\ C = \\{x \\mid x^2 = 4\\}$',
                answer: '$B$',
              },
              {
                prompt: '次の集合のうち、集合 $\\{-3, 1\\}$ に等しいものはどれか。$A = \\{x \\mid x^2 + 2x - 3 = 0\\}, \\ B = \\{x \\mid x^2 - 2x - 3 = 0\\}, \\ C = \\{x \\mid x \\text{ は整数}, \\ -3 \\le x \\le 1\\}$',
                answer: '$A$',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '121(1)',
        original: {
          prompt: '$A = \\{7, 8, 10, 12\\}, \\ B = \\{6, 7, 8, 9, 10\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。',
          answer: '$A \\cap B = \\{7, 8, 10\\}, \\quad A \\cup B = \\{6, 7, 8, 9, 10, 12\\}$',
        },
        makeSimilar: (rng) => {
          const s = randInt(rng, 1, 5);
          const A = [s + 1, s + 2, s + 4, s + 6];
          const B = [s, s + 1, s + 2, s + 3, s + 4];
          const inter = [s + 1, s + 2, s + 4];
          const uni = [s, s + 1, s + 2, s + 3, s + 4, s + 6];
          return {
            prompt: `$A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。`,
            answer: `$A \\cap B = \\{${inter.join(', ')}\\}, \\quad A \\cup B = \\{${uni.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '121(2)',
        original: {
          prompt: '$A = \\{4x \\mid x \\text{ は自然数}, \\ x \\le 6\\}, \\ B = \\{6x \\mid x \\text{ は自然数}, \\ x \\le 5\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。',
          answer: '$A \\cap B = \\{12, 24\\}, \\quad A \\cup B = \\{4, 6, 8, 12, 16, 18, 20, 24, 30\\}$',
        },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number, number, number]> = [
            [2, 6, 3, 4],
            [3, 6, 4, 4],
            [3, 5, 5, 3],
          ];
          const [m1, k1, m2, k2] = pick(rng, pairs);
          const A = Array.from({ length: k1 }, (_, i) => m1 * (i + 1));
          const B = Array.from({ length: k2 }, (_, i) => m2 * (i + 1));
          const inter = A.filter((v) => B.includes(v));
          const uni = Array.from(new Set([...A, ...B])).sort((x, y) => x - y);
          return {
            prompt: `$A = \\{${m1}x \\mid x \\text{ は自然数}, \\ x \\le ${k1}\\}, \\ B = \\{${m2}x \\mid x \\text{ は自然数}, \\ x \\le ${k2}\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。`,
            answer: `$A \\cap B = \\{${inter.join(', ')}\\}, \\quad A \\cup B = \\{${uni.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '121(3)',
        original: {
          prompt: '$A = \\{x \\mid x \\text{ は実数}, \\ -4 \\le x \\le -1\\}, \\ B = \\{x \\mid x \\text{ は実数}, \\ -3 < x < 2\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。',
          answer: '$A \\cap B = \\{x \\mid x \\text{ は実数}, \\ -3 < x \\le -1\\}, \\quad A \\cup B = \\{x \\mid x \\text{ は実数}, \\ -4 \\le x < 2\\}$',
        },
        makeSimilar: (rng) => {
          const a = -randInt(rng, 3, 6);
          const b = a + randInt(rng, 3, 5);
          const c = a + randInt(rng, 1, 2);
          const d = b + randInt(rng, 2, 4);
          return {
            prompt: `$A = \\{x \\mid x \\text{ は実数}, \\ ${a} \\le x \\le ${b}\\}, \\ B = \\{x \\mid x \\text{ は実数}, \\ ${c} < x < ${d}\\}$ について、$A \\cap B$ と $A \\cup B$ を求めよ。`,
            answer: `$A \\cap B = \\{x \\mid x \\text{ は実数}, \\ ${c} < x \\le ${b}\\}, \\quad A \\cup B = \\{x \\mid x \\text{ は実数}, \\ ${a} \\le x < ${d}\\}$`,
          };
        },
      },
      {
        code: '122',
        original: {
          prompt: '$A = \\{1, 2, 3, 6\\}, \\ B = \\{2, 3, 4, 6, 7\\}, \\ C = \\{2, 4, 5, 6\\}$ について、$A \\cap B \\cap C$ と $A \\cup B \\cup C$ を求めよ。',
          answer: '$A \\cap B \\cap C = \\{2, 6\\}, \\quad A \\cup B \\cup C = \\{1, 2, 3, 4, 5, 6, 7\\}$',
        },
        makeSimilar: (rng) => {
          const k = randInt(rng, 1, 3);
          const A = [k, k + 1, k + 3, k + 5];
          const B = [k + 1, k + 2, k + 3, k + 5, k + 6];
          const C = [k + 1, k + 4, k + 5];
          const inter = [k + 1, k + 5];
          const uni = [k, k + 1, k + 2, k + 3, k + 4, k + 5, k + 6];
          return {
            prompt: `$A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}, \\ C = \\{${C.join(', ')}\\}$ について、$A \\cap B \\cap C$ と $A \\cup B \\cup C$ を求めよ。`,
            answer: `$A \\cap B \\cap C = \\{${inter.join(', ')}\\}, \\quad A \\cup B \\cup C = \\{${uni.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '123',
        original: {
          prompt: '集合 $\\{1, 2, 3, 4\\}$ の部分集合をすべて挙げよ。',
          answer: '$\\varnothing, \\ \\{1\\}, \\ \\{2\\}, \\ \\{3\\}, \\ \\{4\\}, \\ \\{1,2\\}, \\ \\{1,3\\}, \\ \\{1,4\\}, \\ \\{2,3\\}, \\ \\{2,4\\}, \\ \\{3,4\\}, \\ \\{1,2,3\\}, \\ \\{1,2,4\\}, \\ \\{1,3,4\\}, \\ \\{2,3,4\\}, \\ \\{1,2,3,4\\}$（計 $16$ 個）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '集合 $\\{a, b, c\\}$ の部分集合をすべて挙げよ。',
                answer: '$\\varnothing, \\ \\{a\\}, \\ \\{b\\}, \\ \\{c\\}, \\ \\{a,b\\}, \\ \\{a,c\\}, \\ \\{b,c\\}, \\ \\{a,b,c\\}$（計 $8$ 個）',
              },
              {
                prompt: '集合 $\\{2, 4, 6\\}$ の部分集合をすべて挙げよ。',
                answer: '$\\varnothing, \\ \\{2\\}, \\ \\{4\\}, \\ \\{6\\}, \\ \\{2,4\\}, \\ \\{2,6\\}, \\ \\{4,6\\}, \\ \\{2,4,6\\}$（計 $8$ 個）',
              },
              {
                prompt: '集合 $\\{1, 3, 5\\}$ の部分集合をすべて挙げよ。',
                answer: '$\\varnothing, \\ \\{1\\}, \\ \\{3\\}, \\ \\{5\\}, \\ \\{1,3\\}, \\ \\{1,5\\}, \\ \\{3,5\\}, \\ \\{1,3,5\\}$（計 $8$ 個）',
              },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 2章 1節 集合② 補集合とド・モルガン (No.124〜126) ====================
  {
    unitId: 'P1-4-1B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】2章 集合と論証',
    sectionTitle: '1節 補集合とド・モルガンの法則',
    rangeLabel: 'A問題 No.124〜126',
    explanation:
      '全体集合 $U$ における $A$ の補集合 $\\overline{A}$ は $A$ の外側の要素全体です。ド・モルガンの法則 **$\\overline{A \\cup B} = \\overline{A} \\cap \\overline{B}$**、**$\\overline{A \\cap B} = \\overline{A} \\cup \\overline{B}$** をベン図とともに定着させましょう。',
    workedExample: {
      problem: '$U = \\{1,2,3,4,5,6,7,8,9\\}, \\ A = \\{1,3,5,7,9\\}, \\ B = \\{3,6,9\\}$ のとき、$\\overline{A \\cup B}$ を求めよ。',
      steps: [
        '$A \\cup B = \\{1, 3, 5, 6, 7, 9\\}$',
        '$U$ から $A \\cup B$ の要素を除くと $\\overline{A \\cup B} = \\{2, 4, 8\\}$',
      ],
      answer: '$\\{2, 4, 8\\}$',
    },
    remediationIds: ['P1-4-1A-A'],
    slots: [
      {
        code: '124(1)',
        original: {
          prompt: '$U = \\{x \\mid x \\text{ は } 10 \\text{ より小さい自然数}\\}, \\ A = \\{2, 3, 5, 7\\}, \\ B = \\{1, 3, 5, 7, 9\\}$ について、$\\overline{A}$ を求めよ。',
          answer: '$\\{1, 4, 6, 8, 9\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          const A = pick(rng, [
            [1, 2, 4, 8],
            [2, 4, 6, 8],
            [1, 3, 6, 9],
            [3, 5, 7, 8],
          ]);
          const comp = U.filter((x) => !A.includes(x));
          return {
            prompt: `$U = \\{1,2,3,4,5,6,7,8,9\\}, \\ A = \\{${A.join(', ')}\\}$ について、$\\overline{A}$ を求めよ。`,
            answer: `$\\{${comp.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '124(2)',
        original: {
          prompt: '$U = \\{x \\mid x \\text{ は } 10 \\text{ より小さい自然数}\\}, \\ A = \\{2, 3, 5, 7\\}$ について、$\\overline{(\\overline{A})}$ を求めよ。',
          answer: '$\\{2, 3, 5, 7\\}$',
        },
        makeSimilar: (rng) => {
          const A = pick(rng, [
            [1, 4, 7],
            [2, 5, 8],
            [3, 4, 6, 9],
          ]);
          return {
            prompt: `$U = \\{1,2,3,4,5,6,7,8,9\\}, \\ A = \\{${A.join(', ')}\\}$ について、$\\overline{(\\overline{A})}$ を求めよ。`,
            answer: `$\\{${A.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '124(3)',
        original: {
          prompt: '$U = \\{1,2,\\dots,9\\}, \\ A = \\{2, 3, 5, 7\\}, \\ B = \\{1, 3, 5, 7, 9\\}$ について、$\\overline{A} \\cap B$ を求めよ。',
          answer: '$\\{1, 9\\}$',
        },
        makeSimilar: (rng) => {
          const A = pick(rng, [
            [1, 2, 3, 4],
            [2, 4, 6, 8],
            [1, 3, 5, 7],
          ]);
          const B = [2, 3, 5, 8, 9];
          const res = B.filter((x) => !A.includes(x));
          return {
            prompt: `$U = \\{1,2,\\dots,9\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A} \\cap B$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '124(4)',
        original: {
          prompt: '$U = \\{1,2,\\dots,9\\}, \\ A = \\{2, 3, 5, 7\\}, \\ B = \\{1, 3, 5, 7, 9\\}$ について、$A \\cup \\overline{B}$ を求めよ。',
          answer: '$\\{2, 3, 4, 5, 6, 7, 8\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          const A = [1, 3, 4, 6];
          const B = pick(rng, [
            [2, 4, 6, 8],
            [3, 5, 7, 9],
            [1, 2, 5, 8],
          ]);
          const res = U.filter((x) => A.includes(x) || !B.includes(x));
          return {
            prompt: `$U = \\{1,2,\\dots,9\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$A \\cup \\overline{B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '124(5)',
        original: {
          prompt: '$U = \\{1,2,\\dots,9\\}, \\ A = \\{2, 3, 5, 7\\}, \\ B = \\{1, 3, 5, 7, 9\\}$ について、$\\overline{A} \\cap \\overline{B}$ を求めよ。',
          answer: '$\\{4, 6, 8\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          const A = pick(rng, [
            [1, 2, 5],
            [2, 4, 7],
            [1, 3, 6],
          ]);
          const B = [3, 5, 8];
          const res = U.filter((x) => !A.includes(x) && !B.includes(x));
          return {
            prompt: `$U = \\{1,2,\\dots,9\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A} \\cap \\overline{B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '124(6)',
        original: {
          prompt: '$U = \\{1,2,\\dots,9\\}, \\ A = \\{2, 3, 5, 7\\}, \\ B = \\{1, 3, 5, 7, 9\\}$ について、$\\overline{A \\cup B}$ を求めよ。',
          answer: '$\\{4, 6, 8\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          const A = pick(rng, [
            [1, 3, 4],
            [2, 5, 6],
            [1, 4, 7],
          ]);
          const B = [2, 6, 9];
          const res = U.filter((x) => !A.includes(x) && !B.includes(x));
          return {
            prompt: `$U = \\{1,2,\\dots,9\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A \\cup B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '125',
        original: {
          prompt: '$A \\subset B$ ならば $A \\cap \\overline{B} = \\varnothing$ であることを、ベン図と要素の条件で確かめよ。',
          answer: '【解説】$A \\subset B$ より $A$ の要素はすべて $B$ に属するため、$B$ の外側 $\\overline{B}$ と共通な要素はなく $A \\cap \\overline{B} = \\varnothing$ となる。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '$A \\subset B$ ならば $\\overline{B} \\subset \\overline{A}$ であることを、ベン図と要素の条件で確かめよ。',
                answer: '【解説】$A$ が $B$ の内側にあるため、$B$ の外側 $\\overline{B}$ は必ず $A$ の外側 $\\overline{A}$ に含まれる（$\\overline{B} \\subset \\overline{A}$）。',
              },
              {
                prompt: '$A \\subset B$ ならば $A \\cup B = B$ かつ $A \\cap B = A$ であることを確かめよ。',
                answer: '【解説】$A$ の要素がすべて $B$ に含まれるため、和集合は大きい方の $B$、共通部分は小さい方の $A$ に一致する。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '126(1)',
        original: {
          prompt: '$U = \\{x \\mid x \\text{ は } 8 \\text{ より小さい自然数}\\}, \\ A = \\{2, 4, 6\\}, \\ B = \\{3, 6\\}$ について、$\\overline{A \\cup B}$ を求めよ。',
          answer: '$\\{1, 5, 7\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7];
          const A = pick(rng, [
            [1, 3, 5],
            [2, 3, 6],
            [1, 2, 4],
          ]);
          const B = [4, 6];
          const res = U.filter((x) => !A.includes(x) && !B.includes(x));
          return {
            prompt: `$U = \\{1,2,3,4,5,6,7\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A \\cup B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '126(2)',
        original: {
          prompt: '$U = \\{1,2,\\dots,7\\}, \\ A = \\{2, 4, 6\\}, \\ B = \\{3, 6\\}$ について、$\\overline{A} \\cap \\overline{B}$ を求めよ。',
          answer: '$\\{1, 5, 7\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7];
          const A = pick(rng, [
            [2, 5, 7],
            [1, 4, 7],
            [3, 5, 6],
          ]);
          const B = [1, 2];
          const res = U.filter((x) => !A.includes(x) && !B.includes(x));
          return {
            prompt: `$U = \\{1,2,\\dots,7\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A} \\cap \\overline{B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '126(3)',
        original: {
          prompt: '$U = \\{1,2,\\dots,7\\}, \\ A = \\{2, 4, 6\\}, \\ B = \\{3, 6\\}$ について、$\\overline{A \\cap B}$ を求めよ。',
          answer: '$\\{1, 2, 3, 4, 5, 7\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7];
          const A = pick(rng, [
            [1, 2, 4, 6],
            [2, 3, 5, 7],
            [1, 3, 4, 7],
          ]);
          const B = [2, 4, 5];
          const res = U.filter((x) => !(A.includes(x) && B.includes(x)));
          return {
            prompt: `$U = \\{1,2,\\dots,7\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A \\cap B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
      {
        code: '126(4)',
        original: {
          prompt: '$U = \\{1,2,\\dots,7\\}, \\ A = \\{2, 4, 6\\}, \\ B = \\{3, 6\\}$ について、$\\overline{A} \\cup \\overline{B}$ を求めよ。',
          answer: '$\\{1, 2, 3, 4, 5, 7\\}$',
        },
        makeSimilar: (rng) => {
          const U = [1, 2, 3, 4, 5, 6, 7];
          const A = pick(rng, [
            [1, 3, 5, 7],
            [2, 4, 5, 6],
            [1, 2, 3, 6],
          ]);
          const B = [3, 5, 6];
          const res = U.filter((x) => !A.includes(x) || !B.includes(x));
          return {
            prompt: `$U = \\{1,2,\\dots,7\\}, \\ A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A} \\cup \\overline{B}$ を求めよ。`,
            answer: `$\\{${res.join(', ')}\\}$`,
          };
        },
      },
    ],
  },

  // ==================== 2章 2節 1 命題と条件① (No.134〜137) ====================
  {
    unitId: 'P1-4-2A',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】2章 集合と論証',
    sectionTitle: '2節 命題と条件（真偽の判定・集合と反例）',
    rangeLabel: 'A問題 No.134〜137',
    explanation:
      '命題 $p \\implies q$ が真であることは、条件を満たす集合について **$P \\subset Q$** であることと同じです。偽であることを示すには、仮定 $p$ を満たすが結論 $q$ を満たさない**反例**を1つ挙げます。',
    workedExample: {
      problem: '$x$ は実数とする。命題「$x(x + 1) = 5 \\cdot 6 \\implies x = 5$」の真偽を答え、偽なら反例を挙げよ。',
      steps: [
        '$x^2 + x - 30 = 0$ を解くと $(x - 5)(x + 6) = 0$ より $x = 5, \\ -6$',
        '$x = -6$ は仮定を満たすが結論 $x = 5$ を満たさない。',
      ],
      answer: '偽（反例：$x = -6$）',
    },
    remediationIds: ['P1-4-1A-A', 'H1-LOGIC-001'],
    slots: [
      {
        code: '134(1)',
        original: { prompt: '命題「$1 + 2 + 3 + 4 + 5 + 4 + 3 + 2 + 1 = 5^2$」の真偽を答えよ。', answer: '真' },
        makeSimilar: (rng) => {
          const n = pick(rng, [3, 4, 6]);
          const sum = n * n;
          const isTrue = pick(rng, [true, false]);
          const rhs = isTrue ? `${n}^2` : `${n}^2 + 1`;
          return {
            prompt: `命題「$1 + 3 + \\cdots + ${2 * n - 1} = ${rhs}$（奇数の和 $= ${sum}$）」の真偽を答えよ。`,
            answer: isTrue ? '真' : '偽',
          };
        },
      },
      {
        code: '134(2)',
        original: { prompt: '命題「$9$ は $6$ の倍数である」の真偽を答えよ。', answer: '偽' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number, string]> = [
            [12, 4, '真'],
            [15, 6, '偽'],
            [18, 9, '真'],
            [14, 4, '偽'],
          ];
          const [a, b, ans] = pick(rng, pairs);
          return { prompt: `命題「$${a}$ は $${b}$ の倍数である」の真偽を答えよ。`, answer: ans };
        },
      },
      {
        code: '134(3)',
        original: { prompt: '命題「円において、弦の長さは中心角の大きさに比例する」の真偽を答えよ。', answer: '偽' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '命題「円において、弧の長さは中心角の大きさに比例する」の真偽を答えよ。', answer: '真' },
              { prompt: '命題「すべての素数は奇数である」の真偽を答えよ。', answer: '偽' },
              { prompt: '命題「正方形はすべてひし形である」の真偽を答えよ。', answer: '真' },
            ],
            rng,
            v
          ),
      },
      {
        code: '135(1)',
        original: { prompt: '$x$ は実数とする。条件「$x^2 + 3x - 4 = 0$」が真となるような $x$ の値を求めよ。', answer: '$x = -4, \\ 1$' },
        makeSimilar: (rng) => {
          const p = randInt(rng, 1, 4);
          const q = -randInt(rng, 2, 5);
          return {
            prompt: `$x$ は実数とする。条件「$${fmtQuad(1, -(p + q), p * q)} = 0$」が真となるような $x$ の値を求めよ。`,
            answer: `$x = ${q}, \\ ${p}$`,
          };
        },
      },
      {
        code: '135(2)',
        original: { prompt: '$x$ は実数とする。条件「$4x + 3 > 0$」が真となるような $x$ の値の範囲を求めよ。', answer: '$x > -\\dfrac{3}{4}$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 2, 6);
          const b = randNonZero(rng, -7, 7);
          return {
            prompt: `$x$ は実数とする。条件「$${fmtLin(a, b)} > 0$」が真となるような $x$ の値の範囲を求めよ。`,
            answer: `$x > ${fmtFrac(-b, a)}$`,
          };
        },
      },
      {
        code: '136(1)',
        original: { prompt: '$x$ は実数とする。$p : x < 3, \\ q : x < -2$ について、命題「$p \\implies q$」の真偽を答えよ。', answer: '偽' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 1, 5);
          const b = -randInt(rng, 1, 4);
          return {
            prompt: `$x$ は実数とする。$p : x < ${a}, \\ q : x < ${b}$ について、命題「$p \\implies q$」の真偽を答えよ。`,
            answer: '偽',
          };
        },
      },
      {
        code: '136(2)',
        original: { prompt: '$x$ は実数とする。$p : -2 \\le x < 1, \\ q : -5 \\le x < 2$ について、命題「$p \\implies q$」の真偽を答えよ。', answer: '真' },
        makeSimilar: (rng) => {
          const a = -randInt(rng, 1, 3);
          const b = randInt(rng, 1, 3);
          return {
            prompt: `$x$ は実数とする。$p : ${a} \\le x < ${b}, \\ q : ${a - 2} \\le x < ${b + 2}$ について、命題「$p \\implies q$」の真偽を答えよ。`,
            answer: '真',
          };
        },
      },
      {
        code: '136(3)',
        original: { prompt: '$n$ は自然数とする。$p : n \\text{ は } 24 \\text{ の約数}, \\ q : n \\text{ は } 36 \\text{ の約数}$ について、命題「$p \\implies q$」の真偽を答えよ。', answer: '偽' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number, string]> = [
            [12, 24, '真'],
            [16, 24, '偽'],
            [15, 30, '真'],
            [18, 24, '偽'],
          ];
          const [a, b, ans] = pick(rng, pairs);
          return {
            prompt: `$n$ は自然数とする。$p : n \\text{ は } ${a} \\text{ の約数}, \\ q : n \\text{ は } ${b} \\text{ の約数}$ について、命題「$p \\implies q$」の真偽を答えよ。`,
            answer: ans,
          };
        },
      },
      {
        code: '136(4)',
        original: { prompt: '$n$ は自然数とする。$p : n \\text{ は } 18 \\text{ の倍数}, \\ q : n \\text{ は } 6 \\text{ の倍数}$ について、命題「$p \\implies q$」の真偽を答えよ。', answer: '真' },
        makeSimilar: (rng) => {
          const pairs: Array<[number, number, string]> = [
            [12, 4, '真'],
            [6, 12, '偽'],
            [20, 5, '真'],
            [9, 3, '真'],
          ];
          const [a, b, ans] = pick(rng, pairs);
          return {
            prompt: `$n$ は自然数とする。$p : n \\text{ は } ${a} \\text{ の倍数}, \\ q : n \\text{ は } ${b} \\text{ の倍数}$ について、命題「$p \\implies q$」の真偽を答えよ。`,
            answer: ans,
          };
        },
      },
      {
        code: '137(1)',
        original: { prompt: '$x$ は実数とする。命題「$8x = -40 \\implies x = -5$」の真偽を答え、偽なら反例を挙げよ。', answer: '真' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 3, 7);
          const k = randNonZero(rng, -6, 6);
          return {
            prompt: `$x$ は実数とする。命題「$${a}x = ${a * k} \\implies x = ${k}$」の真偽を答え、偽なら反例を挙げよ。`,
            answer: '真',
          };
        },
      },
      {
        code: '137(2)',
        original: { prompt: '$x$ は実数とする。命題「$x(x + 1) = 5 \\cdot 6 \\implies x = 5$」の真偽を答え、偽なら反例を挙げよ。', answer: '偽（反例：$x = -6$）' },
        makeSimilar: (rng) => {
          const k = randInt(rng, 2, 6);
          return {
            prompt: `$x$ は実数とする。命題「$x(x + 1) = ${k} \\cdot ${k + 1} \\implies x = ${k}$」の真偽を答え、偽なら反例を挙げよ。`,
            answer: `偽（反例：$x = -${k + 1}$）`,
          };
        },
      },
      {
        code: '137(3)',
        original: { prompt: '$x$ は実数とする。命題「$x^2 + 6x + 7 = 0 \\implies x < -2$」の真偽を答え、偽なら反例を挙げよ。', answer: '偽（反例：$x = -3 + \\sqrt{2}$）' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$x$ は実数とする。命題「$x^2 + 4x + 1 = 0 \\implies x < -1$」の真偽を答え、偽なら反例を挙げよ。', answer: '偽（反例：$x = -2 + \\sqrt{3}$）' },
              { prompt: '$x$ は実数とする。命題「$x^2 - 4x + 2 = 0 \\implies x > 1$」の真偽を答え、偽なら反例を挙げよ。', answer: '偽（反例：$x = 2 - \\sqrt{2}$）' },
              { prompt: '$x$ は実数とする。命題「$x^2 - 6x + 7 = 0 \\implies x > 2$」の真偽を答え、偽なら反例を挙げよ。', answer: '偽（反例：$x = 3 - \\sqrt{2}$）' },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 2章 2節 1 必要条件・十分条件・否定 (No.138〜140) ====================
  {
    unitId: 'P1-4-2B',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】2章 集合と論証',
    sectionTitle: '2節 必要条件・十分条件と条件の否定',
    rangeLabel: 'A問題 No.138〜140',
    explanation:
      '$p \\implies q$ が真なら $p$ は $q$ の**十分条件**、$q \\implies p$ が真なら**必要条件**です。条件の否定では「$=$ ⇔ $\\neq$」「$<$ ⇔ $\\ge$」「かつ ⇔ または」「少なくとも一方 ⇔ どちらも〜ない」に変わります。',
    workedExample: {
      problem: '条件「$x \\ge -1$ かつ $y < 3$」の否定を述べよ。',
      steps: [
        'ド・モルガンの法則より、「$p$ かつ $q$」の否定は「$\\overline{p}$ または $\\overline{q}$」です。',
        '$x \\ge -1$ の否定は $x < -1$、$y < 3$ の否定は $y \\ge 3$',
      ],
      answer: '$x < -1$ または $y \\ge 3$',
    },
    remediationIds: ['P1-4-2A-A', 'H1-LOGIC-001'],
    slots: [
      {
        code: '138(1)',
        original: {
          prompt: '$x$ は実数とする。$x = \\pm\\sqrt{5}$ は $x^2 = 5$ であるための何条件か。',
          answer: '必要十分条件である',
        },
        makeSimilar: (rng) => {
          const n = pick(rng, [2, 3, 7, 11]);
          return {
            prompt: `$x$ は実数とする。$x = \\pm\\sqrt{${n}}$ は $x^2 = ${n}$ であるための何条件か。`,
            answer: '必要十分条件である',
          };
        },
      },
      {
        code: '138(2)',
        original: {
          prompt: '$n$ は自然数とする。$n = 16$ は $n$ が $4$ の倍数であるための何条件か。',
          answer: '十分条件であるが、必要条件ではない',
        },
        makeSimilar: (rng) => {
          const d = pick(rng, [3, 5, 6]);
          return {
            prompt: `$n$ は自然数とする。$n = ${d * 4}$ は $n$ が $${d}$ の倍数であるための何条件か。`,
            answer: '十分条件であるが、必要条件ではない',
          };
        },
      },
      {
        code: '138(3)',
        original: {
          prompt: '$\\triangle\\mathrm{ABC}$ について、内角の1つが $60^\\circ$ であることは正三角形であるための何条件か。',
          answer: '必要条件であるが、十分条件ではない',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '四角形が長方形であることは、正方形であるための何条件か。', answer: '必要条件であるが、十分条件ではない' },
              { prompt: '$\\triangle\\mathrm{ABC}$ が二等辺三角形であることは、正三角形であるための何条件か。', answer: '必要条件であるが、十分条件ではない' },
              { prompt: '$x > 0$ であることは $x > 2$ であるための何条件か。', answer: '必要条件であるが、十分条件ではない' },
            ],
            rng,
            v
          ),
      },
      {
        code: '138(4)',
        original: {
          prompt: '$m, n$ は自然数とする。$m + n = 7$ は $mn = 6$ であるための何条件か。',
          answer: '必要条件でも十分条件でもない',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$m, n$ は自然数とする。$m + n = 8$ は $mn = 12$ であるための何条件か。', answer: '必要条件でも十分条件でもない' },
              { prompt: '$x, y$ は実数とする。$x + y = 5$ は $xy = 6$ であるための何条件か。', answer: '必要条件でも十分条件でもない' },
              { prompt: '$x$ は実数とする。$x > 1$ は $x^2 > 4$ であるための何条件か。', answer: '必要条件でも十分条件でもない' },
            ],
            rng,
            v
          ),
      },
      {
        code: '139(1)',
        original: { prompt: '$x$ は実数とする。条件「$x = 0$」の否定を述べよ。', answer: '$x \\neq 0$' },
        makeSimilar: (rng) => {
          const k = randNonZero(rng, -5, 5);
          return { prompt: `$x$ は実数とする。条件「$x = ${k}$」の否定を述べよ。`, answer: `$x \\neq ${k}$` };
        },
      },
      {
        code: '139(2)',
        original: { prompt: '$x$ は実数とする。条件「$x < 4$」の否定を述べよ。', answer: '$x \\ge 4$' },
        makeSimilar: (rng) => {
          const k = randNonZero(rng, -6, 8);
          return { prompt: `$x$ は実数とする。条件「$x < ${k}$」の否定を述べよ。`, answer: `$x \\ge ${k}$` };
        },
      },
      {
        code: '139(3)',
        original: { prompt: '$x$ は実数とする。条件「$x$ は有理数である」の否定を述べよ。', answer: '$x$ は無理数である。' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$x$ は実数とする。条件「$x$ は無理数である」の否定を述べよ。', answer: '$x$ は有理数である。' },
              { prompt: '$n$ は整数とする。条件「$n$ は偶数である」の否定を述べよ。', answer: '$n$ は奇数である。' },
              { prompt: '$n$ は整数とする。条件「$n$ は $3$ の倍数である」の否定を述べよ。', answer: '$n$ は $3$ の倍数でない。' },
            ],
            rng,
            v
          ),
      },
      {
        code: '140(1)',
        original: { prompt: '$x, y$ は実数とする。条件「$x \\ge -1$ かつ $y < 3$」の否定を述べよ。', answer: '$x < -1$ または $y \\ge 3$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, -5, 3);
          const b = randInt(rng, 1, 7);
          return {
            prompt: `$x, y$ は実数とする。条件「$x \\ge ${a}$ かつ $y < ${b}$」の否定を述べよ。`,
            answer: `$x < ${a}$ または $y \\ge ${b}$`,
          };
        },
      },
      {
        code: '140(2)',
        original: { prompt: '$x, y$ は実数とする。条件「$x < 5$ または $y \\ge -2$」の否定を述べよ。', answer: '$x \\ge 5$ かつ $y < -2$' },
        makeSimilar: (rng) => {
          const a = randInt(rng, 1, 7);
          const b = -randInt(rng, 1, 5);
          return {
            prompt: `$x, y$ は実数とする。条件「$x < ${a}$ または $y \\ge ${b}$」の否定を述べよ。`,
            answer: `$x \\ge ${a}$ かつ $y < ${b}$`,
          };
        },
      },
      {
        code: '140(3)',
        original: { prompt: '$m, n$ は自然数とする。条件「$m, n$ の少なくとも一方は偶数である」の否定を述べよ。', answer: '$m, n$ はともに奇数である' },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              { prompt: '$m, n$ は自然数とする。条件「$m, n$ の少なくとも一方は奇数である」の否定を述べよ。', answer: '$m, n$ はともに偶数である' },
              { prompt: '$x, y$ は実数とする。条件「$x, y$ はともに $0$ である」の否定を述べよ。', answer: '$x, y$ の少なくとも一方は $0$ でない' },
              { prompt: '$a, b$ は実数とする。条件「$a, b$ の少なくとも一方は正である」の否定を述べよ。', answer: '$a, b$ はともに $0$ 以下である' },
            ],
            rng,
            v
          ),
      },
    ],
  },

  // ==================== 2章 2節 2 論証 (No.147〜150) ====================
  {
    unitId: 'P1-4-2C',
    subject: '数学Ⅰ',
    stage: '高校 数学Ⅰ',
    category: '【PRIME】2章 集合と論証',
    sectionTitle: '2節 論証（逆・裏・対偶・対偶証明・背理法）',
    rangeLabel: 'A問題 No.147〜150',
    explanation:
      '命題 $p \\implies q$ に対し、逆は $q \\implies p$、裏は $\\overline{p} \\implies \\overline{q}$、対偶は $\\overline{q} \\implies \\overline{p}$ です。**元の命題と対偶の真偽は必ず一致**します。背理法は「成り立たないと仮定して矛盾を導く」証明法です。',
    workedExample: {
      problem: '$n$ は整数とする。「$n^3$ が奇数ならば $n$ は奇数である」を対偶を用いて証明せよ。',
      steps: [
        '対偶は「$n$ が偶数ならば $n^3$ は偶数である」。',
        '$n$ を偶数とすると $n = 2k$（$k$ は整数）とおけ、$n^3 = 8k^3 = 2(4k^3)$ は偶数となる。',
        '対偶が真なので、元の命題も真である。',
      ],
      answer: '対偶「$n$ が偶数 $\\implies n^3$ は偶数」が真より成立',
    },
    remediationIds: ['P1-4-2B-A', 'H1S-PROP-001'],
    slots: [
      {
        code: '147(1)',
        original: {
          prompt: '$x$ は実数とする。命題「$x = -3 \\implies x^2 = 9$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
          answer: '逆：$x^2 = 9 \\implies x = -3$（偽）／ 裏：$x \\neq -3 \\implies x^2 \\neq 9$（偽）／ 対偶：$x^2 \\neq 9 \\implies x \\neq -3$（真）',
        },
        makeSimilar: (rng) => {
          const k = pick(rng, [2, 4, 5, -4]);
          return {
            prompt: `$x$ は実数とする。命題「$x = ${k} \\implies x^2 = ${k * k}$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。`,
            answer: `逆：$x^2 = ${k * k} \\implies x = ${k}$（偽）／ 裏：$x \\neq ${k} \\implies x^2 \\neq ${k * k}$（偽）／ 対偶：$x^2 \\neq ${k * k} \\implies x \\neq ${k}$（真）`,
          };
        },
      },
      {
        code: '147(2)',
        original: {
          prompt: '$n$ は自然数とする。命題「$n$ は奇数 $\\implies n + 1$ は偶数」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
          answer: '逆：$n + 1$ は偶数 $\\implies n$ は奇数（真）／ 裏：$n$ は偶数 $\\implies n + 1$ は奇数（真）／ 対偶：$n + 1$ は奇数 $\\implies n$ は偶数（真）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '$n$ は自然数とする。命題「$n$ は偶数 $\\implies n + 2$ は偶数」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
                answer: '逆：$n + 2$ は偶数 $\\implies n$ は偶数（真）／ 裏：$n$ は奇数 $\\implies n + 2$ は奇数（真）／ 対偶：$n + 2$ は奇数 $\\implies n$ は奇数（真）',
              },
              {
                prompt: '$n$ は自然数とする。命題「$n$ は偶数 $\\implies n + 1$ は奇数」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
                answer: '逆：$n + 1$ は奇数 $\\implies n$ は偶数（真）／ 裏：$n$ は奇数 $\\implies n + 1$ は偶数（真）／ 対偶：$n + 1$ は偶数 $\\implies n$ は奇数（真）',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '147(3)',
        original: {
          prompt: '$x$ は実数とする。命題「$x = 1 \\implies x^2 - 3x + 2 = 0$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
          answer: '逆：$x^2 - 3x + 2 = 0 \\implies x = 1$（偽）／ 裏：$x \\neq 1 \\implies x^2 - 3x + 2 \\neq 0$（偽）／ 対偶：$x^2 - 3x + 2 \\neq 0 \\implies x \\neq 1$（真）',
        },
        makeSimilar: (rng) => {
          const p = randInt(rng, 2, 4);
          const q = p + randInt(rng, 1, 3);
          const eq = fmtQuad(1, -(p + q), p * q);
          return {
            prompt: `$x$ は実数とする。命題「$x = ${p} \\implies ${eq} = 0$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。`,
            answer: `逆：$${eq} = 0 \\implies x = ${p}$（偽）／ 裏：$x \\neq ${p} \\implies ${eq} \\neq 0$（偽）／ 対偶：$${eq} \\neq 0 \\implies x \\neq ${p}$（真）`,
          };
        },
      },
      {
        code: '147(4)',
        original: {
          prompt: '$x, y$ は実数とする。命題「$xy < 0 \\implies x > 0$ かつ $y < 0$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
          answer: '逆：$x > 0$ かつ $y < 0 \\implies xy < 0$（真）／ 裏：$xy \\ge 0 \\implies x \\le 0$ または $y \\ge 0$（真）／ 対偶：$x \\le 0$ または $y \\ge 0 \\implies xy \\ge 0$（偽）',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '$x, y$ は実数とする。命題「$xy > 0 \\implies x > 0$ かつ $y > 0$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
                answer: '逆：$x > 0$ かつ $y > 0 \\implies xy > 0$（真）／ 裏：$xy \\le 0 \\implies x \\le 0$ または $y \\le 0$（真）／ 対偶：$x \\le 0$ または $y \\le 0 \\implies xy \\le 0$（偽）',
              },
              {
                prompt: '$x, y$ は実数とする。命題「$x + y > 0 \\implies x > 0$ かつ $y > 0$」の逆・裏・対偶をつくり、それぞれの真偽を答えよ。',
                answer: '逆：$x > 0$ かつ $y > 0 \\implies x + y > 0$（真）／ 裏：$x + y \\le 0 \\implies x \\le 0$ または $y \\le 0$（真）／ 対偶：$x \\le 0$ または $y \\le 0 \\implies x + y \\le 0$（偽）',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '148',
        original: {
          prompt: '$n$ は整数とする。$n^3$ が奇数ならば、$n$ は奇数であることを、対偶を利用して証明せよ。',
          answer: '【証明】対偶「$n$ が偶数ならば $n^3$ は偶数」を示す。$n = 2k$（$k$ は整数）とおくと $n^3 = 8k^3 = 2(4k^3)$。$4k^3$ は整数なので $n^3$ は偶数。対偶が真ゆえ元の命題も真。',
        },
        makeSimilar: (rng, v) =>
          pickPool(
            [
              {
                prompt: '$n$ は整数とする。$n^2$ が偶数ならば、$n$ は偶数であることを、対偶を利用して証明せよ。',
                answer: '【証明】対偶「$n$ が奇数ならば $n^2$ は奇数」を示す。$n = 2k + 1$（$k$ は整数）とおくと $n^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$ で奇数。対偶が真ゆえ元の命題も真。',
              },
              {
                prompt: '$n$ は整数とする。$n^3$ が偶数ならば、$n$ は偶数であることを、対偶を利用して証明せよ。',
                answer: '【証明】対偶「$n$ が奇数ならば $n^3$ は奇数」を示す。$n = 2k + 1$ とおくと $n^3 = 2(4k^3 + 6k^2 + 3k) + 1$ で奇数。対偶が真ゆえ元の命題も真。',
              },
              {
                prompt: '$x, y$ は実数とする。$x + y > 4$ ならば $x > 2$ または $y > 2$ であることを対偶を用いて証明せよ。',
                answer: '【証明】対偶「$x \\le 2$ かつ $y \\le 2 \\implies x + y \\le 4$」を示す。両辺を加えて $x + y \\le 2 + 2 = 4$ となり真。ゆえに元の命題も真。',
              },
            ],
            rng,
            v
          ),
      },
      {
        code: '149',
        original: {
          prompt: '$6$ 個の球を青、黄、赤、白、緑の $5$ つの箱のどれかに入れる。このとき、球が $2$ 個以上入っている箱があることを背理法で証明せよ。',
          answer: '【証明】どの箱にも球が $1$ 個以下しか入っていないと仮定すると、$5$ つの箱に入る球の合計は最大でも $5$ 個となり、球が $6$ 個あることに矛盾。よって $2$ 個以上入っている箱がある。',
        },
        makeSimilar: (rng) => {
          const boxes = randInt(rng, 4, 8);
          return {
            prompt: `$${boxes + 1}$ 個の球を異なる $${boxes}$ 個の箱のどれかに入れる。このとき、球が $2$ 個以上入っている箱があることを背理法で証明せよ。`,
            answer: `【証明】どの箱にも球が $1$ 個以下しか入っていないと仮定すると、$${boxes}$ 個の箱に入る球の総数は最大でも $${boxes}$ 個となり、$${boxes + 1}$ 個あることに矛盾。よって $2$ 個以上入っている箱がある。`,
          };
        },
      },
      {
        code: '150',
        original: {
          prompt: '$\\dfrac{\\sqrt{2} - 1}{3}$ が無理数であることを証明せよ。ただし、$\\sqrt{2}$ が無理数であることを用いてよい。',
          answer: '【証明】$\\dfrac{\\sqrt{2} - 1}{3} = r$（$r$ は有理数）と仮定すると $\\sqrt{2} = 3r + 1$。右辺は有理数なので $\\sqrt{2}$ が有理数となり矛盾。よって無理数である。',
        },
        makeSimilar: (rng) => {
          const r = pick(rng, [2, 3, 5]);
          const a = randInt(rng, 2, 5);
          const b = randNonZero(rng, -4, 4);
          return {
            prompt: `$\\dfrac{\\sqrt{${r}} ${fmtSigned(b)}}{${a}}$ が無理数であることを証明せよ。ただし、$\\sqrt{${r}}$ が無理数であることを用いてよい。`,
            answer: `【証明】$\\dfrac{\\sqrt{${r}} ${fmtSigned(b)}}{${a}} = k$（$k$ は有理数）と仮定すると $\\sqrt{${r}} = ${a}k ${fmtSigned(-b)}$。右辺は有理数となり $\\sqrt{${r}}$ が無理数であることに矛盾。よって無理数である。`,
          };
        },
      },
    ],
  },
];
