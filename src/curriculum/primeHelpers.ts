import type { GeneratedProblem } from './mathEngine';
import { gcd } from './mathEngine';

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function randNonZero(rng: () => number, min: number, max: number): number {
  let v = 0;
  for (let i = 0; i < 30 && v === 0; i += 1) v = randInt(rng, min, max);
  return v || 1;
}

export function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** 複数候補の同型類題プールから variant を考慮して重複なく選ぶ */
export function pickPool(
  pool: readonly GeneratedProblem[],
  rng: () => number,
  variant: number
): GeneratedProblem {
  const idx = (Math.abs(variant) + Math.floor(rng() * pool.length)) % pool.length;
  return pool[idx];
}

export function fmtFrac(num: number, den: number): string {
  if (den === 0 || num === 0) return '0';
  const sign = num * den < 0 ? '-' : '';
  const n = Math.abs(num);
  const d = Math.abs(den);
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  return rd === 1 ? `${sign}${rn}` : `${sign}\\frac{${rn}}{${rd}}`;
}

export function fmtSigned(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

export function fmtTerm(coef: number, variable: string, isFirst = false): string {
  if (coef === 0) return '';
  const abs = Math.abs(coef);
  const sign = coef < 0 ? (isFirst ? '-' : '- ') : isFirst ? '' : '+ ';
  if (!variable) return `${sign}${abs}`;
  const numPart = abs === 1 ? '' : `${abs}`;
  return `${sign}${numPart}${variable}`;
}

export function fmtTerms(terms: Array<[number, string]>): string {
  const parts: string[] = [];
  for (const [coef, v] of terms) {
    if (coef === 0) continue;
    parts.push(fmtTerm(coef, v, parts.length === 0));
  }
  return parts.join(' ') || '0';
}

export function fmtLin(a: number, b: number, v = 'x'): string {
  return fmtTerms([
    [a, v],
    [b, ''],
  ]);
}

export function fmtQuad(a: number, b: number, c: number, v = 'x'): string {
  return fmtTerms([
    [a, `${v}^2`],
    [b, v],
    [c, ''],
  ]);
}

export function simplifySqrt(n: number): { out: number; inside: number; tex: string } {
  let out = 1;
  let inside = Math.abs(Math.round(n));
  if (inside === 0) return { out: 0, inside: 0, tex: '0' };
  for (let k = 2; k * k <= inside; k += 1) {
    while (inside % (k * k) === 0) {
      out *= k;
      inside /= k * k;
    }
  }
  if (inside === 1) return { out, inside, tex: `${out}` };
  if (out === 1) return { out, inside, tex: `\\sqrt{${inside}}` };
  return { out, inside, tex: `${out}\\sqrt{${inside}}` };
}

/** (k * sqrt(inside)) / den を約分して TeX 整形 */
export function fmtSqrtFrac(coef: number, inside: number, den: number): string {
  if (coef === 0 || inside === 0) return '0';
  const sq = simplifySqrt(inside);
  const num = coef * sq.out;
  const sign = num * den < 0 ? '-' : '';
  const nAbs = Math.abs(num);
  const dAbs = Math.abs(den);
  const g = gcd(nAbs, dAbs);
  const rn = nAbs / g;
  const rd = dAbs / g;
  const rad = sq.inside === 1 ? '' : `\\sqrt{${sq.inside}}`;
  const top = sq.inside === 1 ? `${rn}` : rn === 1 ? rad : `${rn}${rad}`;
  return rd === 1 ? `${sign}${top}` : `${sign}\\frac{${top}}{${rd}}`;
}

/** (p ± q*sqrt(d)) / den を最大公約数で約分して TeX 整形 */
export function fmtQuadRoots(negB: number, disc: number, twoA: number): string {
  if (disc === 0) return fmtFrac(negB, twoA);
  const sq = simplifySqrt(disc);
  if (sq.inside === 1) {
    const r1 = fmtFrac(negB - sq.out, twoA);
    const r2 = fmtFrac(negB + sq.out, twoA);
    return r1 === r2 ? r1 : `${r1}, \\ ${r2}`;
  }
  const g = gcd(gcd(Math.abs(negB), sq.out), Math.abs(twoA));
  let p = negB / g;
  const q = sq.out / g;
  let d = twoA / g;
  if (d < 0) {
    p = -p;
    d = -d;
  }
  const rad = q === 1 ? `\\sqrt{${sq.inside}}` : `${q}\\sqrt{${sq.inside}}`;
  const numStr = p === 0 ? `\\pm ${rad}` : `${p} \\pm ${rad}`;
  return d === 1 ? numStr : `\\frac{${numStr}}{${d}}`;
}

/** (p - q*sqrt(d))/den と (p + q*sqrt(d))/den を個別のTeXで返す (2次不等式用) */
export function fmtQuadRootPair(negB: number, disc: number, twoA: number): [string, string] {
  const sq = simplifySqrt(disc);
  if (sq.inside === 1) {
    const v1 = (negB - sq.out) / twoA;
    const v2 = (negB + sq.out) / twoA;
    const s1 = fmtFrac(negB - sq.out, twoA);
    const s2 = fmtFrac(negB + sq.out, twoA);
    return v1 <= v2 ? [s1, s2] : [s2, s1];
  }
  const g = gcd(gcd(Math.abs(negB), sq.out), Math.abs(twoA));
  let p = negB / g;
  const q = sq.out / g;
  let d = twoA / g;
  if (d < 0) {
    p = -p;
    d = -d;
  }
  const rad = q === 1 ? `\\sqrt{${sq.inside}}` : `${q}\\sqrt{${sq.inside}}`;
  const loNum = p === 0 ? `-${rad}` : `${p} - ${rad}`;
  const hiNum = p === 0 ? `${rad}` : `${p} + ${rad}`;
  const lo = d === 1 ? loNum : `\\frac{${loNum}}{${d}}`;
  const hi = d === 1 ? hiNum : `\\frac{${hiNum}}{${d}}`;
  return [lo, hi];
}

export function nPr(n: number, r: number): number {
  let res = 1;
  for (let i = 0; i < r; i += 1) res *= n - i;
  return res;
}

export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= k; i += 1) res = (res * (n - i + 1)) / i;
  return Math.round(res);
}

