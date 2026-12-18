import type { GeneratedProblem, MicroStepSpec, WorkedExample } from './mathEngine';
import type { PrimeProblemSlot, PrimeUnitDef } from './primeTypes';
import { PRIME_MATH1_PART1 } from './primeMath1Part1';
import { PRIME_MATH1_PART2 } from './primeMath1Part2';
import { PRIME_MATHA_PART1 } from './primeMathAPart1';
import { PRIME_MATHA_PART2 } from './primeMathAPart2';
import { generateSucceedSupplementsForPrime } from './primeSucceedBridge';

export const PRIME_MATH1_UNITS: PrimeUnitDef[] = [...PRIME_MATH1_PART1, ...PRIME_MATH1_PART2];
export const PRIME_MATHA_UNITS: PrimeUnitDef[] = [...PRIME_MATHA_PART1, ...PRIME_MATHA_PART2];
export const ALL_PRIME_UNITS: PrimeUnitDef[] = [...PRIME_MATH1_UNITS, ...PRIME_MATHA_UNITS];

export const PRIME_UNITS_BY_ID: Map<string, PrimeUnitDef> = new Map(
  ALL_PRIME_UNITS.map((u) => [u.unitId, u])
);

function createLocalRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * PRIME の問題番号・小問番号を明確な日本語ラベルへ整形する
 * 例: "182(4)" -> "PRIME 数学Ⅰ 182番 小問(4)"
 *     "290" (本文に (1)〜(3) を含む) -> "PRIME 数学Ⅰ 290番 小問(1)〜(3)"
 *     "184" (単問) -> "PRIME 数学Ⅰ 184番"
 */
export function formatPrimeProblemRef(
  subject: '数学Ⅰ' | '数学A',
  code: string,
  originalPrompt = ''
): string {
  const subMatch = code.match(/^(\d+)\((\d+)\)$/);
  if (subMatch) {
    return `PRIME ${subject} ${subMatch[1]}番 小問(${subMatch[2]})`;
  }
  const numOnly = code.match(/^(\d+)$/);
  if (numOnly) {
    // 進数表記 _{(2)}, _{(3)} 等を除外し、本文に連番小問 (1), (2), ... があるか検査
    const cleaned = originalPrompt.replace(/_\{\(\d+\)\}/g, '');
    let maxSeq = 0;
    for (let k = 1; k <= 8; k += 1) {
      if (cleaned.includes(`(${k})`)) {
        maxSeq = k;
      } else {
        break;
      }
    }
    if (maxSeq >= 2) {
      return `PRIME ${subject} ${numOnly[1]}番 小問(1)〜(${maxSeq})`;
    }
    return `PRIME ${subject} ${numOnly[1]}番`;
  }
  return `PRIME ${subject} ${code}`;
}

function getPrimeSlice(spec: MicroStepSpec): {
  unit: PrimeUnitDef;
  slots: PrimeProblemSlot[];
} | null {
  const unitId = String(spec.params?.unitId ?? '');
  const unit = PRIME_UNITS_BY_ID.get(unitId);
  if (!unit) return null;
  const start = Number(spec.params?.sliceStart ?? 0);
  const end = Number(spec.params?.sliceEnd ?? unit.slots.length);
  return {
    unit,
    slots: unit.slots.slice(start, end),
  };
}

/**
 * 指定されたPRIMEステップに含まれる「PRIME問題集の原題そのまま」をすべて返す。
 * 初回 (v0) でも再挑戦 (v1〜) でも、これらの原題は必ず先頭にそのまま出題される。
 */
export function getPrimeOriginalProblems(spec: MicroStepSpec): GeneratedProblem[] {
  const slice = getPrimeSlice(spec);
  if (!slice) return [];
  const { unit, slots } = slice;
  return slots.map((slot) => {
    const ref = formatPrimeProblemRef(unit.subject, slot.code, slot.original.prompt);
    return {
      prompt: `**【${ref}】** ${slot.original.prompt}`,
      answer: slot.original.answer,
    };
  });
}

/**
 * 指定されたPRIMEステップの「サクシード補充問題」を variantNumber に応じて重複なく生成する。
 */
