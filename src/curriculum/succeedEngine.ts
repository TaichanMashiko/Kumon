import type { GeneratedProblem } from './mathEngine';
import { gcd, lcm } from './mathEngine';

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randNonZero(rng: () => number, min: number, max: number): number {
  let v = 0;
  for (let i = 0; i < 20 && v === 0; i += 1) v = randInt(rng, min, max);
  return v || 1;
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function fmtFrac(num: number, den: number): string {
  if (den === 0 || num === 0) return '0';
  const sign = num * den < 0 ? '-' : '';
  const n = Math.abs(num);
  const d = Math.abs(den);
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  return rd === 1 ? `${sign}${rn}` : `${sign}\\frac{${rn}}{${rd}}`;
}

function fmtSigned(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function fmtTerm(coef: number, variable: string, isFirst = false): string {
  if (coef === 0) return '';
  const abs = Math.abs(coef);
  const sign = coef < 0 ? (isFirst ? '-' : '- ') : isFirst ? '' : '+ ';
  if (!variable) return `${sign}${abs}`;
  const numPart = abs === 1 ? '' : `${abs}`;
  return `${sign}${numPart}${variable}`;
}

function fmtTerms(terms: Array<[number, string]>): string {
  const parts: string[] = [];
  for (const [coef, v] of terms) {
    if (coef === 0) continue;
    parts.push(fmtTerm(coef, v, parts.length === 0));
  }
  return parts.join(' ') || '0';
}

function fmtLinear(a: number, b: number, v = 'x'): string {
  return fmtTerms([
    [a, v],
    [b, ''],
  ]);
}

function fmtQuad(a: number, b: number, c: number, v = 'x'): string {
  return fmtTerms([
    [a, `${v}^2`],
    [b, v],
    [c, ''],
  ]);
}

function fmtShiftFactor(v: string, root: number): string {
  if (root === 0) return v;
  return `(${v} ${fmtSigned(-root)})`;
}

function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= k; i += 1) res = (res * (n - i + 1)) / i;
  return Math.round(res);
}

function nPr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let res = 1;
  for (let i = 0; i < r; i += 1) res *= n - i;
  return res;
}

