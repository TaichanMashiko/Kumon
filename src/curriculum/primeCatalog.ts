import type { MicroStepSpec } from './mathEngine';
import type { PrimeProblemSlot, PrimeUnitDef } from './primeTypes';
import { PRIME_MATH1_UNITS, PRIME_MATHA_UNITS } from './primeEngine';

function formatSliceRangeLabel(slots: PrimeProblemSlot[], fallback: string): string {
  if (slots.length === 0) return fallback;
  const firstNum = parseInt(slots[0].code, 10);
  const lastNum = parseInt(slots[slots.length - 1].code, 10);
  if (Number.isNaN(firstNum) || Number.isNaN(lastNum)) return fallback;
  return firstNum === lastNum ? `A問題 No.${firstNum}` : `A問題 No.${firstNum}〜${lastNum}`;
}

function makeUnifiedSpec(
  unit: PrimeUnitDef,
  id: string,
  sliceStart: number,
  sliceEnd: number,
  partSuffix: string,
  extraRemediation: string[] = []
): MicroStepSpec {
  const slice = unit.slots.slice(sliceStart, sliceEnd);
  const origCount = slice.length;
  const totalCount = origCount < 10 ? 10 : 20;
  const aiCount = totalCount - origCount;
  const rangeLabel = partSuffix
    ? formatSliceRangeLabel(slice, unit.rangeLabel)
    : unit.rangeLabel;
  const partTag = partSuffix ? `・${partSuffix}` : '';

  return {
    id,
    stage: unit.stage,
    category: unit.category,
    title: `【PRIME】${unit.sectionTitle}（${rangeLabel}${partTag}｜原題${origCount}問＋AI類題${aiCount}問）`,
    questionCount: totalCount,
    explanation:
      `学校問題集『改訂版 PRIME ${unit.subject}』の **${rangeLabel}**（原題 **${origCount}問**）をそのまま収録し、全 **${totalCount}問** に足りない **${aiCount}問** を AI が類題生成して補充したドリルです。` +
      `90%未満でやり直したときは、**PRIME原題 ${origCount}問 はそのまま必ず出題**され、残りの **${aiCount}問 だけが AI の新しい類題に入れ替わります**。\n\n` +
      unit.explanation,
    template: 'prime_workbook',
    remediationIds: [...extraRemediation, ...unit.remediationIds],
    params: {
      unitId: unit.unitId,
      sliceStart,
      sliceEnd,
      primeOriginalCount: origCount,
      aiSupplementCount: aiCount,
    },
  };
}

function unitsToMicroSteps(units: PrimeUnitDef[]): MicroStepSpec[] {
  const specs: MicroStepSpec[] = [];
  for (const unit of units) {
    const n = unit.slots.length;
    if (n >= 20) {
      // 20問以上の単元は前半・後半の2ステップに分割し、各ステップとも「PRIME原題＋AI類題＝全20問」にする
      const mid = Math.ceil(n / 2);
      specs.push(
        makeUnifiedSpec(unit, `${unit.unitId}-A1`, 0, mid, '前半'),
        makeUnifiedSpec(unit, `${unit.unitId}-A2`, mid, n, '後半', [`${unit.unitId}-A1`])
      );
    } else {
      // 10問未満なら全10問、10〜19問なら全20問になるようAI類題を補充した1ステップに統合
      specs.push(makeUnifiedSpec(unit, `${unit.unitId}-A`, 0, n, ''));
    }
  }
  return specs;
}

export function buildPrimeMath1Steps(): MicroStepSpec[] {
  return unitsToMicroSteps(PRIME_MATH1_UNITS);
}

export function buildPrimeMathASteps(): MicroStepSpec[] {
  return unitsToMicroSteps(PRIME_MATHA_UNITS);
}