export function getPrimeSucceedSupplements(
  spec: MicroStepSpec,
  variantNumber: number,
  excludePrompts: Set<string> = new Set()
): GeneratedProblem[] {
  const unitId = String(spec.params?.unitId ?? '');
  const succeedCount = Math.max(0, Number(spec.params?.succeedSupplementCount ?? 0));
  if (!unitId || succeedCount === 0) return [];
  const originals = getPrimeOriginalProblems(spec);
  const usedPrompts = new Set<string>(originals.map((o) => o.prompt));
  const rng = createLocalRng(`${spec.id}::succeed::v${variantNumber}`);
  return generateSucceedSupplementsForPrime(
    unitId,
    succeedCount,
    rng,
    usedPrompts,
    excludePrompts,
    variantNumber
  );
}

/**
 * PRIME 3層統合ドリル生成（フォールバック＆監査用）：
 * 1. 先頭: PRIME原題すべて（毎回固定）
 * 2. 中間: 同範囲サクシード問題（variantNumber ごとに新規問題へ更新）
 * 3. 末尾: AI類題のフォールバック同型類題（通常時は Gemini API が生成）
 */
export function generatePrimeWorksheet(
  spec: MicroStepSpec,
  variantNumber: number,
  rng: () => number,
  excludePrompts: Set<string>
): GeneratedProblem[] {
  const slice = getPrimeSlice(spec);
  if (!slice) return [];

  const { unit, slots } = slice;
  const originals = getPrimeOriginalProblems(spec);
  const targetCount = spec.questionCount;
  const usedPrompts = new Set<string>(originals.map((o) => o.prompt));

  // 2層目: サクシード同範囲問題（使える単元ではAIより優先して組み込む）
  const succeedCount = Math.max(0, Number(spec.params?.succeedSupplementCount ?? 0));
  const succeedSupplements = generateSucceedSupplementsForPrime(
    unit.unitId,
    succeedCount,
    createLocalRng(`${spec.id}::succeed::v${variantNumber}`),
    usedPrompts,
    excludePrompts,
    variantNumber
  );

  // 3層目: さらに10問/20問に足りない分を類題補充（本番では Gemini API が生成、ここはフォールバック＆監査用）
  const remainingCount = Math.max(0, targetCount - originals.length - succeedSupplements.length);
  const aiFallbacks: GeneratedProblem[] = [];

  for (let k = 0; k < remainingCount; k += 1) {
    const slotIdx = (k + variantNumber * 3) % slots.length;
    const slot = slots[slotIdx];
    const ref = formatPrimeProblemRef(unit.subject, slot.code, slot.original.prompt);
    const origTagged = `**【${ref}】** ${slot.original.prompt}`;

    let best: GeneratedProblem | null = null;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 32; attempt += 1) {
      const seedOffset = variantNumber * 11 + k * 3 + attempt + 1;
      const raw = slot.makeSimilar(rng, seedOffset);
      const taggedPrompt = `**【類題｜${ref} 型】** ${raw.prompt}`;
      const isSameAsOriginal = raw.prompt === slot.original.prompt || taggedPrompt === origTagged ? 1 : 0;
      const inExclude = excludePrompts.has(taggedPrompt) ? 1 : 0;
      const dupInSheet = usedPrompts.has(taggedPrompt) ? 1 : 0;
      const score = dupInSheet * 1000 + inExclude * 100 + isSameAsOriginal * 20;

      if (score < bestScore) {
        bestScore = score;
        best = { prompt: taggedPrompt, answer: raw.answer };
        if (score === 0) break;
      }
    }

    const chosen = best ?? {
      prompt: `**【類題｜${ref} 型】** ${slot.original.prompt}`,
      answer: slot.original.answer,
    };
    usedPrompts.add(chosen.prompt);
    aiFallbacks.push(chosen);
  }

  return [...originals, ...succeedSupplements, ...aiFallbacks];
}

export function getPrimeWorkedExample(spec: MicroStepSpec): WorkedExample {
  const unitId = String(spec.params?.unitId ?? '');
  const unit = PRIME_UNITS_BY_ID.get(unitId);
  if (unit) return unit.workedExample;
  return {
    problem: 'PRIME 数学Ⅰ+A の例題',
    steps: ['問題文の条件を整理し、公式を順に適用して計算します。'],
    answer: '例題の解答を確認してください',
  };
}