function fact(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

function simplifySqrt(n: number): { out: number; inside: number; tex: string } {
  let out = 1;
  let inside = Math.abs(n);
  for (let k = 2; k * k <= inside; k += 1) {
    while (inside % (k * k) === 0) {
      out *= k;
      inside /= k * k;
    }
  }
  if (inside === 0) return { out: 0, inside: 0, tex: '0' };
  if (inside === 1) return { out, inside: 1, tex: `${out}` };
  if (out === 1) return { out: 1, inside, tex: `\\sqrt{${inside}}` };
  return { out, inside, tex: `${out}\\sqrt{${inside}}` };
}

/**
 * サクシード数学Ⅰ・数学A 完全対応 類題ドリルジェネレーター
 * （教科書〜サクシードA/B問題・総合問題の全パターンをパラメータ生成で網羅）
 */
export function generateSucceedProblem(
  rng: () => number,
  template: string,
  params: Record<string, number | string | boolean | number[]> = {}
): GeneratedProblem | null {
  switch (template) {
    // =========================================================================
    // 数学Ⅰ 第1章 数と式（サクシード完全補完）
    // =========================================================================
    case 'suc_h1_poly_ops': {
      const mode = (params.mode as string) || 'deg_coef';
      if (mode === 'deg_coef') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 単項式の次数と係数（特定の文字に着目）
          const c = randNonZero(rng, -9, 9);
          const px = randInt(rng, 1, 4);
          const py = randInt(rng, 1, 4);
          const pz = randInt(rng, 1, 3);
          const focus = pick(rng, ['x', 'y', 'xy', 'all'] as const);
          const mono = `${c === 1 ? '' : c === -1 ? '-' : c}x${px === 1 ? '' : `^{${px}}`}y${py === 1 ? '' : `^{${py}}`}z${pz === 1 ? '' : `^{${pz}}`}`;
          if (focus === 'x') {
            const coef = `${c === 1 ? '' : c === -1 ? '-' : c}y${py === 1 ? '' : `^{${py}}`}z${pz === 1 ? '' : `^{${pz}}`}`;
            return {
              prompt: `単項式 $${mono}$ について、文字 $x$ に着目したときの次数と係数を求めよ。`,
              answer: `次数 $${px}$、係数 $${coef}$`,
            };
          }
          if (focus === 'y') {
            const coef = `${c === 1 ? '' : c === -1 ? '-' : c}x${px === 1 ? '' : `^{${px}}`}z${pz === 1 ? '' : `^{${pz}}`}`;
            return {
              prompt: `単項式 $${mono}$ について、文字 $y$ に着目したときの次数と係数を求めよ。`,
              answer: `次数 $${py}$、係数 $${coef}$`,
            };
          }
          if (focus === 'xy') {
            const coef = `${c === 1 ? '' : c === -1 ? '-' : c}z${pz === 1 ? '' : `^{${pz}}`}`;
            return {
              prompt: `単項式 $${mono}$ について、$x$ と $y$ に着目したときの次数と係数を求めよ。`,
              answer: `次数 $${px + py}$、係数 $${coef}$`,
            };
          }
          return {
            prompt: `単項式 $${mono}$ の次数と係数を求めよ。`,
            answer: `次数 $${px + py + pz}$、係数 $${c}$`,
          };
        }
        if (sub === 1) {
          // 多項式の次数と定数項（xに着目）
          const a = randNonZero(rng, -4, 4);
          const b = randNonZero(rng, -5, 5);
          const c = randNonZero(rng, -5, 5);
          const d = randNonZero(rng, -6, 6);
          const expr = fmtTerms([
            [a, 'x^2 y'],
            [b, 'x y^2'],
            [c, 'y^3'],
            [d, ''],
          ]);
          const askY = rng() < 0.5;
          if (askY) {
            return {
              prompt: `整式 $${expr}$ を $y$ に着目したとき、何次式か。また定数項を求めよ。`,
              answer: `$3$ 次式、定数項 $${d}$`,
            };
          }
          const constTerm = fmtTerms([
            [c, 'y^3'],
            [d, ''],
          ]);
          return {
            prompt: `整式 $${expr}$ を $x$ に着目したとき、何次式か。また定数項を求めよ。`,
            answer: `$2$ 次式、定数項 $${constTerm}$`,
          };
        }
        // 降べきの順の整理
        const a1 = randNonZero(rng, -4, 4);
        const a2 = randNonZero(rng, -4, 4);
        const b1 = randNonZero(rng, -5, 5);
        const b2 = randNonZero(rng, -5, 5);
        const c1 = randNonZero(rng, -6, 6);
        const sum2 = a1 + a2;
        const sum1 = b1 + b2;
        const raw = fmtTerms([
          [b1, 'x'],
          [a1, 'x^2'],
          [c1, ''],
          [a2, 'x^2'],
          [b2, 'x'],
        ]);
        return {
          prompt: `整式 $${raw}$ の同類項をまとめ、$x$ について降べきの順に整理せよ。`,
          answer: `$${fmtQuad(sum2, sum1, c1)}$`,
        };
      }

      // mode === 'add_sub': 整式の加減・指数法則・展開の特定項の係数
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        const a2 = randNonZero(rng, 1, 4);
        const a1 = randNonZero(rng, -4, 4);
        const a0 = randNonZero(rng, -5, 5);
        const b2 = randNonZero(rng, -3, 3);
        const b1 = randNonZero(rng, -4, 4);
        const b0 = randNonZero(rng, -5, 5);
        const k = randInt(rng, 2, 3);
        const m = randInt(rng, 2, 3);
        // kA - mB
        const r2 = k * a2 - m * b2;
        const r1 = k * a1 - m * b1;
        const r0 = k * a0 - m * b0;
        return {
          prompt: `$A = ${fmtQuad(a2, a1, a0)}, \\ B = ${fmtQuad(b2, b1, b0)}$ のとき、$${k}A - ${m}B$ を計算せよ。`,
          answer: `$${fmtQuad(r2, r1, r0)}$`,
        };
      }
      if (sub === 1) {
        // 指数法則 (a x^p y^q)^2 * (b x^r y^s)
        const a = pick(rng, [-3, -2, 2, 3]);
        const b = pick(rng, [-4, -3, -2, 2, 3, 4]);
        const p = randInt(rng, 1, 3);
        const q = randInt(rng, 1, 3);
        const r = randInt(rng, 1, 3);
        const s = randInt(rng, 1, 3);
        const coef = a * a * b;
        const ep = 2 * p + r;
        const eq = 2 * q + s;
        return {
          prompt: `指数法則を用いて $(${a}x${p === 1 ? '' : `^{${p}}`}y${q === 1 ? '' : `^{${q}}`})^2 \\times (${b}x${r === 1 ? '' : `^{${r}}`}y${s === 1 ? '' : `^{${s}}`})$ を計算せよ。`,
          answer: `$${coef}x^{${ep}}y^{${eq}}$`,
        };
      }
      // 展開における x^2 の係数 (a2 x^2 + a1 x + a0)(b2 x^2 + b1 x + b0)
      const a2 = randNonZero(rng, 1, 4);
      const a1 = randNonZero(rng, -4, 4);
      const a0 = randNonZero(rng, -4, 4);
      const b2 = randNonZero(rng, 1, 4);
      const b1 = randNonZero(rng, -4, 4);
      const b0 = randNonZero(rng, -4, 4);
      const targetDeg = pick(rng, [2, 3] as const);
      const coef = targetDeg === 2 ? a2 * b0 + a1 * b1 + a0 * b2 : a2 * b1 + a1 * b2;
      return {
        prompt: `$(${fmtQuad(a2, a1, a0)})(${fmtQuad(b2, b1, b0)})$ を展開したときの $x^{${targetDeg}}$ の係数を求めよ。`,
        answer: `$${coef}$`,
      };
    }

    case 'suc_h1_expand_adv': {
      const mode = (params.mode as string) || 'trinomial';
      if (mode === 'trinomial') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // (x + a y + b)^2
          const a = randNonZero(rng, -3, 3);
          const b = randNonZero(rng, -4, 4);
          const inner = fmtTerms([
            [1, 'x'],
            [a, 'y'],
            [b, ''],
          ]);
          const ans = fmtTerms([
            [1, 'x^2'],
            [a * a, 'y^2'],
            [2 * a, 'xy'],
            [2 * b, 'x'],
            [2 * a * b, 'y'],
            [b * b, ''],
          ]);
          return {
            prompt: `$(${inner})^2$ を展開せよ。`,
            answer: `$${ans}$`,
          };
        }
        if (sub === 1) {
          // (x^2 + ax + b)(x^2 + ax + c) 置き換え展開
          const a = randNonZero(rng, -3, 3);
          const b = randNonZero(rng, -4, 4);
          let c = randNonZero(rng, -4, 4);
          if (c === b) c = -b;
          // (X + b)(X + c) = X^2 + (b+c)X + bc, X = x^2 + ax
          const c4 = 1;
          const c3 = 2 * a;
          const c2 = a * a + (b + c);
          const c1 = a * (b + c);
          const c0 = b * c;
          return {
            prompt: `置き換えを工夫して $(${fmtQuad(1, a, b)})(${fmtQuad(1, a, c)})$ を展開せよ。`,
            answer: `$${fmtTerms([
              [c4, 'x^4'],
              [c3, 'x^3'],
              [c2, 'x^2'],
              [c1, 'x'],
              [c0, ''],
            ])}$`,
          };
        }
        // (x+a)(x-a)(x^2+a^2) = x^4 - a^4
        const a = randInt(rng, 2, 5);
        const k = randInt(rng, 1, 2);
        const kx = k === 1 ? 'x' : `${k}x`;
        const k2x2 = k === 1 ? 'x^2' : `${k * k}x^2`;
        const k4x4 = k === 1 ? 'x^4' : `${k * k * k * k}x^4`;
        return {
          prompt: `順序を工夫して $(${kx} + ${a})(${kx} - ${a})(${k2x2} + ${a * a})$ を展開せよ。`,
          answer: `$${k4x4} - ${Math.pow(a, 4)}$`,
        };
      }

      // mode === 'cubic_formula': (ax ± b)^3 & (ax ± b)(a^2 x^2 ∓ ab x + b^2)
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        const a = randInt(rng, 1, 3);
        const b = randNonZero(rng, -4, 4);
        const ans = fmtTerms([
          [a * a * a, 'x^3'],
          [3 * a * a * b, 'x^2'],
          [3 * a * b * b, 'x'],
          [b * b * b, ''],
        ]);
        return {
          prompt: `3次式の公式を用いて $(${fmtLinear(a, b)})^3$ を展開せよ。`,
          answer: `$${ans}$`,
        };
      }
      const a = randInt(rng, 1, 3);
      const b = randNonZero(rng, -5, 5);
      const f1 = fmtLinear(a, b);
      const f2 = fmtQuad(a * a, -a * b, b * b);
      const ans = fmtTerms([
        [a * a * a, 'x^3'],
        [b * b * b, ''],
      ]);
      return {
        prompt: `公式を用いて $(${f1})(${f2})$ を展開せよ。`,
        answer: `$${ans}$`,
      };
    }

    case 'suc_h1_factor_adv': {
      const mode = (params.mode as string) || 'biquadratic';
      if (mode === 'biquadratic') {
        const isDiffSq = rng() < 0.5;
        if (isDiffSq) {
          // 平方の差型: (x^2 + k)^2 - (m x)^2 = x^4 + (2k - m^2)x^2 + k^2
          const pairs: Array<[number, number]> = [
            [1, 1], // x^4 + x^2 + 1
            [2, 1], // x^4 + 3x^2 + 4
            [2, 3], // x^4 - 5x^2 + 4 -> actually factors further; avoid reducible k=m^2
            [3, 1], // x^4 + 5x^2 + 9
            [3, 2], // x^4 + 2x^2 + 9
            [4, 1], // x^4 + 7x^2 + 16
            [4, 3], // x^4 - x^2 + 16
            [5, 1], // x^4 + 9x^2 + 25
            [5, 2], // x^4 + 6x^2 + 25
            [5, 3], // x^4 + x^2 + 25
            [6, 1], // x^4 + 11x^2 + 36
            [7, 3], // x^4 + 5x^2 + 49
          ];
          const [k, m] = pick(rng, pairs.filter(([kk, mm]) => mm * mm - 4 * kk < 0));
          const mid = 2 * k - m * m;
          const expr = fmtTerms([
            [1, 'x^4'],
            [mid, 'x^2'],
            [k * k, ''],
          ]);
          return {
            prompt: `複2次式 $${expr}$ を因数分解せよ。`,
            answer: `$(${fmtQuad(1, m, k)})(${fmtQuad(1, -m, k)})$`,
          };
        }
        // 置換型: (x^2 - a^2)(x^2 + b) または (x^2 - a^2)(x^2 - b^2)
        const a = randInt(rng, 1, 4);
        const b = randInt(rng, 2, 7);
        const isSqB = b === 4;
        const mid = b - a * a;
        const c0 = -a * a * b;
        const expr = fmtTerms([
          [1, 'x^4'],
          [mid, 'x^2'],
          [c0, ''],
        ]);
        if (isSqB) {
          return {
            prompt: `複2次式 $${expr}$ を因数分解せよ。`,
            answer: `$(x + ${a})(x - ${a})(x^2 + 4)$`,
          };
        }
        return {
          prompt: `複2次式 $${expr}$ を因数分解せよ。`,
          answer: `$(x + ${a})(x - ${a})(x^2 + ${b})$`,
        };
      }

      if (mode === 'multi_var') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 2文字たすき掛け: (x + p y + q)(a x + r y + s)
          const a = randInt(rng, 1, 3);
          const p = randNonZero(rng, -2, 3);
          const r = randNonZero(rng, -3, 2);
          const q = randNonZero(rng, -3, 3);
          const s = randNonZero(rng, -3, 3);
          const cXX = a;
          const cXY = r + a * p;
          const cYY = p * r;
          const cX = s + a * q;
          const cY = p * s + q * r;
          const c0 = q * s;
          const expr = fmtTerms([
            [cXX, 'x^2'],
            [cXY, 'xy'],
            [cYY, 'y^2'],
            [cX, 'x'],
            [cY, 'y'],
            [c0, ''],
          ]);
          const f1 = fmtTerms([
            [1, 'x'],
            [p, 'y'],
            [q, ''],
          ]);
          const f2 = fmtTerms([
            [a, 'x'],
            [r, 'y'],
            [s, ''],
          ]);
          return {
            prompt: `$${expr}$ を因数分解せよ。`,
            answer: `$(${f1})(${f2})$`,
          };
        }
        // 最低次数の文字（yは1次）で整理: (y + p x + q)(x + r)
        const p = randInt(rng, 1, 3);
        const q = randNonZero(rng, -4, 4);
        const r = randNonZero(rng, -4, 4);
        const expr = fmtTerms([
          [p, 'x^2'],
          [1, 'xy'],
          [p * r + q, 'x'],
          [r, 'y'],
          [q * r, ''],
        ]);
        const f1 = fmtLinear(1, r, 'x');
        const f2 = fmtTerms([
          [p, 'x'],
          [1, 'y'],
          [q, ''],
        ]);
        return {
          prompt: `次数の低い文字について整理して $${expr}$ を因数分解せよ。`,
          answer: `$(${f1})(${f2})$`,
        };
      }

      // mode === 'sym_cubic': 3乗の差・a^3+b^3+c^3-3abc・交代式
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // (ax)^3 - b^3 または (ax)^3 + b^3
        const a = randInt(rng, 2, 4);
        const b = randInt(rng, 1, 4);
        const g = gcd(a, b);
        const ra = a / g;
        const rb = b / g;
        const isMinus = rng() < 0.6;
        const sign = isMinus ? '-' : '+';
        const midSign = isMinus ? '+' : '-';
        const expr = `${ra === 1 ? '' : ra * ra * ra}x^3 ${sign} ${rb * rb * rb}`;
        const f1 = ra === 1 ? `x ${sign} ${rb}` : `${ra}x ${sign} ${rb}`;
        const f2 = `${ra * ra === 1 ? '' : ra * ra}x^2 ${midSign} ${ra * rb === 1 ? '' : ra * rb}x + ${rb * rb}`;
        return {
          prompt: `3次式の公式を用いて $${expr}$ を因数分解せよ。`,
          answer: `$(${f1})(${f2})$`,
        };
      }
      if (sub === 1) {
        // x^3 + y^3 + k^3 - 3kxy
        const k = randInt(rng, 1, 3);
        const k3 = k * k * k;
        return {
          prompt: `公式 $a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$ を用いて $x^3 + y^3 + ${k3} - ${3 * k}xy$ を因数分解せよ。`,
          answer: `$(x + y + ${k})(x^2 + y^2 - xy - ${k === 1 ? '' : k}x - ${k === 1 ? '' : k}y + ${k * k})$`,
        };
      }
      // 定番の対称式・交代式バンク
      const symBank: GeneratedProblem[] = [
        {
          prompt: '交代式 $a(b^2 - c^2) + b(c^2 - a^2) + c(a^2 - b^2)$ を因数分解せよ。',
          answer: '$-(a - b)(b - c)(c - a)$',
        },
        {
          prompt: '交代式 $a^2(b - c) + b^2(c - a) + c^2(a - b)$ を因数分解せよ。',
          answer: '$-(a - b)(b - c)(c - a)$',
        },
        {
          prompt: '対称式 $(a + b)(b + c)(c + a) + abc$ を因数分解せよ。',
          answer: '$(a + b + c)(ab + bc + ca)$',
        },
        {
          prompt: '対称式 $ab(a + b) + bc(b + c) + ca(c + a) + 2abc$ を因数分解せよ。',
          answer: '$(a + b)(b + c)(c + a)$',
        },
        {
          prompt: '$x^6 - 1$ を有理数の範囲で完全に因数分解せよ。',
          answer: '$(x + 1)(x - 1)(x^2 - x + 1)(x^2 + x + 1)$',
        },
        {
          prompt: '$x^6 - 64$ を有理数の範囲で完全に因数分解せよ。',
          answer: '$(x + 2)(x - 2)(x^2 - 2x + 4)(x^2 + 2x + 4)$',
        },
      ];
      return pick(rng, symBank);
    }

    case 'suc_h1_real_radicals': {
      const mode = (params.mode as string) || 'rationalize';
      if (mode === 'recurring') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 循環小数を分数に直す
          const bank: Array<[string, number, number]> = [
            ['0.\\dot{2}', 2, 9],
            ['0.\\dot{4}', 4, 9],
            ['0.\\dot{5}', 5, 9],
            ['0.\\dot{7}', 7, 9],
            ['0.\\dot{1}\\dot{2}', 4, 33],
            ['0.\\dot{2}\\dot{7}', 3, 11],
            ['0.\\dot{3}\\dot{6}', 4, 11],
            ['0.\\dot{4}\\dot{5}', 5, 11],
            ['0.\\dot{1}\\dot{8}', 2, 11],
            ['0.1\\dot{6}', 1, 6],
            ['0.2\\dot{3}', 7, 30],
            ['0.4\\dot{1}', 37, 90],
            ['1.\\dot{3}', 4, 3],
            ['1.\\dot{2}\\dot{4}', 41, 33],
            ['2.\\dot{1}\\dot{5}', 71, 33],
          ];
          const [dec, num, den] = pick(rng, bank);
          return {
            prompt: `循環小数 $${dec}$ を既約分数で表せ。`,
            answer: `$${fmtFrac(num, den)}$`,
          };
        }
        // 分数の小数第n位の数字 (1/7 = 0.142857..., 3/7 = 0.428571..., 5/7 = 0.714285..., 2/11 = 0.18..., 5/13 = 0.384615...)
        const fracBank: Array<{ tex: string; cycle: string }> = [
          { tex: '\\frac{1}{7}', cycle: '142857' },
          { tex: '\\frac{2}{7}', cycle: '285714' },
          { tex: '\\frac{3}{7}', cycle: '428571' },
          { tex: '\\frac{4}{7}', cycle: '571428' },
          { tex: '\\frac{5}{7}', cycle: '714285' },
          { tex: '\\frac{1}{13}', cycle: '076923' },
          { tex: '\\frac{5}{13}', cycle: '384615' },
        ];
        const f = pick(rng, fracBank);
        const pos = randInt(rng, 20, 120);
        const digit = f.cycle[(pos - 1) % f.cycle.length];
        return {
          prompt: `分数 $${f.tex}$ を小数で表したとき、小数第 $${pos}$ 位の数字を求めよ。`,
          answer: `循環節（長さ $${f.cycle.length}$）より $${pos} = ${f.cycle.length}\\times ${Math.floor((pos - 1) / f.cycle.length)} + ${((pos - 1) % f.cycle.length) + 1}$ なので、**$${digit}$**`,
        };
      }

      if (mode === 'abs_sqrt') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // |sqrt(n) - k| の絶対値外し
          const n = pick(rng, [2, 3, 5, 6, 7, 10, 11, 13, 15, 17, 19]);
          const rt = Math.sqrt(n);
          const k = randInt(rng, 2, 5);
          const isNeg = rt < k;
          const ans = isNeg ? `${k} - \\sqrt{${n}}` : `\\sqrt{${n}} - ${k}`;
          return {
            prompt: `絶対値記号を外して $|\\sqrt{${n}} - ${k}|$ を簡単にせよ。`,
            answer: `$\\sqrt{${n}} ${isNeg ? '<' : '>'} ${k}$ より $${ans}$`,
          };
        }
        // sqrt((x - a)^2) + sqrt((x - b)^2) の条件付き簡約
        const a = randInt(rng, -3, 2);
        const b = a + randInt(rng, 2, 5);
        const reg = pick(rng, ['low', 'mid', 'high'] as const);
        const p1 = fmtLinear(1, -a);
        const p2 = fmtLinear(1, -b);
        if (reg === 'low') {
          const ans = fmtLinear(-2, a + b);
          return {
            prompt: `$x < ${a}$ のとき、$\\sqrt{(${p1})^2} + \\sqrt{(${p2})^2}$ を簡単にせよ。`,
            answer: `$-(${p1}) - (${p2}) = ${ans}$`,
          };
        }
        if (reg === 'mid') {
          return {
            prompt: `$${a} \\le x < ${b}$ のとき、$\\sqrt{(${p1})^2} + \\sqrt{(${p2})^2}$ を簡単にせよ。`,
            answer: `$(${p1}) - (${p2}) = ${b - a}$`,
          };
        }
        const ans = fmtLinear(2, -(a + b));
        return {
          prompt: `$x \\ge ${b}$ のとき、$\\sqrt{(${p1})^2} + \\sqrt{(${p2})^2}$ を簡単にせよ。`,
          answer: `$(${p1}) + (${p2}) = ${ans}$`,
        };
      }

      if (mode === 'dsqrt_adj') {
        // 係数調整型二重根号: sqrt(a + b ± 2*sqrt(ab)) で 2 を隠したもの
        const pairs: Array<[number, number]> = [
          [5, 2],
          [5, 3],
          [6, 1],
          [7, 2],
          [7, 3],
          [7, 5],
          [8, 3],
          [10, 3],
          [11, 2],
          [11, 5],
        ];
        const [a, b] = pick(rng, pairs);
        const isMinus = rng() < 0.5;
        const op = isMinus ? '-' : '+';
        const hideType = randInt(rng, 0, 1);
        const aTex = a === 1 ? '1' : simplifySqrt(a).tex;
        const bTex = b === 1 ? '1' : simplifySqrt(b).tex;
        if (hideType === 0) {
          // 2 を根号の中に入れて 4ab にする
          return {
            prompt: `二重根号 $\\sqrt{${a + b} ${op} \\sqrt{${4 * a * b}}}$ を簡単にせよ。`,
            answer: `$\\sqrt{${a + b} ${op} 2\\sqrt{${a * b}}} = ${aTex} ${op} ${bTex}$`,
          };
        }
        // 分数型: sqrt((a+b)/2 ± sqrt(ab)) = (sqrt(a) ± sqrt(b)) / sqrt(2) → 分子分母2倍型
        // Odd sum so (a+b) is odd -> sqrt(k ± sqrt(ab)) where 2k = a+b (even) is covered above;
        // Let's do odd sum: a+b odd => sqrt((a+b)/2 ± sqrt(ab)) or sqrt(m ± sqrt(n)) with 2m = a+b
        const oddPairs: Array<[number, number]> = [
          [3, 1], // sum 4 -> 2 ± sqrt(3) -> sqrt(4 ± 2sqrt(3))/sqrt(2) = (sqrt(3) ± 1)/sqrt(2) = (sqrt(6) ± sqrt(2))/2
          [5, 1], // 3 ± sqrt(5) -> (sqrt(10) ± sqrt(2))/2
          [7, 1], // 4 ± sqrt(7) -> (sqrt(14) ± sqrt(2))/2
          [5, 3], // 4 ± sqrt(15) -> (sqrt(10) ± sqrt(6))/2
          [7, 3], // 5 ± sqrt(21) -> (sqrt(14) ± sqrt(6))/2
          [7, 5], // 6 ± sqrt(35) -> (sqrt(14) ± sqrt(10))/2
          [9, 1], // 5 ± 3 (skip)
        ];
        const [p, q] = pick(rng, oddPairs.slice(0, 6));
        const halfSum = (p + q) / 2;
        const s1 = simplifySqrt(2 * p).tex;
        const s2 = simplifySqrt(2 * q).tex;
        return {
          prompt: `二重根号 $\\sqrt{${halfSum} ${op} \\sqrt{${p * q}}}$ を簡単にせよ。`,
          answer: `$\\displaystyle \\frac{\\sqrt{${p + q} ${op} 2\\sqrt{${p * q}}}}{\\sqrt{2}} = \\frac{${s1} ${op} ${s2}}{2}$`,
        };
      }

      // mode === 'rationalize': 多項式分母の有理化 & x + 1/x の対称式
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // k / (sqrt(a) ± sqrt(b))
        const pairs: Array<[number, number]> = [
          [3, 2],
          [5, 2],
          [5, 3],
          [6, 2],
          [7, 3],
          [7, 5],
          [6, 5],
          [10, 6],
        ];
        const [a, b] = pick(rng, pairs);
        const diff = a - b;
        const mult = randInt(rng, 1, 3);
        const k = diff * mult;
        const isPlus = rng() < 0.5;
        const op = isPlus ? '+' : '-';
        const invOp = isPlus ? '-' : '+';
        const ans =
          mult === 1
            ? `\\sqrt{${a}} ${invOp} \\sqrt{${b}}`
            : `${mult}(\\sqrt{${a}} ${invOp} \\sqrt{${b}})`;
        return {
          prompt: `$\\displaystyle \\frac{${k}}{\\sqrt{${a}} ${op} \\sqrt{${b}}}$ の分母を有理化せよ。`,
          answer: `$${ans}$`,
        };
      }
      if (sub === 1) {
        // (sqrt(a) + sqrt(b)) / (sqrt(a) - sqrt(b)) かつ x + 1/x 型
        const pairs: Array<[number, number]> = [
          [3, 2],
          [5, 2],
          [7, 5],
          [5, 3],
          [6, 5],
        ];
        const [a, b] = pick(rng, pairs);
        const diff = a - b;
        const isPlusTop = rng() < 0.5;
        const topOp = isPlusTop ? '+' : '-';
        const botOp = isPlusTop ? '-' : '+';
        const rt = simplifySqrt(a * b);
        const numConst = a + b;
        const numRt = 2 * rt.out;
        const g = gcd(gcd(numConst, numRt), diff);
        const c1 = numConst / g;
        const c2 = numRt / g;
        const d1 = diff / g;
        const rtPart = rt.inside === 1 ? '' : `\\sqrt{${rt.inside}}`;
        const body =
          rt.inside === 1
            ? `${c1 + (isPlusTop ? c2 : -c2)}`
            : `${c1} ${topOp} ${c2 === 1 ? '' : c2}${rtPart}`;
        const ans = d1 === 1 ? body : `\\frac{${body}}{${d1}}`;
        return {
          prompt: `$\\displaystyle \\frac{\\sqrt{${a}} ${topOp} \\sqrt{${b}}}{\\sqrt{${a}} ${botOp} \\sqrt{${b}}}$ の分母を有理化せよ。`,
          answer: `$${ans}$`,
        };
      }
      // x + 1/x の値から x^2 + 1/x^2, x^3 + 1/x^3
      const s = randInt(rng, 3, 7);
      const askCube = rng() < 0.45;
      if (askCube) {
        const ans = s * s * s - 3 * s;
        return {
          prompt: `$x + \\frac{1}{x} = ${s}$ のとき、$x^3 + \\frac{1}{x^3}$ の値を求めよ。`,
          answer: `$\\left(x + \\frac{1}{x}\\right)^3 - 3\\left(x + \\frac{1}{x}\\right) = ${ans}$`,
        };
      }
      return {
        prompt: `$x + \\frac{1}{x} = ${s}$ のとき、$x^2 + \\frac{1}{x^2}$ の値を求めよ。`,
        answer: `$\\left(x + \\frac{1}{x}\\right)^2 - 2 = ${s * s - 2}$`,
      };
    }

    case 'suc_h1_lin_ineq': {
      const mode = (params.mode as string) || 'basic_sim';
      if (mode === 'basic_sim') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 連立1次不等式
          const r1 = randInt(rng, -5, 3);
          const r2 = r1 + randInt(rng, 2, 6);
          const a1 = randInt(rng, 2, 4);
          const a2 = randInt(rng, 2, 4);
          const b1 = randNonZero(rng, -5, 5);
          const b2 = randNonZero(rng, -5, 5);
          // a1 x + b1 > a1*r1 + b1 => x > r1
          // a2 x + b2 <= a2*r2 + b2 => x <= r2
          const rhs1 = a1 * r1 + b1;
          const rhs2 = a2 * r2 + b2;
          return {
            prompt: `連立不等式 $\\begin{cases} ${fmtLinear(a1, b1)} > ${rhs1} \\\\ ${fmtLinear(a2, b2)} \\le ${rhs2} \\end{cases}$ を解け。`,
            answer: `$${r1} < x \\le ${r2}$`,
          };
        }
        // A < B < C 型: c1 < a x + b < c2
        const r1 = randInt(rng, -4, 2);
        const r2 = r1 + randInt(rng, 2, 5);
        const a = randInt(rng, 2, 4);
        const b = randNonZero(rng, -5, 5);
        const lo = a * r1 + b;
        const hi = a * r2 + b;
        return {
          prompt: `不等式 $${lo} < ${fmtLinear(a, b)} \\le ${hi}$ を解け。`,
          answer: `$${r1} < x \\le ${r2}$`,
        };
      }

      if (mode === 'int_sol') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 整数解の個数から定数aの範囲: 1 < x < a に整数が k 個
          const start = randInt(rng, 0, 3);
          const count = randInt(rng, 3, 5);
          const lo = start + count;
          const hi = lo + 1;
          const strict = rng() < 0.5;
          if (strict) {
            return {
              prompt: `不等式 $${start} < x < a$ を満たす整数 $x$ がちょうど $${count}$ 個あるとき、定数 $a$ の値の範囲を求めよ。`,
              answer: `整数解は $${start + 1}, \\dots, ${lo}$ なので、**$${lo} < a \\le ${hi}$**`,
            };
          }
          return {
            prompt: `不等式 $${start} < x \\le a$ を満たす整数 $x$ がちょうど $${count}$ 個あるとき、定数 $a$ の値の範囲を求めよ。`,
            answer: `整数解は $${start + 1}, \\dots, ${lo}$ なので、**$${lo} \\le a < ${hi}$**`,
          };
        }
        // 文字係数1次不等式 ax > b (a != 0 の場合分け)
        const k = randInt(rng, 1, 5);
        const c = randNonZero(rng, -4, 4);
        // (a - c)x > k(a - c)
        const lhs = c === 0 ? 'ax' : `(a ${fmtSigned(-c)})x`;
        const rhs = c === 0 ? `${k}a` : `${k}(a ${fmtSigned(-c)})`;
        return {
          prompt: `$a$ を定数とするとき、$x$ についての1次不等式 $${lhs} > ${rhs}$ を解け。`,
          answer: `$a > ${c}$ のとき $x > ${k}$、$a = ${c}$ のとき解なし、$a < ${c}$ のとき $x < ${k}$`,
        };
      }

      // mode === 'abs_cases': 場合分けが必要な絶対値方程式・不等式
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        // |x + b| = m x (m >= 2)
        const m = pick(rng, [2, 3, 4]);
        const k = randInt(rng, 1, 5);
        const b = k * (m - 1);
        // x >= -b: x + b = mx => x = b/(m-1) = k (valid since k >= -b)
        // x < -b: -x - b = mx => x = -b/(m+1) (only valid if -b/(m+1) < -b => impossible for b>0!)
        return {
          prompt: `場合分けをして方程式 $|x + ${b}| = ${m}x$ を解け。`,
          answer: `$x \\ge -${b}$ より $x = ${k}$（$x < -${b}$ のときは不適）、よって **$x = ${k}$**`,
        };
      }
      // |x - a| + |x - b| = c (a < b, c > b - a, c - (b-a) is even)
      const a = randInt(rng, -2, 2);
      const d = randInt(rng, 2, 4);
      const b = a + d;
      const extra = randInt(rng, 1, 3) * 2;
      const c = d + extra;
      // x >= b: 2x - (a+b) = c => x = (a+b+c)/2 = b + extra/2
      // x < a: (a+b) - 2x = c => x = (a+b-c)/2 = a - extra/2
      const sol1 = a - extra / 2;
      const sol2 = b + extra / 2;
      const f1 = a === 0 ? 'x' : `x ${fmtSigned(-a)}`;
      const f2 = b === 0 ? 'x' : `x ${fmtSigned(-b)}`;
      return {
        prompt: `場合分けをして方程式 $|${f1}| + |${f2}| = ${c}$ を解け。`,
        answer: `$x = ${sol1}, \\ ${sol2}$`,
      };
    }

    // =========================================================================
    // 数学Ⅰ 第2章 集合と命題（＋数学A 00_準備を重複なく統合）
    // =========================================================================
    case 'suc_h1_sets': {
      const mode = (params.mode as string) || 'ops';
      if (mode === 'ops') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 離散集合の和集合・共通部分・補集合・ド・モルガン
          const n = randInt(rng, 8, 10);
          const p = pick(rng, [2, 3]);
          const q = p === 2 ? 3 : 2;
          const A: number[] = [];
          const B: number[] = [];
          const all: number[] = [];
          for (let i = 1; i <= n; i += 1) {
            all.push(i);
            if (i % p === 0) A.push(i);
            if (i % q === 0) B.push(i);
          }
          const askType = pick(rng, ['inter', 'union', 'demorgan', 'diff'] as const);
          if (askType === 'inter') {
            const ans = all.filter((x) => A.includes(x) && B.includes(x));
            return {
              prompt: `全体集合 $U = \\{1, 2, \\dots, ${n}\\}$ の部分集合 $A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$A \\cap B$ を求めよ。`,
              answer: `$\\{${ans.join(', ')}\\}$`,
            };
          }
          if (askType === 'union') {
            const ans = all.filter((x) => A.includes(x) || B.includes(x));
            return {
              prompt: `全体集合 $U = \\{1, 2, \\dots, ${n}\\}$ の部分集合 $A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$A \\cup B$ を求めよ。`,
              answer: `$\\{${ans.join(', ')}\\}$`,
            };
          }
          if (askType === 'demorgan') {
            const ans = all.filter((x) => !A.includes(x) && !B.includes(x));
            return {
              prompt: `全体集合 $U = \\{1, 2, \\dots, ${n}\\}$ の部分集合 $A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$\\overline{A} \\cap \\overline{B}$ を求めよ。`,
              answer: `ド・モルガンの法則 $\\overline{A \\cup B}$ より $\\{${ans.join(', ')}\\}$`,
            };
          }
          const ans = all.filter((x) => A.includes(x) && !B.includes(x));
          return {
            prompt: `全体集合 $U = \\{1, 2, \\dots, ${n}\\}$ の部分集合 $A = \\{${A.join(', ')}\\}, \\ B = \\{${B.join(', ')}\\}$ について、$A \\cap \\overline{B}$ を求めよ。`,
            answer: `$\\{${ans.join(', ')}\\}$`,
          };
        }
        if (sub === 1) {
          // 実数区間の共通部分・和集合
          const a = randInt(rng, -4, 1);
          const b = a + randInt(rng, 2, 4);
          const c = a + randInt(rng, 1, b - a);
          const d = b + randInt(rng, 2, 4);
          const askUnion = rng() < 0.5;
          if (askUnion) {
            return {
              prompt: `実数の集合 $A = \\{x \\mid ${a} \\le x < ${b}\\}, \\ B = \\{x \\mid ${c} < x \\le ${d}\\}$ について、$A \\cup B$ を求めよ。`,
              answer: `$\\{x \\mid ${a} \\le x \\le ${d}\\}$`,
            };
          }
          return {
            prompt: `実数の集合 $A = \\{x \\mid ${a} \\le x < ${b}\\}, \\ B = \\{x \\mid ${c} < x \\le ${d}\\}$ について、$A \\cap B$ を求めよ。`,
            answer: `$\\{x \\mid ${c} < x < ${b}\\}$`,
          };
        }
        // 部分集合の個数
        const k = randInt(rng, 3, 6);
        const elems = Array.from({ length: k }, (_, i) => i + 1).join(', ');
        return {
          prompt: `集合 $A = \\{${elems}\\}$ の部分集合は全部で何個あるか（空集合 $\\varnothing$ と $A$ 自身も含む）。`,
          answer: `$2^{${k}} = ${Math.pow(2, k)}$ 個`,
        };
      }

      // mode === 'param': 集合の包含関係・共通部分から定数a決定
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        // 区間の包含: A={x | 1 <= x <= 4} ⊂ B={x | a <= x <= a+5}
        const L = randInt(rng, -2, 3);
        const R = L + randInt(rng, 2, 4);
        const width = R - L + randInt(rng, 2, 4);
        // a <= L かつ R <= a + width => R - width <= a <= L
        return {
          prompt: `$A = \\{x \\mid ${L} \\le x \\le ${R}\\}, \\ B = \\{x \\mid a \\le x \\le a + ${width}\\}$ とする。$A \\subset B$ となる定数 $a$ の値の範囲を求めよ。`,
          answer: `$a \\le ${L}$ かつ $${R} \\le a + ${width}$ より **$${R - width} \\le a \\le ${L}$**`,
        };
      }
      // 離散集合の共通部分からa決定: A={1, 3, a^2 - a}, B={3, 6, a+2}, A∩B={3, 6} -> a^2-a=6 => a=3 or -2
      const bank: GeneratedProblem[] = [
        {
          prompt: '$A = \\{2, 4, a^2 - 3a\\}, \\ B = \\{4, 10, a + 1\\}$ で $A \\cap B = \\{4, 10\\}$ のとき、正の定数 $a$ の値を求めよ。',
          answer: '$a^2 - 3a = 10 \\implies (a - 5)(a + 2) = 0$、$a > 0$ より **$a = 5$**',
        },
        {
          prompt: '$A = \\{1, 3, a^2 - a\\}, \\ B = \\{3, 6, a + 4\\}$ で $A \\cap B = \\{3, 6\\}$ のとき、正の定数 $a$ の値を求めよ。',
          answer: '$a^2 - a = 6 \\implies (a - 3)(a + 2) = 0$、$a > 0$ より **$a = 3$**',
        },
        {
          prompt: '$A = \\{1, 5, a^2 + 2a\\}, \\ B = \\{5, 8, a + 3\\}$ で $A \\cap B = \\{5, 8\\}$ のとき、正の定数 $a$ の値を求めよ。',
          answer: '$a^2 + 2a = 8 \\implies (a + 4)(a - 2) = 0$、$a > 0$ より **$a = 2$**',
        },
        {
          prompt: '$A = \\{2, 5, a^2 - 2a\\}, \\ B = \\{5, 15, a + 2\\}$ で $A \\cap B = \\{5, 15\\}$ のとき、正の定数 $a$ の値を求めよ。',
          answer: '$a^2 - 2a = 15 \\implies (a - 5)(a + 3) = 0$、$a > 0$ より **$a = 5$**',
        },
        {
          prompt: '$A = \\{1, 4, a^2 + a\\}, \\ B = \\{4, 12, a + 1\\}$ で $A \\cap B = \\{4, 12\\}$ のとき、正の定数 $a$ の値を求めよ。',
          answer: '$a^2 + a = 12 \\implies (a + 4)(a - 3) = 0$、$a > 0$ より **$a = 3$**',
        },
        {
          prompt: '$A = \\{3, 7, a^2 - 4a\\}, \\ B = \\{7, 12, a + 1\\}$ で $A \\cap B = \\{7, 12\\}$ のとき、正の定数 $a$ の値を求めよ。',
          answer: '$a^2 - 4a = 12 \\implies (a - 6)(a + 2) = 0$、$a > 0$ より **$a = 6$**',
        },
      ];
      return pick(rng, bank);
    }

    case 'suc_h1_prop_proof': {
      const mode = (params.mode as string) || 'neg_conv';
      if (mode === 'neg_conv') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // パラメータ化された条件の否定
          const a = randInt(rng, -4, 6);
          const b = randInt(rng, -4, 6);
          const kind = randInt(rng, 0, 3);
          if (kind === 0) {
            return {
              prompt: `条件「$x > ${a}$ かつ $y \\le ${b}$」の否定を述べよ。`,
              answer: `「$x \\le ${a}$ または $y > ${b}$」`,
            };
          }
          if (kind === 1) {
            return {
              prompt: `条件「$x \\ge ${a}$ または $y < ${b}$」の否定を述べよ。`,
              answer: `「$x < ${a}$ かつ $y \\ge ${b}$」`,
            };
          }
          if (kind === 2) {
            return {
              prompt: `条件「$x = ${a}$ または $y = ${b}$」の否定を述べよ。`,
              answer: `「$x \\ne ${a}$ かつ $y \\ne ${b}$」`,
            };
          }
          const k = randInt(rng, 2, 7);
          return {
            prompt: `命題「すべての実数 $x$ について $x^2 + ${k} > 0$ である」の否定を述べよ。`,
            answer: `「ある実数 $x$ について $x^2 + ${k} \\le 0$ である」`,
          };
        }
        if (sub === 1) {
          // パラメータ化された対偶・逆・真偽
          const a = randInt(rng, 2, 7);
          const kind = randInt(rng, 0, 2);
          if (kind === 0) {
            return {
              prompt: `命題「$x = ${a} \\implies x^2 = ${a * a}$」の対偶を述べ、その真偽を答えよ。`,
              answer: `対偶：「$x^2 \\ne ${a * a} \\implies x \\ne ${a}$」、真偽：**真**`,
            };
          }
          if (kind === 1) {
            return {
              prompt: `命題「$x = ${a} \\implies x^2 = ${a * a}$」の逆を述べ、その真偽（偽なら反例）を答えよ。`,
              answer: `逆：「$x^2 = ${a * a} \\implies x = ${a}$」、**偽**（反例：$x = -${a}$）`,
            };
          }
          const b = a + randInt(rng, 1, 4);
          return {
            prompt: `命題「$x > ${b} \\implies x > ${a}$」の対偶を述べ、その真偽を答えよ。`,
            answer: `対偶：「$x \\le ${a} \\implies x \\le ${b}$」、真偽：**真**`,
          };
        }
        const bank: GeneratedProblem[] = [
          {
            prompt: '条件「$x, y$ はともに偶数である」の否定を述べよ。',
            answer: '「$x, y$ の少なくとも一方は奇数である」',
          },
          {
            prompt: '条件「$x, y$ の少なくとも一方は正の数である」の否定を述べよ。',
            answer: '「$x, y$ はともに $0$ 以下である（$x \\le 0$ かつ $y \\le 0$）」',
          },
          {
            prompt: '命題「ある実数 $x$ について $x^2 = 5$ である」の否定を述べよ。',
            answer: '「すべての実数 $x$ について $x^2 \\ne 5$ である」',
          },
          {
            prompt: '命題「$xy = 0 \\implies x = 0$」の逆と真偽を述べよ。',
            answer: '逆：「$x = 0 \\implies xy = 0$」、真偽：**真**（元の命題は偽：反例 $x=1, y=0$）',
          },
          {
            prompt: '命題「$n^2$ が偶数ならば、整数 $n$ は偶数である」の対偶を述べ、元の命題の真偽を答えよ。',
            answer: '対偶：「$n$ が奇数ならば $n^2$ は奇数である」（真）、よって元の命題も**真**',
          },
          {
            prompt: '命題「$a + b > 0 \\implies a > 0$ または $b > 0$」の対偶を述べ、真偽を答えよ。',
            answer: '対偶：「$a \\le 0$ かつ $b \\le 0 \\implies a + b \\le 0$」（真）、よって元の命題も**真**',
          },
          {
            prompt: '命題「$x + y$ が有理数ならば、$x, y$ はともに有理数である」の真偽を答え、偽なら反例を1つ挙げよ。',
            answer: '**偽**（反例：$x = \\sqrt{2}, \\ y = -\\sqrt{2}$ など）',
          },
          {
            prompt: '命題「$x > 1$ かつ $y > 1 \\implies xy > 1$」の逆を述べ、その真偽（偽なら反例）を答えよ。',
            answer: '逆：「$xy > 1 \\implies x > 1$ かつ $y > 1$」、**偽**（反例：$x = -2, \\ y = -2$ など）',
          },
        ];
        return pick(rng, bank);
      }

      // mode === 'irrational': 有理数と無理数の相等 (a + b√d)p + (c + e√d)q = R + S√d
      const d = pick(rng, [2, 3, 5]);
      const pAns = randNonZero(rng, -5, 5);
      const qAns = randNonZero(rng, -5, 5);
      // (a + b sqrt(d)) p + (c + e sqrt(d)) q = rhsR + rhsI sqrt(d), det = ae - bc != 0
      const mats: Array<[number, number, number, number]> = [
        [2, 1, 1, 0],
        [1, 1, 2, -1],
        [3, 1, 1, 2],
        [2, -1, 1, 1],
        [1, 2, 1, -1],
        [3, -1, 2, 1],
      ];
      const [a, b, c, e] = pick(rng, mats);
      const rhsR = a * pAns + c * qAns;
      const rhsI = b * pAns + e * qAns;
      const coefP = b === 0 ? `${a}` : `(${a} ${b > 0 ? '+' : '-'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}\\sqrt{${d}})`;
      const coefQ = e === 0 ? `${c}` : `(${c} ${e > 0 ? '+' : '-'} ${Math.abs(e) === 1 ? '' : Math.abs(e)}\\sqrt{${d}})`;
      const rhs = fmtTerms([
        [rhsR, ''],
        [rhsI, `\\sqrt{${d}}`],
      ]);
      return {
        prompt: `$\\sqrt{${d}}$ が無理数であることを用いて、等式 $${coefP}p + ${coefQ}q = ${rhs}$ を満たす有理数 $p, q$ の値を求めよ。`,
        answer: `有理数部・$\\sqrt{${d}}$ の係数を比較して連立すると **$p = ${pAns}, \\ q = ${qAns}$**`,
      };
    }

    // =========================================================================
    // 数学Ⅰ 第3章 2次関数（サクシード完全補完）
    // =========================================================================
    case 'suc_h1_qf_move_det': {
      const mode = (params.mode as string) || 'move_sym';
      if (mode === 'move_sym') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 放物線の平行移動 y = a x^2 + b x + c を x軸方向にp, y軸方向にq 平行移動
          const a = pick(rng, [-2, -1, 1, 2]);
          const h = randNonZero(rng, -3, 3);
          const k = randNonZero(rng, -4, 4);
          const p = randNonZero(rng, -3, 3);
          const q = randNonZero(rng, -4, 4);
          // orig: y = a(x - h)^2 + k = a x^2 - 2ah x + (ah^2 + k)
          const b0 = -2 * a * h;
          const c0 = a * h * h + k;
          const h2 = h + p;
          const k2 = k + q;
          const b2 = -2 * a * h2;
          const c2 = a * h2 * h2 + k2;
          return {
            prompt: `放物線 $y = ${fmtQuad(a, b0, c0)}$ を $x$ 軸方向に $${p}$、$y$ 軸方向に $${q}$ だけ平行移動して得られる放物線の方程式を求めよ。`,
            answer: `$y = ${fmtQuad(a, b2, c2)}$`,
          };
        }
        if (sub === 1) {
          // 対称移動 (x軸、y軸、原点)
          const a = pick(rng, [-2, -1, 1, 2]);
          const b = randNonZero(rng, -5, 5);
          const c = randNonZero(rng, -5, 5);
          const axis = pick(rng, ['x', 'y', 'origin'] as const);
          if (axis === 'x') {
            return {
              prompt: `放物線 $y = ${fmtQuad(a, b, c)}$ を $x$ 軸に関して対称移動して得られる放物線の方程式を求めよ。`,
              answer: `$y$ を $-y$ に置き換えて **$y = ${fmtQuad(-a, -b, -c)}$**`,
            };
          }
          if (axis === 'y') {
            return {
              prompt: `放物線 $y = ${fmtQuad(a, b, c)}$ を $y$ 軸に関して対称移動して得られる放物線の方程式を求めよ。`,
              answer: `$x$ を $-x$ に置き換えて **$y = ${fmtQuad(a, -b, c)}$**`,
            };
          }
          return {
            prompt: `放物線 $y = ${fmtQuad(a, b, c)}$ を原点に関して対称移動して得られる放物線の方程式を求めよ。`,
            answer: `$x, y$ を $-x, -y$ に置き換えて **$y = ${fmtQuad(-a, b, -c)}$**`,
          };
        }
        // 平行移動して頂点が重なるための移動量
        const a = pick(rng, [1, 2]);
        const h1 = randInt(rng, -2, 3);
        const k1 = randInt(rng, -3, 3);
        let h2 = randInt(rng, -3, 3);
        if (h2 === h1) h2 = h1 + 2;
        const k2 = randInt(rng, -4, 4);
        const orig = fmtQuad(a, -2 * a * h1, a * h1 * h1 + k1);
        const dest = fmtQuad(a, -2 * a * h2, a * h2 * h2 + k2);
        return {
          prompt: `放物線 $y = ${orig}$ をどのように平行移動すると、放物線 $y = ${dest}$ に重なるか。`,
          answer: `頂点 $(${h1}, ${k1}) \\to (${h2}, ${k2})$ より、$x$ 軸方向に **$${h2 - h1}$**、$y$ 軸方向に **$${k2 - k1}$** だけ平行移動`,
        };
      }

      // mode === 'determine': 2次関数の決定（頂点・軸・3点・x軸交点・対称性）
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 頂点 (p, q) と通る1点 (x0, y0)
        const a = pick(rng, [-2, -1, 1, 2, 3]);
        const p = randNonZero(rng, -3, 3);
        const q = randNonZero(rng, -4, 4);
        const dx = pick(rng, [-2, -1, 1, 2]);
        const x0 = p + dx;
        const y0 = a * dx * dx + q;
        return {
          prompt: `頂点が点 $(${p}, ${q})$ で、点 $(${x0}, ${y0})$ を通る2次関数を求めよ。`,
          answer: `$y = a(x ${fmtSigned(-p)})^2 ${fmtSigned(q)}$ に代入して $a = ${a}$、よって **$y = ${fmtQuad(a, -2 * a * p, a * p * p + q)}$**`,
        };
      }
      if (sub === 1) {
        // x軸との2交点 (alpha, 0), (beta, 0) と通る1点
        const alpha = randInt(rng, -3, 1);
        const beta = alpha + randInt(rng, 2, 4);
        const a = pick(rng, [-2, -1, 1, 2]);
        const x0 = alpha + 1;
        const y0 = a * (x0 - alpha) * (x0 - beta);
        const b = -a * (alpha + beta);
        const c = a * alpha * beta;
        const prodTex = `${fmtShiftFactor('x', alpha)}${fmtShiftFactor('x', beta)}`;
        return {
          prompt: `グラフが $x$ 軸と2点 $(${alpha}, 0), \\ (${beta}, 0)$ で交わり、点 $(${x0}, ${y0})$ を通る2次関数を求めよ。`,
          answer: `$y = a${prodTex}$ より $a = ${a}$、よって **$y = ${fmtQuad(a, b, c)}$**`,
        };
      }
      // 3点 (0, c), (1, y1), (-1, y_1) を通る2次関数
      const a = pick(rng, [-2, -1, 1, 2, 3]);
      const b = randNonZero(rng, -4, 4);
      const c = randNonZero(rng, -5, 5);
      const y1 = a + b + c;
      const ym1 = a - b + c;
      return {
        prompt: `3点 $(0, ${c}), \\ (1, ${y1}), \\ (-1, ${ym1})$ を通る2次関数を求めよ。`,
        answer: `連立方程式を解いて **$y = ${fmtQuad(a, b, c)}$**`,
      };
    }

    case 'suc_h1_qf_maxmin_adv': {
      const mode = (params.mode as string) || 'cond_word';
      if (mode === 'cond_word') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 2変数条件付き最大最小: x + y = S (x>=0, y>=0) のとき xy の最大値 / x^2+y^2 の最小値
          const S = randInt(rng, 3, 9) * 2;
          const half = S / 2;
          const askSumSq = rng() < 0.5;
          if (askSumSq) {
            return {
              prompt: `$x + y = ${S}$ を満たす実数 $x, y$ について、$x^2 + y^2$ の最小値とそのときの $x, y$ の値を求めよ。`,
              answer: `$y = ${S} - x$ を代入し平方完成すると、$x = ${half}, \\ y = ${half}$ のとき最小値 **$${2 * half * half}$**`,
            };
          }
          return {
            prompt: `$x \\ge 0, \\ y \\ge 0, \\ x + y = ${S}$ のとき、$xy$ の最大値とそのときの $x, y$ の値を求めよ。`,
            answer: `$x(${S}-x) = -(x-${half})^2 + ${half * half}$ より、$x = ${half}, \\ y = ${half}$ のとき最大値 **$${half * half}$**`,
          };
        }
        if (sub === 1) {
          // 定義域での最大値・最小値から定数 c を決定
          const h = randInt(rng, 1, 3);
          const c = randNonZero(rng, -5, 6);
          const L = h - 1;
          const R = h + 2;
          // y = x^2 - 2hx + c = (x-h)^2 + c - h^2; min at x=h is c - h^2; max at x=R is 4 + c - h^2
          const minVal = c - h * h;
          const maxVal = 4 + minVal;
          const askMax = rng() < 0.5;
          if (askMax) {
            return {
              prompt: `関数 $y = x^2 - ${2 * h}x + c \\ (${L} \\le x \\le ${R})$ の最大値が $${maxVal}$ であるとき、定数 $c$ の値と最小値を求めよ。`,
              answer: `$x = ${R}$ で最大値より $c = ${c}$、最小値は $${minVal}$ ($x = ${h}$)`,
            };
          }
          return {
            prompt: `関数 $y = x^2 - ${2 * h}x + c \\ (${L} \\le x \\le ${R})$ の最小値が $${minVal}$ であるとき、定数 $c$ の値と最大値を求めよ。`,
            answer: `$x = ${h}$ で最小値より $c = ${c}$、最大値は $${maxVal}$ ($x = ${R}$)`,
          };
        }
        // 長方形の面積の最大値（文章題：周囲の長さ 2L）
        const halfP = randInt(rng, 6, 16) * 2;
        const side = halfP / 2;
        return {
          prompt: `長さ $${halfP * 2}\\text{ m}$ のひもで長方形の囲いを作るとき、長方形の面積の最大値と、そのときの縦・横の長さを求めよ。`,
          answer: `縦を $x$ とすると面積 $x(${halfP}-x) = -(x-${side})^2 + ${side * side}$ より、縦・横ともに $${side}\\text{ m}$ のとき最大値 **$${side * side}\\text{ m}^2$**`,
        };
      }

      if (mode === 'sub_2var') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 置き換え型4次関数の最小値: y = (x^2 - 2px)^2 - 2k(x^2 - 2px) + c
          const p = randInt(rng, 1, 3);
          // t = x^2 - 2px = (x-p)^2 - p^2 >= -p^2
          const tMin = -p * p;
          let tVert = tMin + randInt(rng, 1, 3); // vertex of g(t) is >= tMin
          if (tVert === 0) tVert = 1;
          const c = randInt(rng, 1, 6);
          // g(t) = (t - tVert)^2 + c - tVert^2 = t^2 - 2*tVert*t + c
          const minVal = c - tVert * tVert;
          const inner = `x^2 - ${2 * p}x`;
          const outer = fmtQuad(1, -2 * tVert, c, 't').replace(/t/g, `(${inner})`);
          const minStr = minVal === 0 ? '' : ` ${fmtSigned(minVal)}`;
          return {
            prompt: `$t = ${inner}$ とおいて、関数 $y = ${outer}$ の最小値を求めよ。`,
            answer: `$t = (x - ${p})^2 - ${p * p} \\ge ${tMin}$ で、$y = (t ${fmtSigned(-tVert)})^2${minStr}$ より、$t = ${tVert}$ のとき最小値 **$${minVal}$**`,
          };
        }
        if (sub === 1) {
          // 独立2変数2次式の最小値: P(x,y) = (x + k y)^2 + (y - m)^2 + c
          const k = randNonZero(rng, -2, 2);
          const m = randNonZero(rng, -4, 4);
          const c = randNonZero(rng, -5, 7);
          const expr = fmtTerms([
            [1, 'x^2'],
            [2 * k, 'xy'],
            [k * k + 1, 'y^2'],
            [-2 * m, 'y'],
            [m * m + c, ''],
          ]);
          const xAt = -k * m;
          return {
            prompt: `実数 $x, y$ がすべての値をとって変化するとき、$${expr}$ の最小値とそのときの $x, y$ の値を求めよ。`,
            answer: `$(x ${fmtSigned(k)}y)^2 + (y ${fmtSigned(-m)})^2 ${fmtSigned(c)}$ より、$x = ${xAt}, \\ y = ${m}$ のとき最小値 **$${c}$**`,
          };
        }
        // 円周条件 x^2 + y^2 = r^2 下での 2次式 2x + y^2 の最大・最小（隠れた変域 -r <= x <= r）
        const r = randInt(rng, 2, 5);
        const k = randInt(rng, 1, r); // vertex x = k is inside [-r, r]
        // 2kx + y^2 = -x^2 + 2kx + r^2 = -(x - k)^2 + k^2 + r^2
        const maxVal = k * k + r * r;
        const minVal = -r * r - 2 * k * r + r * r; // at x = -r -> -2kr
        return {
          prompt: `実数 $x, y$ が $x^2 + y^2 = ${r * r}$ を満たすとき、$${2 * k}x + y^2$ の最大値と最小値を求めよ。`,
          answer: `$y^2 = ${r * r} - x^2 \\ge 0$ より $-${r} \\le x \\le ${r}$。$-(x-${k})^2 + ${maxVal}$ より、最大値 **$${maxVal}$** ($x=${k}$)、最小値 **$${minVal}$** ($x=-${r}$)`,
        };
      }

      // mode === 'moving_axis': 文字 a を含む2次関数の最大・最小の場合分け
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        // 軸 x = a が動くときの最大値（下に凸なので中央 x = R/2 で3分岐！）
        const R = pick(rng, [2, 4, 6]);
        const mid = R / 2;
        const c = randInt(rng, 1, 5);
        return {
          prompt: `関数 $y = x^2 - 2ax + ${c} \\ (0 \\le x \\le ${R})$ の**最大値**を定数 $a$ の値で場合分けして求めよ。`,
          answer: `定義域の中央 $x = ${mid}$ と軸 $x = a$ を比較し、$a < ${mid}$ で $x=${R}$ のとき $${R * R + c} - ${2 * R}a$、$a = ${mid}$ で $x=0, ${R}$ のとき $${c}$、$a > ${mid}$ で $x=0$ のとき $${c}$`,
        };
      }
      // 定義域 0 <= x <= a (a > 0) の右端が動くときの最小値
      const h = randInt(rng, 1, 4);
      const c = randInt(rng, 1, 5);
      const minV = c - h * h;
      return {
        prompt: `$a > 0$ とする。関数 $y = x^2 - ${2 * h}x + ${c} \\ (0 \\le x \\le a)$ の**最小値**を $a$ の値で場合分けして求めよ。`,
        answer: `軸 $x = ${h}$ との位置関係より、$0 < a < ${h}$ のとき $a^2 - ${2 * h}a + ${c}$ ($x=a$)、$a \\ge ${h}$ のとき $${minV}$ ($x=${h}$)`,
      };
    }

    case 'suc_h1_qineq_adv': {
      const mode = (params.mode as string) || 'special_always';
      if (mode === 'special_always') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 特殊な2次不等式 (D = 0 / D < 0)
          const p = randNonZero(rng, -5, 5);
          const kind = pick(rng, ['sq_gt', 'sq_ge', 'sq_lt', 'sq_le', 'neg_gt', 'neg_le'] as const);
          if (kind === 'sq_gt') {
            return {
              prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p)} > 0$ を解け。`,
              answer: `$(x ${fmtSigned(-p)})^2 > 0$ より **$${p}$ 以外のすべての実数**`,
            };
          }
          if (kind === 'sq_ge') {
            return {
              prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p)} \\ge 0$ を解け。`,
              answer: `$(x ${fmtSigned(-p)})^2 \\ge 0$ より **すべての実数**`,
            };
          }
          if (kind === 'sq_lt') {
            return {
              prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p)} < 0$ を解け。`,
              answer: `$(x ${fmtSigned(-p)})^2 < 0$ より **解なし**`,
            };
          }
          if (kind === 'sq_le') {
            return {
              prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p)} \\le 0$ を解け。`,
              answer: `$(x ${fmtSigned(-p)})^2 \\le 0$ より **$x = ${p}$**`,
            };
          }
          const q = randInt(rng, 1, 5);
          if (kind === 'neg_gt') {
            return {
              prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p + q)} > 0$ を解け。`,
              answer: `$D < 0$（下に凸で常に正）より **すべての実数**`,
            };
          }
          return {
            prompt: `2次不等式 $${fmtQuad(1, -2 * p, p * p + q)} \\le 0$ を解け。`,
            answer: `$D < 0$（下に凸で常に正）より **解なし**`,
          };
        }
        if (sub === 1) {
          // すべての実数 x について x^2 + kx + m > 0 が成り立つ条件 (D < 0)
          const r = randInt(rng, 1, 5);
          const m = r * r;
          // k^2 - 4m < 0 => -2r < k < 2r
          return {
            prompt: `すべての実数 $x$ について、2次不等式 $x^2 + kx + ${m} > 0$ が成り立つような定数 $k$ の値の範囲を求めよ。`,
            answer: `判別式 $D = k^2 - ${4 * m} < 0$ より **$-${2 * r} < k < ${2 * r}$**`,
          };
        }
        // 2次不等式の解から係数 a, b を決定
        const r1 = pick(rng, [-4, -3, -2, -1, 1, 2]);
        let r2 = r1 + randInt(rng, 2, 5);
        if (r2 === 0) r2 = 1;
        const coef = pick(rng, [1, 2, -1]);
        const b = -coef * (r1 + r2);
        const c = coef * r1 * r2;
        const facProd = `${fmtShiftFactor('x', r1)}${fmtShiftFactor('x', r2)}`;
        if (coef === -1) {
          return {
            prompt: `2次不等式 $ax^2 + bx ${fmtSigned(c)} > 0$ の解が $${r1} < x < ${r2}$ であるとき、定数 $a, b$ の値を求めよ。`,
            answer: `$-${facProd} > 0$ と比較して **$a = ${coef}, \\ b = ${b}$**`,
          };
        }
        return {
          prompt: `2次不等式 $x^2 + ax + b < 0$ の解が $${r1} < x < ${r2}$ であるとき、定数 $a, b$ の値を求めよ。`,
          answer: `$${facProd} < 0$ より **$a = ${-(r1 + r2)}, \\ b = ${r1 * r2}$**`,
        };
      }

      if (mode === 'common_interval') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 共通解問題: x^2 + kx + b1 = 0 と x^2 + b2 x + k = 0 がただ1つの共通解をもつ
          // (x - r)(x - s) = x^2 - (r+s)x + rs vs x^2 + ax + k = 0
          // Classic symmetric form: x^2 + k x + m = 0 and x^2 + m x + k = 0 (k != m) -> (k-m)(x-1)=0 => common root x=1, 1+k+m=0 => k = -m - 1
          const m = randNonZero(rng, -6, 6);
          if (m === 1) {
            return {
              prompt: '2つの2次方程式 $x^2 + kx + 2 = 0$ と $x^2 + 2x + k = 0$ がただ1つの共通解をもつとき、定数 $k$ の値とその共通解を求めよ。',
              answer: '辺々引いて $(k-2)(x-1)=0$。$k \\ne 2$ より共通解 $x = 1$、代入して **$k = -3$**',
            };
          }
          const kAns = -(m + 1);
          // avoid kAns === m (which happens when 2m = -1, impossible for int)
          return {
            prompt: `2つの2次方程式 $x^2 + kx ${fmtSigned(m)} = 0$ と $x^2 ${fmtSigned(m)}x + k = 0$ がただ1つの共通解をもつとき、定数 $k$ の値とその共通解を求めよ。`,
            answer: `辺々引いて $(k ${fmtSigned(-m)})(x - 1) = 0$。$k \\ne ${m}$ より共通解 **$x = 1$**、代入して **$k = ${kAns}$**`,
          };
        }
        if (sub === 1) {
          // 区間限定で常に成り立つ2次不等式: 0 <= x <= R で常に x^2 - 2px + k > 0 (頂点 p が区間内)
          const p = randInt(rng, 1, 3);
          const R = p + randInt(rng, 1, 3);
          // min at x = p is k - p^2 > 0 => k > p^2
          const askLe = rng() < 0.4;
          if (askLe) {
            // 0 <= x <= R で常に x^2 - 2px + k <= 0 <=> max(f(0), f(R)) <= 0
            // f(0) = k, f(R) = R^2 - 2pR + k; since R >= p+1, compare 0 vs R^2 - 2pR = R(R - 2p)
            const fRshift = R * (R - 2 * p);
            const maxShift = Math.max(0, fRshift);
            return {
              prompt: `$0 \\le x \\le ${R}$ のすべての $x$ について $x^2 - ${2 * p}x + k \\le 0$ が成り立つ定数 $k$ の値の範囲を求めよ。`,
              answer: `下に凸なので両端が $0$ 以下（$f(0) \\le 0$ かつ $f(${R}) \\le 0$）より **$k \\le ${-maxShift}$**`,
            };
          }
          return {
            prompt: `$0 \\le x \\le ${R}$ のすべての $x$ について $x^2 - ${2 * p}x + k > 0$ が成り立つ定数 $k$ の値の範囲を求めよ。`,
            answer: `区間内の最小値（頂点 $x = ${p}$ の値 $k - ${p * p}$）が正より **$k > ${p * p}$**`,
          };
        }
        // 文字係数2次不等式 (x - a)(x - b) < 0 の場合分け
        const c = randInt(rng, 1, 5);
        return {
          prompt: `$a$ を定数とするとき、$x$ についての2次不等式 $(x - a)(x - ${c}) < 0$ を解け。`,
          answer: `$a < ${c}$ のとき $a < x < ${c}$、$a = ${c}$ のとき解なし、$a > ${c}$ のとき $${c} < x < a$`,
        };
      }

      // mode === 'sim_line_seg': 切り取る線分の長さ・放物線と直線の共有点・連立2次不等式・解の配置拡張
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 放物線が x軸から切り取る線分の長さ |β - α|
        const r1 = randInt(rng, -3, 2);
        const len = randInt(rng, 3, 8);
        const r2 = r1 + len;
        return {
          prompt: `2次関数 $y = ${fmtQuad(1, -(r1 + r2), r1 * r2)}$ のグラフが $x$ 軸から切り取る線分の長さを求めよ。`,
          answer: `$x$ 軸との交点は $x = ${r1}, ${r2}$ より、長さは $${r2} - (${r1}) = ${len}$`,
        };
      }
      if (sub === 1) {
        // 放物線 y = x^2 + ax + b と直線 y = mx + k が接する条件 (D = 0)
        const p = randNonZero(rng, -4, 4);
        const m = randNonZero(rng, -3, 3);
        // x^2 + (m - 2p)x + c = m x + k => x^2 - 2px + (c - k) = 0 => k = c - p^2
        const c = randInt(rng, 1, 7);
        const kAns = c - p * p;
        return {
          prompt: `放物線 $y = ${fmtQuad(1, m - 2 * p, c)}$ と直線 $y = ${fmtLinear(m, 0)} + k$ が接するとき、定数 $k$ の値を求めよ。`,
          answer: `連立した $x^2 ${fmtSigned(-2 * p)}x + ${c} - k = 0$ の判別式 $D = 0$ より **$k = ${kAns}$**`,
        };
      }
      // 解の配置拡張（1つが正、1つが負 => f(0) < 0 / pより小さい解と大きい解 => f(p) < 0）
      const p = randInt(rng, 0, 3);
      const b = randNonZero(rng, -5, 5);
      // f(x) = x^2 + bx + k = 0 has one root < p and one root > p <=> f(p) < 0 <=> p^2 + bp + k < 0 <=> k < -(p^2 + bp)
      const lim = -(p * p + b * p);
      const quadLead = fmtQuad(1, b, 0);
      if (p === 0) {
        return {
          prompt: `2次方程式 $${quadLead} + k = 0$ が正の解と負の解を1つずつもつとき、定数 $k$ の値の範囲を求めよ。`,
          answer: `下に凸より $f(0) < 0$ が必要十分、よって **$k < 0$**`,
        };
      }
      return {
        prompt: `2次方程式 $${quadLead} + k = 0$ が $${p}$ より大きい解と $${p}$ より小さい解を1つずつもつとき、定数 $k$ の値の範囲を求めよ。`,
        answer: `下に凸より $f(${p}) < 0$ が必要十分。$${p * p + b * p} + k < 0$ より **$k < ${lim}$**`,
      };
    }

    // =========================================================================
    // 数学Ⅰ 第4章 図形と計量（サクシード完全補完）
    // =========================================================================
    case 'suc_h1_trig_eq': {
      const mode = (params.mode as string) || 'eq_ineq';
      if (mode === 'eq_ineq') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 三角方程式・三角不等式 (0° <= θ <= 180°)
          const bank: GeneratedProblem[] = [
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、$\\sin\\theta = \\frac{1}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 30^\\circ, \\ 150^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、$\\sin\\theta = \\frac{\\sqrt{3}}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 60^\\circ, \\ 120^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、$\\cos\\theta = -\\frac{1}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 120^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、$\\cos\\theta = -\\frac{\\sqrt{3}}{2}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 150^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、$\\tan\\theta = -\\sqrt{3}$ を満たす $\\theta$ を求めよ。', answer: '$\\theta = 120^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、不等式 $\\sin\\theta > \\frac{1}{2}$ を解け。', answer: '$30^\\circ < \\theta < 150^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、不等式 $\\sin\\theta \\le \\frac{\\sqrt{3}}{2}$ を解け。', answer: '$0^\\circ \\le \\theta \\le 60^\\circ, \\ 120^\\circ \\le \\theta \\le 180^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、不等式 $\\cos\\theta < -\\frac{1}{\\sqrt{2}}$ を解け。', answer: '$135^\\circ < \\theta \\le 180^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、不等式 $\\cos\\theta \\ge \\frac{1}{2}$ を解け。', answer: '$0^\\circ \\le \\theta \\le 60^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、不等式 $\\tan\\theta \\ge \\sqrt{3}$ を解け。', answer: '$60^\\circ \\le \\theta < 90^\\circ$' },
            { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、不等式 $\\tan\\theta < 1$ を解け。', answer: '$0^\\circ \\le \\theta < 45^\\circ, \\ 90^\\circ < \\theta \\le 180^\\circ$' },
          ];
          return pick(rng, bank);
        }
        if (sub === 1) {
          // 90°-θ, 180°-θ の公式を用いた式の値
          const deg = randInt(rng, 10, 40);
          const comp = 90 - deg;
          const kind = randInt(rng, 0, 2);
          if (kind === 0) {
            return {
              prompt: `三角比の性質を用いて $\\sin^2 ${deg}^\\circ + \\sin^2 ${comp}^\\circ$ の値を求めよ。`,
              answer: `$\\sin ${comp}^\\circ = \\cos ${deg}^\\circ$ より $\\sin^2 ${deg}^\\circ + \\cos^2 ${deg}^\\circ = 1$`,
            };
          }
          if (kind === 1) {
            return {
              prompt: `三角比の性質を用いて $\\sin ${deg}^\\circ \\cos ${comp}^\\circ + \\cos ${deg}^\\circ \\sin ${comp}^\\circ$ の値を求めよ。`,
              answer: `$\\cos ${comp}^\\circ = \\sin ${deg}^\\circ, \\ \\sin ${comp}^\\circ = \\cos ${deg}^\\circ$ より $\\sin^2 ${deg}^\\circ + \\cos^2 ${deg}^\\circ = 1$`,
            };
          }
          return {
            prompt: `三角比の性質を用いて $\\tan ${deg}^\\circ \\tan ${comp}^\\circ$ の値を求めよ。`,
            answer: `$\\tan ${comp}^\\circ = \\frac{1}{\\tan ${deg}^\\circ}$ より **$1$**`,
          };
        }
        // 直線の傾きと x 軸の正の向きとのなす角・2直線のなす鋭角
        const slopeBank: GeneratedProblem[] = [
          { prompt: '直線 $y = \\sqrt{3}x$ と直線 $y = x$ のなす鋭角を求めよ。', answer: '$60^\\circ - 45^\\circ = 15^\\circ$' },
          { prompt: '直線 $y = x$ と直線 $y = -\\sqrt{3}x$ のなす鋭角を求めよ。', answer: '$120^\\circ - 45^\\circ = 75^\\circ$' },
          { prompt: '直線 $y = -x$ と直線 $y = \\frac{1}{\\sqrt{3}}x$ のなす鋭角を求めよ。', answer: '$180^\\circ - (135^\\circ - 30^\\circ) = 75^\\circ$' },
          { prompt: '直線 $y = \\sqrt{3}x$ と直線 $y = -\\frac{1}{\\sqrt{3}}x$ のなす角を求めよ。', answer: '$150^\\circ - 60^\\circ = 90^\\circ$' },
          { prompt: '直線 $y = -x + 3$ と $x$ 軸の正の向きとのなす角 $\\theta$ を求めよ。', answer: '$\\tan\\theta = -1$ より **$\\theta = 135^\\circ$**' },
          { prompt: '直線 $y = -\\sqrt{3}x + 1$ と $x$ 軸の正の向きとのなす角 $\\theta$ を求めよ。', answer: '$\\tan\\theta = -\\sqrt{3}$ より **$\\theta = 120^\\circ$**' },
        ];
        return pick(rng, slopeBank);
      }

      // mode === 'sym_quad': sinθ+cosθの対称式 & 2次三角方程式 & 1+tan^2=1/cos^2
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // sinθ + cosθ = p/q のとき sinθcosθ や sin^3θ+cos^3θ
        const pairs: Array<[number, number]> = [
          [1, 2],
          [1, 3],
          [1, 4],
          [1, 5],
          [2, 3],
          [3, 5],
          [2, 5],
        ];
        const [p, q] = pick(rng, pairs);
        const isMinus = rng() < 0.4;
        // (sin ± cos)^2 = 1 ± 2 sc = p^2/q^2
        const scNum = isMinus ? q * q - p * p : p * p - q * q;
        const scDen = 2 * q * q;
        const op = isMinus ? '-' : '+';
        return {
          prompt: `$0^\\circ \\le \\theta \\le 180^\\circ$ で $\\sin\\theta ${op} \\cos\\theta = \\frac{${p}}{${q}}$ のとき、$\\sin\\theta\\cos\\theta$ の値を求めよ。`,
          answer: `両辺を2乗して $1 ${op} 2\\sin\\theta\\cos\\theta = \\frac{${p * p}}{${q * q}}$ より **$${fmtFrac(scNum, scDen)}$**`,
        };
      }
      if (sub === 1) {
        // tanθ = ±k から sinθ, cosθ（1+tan^2θ = 1/cos^2θ）
        const k = randInt(rng, 2, 5);
        const isNeg = rng() < 0.45;
        const denomSq = 1 + k * k;
        const rt = simplifySqrt(denomSq).tex;
        if (isNeg) {
          return {
            prompt: `$0^\\circ \\le \\theta \\le 180^\\circ$ で $\\tan\\theta = -${k}$ のとき、$\\cos\\theta$ と $\\sin\\theta$ を求めよ。`,
            answer: `$90^\\circ < \\theta < 180^\\circ$ より $\\cos\\theta = -\\frac{1}{${rt}}, \\ \\sin\\theta = \\frac{${k}}{${rt}}$`,
          };
        }
        return {
          prompt: `$0^\\circ \\le \\theta \\le 180^\\circ$ で $\\tan\\theta = ${k}$ のとき、$\\cos\\theta$ と $\\sin\\theta$ を求めよ。`,
          answer: `$0^\\circ < \\theta < 90^\\circ$ より $\\cos\\theta = \\frac{1}{${rt}}, \\ \\sin\\theta = \\frac{${k}}{${rt}}$`,
        };
      }
      // 2次三角方程式・最大最小 (0° <= θ <= 180°)
      const quadBank: GeneratedProblem[] = [
        { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、方程式 $2\\cos^2\\theta - \\cos\\theta - 1 = 0$ を解け。', answer: '$(\\cos\\theta - 1)(2\\cos\\theta + 1) = 0$ より **$\\theta = 0^\\circ, \\ 120^\\circ$**' },
        { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、方程式 $2\\sin^2\\theta - 3\\sin\\theta + 1 = 0$ を解け。', answer: '$(\\sin\\theta - 1)(2\\sin\\theta - 1) = 0$ より **$\\theta = 30^\\circ, \\ 90^\\circ, \\ 150^\\circ$**' },
        { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、方程式 $2\\cos^2\\theta + 3\\sin\\theta - 3 = 0$ を解け。', answer: '$2\\sin^2\\theta - 3\\sin\\theta + 1 = 0$ より **$\\theta = 30^\\circ, \\ 90^\\circ, \\ 150^\\circ$**' },
        { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、方程式 $2\\sin^2\\theta + \\cos\\theta - 1 = 0$ を解け。', answer: '$2\\cos^2\\theta - \\cos\\theta - 1 = 0$ より **$\\theta = 0^\\circ, \\ 120^\\circ$**' },
        { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、関数 $y = \\sin^2\\theta + \\cos\\theta$ の最大値と最小値を求めよ。', answer: '$y = -\\left(\\cos\\theta - \\frac{1}{2}\\right)^2 + \\frac{5}{4}$ より、最大値 $\\frac{5}{4}$ ($\\theta=60^\\circ$)、最小値 $-1$ ($\\theta=180^\\circ$)' },
        { prompt: '$0^\\circ \\le \\theta \\le 180^\\circ$ のとき、関数 $y = \\sin^2\\theta - \\cos\\theta$ の最大値と最小値を求めよ。', answer: '$y = -\\left(\\cos\\theta + \\frac{1}{2}\\right)^2 + \\frac{5}{4}$ より、最大値 $\\frac{5}{4}$ ($\\theta=120^\\circ$)、最小値 $-1$ ($\\theta=0^\\circ$)' },
      ];
      return pick(rng, quadBank);
    }

    case 'suc_h1_trig_geo': {
      const mode = (params.mode as string) || 'cos_shape';
      if (mode === 'cos_shape') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 3辺の長さから cosA と角の大きさ（60° or 120°になる有名な3辺組）
          const sets: Array<[number, number, number, number]> = [
            [7, 5, 3, 120], // 7^2 = 5^2+3^2+15
            [7, 8, 3, 60], // 7^2 = 8^2+3^2-24 -> 64+9-24=49 (opposite 7 is 60°)
            [7, 8, 5, 60], // 7^2 = 8^2+5^2-40 -> 89-40=49
            [13, 8, 7, 120], // 13^2 = 64+49+56 = 169
            [13, 15, 7, 60], // 225+49-105 = 169
            [19, 16, 5, 120], // 256+25+80 = 361
            [14, 10, 6, 120],
          ];
          const [a, b, c, deg] = pick(rng, sets);
          const askSinRatio = rng() < 0.45;
          if (askSinRatio) {
            return {
              prompt: `$\\triangle\\mathrm{ABC}$ で $\\sin A : \\sin B : \\sin C = ${a} : ${b} : ${c}$ のとき、角 $A$ の大きさを求めよ。`,
              answer: `正弦定理 $a:b:c = ${a}:${b}:${c}$ と余弦定理より $\\cos A = ${deg === 60 ? '\\frac{1}{2}' : '-\\frac{1}{2}'}$、よって **$A = ${deg}^\\circ$**`,
            };
          }
          return {
            prompt: `$\\triangle\\mathrm{ABC}$ で $a = ${a}, \\ b = ${b}, \\ c = ${c}$ のとき、角 $A$ の大きさを求めよ。`,
            answer: `余弦定理より $\\cos A = ${deg === 60 ? '\\frac{1}{2}' : '-\\frac{1}{2}'}$、よって **$A = ${deg}^\\circ$**`,
          };
        }
        if (sub === 1) {
          // 鋭角・直角・鈍角三角形の判定
          const a = randInt(rng, 4, 9);
          const b = randInt(rng, 4, 9);
          const cMin = Math.max(a, b);
          const c = randInt(rng, cMin, Math.min(a + b - 1, cMin + 4));
          const diff = a * a + b * b - c * c;
          const kind = diff > 0 ? '鋭角三角形' : diff === 0 ? '直角三角形' : '鈍角三角形';
          const cmp = diff > 0 ? '<' : diff === 0 ? '=' : '>';
          return {
            prompt: `3辺の長さが $${a}, \\ ${b}, \\ ${c}$ である三角形は、鋭角三角形・直角三角形・鈍角三角形のいずれか。`,
            answer: `最大辺の2乗 $${c * c} ${cmp} ${a}^2 + ${b}^2 = ${a * a + b * b}$ より **${kind}**`,
          };
        }
        // 三角形の形状決定（正弦・余弦定理を辺に直す）
        const shapeBank: GeneratedProblem[] = [
          { prompt: '$\\triangle\\mathrm{ABC}$ で $a\\sin A + b\\sin B = c\\sin C$ が成り立つとき、どのような三角形か。', answer: '$a^2 + b^2 = c^2$ より **$C = 90^\\circ$ の直角三角形**' },
          { prompt: '$\\triangle\\mathrm{ABC}$ で $\\sin C = \\cos B \\sin A$ が成り立つとき、どのような三角形か。', answer: '$b^2 + c^2 = a^2$ より **$A = 90^\\circ$ の直角三角形**' },
          { prompt: '$\\triangle\\mathrm{ABC}$ で $a\\cos B = b\\cos A$ が成り立つとき、どのような三角形か。', answer: '$a^2 = b^2$ より **$a = b$ の二等辺三角形**' },
          { prompt: '$\\triangle\\mathrm{ABC}$ で $a\\cos A = b\\cos B$ が成り立つとき、どのような三角形か。', answer: '$(a^2-b^2)(a^2+b^2-c^2)=0$ より **$a=b$ の二等辺三角形または $C=90^\\circ$ の直角三角形**' },
          { prompt: '$\\triangle\\mathrm{ABC}$ で $b\\cos A + a\\cos B = b$ が成り立つとき、どのような三角形か。', answer: '$2c^2 = 2bc$ より **$b = c$ の二等辺三角形**' },
          { prompt: '$\\triangle\\mathrm{ABC}$ で $\\sin A = 2\\cos B \\sin C$ が成り立つとき、どのような三角形か。', answer: '$a^2 = c^2 + a^2 - b^2 \\implies b = c$ より **$b = c$ の二等辺三角形**' },
        ];
        return pick(rng, shapeBank);
      }

      if (mode === 'quad_inrad') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 角の二等分線 AD の長さ（A=120°または60°で面積分割）
          const b = randInt(rng, 2, 7);
          const c = randInt(rng, 2, 7);
          const is120 = rng() < 0.55;
          if (is120) {
            // 1/2 bc sin120 = 1/2 (b+c) AD sin60 => AD = bc / (b+c)
            return {
              prompt: `$\\triangle\\mathrm{ABC}$ で $b = ${b}, \\ c = ${c}, \\ A = 120^\\circ$ とする。$\\angle\\mathrm{A}$ の二等分線と辺 $\\mathrm{BC}$ の交点を $\\mathrm{D}$ とするとき、線分 $\\mathrm{AD}$ の長さを求めよ。`,
              answer: `面積分割 $\\triangle\\mathrm{ABC} = \\triangle\\mathrm{ABD} + \\triangle\\mathrm{ACD}$ より $\\displaystyle \\mathrm{AD} = \\frac{bc}{b+c} = ${fmtFrac(b * c, b + c)}$`,
            };
          }
          // A = 60° => AD = bc*sqrt(3) / (b+c)
          return {
            prompt: `$\\triangle\\mathrm{ABC}$ で $b = ${b}, \\ c = ${c}, \\ A = 60^\\circ$ とする。$\\angle\\mathrm{A}$ の二等分線と辺 $\\mathrm{BC}$ の交点を $\\mathrm{D}$ とするとき、線分 $\\mathrm{AD}$ の長さを求めよ。`,
            answer: `面積分割より $\\displaystyle \\mathrm{AD} = \\frac{bc\\sqrt{3}}{b+c} = ${fmtFrac(b * c, b + c)}\\sqrt{3}$`,
          };
        }
        if (sub === 1) {
          // ヘロンの公式・3辺から面積 S と内接円半径 r
          const tris: Array<[number, number, number]> = [
            [5, 6, 7],
            [4, 5, 7],
            [7, 8, 9],
            [3, 6, 7],
            [5, 7, 8],
            [6, 8, 10],
            [5, 12, 13],
            [13, 14, 15],
          ];
          const [a, b, c] = pick(rng, tris);
          const s = (a + b + c) / 2; // all sums are even here!
          const prod = s * (s - a) * (s - b) * (s - c);
          const areaRt = simplifySqrt(prod);
          // r = S / s = areaRt.out / s * sqrt(areaRt.inside)
          const rCoef = fmtFrac(areaRt.out, s);
          const rTex = areaRt.inside === 1 ? rCoef : rCoef === '1' ? `\\sqrt{${areaRt.inside}}` : `${rCoef}\\sqrt{${areaRt.inside}}`;
          const askR = rng() < 0.5;
          if (askR) {
            return {
              prompt: `3辺の長さが $a=${a}, \\ b=${b}, \\ c=${c}$ である $\\triangle\\mathrm{ABC}$ の内接円の半径 $r$ を求めよ。`,
              answer: `面積 $S = ${areaRt.tex}$、$S = \\frac{1}{2}r(${a + b + c})$ より **$r = ${rTex}$**`,
            };
          }
          return {
            prompt: `ヘロンの公式（または余弦定理）を用いて、3辺の長さが $a=${a}, \\ b=${b}, \\ c=${c}$ である $\\triangle\\mathrm{ABC}$ の面積 $S$ を求めよ。`,
            answer: `$s = ${s}$ より $S = \\sqrt{${s}\\cdot ${s - a}\\cdot ${s - b}\\cdot ${s - c}} = ${areaRt.tex}$`,
          };
        }
        // 対角線の長さ p, q となす角 θ から四角形の面積 S = 1/2 pq sinθ
        const p = randInt(rng, 4, 12);
        const q = randInt(rng, 4, 12);
        const deg = pick(rng, [30, 45, 60, 120, 135, 150]);
        if (deg === 30 || deg === 150) {
          return {
            prompt: `四角形 $\\mathrm{ABCD}$ の2つの対角線の長さが $\\mathrm{AC}=${p}, \\ \\mathrm{BD}=${q}$ で、そのなす角が $${deg}^\\circ$ のとき、四角形 $\\mathrm{ABCD}$ の面積 $S$ を求めよ。`,
            answer: `$\\displaystyle S = \\frac{1}{2}\\cdot ${p}\\cdot ${q}\\sin ${deg}^\\circ = ${fmtFrac(p * q, 4)}$`,
          };
        }
        if (deg === 45 || deg === 135) {
          return {
            prompt: `四角形 $\\mathrm{ABCD}$ の2つの対角線の長さが $\\mathrm{AC}=${p}, \\ \\mathrm{BD}=${q}$ で、そのなす角が $${deg}^\\circ$ のとき、四角形 $\\mathrm{ABCD}$ の面積 $S$ を求めよ。`,
            answer: `$\\displaystyle S = \\frac{1}{2}\\cdot ${p}\\cdot ${q}\\sin ${deg}^\\circ = ${fmtFrac(p * q, 4)}\\sqrt{2}$`,
          };
        }
        return {
          prompt: `四角形 $\\mathrm{ABCD}$ の2つの対角線の長さが $\\mathrm{AC}=${p}, \\ \\mathrm{BD}=${q}$ で、そのなす角が $${deg}^\\circ$ のとき、四角形 $\\mathrm{ABCD}$ の面積 $S$ を求めよ。`,
          answer: `$\\displaystyle S = \\frac{1}{2}\\cdot ${p}\\cdot ${q}\\sin ${deg}^\\circ = ${fmtFrac(p * q, 4)}\\sqrt{3}$`,
        };
      }

      // mode === 'space_trig': 測量（塔の高さ）・直交四面体の体積と垂線OH・円錐側面の最短距離
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 塔の高さ（30°からd近づいて45° -> h = d/(sqrt(3)-1) = d(sqrt(3)+1)/2）
        const halfD = randInt(rng, 5, 20);
        const d = halfD * 2;
        return {
          prompt: `ある地点 $\\mathrm{A}$ から塔の先端を見上げた角（仰角）が $30^\\circ$、塔に向かって水平に $${d}\\text{ m}$ 近づいた地点 $\\mathrm{B}$ からの仰角が $45^\\circ$ であった。塔の高さを求めよ。`,
          answer: `高さを $h$ とすると $\\sqrt{3}h - h = ${d}$ より **$${halfD}(\\sqrt{3} + 1)\\text{ m}$**`,
        };
      }
      if (sub === 1) {
        // 直交四面体 OABC (OA=a, OB=b, OC=c が互いに垂直) の体積と垂線 OH
        const triples: Array<[number, number, number]> = [
          [1, 2, 2],
          [2, 3, 6],
          [1, 4, 8],
          [2, 6, 3],
          [3, 4, 12],
        ];
        const [a, b, c] = pick(rng, triples);
        // V = abc/6, 1/OH^2 = 1/a^2 + 1/b^2 + 1/c^2 => S = 1/2 * sqrt((ab)^2 + (bc)^2 + (ca)^2)
        const s2 = a * a * b * b + b * b * c * c + c * c * a * a;
        const sRt = simplifySqrt(s2); // all triples give integer!
        // OH = abc / sqrt((ab)^2+(bc)^2+(ca)^2)
        return {
          prompt: `3辺 $\\mathrm{OA}=${a}, \\ \\mathrm{OB}=${b}, \\ \\mathrm{OC}=${c}$ が互いに垂直な四面体 $\\mathrm{OABC}$ において、体積 $V$ と、頂点 $\\mathrm{O}$ から平面 $\\mathrm{ABC}$ に下ろした垂線 $\\mathrm{OH}$ の長さを求めよ。`,
          answer: `$V = ${fmtFrac(a * b * c, 6)}$、$\\triangle\\mathrm{ABC} = ${fmtFrac(sRt.out, 2)}$ より **$\\mathrm{OH} = ${fmtFrac(a * b * c, sRt.out)}$**`,
        };
      }
      // 展開図の最短距離（底面半径 r, 母線 R = 3r または 4r -> 中心角 120° or 90°）
      const r = randInt(rng, 2, 5);
      const mult = pick(rng, [3, 4] as const);
      const R = r * mult; // 中心角 360/mult => 120° or 90°
      if (mult === 4) {
        // 中心角 90°, 母線 R で1周戻る => R*sqrt(2)
        return {
          prompt: `底面の半径が $${r}$、母線の長さが $${R}$ の直円錐で、底面の円周上の点 $\\mathrm{A}$ から側面を1周して $\\mathrm{A}$ に戻る最短距離を求めよ。`,
          answer: `展開した扇形の中心角は $90^\\circ$ より、最短距離は **$${R}\\sqrt{2}$**`,
        };
      }
      // mult === 3 -> 中心角 120°, 母線 R で1周 => R*sqrt(3)
      return {
        prompt: `底面の半径が $${r}$、母線の長さが $${R}$ の直円錐で、底面の円周上の点 $\\mathrm{A}$ から側面を1周して $\\mathrm{A}$ に戻る最短距離を求めよ。`,
        answer: `展開した扇形の中心角は $120^\\circ$ より、余弦定理から最短距離は **$${R}\\sqrt{3}$**`,
      };
    }

    // =========================================================================
    // 数学Ⅰ 第5章 データの分析（サクシード完全補完）
    // =========================================================================
    case 'suc_h1_data_basic': {
      const mode = (params.mode as string) || 'quartiles';
      if (mode === 'quartiles') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 9個のデータから Q1, Q2, Q3, 四分位範囲, 四分位偏差
          const base = randInt(rng, 10, 30);
          const gaps = Array.from({ length: 8 }, () => randInt(rng, 2, 6));
          const sorted = [base];
          for (const g of gaps) sorted.push(sorted[sorted.length - 1] + g);
          // 9 elements: Q2 = sorted[4], lower = 0..3 -> Q1 = (s[1]+s[2])/2, upper = 5..8 -> Q3 = (s[6]+s[7])/2
          const q1 = (sorted[1] + sorted[2]) / 2;
          const q2 = sorted[4];
          const q3 = (sorted[6] + sorted[7]) / 2;
          const iqr = q3 - q1;
          return {
            prompt: `小さい順に並んだ $9$ 個のデータ $${sorted.join(', \\ ')}$ について、第1四分位数 $Q_1$、中央値 $Q_2$、第3四分位数 $Q_3$ と四分位範囲を求めよ。`,
            answer: `$Q_1 = ${q1}, \\ Q_2 = ${q2}, \\ Q_3 = ${q3}$、四分位範囲 **$${iqr}$**`,
          };
        }
        // 外れ値の判定: Q3 + 1.5 * IQR と最大値の比較
        const q1 = randInt(rng, 40, 60);
        const iqr = randInt(rng, 4, 10) * 2; // even so 1.5*iqr is integer!
        const q3 = q1 + iqr;
        const threshold = q3 + 1.5 * iqr;
        const isOutlier = rng() < 0.55;
        const maxVal = isOutlier ? threshold + randInt(rng, 2, 10) : threshold - randInt(rng, 1, 6);
        return {
          prompt: `あるデータで第1四分位数が $Q_1 = ${q1}$、第3四分位数が $Q_3 = ${q3}$、最大値が $${maxVal}$ であった。最大値 $${maxVal}$ は外れ値（$Q_3 + 1.5\\times\\text{四分位範囲}$ 以上）といえるか。`,
          answer: `$Q_3 + 1.5(${iqr}) = ${threshold}$ と比較し、$${maxVal} ${isOutlier ? '\\ge' : '<'} ${threshold}$ より**${isOutlier ? '外れ値である' : '外れ値ではない'}**`,
        };
      }

      // mode === 'combine_var': 2群の合成平均・合成分散 & 未知数aの中央値場合分け
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        // 2群の合成平均と合成分散
        const n1 = pick(rng, [4, 5, 6, 8, 10]);
        const n2 = pick(rng, [4, 5, 6, 10, 12]);
        const m1 = randInt(rng, 3, 7);
        const m2 = m1 + randInt(rng, 2, 5);
        const v1 = randInt(rng, 2, 8);
        const v2 = randInt(rng, 2, 9);
        const N = n1 + n2;
        const meanNum = n1 * m1 + n2 * m2;
        if (meanNum % N === 0) {
          const M = meanNum / N;
          const sqSum = n1 * (v1 + m1 * m1) + n2 * (v2 + m2 * m2);
          const varNum = sqSum - N * M * M;
          return {
            prompt: `$${N}$ 個のデータがあり、うち $${n1}$ 個は平均値 $${m1}$・分散 $${v1}$、残りの $${n2}$ 個は平均値 $${m2}$・分散 $${v2}$ である。全体の平均値と分散を求めよ。`,
            answer: `全体の平均値 $${M}$、2乗の平均から全体の分散は **$${fmtFrac(varNum, N)}$**`,
          };
        }
        // Guarantee integer M using equal group sizes n1 = n2 = k, m2 = m1 + 2d
        const k = randInt(rng, 4, 10);
        const d = randInt(rng, 1, 3);
        const mu1 = randInt(rng, 3, 7);
        const mu2 = mu1 + 2 * d;
        const M = mu1 + d;
        const sqSum = k * (v1 + mu1 * mu1) + k * (v2 + mu2 * mu2);
        const varNum = sqSum - 2 * k * M * M;
        return {
          prompt: `$${2 * k}$ 個のデータがあり、うち $${k}$ 個は平均値 $${mu1}$・分散 $${v1}$、残りの $${k}$ 個は平均値 $${mu2}$・分散 $${v2}$ である。全体の平均値と分散を求めよ。`,
          answer: `全体の平均値 $${M}$、2乗の平均から全体の分散は **$${fmtFrac(varNum, 2 * k)}$**`,
        };
      }
      // 8個のデータ（うち1個が未知整数 a）で中央値が何通り考えられるか
      const base = randInt(rng, 15, 35);
      const s = [base, base + 3, base + 5, base + 9, base + 14, base + 17, base + 20];
      // a以外の7個：s[2]=3番目, s[3]=4番目(中央), s[4]=5番目
      // a <= s[2]: med = (s[2]+s[3])/2; a >= s[4]: med = (s[3]+s[4])/2;
      // s[2]+1 <= a <= s[4]-1: med = (a + s[3])/2 (すべて異なる)
      const count = 2 + (s[4] - s[2] - 1);
      return {
        prompt: `$8$ 個のデータ $${s.join(', \\ ')}, \\ a$（$a$ は $0$ 以上の整数）について、$a$ の値がわからないとき、このデータの中央値として何通りの値が考えられるか。`,
        answer: `$a \\le ${s[2]}$（1通り）、$${s[2] + 1} \\le a \\le ${s[4] - 1}$（$${s[4] - s[2] - 1}$ 通り）、$a \\ge ${s[4]}$（1通り）より、計 **$${count}$ 通り**`,
      };
    }

    case 'suc_h1_data_adv': {
      const mode = (params.mode as string) || 'cov_hyp';
      if (mode === 'cov_hyp') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 偏差値の計算（総合問題：z = 10*(x - m)/s + 50）
          const m = randInt(rng, 45, 65);
          const s = pick(rng, [5, 8, 10, 12, 15]);
          const k = pick(rng, [-2, -1, 1, 2, 3]);
          const x = m + (s * k) / 2;
          if (Number.isInteger(x)) {
            const dev = 50 + 5 * k;
            return {
              prompt: `ある試験の平均点が $${m}$ 点、標準偏差が $${s}$ 点のとき、得点 $${x}$ 点の人の偏差値 $T = 10\\cdot\\frac{x - \\bar{x}}{s} + 50$ を求めよ。`,
              answer: `$\\displaystyle T = 10\\cdot\\frac{${x} - ${m}}{${s}} + 50 = ${dev}$`,
            };
          }
          const x2 = m + s * k;
          return {
            prompt: `ある試験の平均点が $${m}$ 点、標準偏差が $${s}$ 点のとき、得点 $${x2}$ 点の人の偏差値 $T = 10\\cdot\\frac{x - \\bar{x}}{s} + 50$ を求めよ。`,
            answer: `$\\displaystyle T = 10\\cdot\\frac{${x2} - ${m}}{${s}} + 50 = ${50 + 10 * k}$`,
          };
        }
        // 仮変量 u = (x - x0)/c からの平均・標準偏差
        const x0 = pick(rng, [500, 600, 700, 800, 900]);
        const c = pick(rng, [4, 5, 6, 7, 8]);
        const uMean = randNonZero(rng, -4, 5);
        const uSd = randInt(rng, 2, 5);
        return {
          prompt: `変量 $x$ に対し $u = \\frac{x - ${x0}}{${c}}$ とおいたとき、$u$ の平均値が $${uMean}$、標準偏差が $${uSd}$ であった。元の変量 $x$ の平均値と標準偏差を求めよ。`,
          answer: `$x = ${x0} + ${c}u$ より、平均値 **$${x0 + c * uMean}$**、標準偏差 **$${c * uSd}$**`,
        };
      }

      // mode === 'hyp_test': 仮説検定（基準確率 0.05 / 0.01 の棄却判定）＆相関と因果関係
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        const trials = pick(rng, [200, 400, 500, 1000]);
        const alpha = pick(rng, [0.05, 0.01]);
        const rareCount =
          alpha === 0.05
            ? pick(rng, [Math.floor(trials * 0.02), Math.floor(trials * 0.035), Math.floor(trials * 0.07), Math.floor(trials * 0.08)])
            : pick(rng, [Math.floor(trials * 0.005), Math.floor(trials * 0.008), Math.floor(trials * 0.02), Math.floor(trials * 0.03)]);
        const rel = Number((rareCount / trials).toFixed(4));
        const reject = rel < alpha;
        return {
          prompt: `「新商品は改善された」という主張を検証するため「効果がない（偶然）」という仮定の下でシミュレーションを $${trials}$ 回行ったところ、今回以上に極端な結果が出たのは $${rareCount}$ 回であった。基準となる確率を $${alpha}$ とするとき、「改善された」と判断してよいか。`,
          answer: `相対度数 $\\frac{${rareCount}}{${trials}} = ${rel}$ は $${alpha}$ より${reject ? '小さいので仮定を否定でき、**改善されたと判断してよい**' : '大きいので仮定を否定できず、**改善されたとは判断できない**'}`,
        };
      }
      const bank: GeneratedProblem[] = [
        {
          prompt: '小学生1〜6年生を対象に「漢字テストの点数」と「50m走のタイム」を調べたら強い負の相関があった。この結果から「漢字を勉強すれば足が速くなる」と言えるか。',
          answer: '**言えない**（相関関係があっても因果関係があるとは限らない。学年・成長という第3の要因による擬似相関）',
        },
        {
          prompt: '仮説検定で「このコインは表が出やすい」を判断したいとき、最初に立てる仮定（帰無仮説）は「表が出やすい」と「表も裏も等確率（公正）」のどちらか。',
          answer: '主張に反する仮定である**「表も裏も等確率（公正なコインである）」**を立てる',
        },
        {
          prompt: '2変量 $x, y$ の相関係数が $r = -0.92$ であるとき、散布図の点の分布の傾向を述べよ。',
          answer: '右下がりの直線に強く沿って分布する（**強い負の相関**がある）',
        },
        {
          prompt: '変量 $x$ のすべてのデータに $+10$ を加え、変量 $y$ のすべてのデータを $2$ 倍したとき、$x$ と $y$ の相関係数 $r$ はどう変化するか。',
          answer: '正の定数倍・平行移動では**変化しない**（$r$ のまま）',
        },
        {
          prompt: '変量 $x$ のすべてのデータを $-1$ 倍し、変量 $y$ はそのままにしたとき、新しい相関係数は元の相関係数 $r$ の何倍になるか。',
          answer: '**$-1$ 倍**（$-r$ になる）',
        },
      ];
      return pick(rng, bank);
    }

    // =========================================================================
    // 数学A 第1章 場合の数と確率（サクシード完全補完）
    // =========================================================================
    case 'suc_ha_set_count': {
      const mode = (params.mode as string) || 'two_sets';
      if (mode === 'two_sets') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 1〜N の自然数における p, q の倍数の個数（和集合・どちらもでない）
          const N = pick(rng, [100, 120, 150, 180, 200, 240, 300]);
          const pairs: Array<[number, number]> = [
            [2, 3],
            [2, 5],
            [3, 4],
            [3, 5],
            [4, 5],
            [4, 6],
            [3, 7],
          ];
          const [p, q] = pick(rng, pairs);
          const L = lcm(p, q);
          const nA = Math.floor(N / p);
          const nB = Math.floor(N / q);
          const nAB = Math.floor(N / L);
          const nUnion = nA + nB - nAB;
          const askNeither = rng() < 0.45;
          if (askNeither) {
            return {
              prompt: `$1$ から $${N}$ までの自然数のうち、$${p}$ の倍数でも $${q}$ の倍数でもない数は何個あるか。`,
              answer: `$${N} - (${nA} + ${nB} - ${nAB}) = ${N - nUnion}$ 個`,
            };
          }
          return {
            prompt: `$1$ から $${N}$ までの自然数のうち、$${p}$ の倍数または $${q}$ の倍数である数は何個あるか。`,
            answer: `$${nA} + ${nB} - ${nAB} = ${nUnion}$ 個`,
          };
        }
        if (sub === 1) {
          // アンケート調査の逆算
          const U = pick(rng, [40, 50, 60, 80, 100]);
          const nAB = randInt(rng, Math.floor(U * 0.15), Math.floor(U * 0.35));
          const onlyA = randInt(rng, Math.floor(U * 0.2), Math.floor(U * 0.3));
          const onlyB = randInt(rng, Math.floor(U * 0.15), Math.floor(U * 0.25));
          const nA = onlyA + nAB;
          const nB = onlyB + nAB;
          const neither = U - (onlyA + onlyB + nAB);
          return {
            prompt: `$${U}$ 人の生徒にアンケートを行ったところ、数学が好きな人が $${nA}$ 人、英語が好きな人が $${nB}$ 人、どちらも好きでない人が $${neither}$ 人いた。両方とも好きな人は何人か。`,
            answer: `$n(A \\cup B) = ${U} - ${neither} = ${U - neither}$ より、$${nA} + ${nB} - ${U - neither} = ${nAB}$ 人`,
          };
        }
        // 2集合の共通部分の最大値・最小値
        const U = pick(rng, [40, 50, 60, 100]);
        const nA = Math.floor(U * 0.7) + randInt(rng, -4, 4);
        const nB = Math.floor(U * 0.55) + randInt(rng, -4, 4);
        const maxInter = Math.min(nA, nB);
        const minInter = Math.max(0, nA + nB - U);
        return {
          prompt: `全体集合 $U$ の要素数が $n(U) = ${U}$、部分集合 $A, B$ について $n(A) = ${nA}, \\ n(B) = ${nB}$ のとき、$n(A \\cap B)$ の最大値と最小値を求めよ。`,
          answer: `最大値 $${maxInter}$、最小値 $${minInter}$`,
        };
      }

      // mode === 'three_sets': 3集合の包除原理
      const nABC = randInt(rng, 2, 6);
      const ab = nABC + randInt(rng, 2, 5);
      const bc = nABC + randInt(rng, 2, 5);
      const ca = nABC + randInt(rng, 2, 5);
      const a = ab + ca - nABC + randInt(rng, 4, 9);
      const b = ab + bc - nABC + randInt(rng, 4, 9);
      const c = bc + ca - nABC + randInt(rng, 4, 9);
      const union = a + b + c - (ab + bc + ca) + nABC;
      return {
        prompt: `3つの集合 $A, B, C$ について、$n(A)=${a}, \\ n(B)=${b}, \\ n(C)=${c}, \\ n(A\\cap B)=${ab}, \\ n(B\\cap C)=${bc}, \\ n(C\\cap A)=${ca}, \\ n(A\\cap B\\cap C)=${nABC}$ のとき、$n(A\\cup B\\cup C)$ を求めよ。`,
        answer: `$${a}+${b}+${c}-(${ab}+${bc}+${ca})+${nABC} = ${union}$`,
      };
    }

    case 'suc_ha_counting': {
      const mode = (params.mode as string) || 'rule_dice';
      if (mode === 'rule_dice') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 正の約数の総和
          const a = randInt(rng, 1, 3);
          const b = randInt(rng, 1, 2);
          const c = randInt(rng, 0, 1);
          const n = Math.pow(2, a) * Math.pow(3, b) * Math.pow(5, c);
          const s2 = Math.pow(2, a + 1) - 1;
          const s3 = (Math.pow(3, b + 1) - 1) / 2;
          const s5 = c === 0 ? 1 : 6;
          const total = s2 * s3 * s5;
          return {
            prompt: `自然数 $${n}$ の正の約数の総和を求めよ。`,
            answer: `素因数分解より $${total}$`,
          };
        }
        if (sub === 1) {
          // 1次不定方程式 ax + by + cz = N の自然数解の個数
          const specs: Array<[number, number, number, number]> = [
            [1, 2, 3, 10],
            [1, 2, 3, 12],
            [1, 2, 3, 14],
            [1, 2, 4, 12],
            [1, 2, 5, 13],
            [1, 3, 4, 15],
            [2, 3, 4, 18],
            [1, 2, 3, 11],
            [1, 3, 5, 16],
          ];
          const [a, b, c, N] = pick(rng, specs);
          let count = 0;
          for (let z = 1; c * z < N; z += 1) {
            for (let y = 1; b * y + c * z < N; y += 1) {
              const rem = N - b * y - c * z;
              if (rem > 0 && rem % a === 0) count += 1;
            }
          }
          const lhs = fmtTerms([
            [a, 'x'],
            [b, 'y'],
            [c, 'z'],
          ]);
          return {
            prompt: `方程式 $${lhs} = ${N}$ を満たす自然数の組 $(x, y, z)$ は全部で何組あるか。`,
            answer: `係数の大きい $z$ で場合分けして数えると **$${count}$ 組**`,
          };
        }
        // 2個さいころの積が偶数 / 和が特定値
        const askSum = rng() < 0.5;
        if (askSum) {
          const target = randInt(rng, 5, 10);
          let cnt = 0;
          for (let i = 1; i <= 6; i += 1) {
            for (let j = 1; j <= 6; j += 1) {
              if (i + j === target) cnt += 1;
            }
          }
          return {
            prompt: `大小2個のさいころを投げるとき、出た目の和が $${target}$ になる目の出方は何通りあるか。`,
            answer: `$${cnt}$ 通り`,
          };
        }
        const k = pick(rng, [2, 3] as const);
        if (k === 2) {
          const n = randInt(rng, 2, 3);
          const total = Math.pow(6, n) - Math.pow(3, n);
          return {
            prompt: `$${n}$ 個の異なるさいころを投げるとき、出た目の積が偶数になる出方は何通りあるか。`,
            answer: `余事象（すべて奇数）を引いて $6^{${n}} - 3^{${n}} = ${total}$ 通り`,
          };
        }
        const n = randInt(rng, 2, 3);
        const total = Math.pow(6, n) - Math.pow(4, n);
        return {
          prompt: `$${n}$ 個の異なるさいころを投げるとき、出た目の積が $3$ の倍数になる出方は何通りあるか。`,
          answer: `余事象（$3$ の倍数が1つも出ない）を引いて $6^{${n}} - 4^{${n}} = ${total}$ 通り`,
        };
      }

      // mode === 'coins_path': 硬貨で支払える金額の総数 & 格子最短経路
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        // 硬貨支払い（独立型 & 両替統合型）
        const scenarios: Array<{ c10: number; c50: number; c100: number }> = [
          { c10: 3, c50: 2, c100: 2 }, // independent
          { c10: 4, c50: 1, c100: 3 }, // independent
          { c10: 2, c50: 3, c100: 2 }, // 50x2=100 overlap!
          { c10: 3, c50: 4, c100: 1 }, // overlap
          { c10: 6, c50: 1, c100: 2 }, // 10x5=50 overlap
          { c10: 5, c50: 2, c100: 2 }, // both overlap
          { c10: 4, c50: 3, c100: 2 }, // 50x2=100 overlap
          { c10: 2, c50: 1, c100: 4 }, // independent
        ];
        const sc = pick(rng, scenarios);
        const amounts = new Set<number>();
        for (let i = 0; i <= sc.c10; i += 1) {
          for (let j = 0; j <= sc.c50; j += 1) {
            for (let k = 0; k <= sc.c100; k += 1) {
              const s = 10 * i + 50 * j + 100 * k;
              if (s > 0) amounts.add(s);
            }
          }
        }
        return {
          prompt: `$10$ 円硬貨 $${sc.c10}$ 枚、$50$ 円硬貨 $${sc.c50}$ 枚、$100$ 円硬貨 $${sc.c100}$ 枚の一部または全部を使って支払える金額は何通りあるか（$0$ 円は除く）。`,
          answer: `重なる金額に注意して数えると **$${amounts.size}$ 通り**`,
        };
      }
      // 格子最短経路（点Pを通過 / 通らない）
      const p1 = randInt(rng, 2, 3);
      const q1 = randInt(rng, 1, 3);
      const p2 = randInt(rng, 2, 3);
      const q2 = randInt(rng, 1, 3);
      const P = p1 + p2;
      const Q = q1 + q2;
      const total = nCr(P + Q, P);
      const via = nCr(p1 + q1, p1) * nCr(p2 + q2, p2);
      const avoid = rng() < 0.45;
      if (avoid) {
        return {
          prompt: `東西に $${P}$ 区画、南北に $${Q}$ 区画の格子状の道で、左下 $\\mathrm{A}(0,0)$ から右上 $\\mathrm{B}(${P},${Q})$ へ最短経路で行くとき、点 $\\mathrm{P}(${p1},${q1})$ を**通らない**道順は何通りあるか。`,
          answer: `$${total} - (${nCr(p1 + q1, p1)} \\times ${nCr(p2 + q2, p2)}) = ${total - via}$ 通り`,
        };
      }
      return {
        prompt: `東西に $${P}$ 区画、南北に $${Q}$ 区画の格子状の道で、左下 $\\mathrm{A}(0,0)$ から右上 $\\mathrm{B}(${P},${Q})$ へ最短経路で行くとき、点 $\\mathrm{P}(${p1},${q1})$ を**通る**道順は何通りあるか。`,
        answer: `$_{${p1 + q1}}\\mathrm{C}_{${p1}} \\times _{${p2 + q2}}\\mathrm{C}_{${p2}} = ${via}$ 通り`,
      };
    }

    case 'suc_ha_perm_adv': {
      const mode = (params.mode as string) || 'digits_line';
      if (mode === 'digits_line') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 0を含む異なる数字で作る3桁/4桁整数（全体・偶数・奇数）
          const maxD = randInt(rng, 4, 6);
          const nDigits = maxD + 1; // 0..maxD
          const kind = pick(rng, ['all3', 'even3', 'odd3', 'all4'] as const);
          if (kind === 'all3') {
            const ans = maxD * (nDigits - 1) * (nDigits - 2);
            return {
              prompt: `$0, 1, \\dots, ${maxD}$ の $${nDigits}$ 個の数字から異なる $3$ 個を並べてできる $3$ 桁の整数は何個あるか。`,
              answer: `$${maxD} \\times ${nDigits - 1} \\times ${nDigits - 2} = ${ans}$ 個`,
            };
          }
          if (kind === 'all4') {
            const ans = maxD * (nDigits - 1) * (nDigits - 2) * (nDigits - 3);
            return {
              prompt: `$0, 1, \\dots, ${maxD}$ の $${nDigits}$ 個の数字から異なる $4$ 個を並べてできる $4$ 桁の整数は何個あるか。`,
              answer: `$${maxD} \\times ${nDigits - 1} \\times ${nDigits - 2} \\times ${nDigits - 3} = ${ans}$ 個`,
            };
          }
          if (kind === 'even3') {
            // last digit 0: maxD*(maxD-1); last digit nonzero even: countEvenNZ * (maxD-1) * (maxD-1)
            const evenNZ = Math.floor(maxD / 2);
            const c0 = maxD * (maxD - 1);
            const cNZ = evenNZ * (maxD - 1) * (maxD - 1);
            return {
              prompt: `$0, 1, \\dots, ${maxD}$ の $${nDigits}$ 個の数字から異なる $3$ 個を並べてできる $3$ 桁の**偶数**は何個あるか。`,
              answer: `一の位が $0$ のとき $${c0}$ 個、$0$ 以外の偶数のとき $${cNZ}$ 個より、計 **$${c0 + cNZ}$ 個**`,
            };
          }
          const oddCnt = Math.ceil(maxD / 2);
          const ans = oddCnt * (maxD - 1) * (maxD - 1);
          return {
            prompt: `$0, 1, \\dots, ${maxD}$ の $${nDigits}$ 個の数字から異なる $3$ 個を並べてできる $3$ 桁の**奇数**は何個あるか。`,
            answer: `一の位が $${oddCnt}$ 通り、百の位が $${maxD - 1}$ 通り、十の位が $${maxD - 1}$ 通りより **$${ans}$ 個**`,
          };
        }
        if (sub === 1) {
          // 1列並びの配置制約（隣接・不隣接・両端）
          const m = randInt(rng, 2, 3); // 女子
          const n = randInt(rng, 3, 4); // 男子
          const rule = pick(rng, ['adj', 'nonadj', 'ends'] as const);
          if (rule === 'adj') {
            const ans = fact(n + 1) * fact(m);
            return {
              prompt: `男子 $${n}$ 人、女子 $${m}$ 人が一列に並ぶとき、女子 $${m}$ 人がすべて隣り合う並び方は何通りあるか。`,
              answer: `女子を1塊にして $(${n}+1)! \\times ${m}! = ${ans}$ 通り`,
            };
          }
          if (rule === 'nonadj') {
            const ans = fact(n) * nPr(n + 1, m);
            return {
              prompt: `男子 $${n}$ 人、女子 $${m}$ 人が一列に並ぶとき、どの女子も隣り合わない並び方は何通りあるか。`,
              answer: `男子を並べた間と両端 $${n + 1}$ 箇所に女子を入れて $${n}! \\times _{${n + 1}}\\mathrm{P}_{${m}} = ${ans}$ 通り`,
            };
          }
          const ans = nPr(n, 2) * fact(m + n - 2);
          return {
            prompt: `男子 $${n}$ 人、女子 $${m}$ 人が一列に並ぶとき、両端が男子になる並び方は何通りあるか。`,
            answer: `$_{${n}}\\mathrm{P}_2 \\times ${m + n - 2}! = ${ans}$ 通り`,
          };
        }
        // 辞書式配列 (a,b,c,d,e の5文字)
        const letters = ['a', 'b', 'c', 'd', 'e'];
        const words: Array<[string, number]> = [
          ['bacde', 25],
          ['badce', 27],
          ['bcade', 31],
          ['cabde', 49],
          ['cbade', 55],
          ['dabce', 73],
          ['dcbae', 89],
          ['eabcd', 97],
          ['ecbad', 111],
          ['edcba', 120],
        ];
        const [word, rank] = pick(rng, words);
        return {
          prompt: `$${letters.join(', ')}$ の $5$ 文字をすべて並べてできる文字列を辞書式に並べるとき、${word} は最初から何番目か。`,
          answer: `先頭文字ごとに $4!=24$ 通りずつ数えると **$${rank}$ 番目**`,
        };
      }

      // mode === 'neck_rep': じゅず順列・立体塗り分け・重複順列（空室なし部屋割り含む）
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        const n = randInt(rng, 4, 7);
        const ans = fact(n - 1) / 2;
        return {
          prompt: `異なる色の玉 $${n}$ 個にひもを通して輪（首飾り）を作るとき、異なる首飾りは何通りできるか。`,
          answer: `じゅず順列より $\\displaystyle \\frac{(${n}-1)!}{2} = ${ans}$ 通り`,
        };
      }
      if (sub === 1) {
        // 部屋割り（空室なし 2部屋 / 3部屋）
        const rooms = pick(rng, [2, 3] as const);
        const people = rooms === 2 ? randInt(rng, 4, 7) : randInt(rng, 4, 5);
        if (rooms === 2) {
          const ans = Math.pow(2, people) - 2;
          return {
            prompt: `$${people}$ 人を $\\mathrm{A, B}$ の $2$ つの部屋に分けて入れるとき、空き部屋ができない入れ方は何通りあるか。`,
            answer: `$2^{${people}} - 2 = ${ans}$ 通り`,
          };
        }
        const ans = Math.pow(3, people) - 3 * Math.pow(2, people) + 3;
        return {
          prompt: `$${people}$ 人を $\\mathrm{A, B, C}$ の $3$ つの部屋に分けて入れるとき、空き部屋ができない入れ方は何通りあるか。`,
          answer: `$3^{${people}} - 3 \\cdot 2^{${people}} + 3 = ${ans}$ 通り`,
        };
      }
      // 立体塗り分け / 重複順列
      const bank: GeneratedProblem[] = [
        {
          prompt: '正四角錐の $5$ つの面を異なる $5$ 色すべてを使って塗り分ける方法は何通りあるか（回転して一致するものは同じとみなす）。',
          answer: '底面の選び方 $5$ 通り $\\times$ 側面の円順列 $(4-1)! = 6$ 通りより **$30$ 通り**',
        },
        {
          prompt: '立方体の $6$ つの面を異なる $6$ 色すべてを使って塗り分ける方法は何通りあるか（回転して一致するものは同じとみなす）。',
          answer: '底面を固定し、上面 $5$ 通り $\\times$ 側面の円順列 $(4-1)! = 6$ 通りより **$30$ 通り**',
        },
        {
          prompt: '正三角柱の $5$ つの面を異なる $5$ 色すべてを使って塗り分ける方法は何通りあるか（回転して一致するものは同じとみなす）。',
          answer: '2底面の選び方 $_5\\mathrm{C}_2 = 10$ 通り $\\times$ 側面の円順列 $(3-1)! = 2$ 通りより **$20$ 通り**',
        },
        {
          prompt: '正四面体の $4$ つの面を異なる $4$ 色すべてを使って塗り分ける方法は何通りあるか（回転して一致するものは同じとみなす）。',
          answer: '底面を固定して側面の円順列 $(3-1)! = 2$ 通りより **$2$ 通り**',
        },
        {
          prompt: '$5$ 人の生徒が同時に1回じゃんけんをするとき、手の出し方は全部で何通りあるか。',
          answer: '$3^5 = 243$ 通り',
        },
        {
          prompt: '$1, 2, 3, 4$ の $4$ 個の数字から重複を許して $3$ 個並べてできる $3$ 桁の整数は何個あるか。',
          answer: '$4^3 = 64$ 個',
        },
      ];
      return pick(rng, bank);
    }

    case 'suc_ha_comb_adv': {
      const mode = (params.mode as string) || 'geom_group';
      if (mode === 'geom_group') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 平行線で作られる平行四辺形 / 正n角形の対角線
          const isDiag = rng() < 0.5;
          if (isDiag) {
            const n = randInt(rng, 6, 12);
            const ans = nCr(n, 2) - n;
            return {
              prompt: `凸 $${n}$ 角形の対角線は全部で何本あるか。`,
              answer: `$_{${n}}\\mathrm{C}_2 - ${n} = ${ans}$ 本`,
            };
          }
          const m = randInt(rng, 4, 7);
          const n = randInt(rng, 4, 7);
          const ans = nCr(m, 2) * nCr(n, 2);
          return {
            prompt: `$${m}$ 本の平行線と、これらに交わる $${n}$ 本の平行線によってできる平行四辺形は何個あるか。`,
            answer: `$_{${m}}\\mathrm{C}_2 \\times _{${n}}\\mathrm{C}_2 = ${ans}$ 個`,
          };
        }
        if (sub === 1) {
          // 組分け（区別あり vs 区別なし）
          const specs: Array<{ n: number; sizes: number[]; named: boolean }> = [
            { n: 9, sizes: [3, 3, 3], named: true },
            { n: 9, sizes: [3, 3, 3], named: false },
            { n: 8, sizes: [4, 2, 2], named: true },
            { n: 8, sizes: [4, 2, 2], named: false },
            { n: 6, sizes: [2, 2, 2], named: false },
            { n: 6, sizes: [2, 2, 2], named: true },
            { n: 7, sizes: [3, 2, 2], named: false },
            { n: 6, sizes: [3, 3], named: false },
          ];
          const sp = pick(rng, specs);
          let ways = 1;
          let rem = sp.n;
          for (const sz of sp.sizes) {
            ways *= nCr(rem, sz);
            rem -= sz;
          }
          if (!sp.named) {
            const freq = new Map<number, number>();
            for (const sz of sp.sizes) freq.set(sz, (freq.get(sz) ?? 0) + 1);
            for (const cnt of freq.values()) ways = Math.round(ways / fact(cnt));
          }
          const label = sp.named ? '名前のついた組（$\\mathrm{A, B, \\dots}$）' : '区別のない組';
          return {
            prompt: `$${sp.n}$ 人を $${sp.sizes.join('人, ')}$ 人の${label}に分ける方法は何通りあるか。`,
            answer: `$${ways}$ 通り`,
          };
        }
        // 正n角形の頂点から作る三角形（辺非共有）
        const n = randInt(rng, 6, 10);
        const totalTri = nCr(n, 3);
        const share2 = n;
        const share1 = n * (n - 4);
        const share0 = totalTri - share2 - share1;
        return {
          prompt: `正 $${n}$ 角形の頂点から $3$ 個を選んで作る三角形のうち、元の正 $${n}$ 角形と辺を共有しないものは何個あるか。`,
          answer: `$_{${n}}\\mathrm{C}_3 - ${n} - ${n}(${n}-4) = ${share0}$ 個`,
        };
      }

      // mode === 'order_rep': 順序固定順列・重複組合せの正整数解・さいころ大小
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 方程式 x+y+z = r の非負整数解 / 正整数解
        const isPos = rng() < 0.55;
        const r = randInt(rng, 7, 12);
        if (isPos) {
          const ans = nCr(r - 1, 2);
          return {
            prompt: `方程式 $x + y + z = ${r}$ を満たす**正の整数**の組 $(x, y, z)$ は何組あるか。`,
            answer: `先に $1$ ずつ配って $_{3}\\mathrm{H}_{${r - 3}} = _{${r - 1}}\\mathrm{C}_{2} = ${ans}$ 組`,
          };
        }
        const ans = nCr(r + 2, 2);
        return {
          prompt: `方程式 $x + y + z = ${r}$ を満たす**$0$ 以上の整数**の組 $(x, y, z)$ は何組あるか。`,
          answer: `$_{3}\\mathrm{H}_{${r}} = _{${r + 2}}\\mathrm{C}_{2} = ${ans}$ 組`,
        };
      }
      if (sub === 1) {
        // さいころk回の目の大小 x1 < ... < xk vs x1 <= ... <= xk
        const k = randInt(rng, 3, 4);
        const strict = rng() < 0.5;
        const vars = Array.from({ length: k }, (_, i) => `x_${i + 1}`);
        if (strict) {
          const ans = nCr(6, k);
          return {
            prompt: `さいころを $${k}$ 回投げて出た目を順に $${vars.join(', ')}$ とするとき、$${vars.join(' < ')}$ となる目の出方は何通りあるか。`,
            answer: `$_{6}\\mathrm{C}_{${k}} = ${ans}$ 通り`,
          };
        }
        const ans = nCr(6 + k - 1, k);
        return {
          prompt: `さいころを $${k}$ 回投げて出た目を順に $${vars.join(', ')}$ とするとき、$${vars.join(' \\le ')}$ となる目の出方は何通りあるか。`,
          answer: `$_{6}\\mathrm{H}_{${k}} = _{${6 + k - 1}}\\mathrm{C}_{${k}} = ${ans}$ 通り`,
        };
      }
      // 順序固定順列（同じ文字とみなす）
      const n = randInt(rng, 5, 7);
      const k = randInt(rng, 2, 3);
      const ans = fact(n) / fact(k);
      const fixedStr = k === 2 ? 'AがBより左' : 'A, B, Cがこの順（左からA→B→C）';
      return {
        prompt: `異なる $${n}$ 文字（A, B, C を含む）を一列に並べるとき、${fixedStr}に並ぶ並び方は何通りあるか。`,
        answer: `指定文字を同じ記号とみなして $\\displaystyle \\frac{${n}!}{${k}!} = ${ans}$ 通り`,
      };
    }

    case 'suc_ha_prob_adv': {
      const mode = (params.mode as string) || 'classic_max';
      if (mode === 'classic_max') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // さいころn個の最大値・最小値の確率
          const n = pick(rng, [2, 3] as const);
          const m = randInt(rng, 3, 6);
          const isMin = rng() < 0.4;
          const den = Math.pow(6, n);
          if (isMin) {
            const minVal = randInt(rng, 1, 4);
            const num = Math.pow(7 - minVal, n) - Math.pow(6 - minVal, n);
            return {
              prompt: `$${n}$ 個のさいころを同時に投げるとき、出る目の**最小値**が $${minVal}$ になる確率を求めよ。`,
              answer: `$\\displaystyle \\frac{${7 - minVal}^{${n}} - ${6 - minVal}^{${n}}}{6^{${n}}} = ${fmtFrac(num, den)}$`,
            };
          }
          const num = Math.pow(m, n) - Math.pow(m - 1, n);
          return {
            prompt: `$${n}$ 個のさいころを同時に投げるとき、出る目の**最大値**が $${m}$ になる確率を求めよ。`,
            answer: `$\\displaystyle \\frac{${m}^{${n}} - ${m - 1}^{${n}}}{6^{${n}}} = ${fmtFrac(num, den)}$`,
          };
        }
        if (sub === 1) {
          // N人じゃんけん（k人だけ勝つ / あいこ）
          const N = randInt(rng, 3, 5);
          const askDraw = rng() < 0.4;
          const den = Math.pow(3, N);
          if (askDraw) {
            // あいこ = 1 - (全員同手以外で2種のみ出現) = 3^N - 3*(2^N - 2)
            const num = den - 3 * (Math.pow(2, N) - 2);
            return {
              prompt: `$${N}$ 人が同時に1回じゃんけんをするとき、あいこになる確率を求めよ。`,
              answer: `余事象（2種類の手だけが出る）を引いて $\\displaystyle 1 - \\frac{3(2^{${N}}-2)}{3^{${N}}} = ${fmtFrac(num, den)}$`,
            };
          }
          const k = randInt(rng, 1, N - 1);
          const num = 3 * nCr(N, k);
          return {
            prompt: `$${N}$ 人が同時に1回じゃんけんをするとき、ちょうど $${k}$ 人だけ勝つ確率を求めよ。`,
            answer: `$\\displaystyle \\frac{3 \\times _{${N}}\\mathrm{C}_{${k}}}{3^{${N}}} = ${fmtFrac(num, den)}$`,
          };
        }
        // 袋から3個取り出して色内訳（赤2白1など）
        const r = randInt(rng, 3, 5);
        const w = randInt(rng, 3, 5);
        const tot = r + w;
        const k = pick(rng, [1, 2] as const);
        const num = nCr(r, k) * nCr(w, 3 - k);
        const den = nCr(tot, 3);
        return {
          prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から同時に $3$ 個取り出すとき、赤玉 $${k}$ 個・白玉 $${3 - k}$ 個が出る確率を求めよ。`,
          answer: `$\\displaystyle \\frac{_{${r}}\\mathrm{C}_{${k}} \\times _{${w}}\\mathrm{C}_{${3 - k}}}{_{${tot}}\\mathrm{C}_3} = ${fmtFrac(num, den)}$`,
        };
      }

      // mode === 'indep_move': 数直線上の点移動・m回目にk度目・先にk勝優勝
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 数直線上の点移動（表で+2, 裏で-1, n回後に座標X）
        const n = randInt(rng, 4, 6);
        const r = randInt(rng, 1, n - 1);
        const pos = 2 * r - (n - r);
        const num = nCr(n, r);
        const den = Math.pow(2, n);
        return {
          prompt: `数直線上の原点にある点 $\\mathrm{P}$ を、硬貨を投げて表なら正の向きに $2$、裏なら負の向きに $1$ だけ動かす。硬貨を $${n}$ 回投げたとき、点 $\\mathrm{P}$ が座標 $${pos}$ にある確率を求めよ。`,
          answer: `表の回数 $r$ は $2r - (${n}-r) = ${pos} \\implies r = ${r}$ より、$_{${n}}\\mathrm{C}_{${r}}\\left(\\frac{1}{2}\\right)^{${n}} = ${fmtFrac(num, den)}$`,
        };
      }
      if (sub === 1) {
        // m回目に初めてk度目の成功（反復試行の最終回固定）
        const m = randInt(rng, 4, 6);
        const k = randInt(rng, 2, Math.min(3, m - 1));
        const num = nCr(m - 1, k - 1);
        const den = Math.pow(2, m);
        return {
          prompt: `1枚の硬貨を繰り返し投げるとき、$${m}$ 回目にちょうど $${k}$ 度目の表が出る確率を求めよ。`,
          answer: `$${m - 1}$ 回目までに表が $${k - 1}$ 回出て $${m}$ 回目に表が出るより、$_{${m - 1}}\\mathrm{C}_{${k - 1}}\\left(\\frac{1}{2}\\right)^{${m}} = ${fmtFrac(num, den)}$`,
        };
      }
      // 先に2勝（または3勝）で優勝する確率（勝率 2/3 or 1/2）
      const pNum = pick(rng, [1, 2]);
      const pDen = pNum === 1 ? 3 : 3;
      const qNum = pDen - pNum;
      // 先に2勝: p^2 + 2C1 * p * q * p = p^2 (1 + 2q)
      const num = pNum * pNum * (pDen + 2 * qNum);
      const den = pDen * pDen * pDen;
      return {
        prompt: `1回の試合で $\\mathrm{A}$ が勝つ確率が $\\frac{${pNum}}{${pDen}}$（引き分けなし）のとき、先に $2$ 勝した方を優勝とする試合で $\\mathrm{A}$ が優勝する確率を求めよ。`,
        answer: `$2$ 連勝と $2$ 勝 $1$ 敗（$3$ 戦目勝利）の和より $\\displaystyle ${fmtFrac(num, den)}$`,
      };
    }

    case 'suc_ha_bayes_exp': {
      const mode = (params.mode as string) || 'bayes_trans';
      if (mode === 'bayes_trans') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 原因の確率（ベイズの定理）：2つの袋A,Bまたは工場A,B
          const rA = randInt(rng, 2, 4);
          const wA = randInt(rng, 2, 4);
          const rB = randInt(rng, 1, 3);
          const wB = randInt(rng, 2, 5);
          const tA = rA + wA;
          const tB = rB + wB;
          // P(A|Red) = (rA/tA) / (rA/tA + rB/tB) = (rA * tB) / (rA*tB + rB*tA)
          const num = rA * tB;
          const den = rA * tB + rB * tA;
          return {
            prompt: `袋 $\\mathrm{A}$ に赤玉 $${rA}$ 個・白玉 $${wA}$ 個、袋 $\\mathrm{B}$ に赤玉 $${rB}$ 個・白玉 $${wB}$ 個が入っている。2つの袋から等確率で1つ選び、玉を1個取り出したところ赤玉だった。それが袋 $\\mathrm{A}$ から取り出された確率を求めよ。`,
            answer: `ベイズの定理より $\\displaystyle \\frac{\\frac{1}{2}\\cdot\\frac{${rA}}{${tA}}}{\\frac{1}{2}\\cdot\\frac{${rA}}{${tA}} + \\frac{1}{2}\\cdot\\frac{${rB}}{${tB}}} = ${fmtFrac(num, den)}$`,
          };
        }
        // 工場の不良品の原因の確率
        const pA = pick(rng, [40, 50, 60, 70]);
        const pB = 100 - pA;
        const dA = randInt(rng, 2, 5); // %
        const dB = randInt(rng, 1, 4); // %
        const num = pA * dA;
        const den = pA * dA + pB * dB;
        return {
          prompt: `製品全体の $${pA}\\%$ を工場 $\\mathrm{A}$、$${pB}\\%$ を工場 $\\mathrm{B}$ で生産しており、不良率は工場 $\\mathrm{A}$ が $${dA}\\%$、工場 $\\mathrm{B}$ が $${dB}\\%$ である。無作為に1個選んだら不良品だったとき、それが工場 $\\mathrm{A}$ の製品である確率を求めよ。`,
          answer: `$\\displaystyle \\frac{${pA}\\times ${dA}}{${pA}\\times ${dA} + ${pB}\\times ${dB}} = ${fmtFrac(num, den)}$`,
        };
      }

      // mode === 'exp_adv': 期待値の分布表計算（2枚抽出・2個さいころ・くじ賞金）
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 1〜n のカードから2枚引いたときの和の期待値 (= n+1)
        const n = randInt(rng, 4, 9);
        const askMax = rng() < 0.45;
        if (askMax) {
          // E[max of 2 drawn without replacement from 1..n] = 2(n+1)/3
          return {
            prompt: `$1$ から $${n}$ までの数字が書かれた $${n}$ 枚のカードから同時に $2$ 枚引くとき、大きい方の数の期待値を求めよ。`,
            answer: `確率分布を作って計算すると $\\displaystyle ${fmtFrac(2 * (n + 1), 3)}$`,
          };
        }
        return {
          prompt: `$1$ から $${n}$ までの数字が書かれた $${n}$ 枚のカードから同時に $2$ 枚引くとき、書かれた数の和の期待値を求めよ。`,
          answer: `確率分布（または対称性）より **$E = ${n + 1}$**`,
        };
      }
      if (sub === 1) {
        // くじの多段階賞金の期待値
        const n = pick(rng, [10, 20, 25]);
        const c1 = 1;
        const c2 = randInt(rng, 2, 4);
        const p1 = pick(rng, [1000, 2000, 3000]);
        const p2 = pick(rng, [200, 300, 500]);
        const num = c1 * p1 + c2 * p2;
        return {
          prompt: `$${n}$ 本のくじの中に $1$ 等 $${p1}$ 円が $${c1}$ 本、$2$ 等 $${p2}$ 円が $${c2}$ 本、残りははずれ（$0$ 円）が入っている。1本引くときの賞金の期待値を求めよ。`,
          answer: `$\\displaystyle ${p1}\\cdot\\frac{${c1}}{${n}} + ${p2}\\cdot\\frac{${c2}}{${n}} = ${fmtFrac(num, n)}$ 円`,
        };
      }
      // 赤玉r個・白玉w個から2個引くときの赤玉の個数の期待値 (= 2r / (r+w))
      const r = randInt(rng, 2, 5);
      const w = randInt(rng, 2, 5);
      const tot = r + w;
      return {
        prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から同時に $2$ 個取り出すとき、取り出した赤玉の個数の期待値を求めよ。`,
        answer: `$0\\cdot P(0) + 1\\cdot P(1) + 2\\cdot P(2) = ${fmtFrac(2 * r, tot)}$ 個`,
      };
    }

    // =========================================================================
    // 数学A 第2章 図形の性質（サクシード完全補完）
    // =========================================================================
    case 'suc_ha_ratio_tri': {
      const mode = (params.mode as string) || 'div_ext';
      if (mode === 'div_ext') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 外角の二等分線定理: AB:AC = BE:EC (AB > AC, EはBCのC側延長)
          const ab = randInt(rng, 5, 10);
          const ac = randInt(rng, 2, ab - 2);
          const bc = (ab - ac) * randInt(rng, 1, 3);
          // BE : EC = ab : ac, BE - EC = bc => EC = bc * ac / (ab - ac)
          const ec = (bc * ac) / (ab - ac);
          return {
            prompt: `$\\triangle\\mathrm{ABC}$ で $\\mathrm{AB}=${ab}, \\ \\mathrm{AC}=${ac}, \\ \\mathrm{BC}=${bc}$ とする。$\\angle\\mathrm{A}$ の外角の二等分線と辺 $\\mathrm{BC}$ の延長との交点を $\\mathrm{E}$ とするとき、$\\mathrm{CE}$ の長さを求めよ。`,
            answer: `$\\mathrm{BE} : \\mathrm{EC} = ${ab} : ${ac}$ より $(${bc} + \\mathrm{CE}) : \\mathrm{CE} = ${ab} : ${ac}$、よって **$\\mathrm{CE} = ${ec}$**`,
          };
        }
        if (sub === 1) {
          // 台形の対角線の交点を通る平行線 2ab/(a+b)
          const a = randInt(rng, 2, 6);
          const b = a + randInt(rng, 2, 7);
          return {
            prompt: `$\\mathrm{AD} \\parallel \\mathrm{BC}$ の台形 $\\mathrm{ABCD}$ で $\\mathrm{AD}=${a}, \\ \\mathrm{BC}=${b}$ とする。対角線の交点 $\\mathrm{O}$ を通り $\\mathrm{BC}$ に平行な直線が $\\mathrm{AB, CD}$ と交わる点を $\\mathrm{P, Q}$ とするとき、線分 $\\mathrm{PQ}$ の長さを求めよ。`,
            answer: `$\\displaystyle \\mathrm{PQ} = \\frac{2ab}{a+b} = ${fmtFrac(2 * a * b, a + b)}$`,
          };
        }
        // 数直線上の内分点・外分点
        const x1 = randInt(rng, -5, 2);
        const x2 = x1 + randInt(rng, 4, 12);
        const m = randInt(rng, 1, 4);
        let n = randInt(rng, 1, 4);
        const isExt = rng() < 0.5;
        if (isExt && m === n) n = m + 1;
        if (isExt) {
          return {
            prompt: `数直線上の2点 $\\mathrm{A}(${x1}), \\ \\mathrm{B}(${x2})$ に対し、線分 $\\mathrm{AB}$ を $${m} : ${n}$ に**外分**する点の座標を求めよ。`,
            answer: `$\\displaystyle \\frac{-${n}\\cdot (${x1}) + ${m}\\cdot ${x2}}{${m} - ${n}} = ${fmtFrac(-n * x1 + m * x2, m - n)}$`,
          };
        }
        return {
          prompt: `数直線上の2点 $\\mathrm{A}(${x1}), \\ \\mathrm{B}(${x2})$ に対し、線分 $\\mathrm{AB}$ を $${m} : ${n}$ に**内分**する点の座標を求めよ。`,
          answer: `$\\displaystyle \\frac{${n}\\cdot (${x1}) + ${m}\\cdot ${x2}}{${m} + ${n}} = ${fmtFrac(n * x1 + m * x2, m + n)}$`,
        };
      }

      if (mode === 'centers') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 内心Iの角度 ∠BIC = 90° + A/2 または 外心Oの角度
          const isIn = rng() < 0.55;
          if (isIn) {
            const angA = randInt(rng, 20, 65) * 2;
            const bic = 90 + angA / 2;
            return {
              prompt: `$\\triangle\\mathrm{ABC}$ の内心を $\\mathrm{I}$ とする。$\\angle\\mathrm{A} = ${angA}^\\circ$ のとき、$\\angle\\mathrm{BIC}$ の大きさを求めよ。`,
              answer: `$\\displaystyle \\angle\\mathrm{BIC} = 90^\\circ + \\frac{1}{2}\\angle\\mathrm{A} = ${bic}^\\circ$`,
            };
          }
          const angA = randInt(rng, 25, 78);
          return {
            prompt: `鋭角三角形 $\\mathrm{ABC}$ の外心を $\\mathrm{O}$ とする。$\\angle\\mathrm{A} = ${angA}^\\circ$ のとき、$\\angle\\mathrm{OBC}$ の大きさを求めよ。`,
            answer: `$\\angle\\mathrm{BOC} = 2\\angle\\mathrm{A} = ${2 * angA}^\\circ$、二等辺三角形 $\\triangle\\mathrm{OBC}$ より $\\angle\\mathrm{OBC} = ${90 - angA}^\\circ$`,
          };
        }
        if (sub === 1) {
          // 内接円の接線長 s - a または 直角三角形の内接円半径 r = (a+b-c)/2
          const isRight = rng() < 0.5;
          if (isRight) {
            const triples: Array<[number, number, number]> = [
              [3, 4, 5],
              [6, 8, 10],
              [5, 12, 13],
              [8, 15, 17],
              [9, 12, 15],
              [10, 24, 26],
              [7, 24, 25],
              [12, 16, 20],
            ];
            const [a, b, c] = pick(rng, triples);
            const r = (a + b - c) / 2;
            return {
              prompt: `3辺の長さが $${a}, ${b}, ${c}$ の直角三角形の内接円の半径 $r$ を求めよ。`,
              answer: `$S = \\frac{1}{2}\\cdot ${a}\\cdot ${b} = \\frac{1}{2}r(${a}+${b}+${c})$ より **$r = ${r}$**`,
            };
          }
          const x = randInt(rng, 2, 6);
          const y = randInt(rng, 2, 6);
          const z = randInt(rng, 2, 6);
          const ab = x + y;
          const bc = y + z;
          const ca = z + x;
          return {
            prompt: `$\\triangle\\mathrm{ABC}$ の3辺が $\\mathrm{AB}=${ab}, \\ \\mathrm{BC}=${bc}, \\ \\mathrm{CA}=${ca}$ のとき、内接円と辺 $\\mathrm{AB}$ の接点を $\\mathrm{P}$ とする。線分 $\\mathrm{AP}$ の長さを求めよ。`,
            answer: `$\\mathrm{AP} = x$ とおくと $2(x+y+z) = ${ab + bc + ca}$ より **$\\mathrm{AP} = ${x}$**`,
          };
        }
        // 重心Gの中線比 2:1 と面積比
        const s = pick(rng, [18, 24, 30, 36, 42, 48, 54, 60]);
        const askSub = pick(rng, ['GBC', 'GBD', 'AGD'] as const);
        if (askSub === 'GBC') {
          return {
            prompt: `面積が $${s}$ の $\\triangle\\mathrm{ABC}$ の重心を $\\mathrm{G}$ とするとき、$\\triangle\\mathrm{GBC}$ の面積を求めよ。`,
            answer: `重心は三角形の面積を3等分するので $\\displaystyle \\frac{${s}}{3} = ${s / 3}$`,
          };
        }
        return {
          prompt: `面積が $${s}$ の $\\triangle\\mathrm{ABC}$ の重心を $\\mathrm{G}$、辺 $\\mathrm{BC}$ の中点を $\\mathrm{M}$ とするとき、$\\triangle\\mathrm{GBM}$ の面積を求めよ。`,
          answer: `3本の中線で面積が6等分されるので $\\displaystyle \\frac{${s}}{6} = ${s / 6}$`,
        };
      }

      // mode === 'ineq_ceva': 三角形の成立条件・辺角大小・チェバ/メネラウス面積比
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        const a = randInt(rng, 3, 9);
        const b = randInt(rng, 4, 11);
        const lo = Math.abs(a - b);
        const hi = a + b;
        return {
          prompt: `3辺の長さが $${a}, \\ ${b}, \\ x$ の三角形が存在するとき、$x$ の値の範囲を求めよ。`,
          answer: `三角形の成立条件 $|${a} - ${b}| < x < ${a} + ${b}$ より **$${lo} < x < ${hi}$**`,
        };
      }
      // 三角形の面積比（2辺をそれぞれ m:n, p:q に分ける点P,Q）
      const m = randInt(rng, 1, 3);
      const n = randInt(rng, 1, 4);
      const p = randInt(rng, 1, 3);
      const q = randInt(rng, 1, 4);
      const num = m * p;
      const den = (m + n) * (p + q);
      return {
        prompt: `$\\triangle\\mathrm{ABC}$ の辺 $\\mathrm{AB}$ を $${m}:${n}$ に内分する点を $\\mathrm{P}$、辺 $\\mathrm{AC}$ を $${p}:${q}$ に内分する点を $\\mathrm{Q}$ とするとき、面積比 $\\triangle\\mathrm{APQ} : \\triangle\\mathrm{ABC}$ を求めよ。`,
        answer: `$\\displaystyle \\frac{${m}}{${m + n}} \\times \\frac{${p}}{${p + q}} = ${fmtFrac(num, den)}$ より **$${num / gcd(num, den)} : ${den / gcd(num, den)}$**`,
      };
    }

    case 'suc_ha_circle_adv': {
      const mode = (params.mode as string) || 'sec_tan';
      if (mode === 'sec_tan') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // 接弦定理
          const ang = randInt(rng, 32, 78);
          const ang2 = randInt(rng, 30, Math.min(75, 145 - ang));
          const rem = 180 - ang - ang2;
          return {
            prompt: `円に内接する $\\triangle\\mathrm{ABC}$ の頂点 $\\mathrm{A}$ における接線 $\\mathrm{AT}$ と弦 $\\mathrm{AB}$ のなす角が $\\angle\\mathrm{BAT} = ${ang}^\\circ$（接点 $\\mathrm{A}$ から見て点 $\\mathrm{C}$ は $\\mathrm{AT}$ の反対側）で、$\\angle\\mathrm{ABC} = ${ang2}^\\circ$ のとき、$\\angle\\mathrm{ACB}$ と $\\angle\\mathrm{BAC}$ を求めよ。`,
            answer: `接弦定理より $\\angle\\mathrm{ACB} = ${ang}^\\circ$、内角の和より $\\angle\\mathrm{BAC} = ${rem}^\\circ$`,
          };
        }
        // 円に内接する五角形・対角の和の応用
        const angA = randInt(rng, 70, 130);
        // 内接四角形ABCDで ∠Aと対角∠C、および外接円の中心角
        const askCenter = rng() < 0.5;
        if (askCenter) {
          const obtuse = randInt(rng, 102, 148);
          return {
            prompt: `円 $\\mathrm{O}$ に内接する四角形 $\\mathrm{ABCD}$ で $\\angle\\mathrm{BCD} = ${obtuse}^\\circ$ のとき、$\\angle\\mathrm{BAD}$ と劣弧 $\\mathrm{BD}$ に対する中心角 $\\angle\\mathrm{BOD}$ を求めよ。`,
            answer: `対角の和 $180^\\circ$ より $\\angle\\mathrm{BAD} = ${180 - obtuse}^\\circ$、中心角 $\\angle\\mathrm{BOD} = ${2 * (180 - obtuse)}^\\circ$`,
          };
        }
        return {
          prompt: `円の外部の点 $\\mathrm{P}$ から円に引いた2本の接線の接点を $\\mathrm{A, B}$ とする。$\\angle\\mathrm{APB} = ${angA <= 110 ? angA : 70}^\\circ$ のとき、$\\angle\\mathrm{PAB}$ の大きさを求めよ。`,
          answer: `$\\mathrm{PA} = \\mathrm{PB}$ の二等辺三角形より $\\displaystyle \\frac{180^\\circ - ${angA <= 110 ? angA : 70}^\\circ}{2} = ${(180 - (angA <= 110 ? angA : 70)) / 2}^\\circ$`,
        };
      }

      // mode === 'power_two': 方べきの定理（接線・割線型）＆2円の共通接線の長さ・位置関係
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // 方べき（接線と割線 PA*PB = PT^2）
        const pa = randInt(rng, 2, 6);
        const pt = pa * randInt(rng, 2, 4);
        const pb = (pt * pt) / pa;
        const ab = pb - pa;
        return {
          prompt: `円の外部の点 $\\mathrm{P}$ から円に接線 $\\mathrm{PT}$（接点 $\\mathrm{T}$）と割線 $\\mathrm{PAB}$（$\\mathrm{A, B}$ は円との交点、$\\mathrm{P, A, B}$ の順）を引いた。$\\mathrm{PA}=${pa}, \\ \\mathrm{PT}=${pt}$ のとき、弦 $\\mathrm{AB}$ の長さを求めよ。`,
          answer: `方べきの定理 $\\mathrm{PA}\\cdot\\mathrm{PB} = \\mathrm{PT}^2$ より $\\mathrm{PB} = ${pb}$、よって **$\\mathrm{AB} = ${ab}$**`,
        };
      }
      if (sub === 1) {
        // 共通外接線・共通内接線の長さ sqrt(d^2 - (R ± r)^2)
        const triples: Array<[number, number, number]> = [
          [3, 4, 5],
          [5, 12, 13],
          [8, 15, 17],
          [6, 8, 10],
          [9, 12, 15],
        ];
        const [leg, tanLen, d] = pick(rng, triples);
        const isExt = rng() < 0.55;
        if (isExt) {
          const r = randInt(rng, 2, 4);
          const R = r + leg;
          return {
            prompt: `半径が $${R}$ と $${r}$ の2つの円の中心間の距離が $${d}$ のとき、共通**外接線**の2接点間の長さを求めよ。`,
            answer: `$\\sqrt{${d}^2 - (${R} - ${r})^2} = \\sqrt{${d * d - leg * leg}} = ${tanLen}$`,
          };
        }
        // 共通内接線: R + r = leg (need leg >= 5)
        const r = Math.max(1, Math.floor(leg / 3));
        const R = leg - r;
        return {
          prompt: `半径が $${R}$ と $${r}$ の2つの円の中心間の距離が $${d}$ のとき、共通**内接線**の2接点間の長さを求めよ。`,
          answer: `$\\sqrt{${d}^2 - (${R} + ${r})^2} = \\sqrt{${d * d - leg * leg}} = ${tanLen}$`,
        };
      }
      // 2円の位置関係の判定
      const R = randInt(rng, 5, 9);
      const r = randInt(rng, 2, R - 2);
      const cases: Array<[number, string]> = [
        [R + r + randInt(rng, 1, 3), '互いに外部にある（共通接線 $4$ 本）'],
        [R + r, '外接する（共通接線 $3$ 本）'],
        [R + r - 1, '2点で交わる（共通接線 $2$ 本）'],
        [R - r, '内接する（共通接線 $1$ 本）'],
        [Math.max(1, R - r - 1), '一方が他方の内部にある（共通接線 $0$ 本）'],
      ];
      const [d, rel] = pick(rng, cases);
      return {
        prompt: `半径が $${R}$ と $${r}$ の2つの円の中心間の距離が $d = ${d}$ のとき、2円の位置関係と共通接線の本数を答えよ。`,
        answer: `$R-r=${R - r}, \\ R+r=${R + r}$ と $d=${d}$ を比較して、**${rel}**`,
      };
    }

    case 'suc_ha_space_poly': {
      const mode = (params.mode as string) || 'euler_rel';
      if (mode === 'euler_rel') {
        const sub = randInt(rng, 0, 1);
        if (sub === 0) {
          // オイラーの多面体定理 V - E + F = 2
          const solids: Array<{ name: string; v: number; e: number; f: number }> = [
            { name: '正四面体', v: 4, e: 6, f: 4 },
            { name: '立方体（正六面体）', v: 8, e: 12, f: 6 },
            { name: '正八面体', v: 6, e: 12, f: 8 },
            { name: '正十二面体', v: 20, e: 30, f: 12 },
            { name: '正二十面体', v: 12, e: 30, f: 20 },
            { name: '五角柱', v: 10, e: 15, f: 7 },
            { name: '六角柱', v: 12, e: 18, f: 8 },
            { name: '四角錐', v: 5, e: 8, f: 5 },
            { name: '六角錐', v: 7, e: 12, f: 7 },
            { name: '切頂四面体（正四面体の各頂点を切り落とした立体）', v: 12, e: 18, f: 8 },
          ];
          const s = pick(rng, solids);
          return {
            prompt: `${s.name}について、頂点の数 $v$、辺の数 $e$、面の数 $f$ を求め、$v - e + f = 2$ を確かめよ。`,
            answer: `$v = ${s.v}, \\ e = ${s.e}, \\ f = ${s.f}$（$${s.v} - ${s.e} + ${s.f} = 2$）`,
          };
        }
        // 立方体・正六角柱におけるねじれの位置の2直線のなす角
        const bank: GeneratedProblem[] = [
          {
            prompt: '立方体 $\\mathrm{ABCD-EFGH}$ において、ねじれの位置にある2直線 $\\mathrm{AC}$ と $\\mathrm{EG}$ は平行かねじれか。また2直線 $\\mathrm{AC}$ と $\\mathrm{BG}$ のなす角を求めよ。',
            answer: '$\\mathrm{AC} \\parallel \\mathrm{EG}$。$\\mathrm{EG}$ と $\\mathrm{BG}$ のなす角は正三角形 $\\triangle\\mathrm{BEG}$ より **$60^\\circ$**',
          },
          {
            prompt: '立方体 $\\mathrm{ABCD-EFGH}$ において、ねじれの位置にある2直線 $\\mathrm{AD}$ と $\\mathrm{BF}$ のなす角を求めよ。',
            answer: '$\\mathrm{BF} \\parallel \\mathrm{AE}$ より $\\angle\\mathrm{DAE} = 90^\\circ$',
          },
          {
            prompt: '立方体 $\\mathrm{ABCD-EFGH}$ において、ねじれの位置にある2直線 $\\mathrm{AB}$ と $\\mathrm{FH}$ のなす角を求めよ。',
            answer: '$\\mathrm{AB} \\parallel \\mathrm{EF}$ より $\\angle\\mathrm{EFH} = 45^\\circ$',
          },
          {
            prompt: '立方体 $\\mathrm{ABCD-EFGH}$ において、ねじれの位置にある2直線 $\\mathrm{AC}$ と $\\mathrm{FH}$ のなす角を求めよ。',
            answer: '$\\mathrm{AC} \\parallel \\mathrm{EG}$、正方形の対角線は直交するので **$90^\\circ$**',
          },
          {
            prompt: '正六角柱 $\\mathrm{ABCDEF-GHIJKL}$ において、ねじれの位置にある2直線 $\\mathrm{AB}$ と $\\mathrm{IJ}$ のなす角を求めよ。',
            answer: '$\\mathrm{IJ} \\parallel \\mathrm{CD}$ より正六角形の外角と同じ **$60^\\circ$**',
          },
          {
            prompt: '凸多面体で頂点の数が $12$、面の数が $20$ であるとき、オイラーの多面体定理 $v - e + f = 2$ を用いて辺の数 $e$ を求めよ。',
            answer: '$12 - e + 20 = 2$ より **$e = 30$**',
          },
        ];
        return pick(rng, bank);
      }

      // mode === 'poly_vol': 正四面体・正八面体の体積と内接球半径
      const sub = randInt(rng, 0, 2);
      const a = randInt(rng, 2, 6) * 2; // 偶数辺にして簡潔に
      if (sub === 0) {
        // 正四面体の体積 V = sqrt(2)/12 * a^3
        const num = a * a * a;
        return {
          prompt: `1辺の長さが $${a}$ の正四面体の体積 $V$ を求めよ。`,
          answer: `$\\displaystyle V = \\frac{\\sqrt{2}}{12}\\cdot ${a}^3 = ${fmtFrac(num, 12)}\\sqrt{2}$`,
        };
      }
      if (sub === 1) {
        // 正四面体の内接球の半径 r = sqrt(6)/12 * a
        return {
          prompt: `1辺の長さが $${a}$ の正四面体に内接する球の半径 $r$ を求めよ。`,
          answer: `$V = \\frac{1}{3} S_{\\text{全}} r$（高さの $\\frac{1}{4}$）より $\\displaystyle r = ${fmtFrac(a, 12)}\\sqrt{6}$`,
        };
      }
      // 正八面体の体積 V = sqrt(2)/3 * a^3
      const num = a * a * a;
      return {
        prompt: `1辺の長さが $${a}$ の正八面体の体積 $V$ を求めよ。`,
        answer: `正四角錐2個分より $\\displaystyle V = \\frac{\\sqrt{2}}{3}\\cdot ${a}^3 = ${fmtFrac(num, 3)}\\sqrt{2}$`,
      };
    }

    // =========================================================================
    // 数学A 第3章 数学と人間の活動（サクシード完全補完）
    // =========================================================================
    case 'suc_ha_div_mult': {
      const mode = (params.mode as string) || 'mult_rule';
      if (mode === 'mult_rule') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 平方数条件: sqrt(A * n) が自然数になる最小の自然数 n
          const k = randInt(rng, 2, 5);
          const sqFree = pick(rng, [2, 3, 5, 6, 7, 10, 14, 15]);
          const A = k * k * sqFree;
          return {
            prompt: `$\\sqrt{${A}n}$ が自然数となるような最小の自然数 $n$ を求めよ。`,
            answer: `$${A} = ${k}^2 \\times ${sqFree}$ より、最小の自然数は **$n = ${sqFree}$**`,
          };
        }
        if (sub === 1) {
          // N! の末尾に連続して並ぶ0の個数（素因数5の個数）
          const N = pick(rng, [20, 25, 30, 35, 40, 50, 60, 75, 100, 125]);
          let zeros = 0;
          let p = 5;
          while (p <= N) {
            zeros += Math.floor(N / p);
            p *= 5;
          }
          return {
            prompt: `$${N}! = 1 \\times 2 \\times \\cdots \\times ${N}$ を計算したとき、末尾に $0$ は連続して何個並ぶか。`,
            answer: `素因数 $5$ の個数より **$${zeros}$ 個**`,
          };
        }
        // 倍数判定法の穴埋め（3の倍数 / 9の倍数 / 4の倍数）
        const kind = pick(rng, ['9', '3', '4'] as const);
        if (kind === '9') {
          const d1 = randInt(rng, 1, 8);
          const d2 = randInt(rng, 0, 9);
          const d4 = randInt(rng, 0, 9);
          const sum = d1 + d2 + d4;
          const x = (9 - (sum % 9)) % 9;
          const ansList = x === 0 ? '$0, 9$' : `$${x}$`;
          return {
            prompt: `4桁の整数 $${d1}${d2}a${d4}$ が $9$ の倍数となるとき、数字 $a$（$0 \\le a \\le 9$）をすべて求めよ。`,
            answer: `各位の和 $${sum} + a$ が $9$ の倍数より ${ansList}`,
          };
        }
        if (kind === '4') {
          const d1 = randInt(rng, 1, 9);
          const d2 = randInt(rng, 1, 9);
          const d3 = pick(rng, [1, 2, 3, 5, 6, 7]);
          const valid: number[] = [];
          for (let a = 0; a <= 9; a += 1) {
            if ((d3 * 10 + a) % 4 === 0) valid.push(a);
          }
          return {
            prompt: `4桁の整数 $${d1}${d2}${d3}a$ が $4$ の倍数となるとき、数字 $a$（$0 \\le a \\le 9$）をすべて求めよ。`,
            answer: `下2桁 $${d3}a$ が $4$ の倍数より **$${valid.join(', ')}$**`,
          };
        }
        // 3の倍数
        const d1 = randInt(rng, 1, 8);
        const d2 = randInt(rng, 1, 8);
        const d4 = randInt(rng, 1, 8);
        const sum = d1 + d2 + d4;
        const valid: number[] = [];
        for (let a = 0; a <= 9; a += 1) {
          if ((sum + a) % 3 === 0) valid.push(a);
        }
        return {
          prompt: `4桁の整数 $${d1}${d2}a${d4}$ が $3$ の倍数となるとき、数字 $a$（$0 \\le a \\le 9$）をすべて求めよ。`,
          answer: `各位の和 $${sum} + a$ が $3$ の倍数より **$${valid.join(', ')}$**`,
        };
      }

      // mode === 'gcm_lcm': GCM・LCMの性質 (ab=gl, 和とGCM, 最小の分数, タイル敷き詰め)
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // ab = gl から2数を決定（a < b）
        const g = randInt(rng, 4, 12);
        const coprimePairs: Array<[number, number]> = [
          [2, 3],
          [2, 5],
          [3, 4],
          [3, 5],
          [2, 7],
          [3, 7],
          [4, 5],
        ];
        const [a1, b1] = pick(rng, coprimePairs);
        const a = g * a1;
        const b = g * b1;
        const L = g * a1 * b1;
        return {
          prompt: `2つの自然数 $a, b \\ (a < b)$ があり、$a = ${a}$、最大公約数が $${g}$、最小公倍数が $${L}$ のとき、$b$ の値を求めよ。`,
          answer: `$ab = gl$ より $b = \\frac{${g} \\times ${L}}{${a}} = ${b}$`,
        };
      }
      if (sub === 1) {
        // 2つの分数に掛けてともに自然数になる最小の正の分数
        const specs: Array<[number, number, number, number]> = [
          [9, 10, 15, 14],
          [8, 15, 12, 25],
          [6, 35, 9, 14],
          [10, 21, 15, 14],
          [12, 25, 18, 35],
          [14, 15, 21, 25],
        ];
        const [n1, d1, n2, d2] = pick(rng, specs);
        const ansNum = lcm(d1, d2);
        const ansDen = gcd(n1, n2);
        return {
          prompt: `2つの分数 $\\frac{${n1}}{${d1}}, \\ \\frac{${n2}}{${d2}}$ のどちらに掛けても積が自然数となるような最小の正の分数を求めよ。`,
          answer: `分子は分母の最小公倍数 $${ansNum}$、分母は分子の最大公約数 $${ansDen}$ より **$${fmtFrac(ansNum, ansDen)}$**`,
        };
      }
      // 最大公約数と和から2数(a < b)の組を求める
      const g = randInt(rng, 5, 15);
      const sumCoprime = pick(rng, [5, 7, 8, 9, 10, 11]);
      const pairs: string[] = [];
      for (let i = 1; i * 2 < sumCoprime; i += 1) {
        const j = sumCoprime - i;
        if (gcd(i, j) === 1) pairs.push(`(${g * i}, ${g * j})`);
      }
      return {
        prompt: `最大公約数が $${g}$、和が $${g * sumCoprime}$ である2つの自然数の組 $(a, b) \\ (a < b)$ をすべて求めよ。`,
        answer: `$a=${g}a', \\ b=${g}b'$（$a'+b'=${sumCoprime}$ かつ互いに素）より **$${pairs.join(', \\ ')}$**`,
      };
    }

    case 'suc_ha_rem_dioph': {
      const mode = (params.mode as string) || 'mod_adv';
      if (mode === 'mod_adv') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 剰余の基本性質: a ≡ r1, b ≡ r2 (mod m) のとき c1*a + c2*b や a^2+b^2 の余り
          const m = pick(rng, [5, 6, 7, 8, 9]);
          const r1 = randInt(rng, 1, m - 1);
          const r2 = randInt(rng, 1, m - 1);
          const c1 = randInt(rng, 2, 4);
          const c2 = randInt(rng, 2, 4);
          const ans = (c1 * r1 + c2 * r2) % m;
          return {
            prompt: `整数 $a, b$ を $${m}$ で割った余りがそれぞれ $${r1}, \\ ${r2}$ のとき、$${c1}a + ${c2}b$ を $${m}$ で割った余りを求めよ。`,
            answer: `$${c1}\\cdot ${r1} + ${c2}\\cdot ${r2} = ${c1 * r1 + c2 * r2} \\equiv ${ans} \\pmod{${m}}$ より、余り **$${ans}$**`,
          };
        }
        if (sub === 1) {
          // 1次合同式 ax ≡ b (mod m), gcd(a, m) = 1
          const mods = [5, 7, 9, 11];
          const m = pick(rng, mods);
          let a = randInt(rng, 2, m - 1);
          while (gcd(a, m) !== 1) a = (a % (m - 1)) + 1;
          const xAns = randInt(rng, 1, m - 1);
          const b = (a * xAns) % m;
          return {
            prompt: `1次合同式 $${a}x \\equiv ${b} \\pmod{${m}}$ を満たす最小の正の整数 $x$ を求めよ。`,
            answer: `$x \\equiv ${xAns} \\pmod{${m}}$ より、最小の正の整数は **$x = ${xAns}$**`,
          };
        }
        // 高次累乗の余り（-1型・周期型）
        const bank: GeneratedProblem[] = [
          { prompt: '合同式を用いて $2^{100}$ を $3$ で割った余りを求めよ。', answer: '$2 \\equiv -1 \\pmod 3$ より $(-1)^{100} = 1$、余り **$1$**' },
          { prompt: '合同式を用いて $2^{99}$ を $3$ で割った余りを求めよ。', answer: '$2 \\equiv -1 \\pmod 3$ より $(-1)^{99} = -1 \\equiv 2$、余り **$2$**' },
          { prompt: '合同式を用いて $3^{100}$ を $4$ で割った余りを求めよ。', answer: '$3 \\equiv -1 \\pmod 4$ より $(-1)^{100} = 1$、余り **$1$**' },
          { prompt: '合同式を用いて $5^{50}$ を $6$ で割った余りを求めよ。', answer: '$5 \\equiv -1 \\pmod 6$ より $(-1)^{50} = 1$、余り **$1$**' },
          { prompt: '合同式を用いて $6^{51}$ を $7$ で割った余りを求めよ。', answer: '$6 \\equiv -1 \\pmod 7$ より $(-1)^{51} = -1 \\equiv 6$、余り **$6$**' },
          { prompt: '合同式を用いて $2^{30}$ を $7$ で割った余りを求めよ。', answer: '$2^3 = 8 \\equiv 1 \\pmod 7$ より $(2^3)^{10} \\equiv 1$、余り **$1$**' },
          { prompt: '合同式を用いて $3^{20}$ を $8$ で割った余りを求めよ。', answer: '$3^2 = 9 \\equiv 1 \\pmod 8$ より $(3^2)^{10} \\equiv 1$、余り **$1$**' },
          { prompt: '$7^{50}$ の一の位の数字を求めよ。', answer: '$7^4 \\equiv 1 \\pmod{10}$ より $7^{50} = (7^4)^{12}\\cdot 7^2 \\equiv 49 \\equiv 9$、よって **$9$**' },
        ];
        return pick(rng, bank);
      }

      // mode === 'dioph_quad': (x+p)(y+q)=k 型・平方差型・分数型・中国剰余型
      const sub = randInt(rng, 0, 2);
      if (sub === 0) {
        // xy + ax + by = c => (x+b)(y+a) = c + ab の自然数解の個数・組
        const p = randInt(rng, 1, 3);
        const q = randInt(rng, 1, 3);
        const k = pick(rng, [6, 8, 10, 12, 15, 18, 20]);
        // (x - p)(y - q) = k => x = p + d, y = q + k/d (d | k, d > 0) -> always positive!
        const c = k - p * q;
        const sols: string[] = [];
        for (let d = 1; d <= k; d += 1) {
          if (k % d === 0) sols.push(`(${p + d}, ${q + k / d})`);
        }
        const lhs = fmtTerms([
          [1, 'xy'],
          [-q, 'x'],
          [-p, 'y'],
        ]);
        return {
          prompt: `方程式 $${lhs} = ${c}$ を満たす自然数の組 $(x, y)$ は何組あるか。`,
          answer: `$(x - ${p})(y - ${q}) = ${k}$ より、$${k}$ の正の約数の個数と同じ **$${sols.length}$ 組**`,
        };
      }
      if (sub === 1) {
        // 平方差型 x^2 - y^2 = k (kは奇数または4の倍数) の自然数解の組数
        const k = pick(rng, [15, 21, 24, 27, 32, 35, 40, 45, 48]);
        const sols: string[] = [];
        for (let d = 1; d * d < k; d += 1) {
          if (k % d === 0) {
            const q = k / d;
            if ((q + d) % 2 === 0) {
              sols.push(`(${(q + d) / 2}, ${(q - d) / 2})`);
            }
          }
        }
        return {
          prompt: `方程式 $x^2 - y^2 = ${k}$ を満たす自然数の組 $(x, y)$ をすべて求めよ。`,
          answer: `$(x+y)(x-y) = ${k}$ より **$${sols.join(', \\ ')}$**`,
        };
      }
      // 中国剰余定理型: m1で割るとr1余り、m2で割るとr2余る最小の自然数
      const pairs: Array<[number, number]> = [
        [3, 5],
        [3, 7],
        [4, 5],
        [4, 7],
        [5, 6],
        [5, 7],
        [3, 8],
      ];
      const [m1, m2] = pick(rng, pairs);
      const ans = randInt(rng, 2, m1 * m2 - 1);
      const r1 = ans % m1;
      const r2 = ans % m2;
      if (r1 === 0 || r2 === 0) {
        const safeAns = m1 * m2 - 1;
        return {
          prompt: `$${m1}$ で割ると $${m1 - 1}$ 余り、$${m2}$ で割ると $${m2 - 1}$ 余る最小の自然数を求めよ。`,
          answer: `$n + 1$ が $${m1}$ と $${m2}$ の公倍数より **$${safeAns}$**`,
        };
      }
      return {
        prompt: `$${m1}$ で割ると $${r1}$ 余り、$${m2}$ で割ると $${r2}$ 余る最小の自然数を求めよ。`,
        answer: `$n = ${m1}x + ${r1} = ${m2}y + ${r2}$ を満たす最小の自然数は **$${ans}$**`,
      };
    }

    case 'suc_ha_base_gauss': {
      const mode = (params.mode as string) || 'base_adv';
      if (mode === 'base_adv') {
        const sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // n進法 → 10進法（整数・3進/5進/7進）または 10進法 → n進法
          const base = pick(rng, [3, 4, 5, 7, 8]);
          const val = randInt(rng, base * base, Math.min(200, base * base * base - 1));
          const rep = val.toString(base);
          const toDec = rng() < 0.5;
          if (toDec) {
            return {
              prompt: `$${base}$ 進法で表された数 $${rep}_{(${base})}$ を $10$ 進法で表せ。`,
              answer: `$${val}$`,
            };
          }
          return {
            prompt: `$10$ 進法で表された数 $${val}$ を $${base}$ 進法で表せ。`,
            answer: `$${rep}_{(${base})}$`,
          };
        }
        if (sub === 1) {
          // 2進法・5進法の加減算
          const base = pick(rng, [2, 5]);
          const a = base === 2 ? randInt(rng, 10, 25) : randInt(rng, 15, 60);
          const b = base === 2 ? randInt(rng, 5, 18) : randInt(rng, 10, 45);
          const isAdd = rng() < 0.6;
          if (isAdd) {
            return {
              prompt: `$${base}$ 進法の計算 $${a.toString(base)}_{(${base})} + ${b.toString(base)}_{(${base})}$ を求め、$${base}$ 進法で表せ。`,
              answer: `$${(a + b).toString(base)}_{(${base})}$`,
            };
          }
          const big = Math.max(a, b);
          const small = Math.min(a, b);
          return {
            prompt: `$${base}$ 進法の計算 $${big.toString(base)}_{(${base})} - ${small.toString(base)}_{(${base})}$ を求め、$${base}$ 進法で表せ。`,
            answer: `$${(big - small).toString(base)}_{(${base})}$`,
          };
        }
        // n進法の小数→10進法 (例: 0.101_(2) や 0.23_(5)) または 欠番付き連番（総合5）
        const isFrac = rng() < 0.55;
        if (isFrac) {
          const base = pick(rng, [2, 3, 5]);
          const d1 = randInt(rng, 1, base - 1);
          const d2 = randInt(rng, 1, base - 1);
          const num = d1 * base + d2;
          const den = base * base;
          return {
            prompt: `$${base}$ 進法の小数 $0.${d1}${d2}_{(${base})}$ を $10$ 進法の既約分数で表せ。`,
            answer: `$\\displaystyle \\frac{${d1}}{${base}} + \\frac{${d2}}{${den}} = ${fmtFrac(num, den)}$`,
          };
        }
        // 欠番付き連番（総合5類型：4数字 {0,1,2,5} で番号付け）
        const digits = [0, 1, 2, 5];
        const k = randInt(rng, 18, 60);
        const b4 = k.toString(4);
        const mapped = b4
          .split('')
          .map((ch) => digits[Number(ch)])
          .join('');
        return {
          prompt: `$0, 1, 2, 5$ の $4$ 種類の数字だけを使って $1, 2, 5, 10, 11, \\dots$ と小さい順に自然数を並べるとき、$${mapped}$ は最初から何番目の数か。`,
          answer: `$\\{0,1,2,5\\}$ を $4$ 進法の $\\{0,1,2,3\\}$ に対応させると $${b4}_{(4)} = ${k}$ なので、**$${k}$ 番目**`,
        };
      }

      // mode === 'gauss_coord': ガウス記号 [x] & 空間座標の2点間距離
      const sub = randInt(rng, 0, 1);
      if (sub === 0) {
        const subG = randInt(rng, 0, 1);
        if (subG === 0) {
          // 負の数を含むガウス記号の計算
          const bank: Array<[string, number]> = [
            ['[3.7] + [-2.3]', 0],
            ['[4.2] + [-1.8]', 2],
            ['[-3.1] + [2.9]', -2],
            ['[-0.4] + [5.6]', 4],
            ['[-2.7] - [-4.2]', 2],
            ['[\\sqrt{10}] + [-\\sqrt{2}]', 1],
            ['[\\sqrt{20}] + [-\\sqrt{5}]', 1],
            ['[\\sqrt{30}] + [-\\sqrt{10}]', 1],
          ];
          const [expr, val] = pick(rng, bank);
          return {
            prompt: `実数 $x$ を超えない最大の整数を $[x]$ で表すとき、$${expr}$ の値を求めよ。`,
            answer: `負の数はより小さい整数へ切り下げる点に注意して **$${val}$**`,
          };
        }
        // [x] = a, [y] = b のとき [x + y] のとりうる値
        const a = randInt(rng, 1, 5);
        const b = randInt(rng, 1, 5);
        return {
          prompt: `$[x] = ${a}, \\ [y] = ${b}$ を満たす実数 $x, y$ について、$[x + y]$ がとりうる整数値をすべて求めよ。`,
          answer: `$${a} \\le x < ${a + 1}, \\ ${b} \\le y < ${b + 1}$ より $${a + b} \\le x+y < ${a + b + 2}$、よって **$${a + b}, \\ ${a + b + 1}$**`,
        };
      }
      // 空間座標の2点間距離
      const x1 = randInt(rng, -2, 3);
      const y1 = randInt(rng, -2, 3);
      const z1 = randInt(rng, -2, 3);
      const triples: Array<[number, number, number, number]> = [
        [1, 2, 2, 3],
        [2, 3, 6, 7],
        [1, 4, 8, 9],
        [2, 2, 1, 3],
        [3, 4, 0, 5],
        [2, 6, 3, 7],
      ];
      const [dx, dy, dz, dist] = pick(rng, triples);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      const z2 = z1 + dz;
      return {
        prompt: `空間座標上の2点 $\\mathrm{A}(${x1}, ${y1}, ${z1}), \\ \\mathrm{B}(${x2}, ${y2}, ${z2})$ 間の距離 $\\mathrm{AB}$ を求めよ。`,
        answer: `$\\sqrt{(${dx})^2 + (${dy})^2 + (${dz})^2} = \\sqrt{${dist * dist}} = ${dist}$`,
      };
    }

    default:
      return null;
  }
}