export function fact(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

export function primeFactorizeTex(n: number): string {
  let rem = n;
  const parts: string[] = [];
  for (let p = 2; p * p <= rem; p += 1) {
    let cnt = 0;
    while (rem % p === 0) {
      rem /= p;
      cnt += 1;
    }
    if (cnt === 1) parts.push(`${p}`);
    else if (cnt > 1) parts.push(`${p}^${cnt}`);
  }
  if (rem > 1) parts.push(`${rem}`);
  return parts.join(' \\cdot ') || `${n}`;
}

export function divisorCount(n: number): number {
  let rem = n;
  let ans = 1;
  for (let p = 2; p * p <= rem; p += 1) {
    let cnt = 0;
    while (rem % p === 0) {
      rem /= p;
      cnt += 1;
    }
    if (cnt > 0) ans *= cnt + 1;
  }
  if (rem > 1) ans *= 2;
  return ans;
}

export function divisorSum(n: number): number {
  let rem = n;
  let ans = 1;
  for (let p = 2; p * p <= rem; p += 1) {
    let term = 1;
    let pow = 1;
    while (rem % p === 0) {
      rem /= p;
      pow *= p;
      term += pow;
    }
    ans *= term;
  }
  if (rem > 1) ans *= 1 + rem;
  return ans;
}

export function listDivisors(n: number): number[] {
  const small: number[] = [];
  const big: number[] = [];
  for (let i = 1; i * i <= n; i += 1) {
    if (n % i === 0) {
      small.push(i);
      if (i * i !== n) big.push(n / i);
    }
  }
  return [...small, ...big.reverse()];
}

export function fmtFactorLin(a: number, b: number, v = 'x', w = ''): string {
  if (a === 1 && b === 0) return v;
  if (b === 0) return `${a}${v}`;
  const first = fmtTerm(a, v, true);
  const second = fmtTerm(b, w, false);
  return `(${first} ${second})`;
}
