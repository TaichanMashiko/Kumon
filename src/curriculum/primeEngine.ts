import type { GeneratedProblem, MicroStepSpec, WorkedExample } from './mathEngine';
import type { PrimeProblemSlot, PrimeUnitDef } from './primeTypes';
import { PRIME_MATH1_PART1 } from './primeMath1Part1';
import { PRIME_MATH1_PART2 } from './primeMath1Part2';
import { PRIME_MATHA_PART1 } from './primeMathAPart1';
import { PRIME_MATHA_PART2 } from './primeMathAPart2';

export const PRIME_MATH1_UNITS: PrimeUnitDef[] = [...PRIME_MATH1_PART1, ...PRIME_MATH1_PART2];
export const PRIME_MATHA_UNITS: PrimeUnitDef[] = [...PRIME_MATHA_PART1, ...PRIME_MATHA_PART2];
export const ALL_PRIME_UNITS: PrimeUnitDef[] = [...PRIME_MATH1_UNITS, ...PRIME_MATHA_UNITS];

export const PRIME_UNITS_BY_ID: Map<string, PrimeUnitDef> = new Map(
  ALL_PRIME_UNITS.map((u) => [u.unitId, u])
);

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
  return slots.map((slot) => ({
    prompt: `**【PRIME ${unit.subject} No.${slot.code}】** ${slot.original.prompt}`,
    answer: slot.original.answer,
  }));
}

/**
 * PRIME統合ドリル生成（フォールバック＆監査用）：
 * 先頭に必ずPRIME原題すべてを配置し、10問または20問に足りない分を同型類題で補充する。
 * variantNumber が増えるたびに類題部分のみ新しい問題に入れ替わる。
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
  const supplementCount = Math.max(0, targetCount - originals.length);

  if (supplementCount === 0) {
    return originals.slice(0, targetCount);
  }

  const usedPrompts = new Set<string>(originals.map((o) => o.prompt));
  const supplements: GeneratedProblem[] = [];

  for (let k = 0; k < supplementCount; k += 1) {
    // 各再挑戦 (variantNumber) でどのPRIME番号から類題を作るかもローテーションしつつ均等に網羅
    const slotIdx = (k + variantNumber * 3) % slots.length;
    const slot = slots[slotIdx];
    const origTagged = `**【PRIME ${unit.subject} No.${slot.code}】** ${slot.original.prompt}`;

    let best: GeneratedProblem | null = null;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 32; attempt += 1) {
      const seedOffset = variantNumber * 11 + k * 3 + attempt + 1;
      const raw = slot.makeSimilar(rng, seedOffset);
      const taggedPrompt = `**【類題（PRIME ${unit.subject} No.${slot.code} 型）】** ${raw.prompt}`;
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
      prompt: `**【類題（PRIME ${unit.subject} No.${slot.code} 型）】** ${slot.original.prompt}`,
      answer: slot.original.answer,
    };
    usedPrompts.add(chosen.prompt);
    supplements.push(chosen);
  }

  return [...originals, ...supplements];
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
