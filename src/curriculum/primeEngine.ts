import type { GeneratedProblem, MicroStepSpec, WorkedExample } from './mathEngine';
import type { PrimeUnitDef } from './primeTypes';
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

export function generatePrimeWorksheet(
  spec: MicroStepSpec,
  variantNumber: number,
  rng: () => number,
  excludePrompts: Set<string>
): GeneratedProblem[] {
  const unitId = String(spec.params?.unitId ?? '');
  const isSimilarStep = Boolean(spec.params?.isSimilarStep);
  const unit = PRIME_UNITS_BY_ID.get(unitId);

  if (!unit) {
    return [];
  }

  // A問題ステップの初回 (v0) は『改訂版 PRIME 数学Ⅰ+A』収録の原題を番号順にそのまま出題
  if (!isSimilarStep && variantNumber === 0) {
    return unit.slots.map((slot) => ({
      prompt: `**【PRIME ${unit.subject} No.${slot.code}】** ${slot.original.prompt}`,
      answer: slot.original.answer,
    }));
  }

  // 類題演習ステップ (v0〜) および A問題ステップの再挑戦 (v1〜) は全スロットで同型類題を自動生成
  const usedPrompts = new Set<string>();
  const results: GeneratedProblem[] = [];

  for (let i = 0; i < unit.slots.length; i += 1) {
    const slot = unit.slots[i];
    const origTagged = `**【PRIME ${unit.subject} No.${slot.code}】** ${slot.original.prompt}`;
    let best: GeneratedProblem | null = null;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 28; attempt += 1) {
      const seedOffset = variantNumber * 7 + attempt + (isSimilarStep ? 1 : 0);
      const raw = slot.makeSimilar(rng, seedOffset);
      const taggedPrompt = `**【PRIME ${unit.subject} No.${slot.code} 類題】** ${raw.prompt}`;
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
      prompt: `**【PRIME ${unit.subject} No.${slot.code} 類題】** ${slot.original.prompt}`,
      answer: slot.original.answer,
    };
    usedPrompts.add(chosen.prompt);
    results.push(chosen);
  }

  return results;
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
