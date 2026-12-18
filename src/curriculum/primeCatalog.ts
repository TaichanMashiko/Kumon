import type { MicroStepSpec } from './mathEngine';
import type { PrimeProblemSlot, PrimeUnitDef } from './primeTypes';
import {
  PRIME_MATH1_UNITS,
  PRIME_MATHA_UNITS,
  PRIME_UNITS_BY_ID,
} from './primeEngine';
import { computeSupplementSplit } from './primeSucceedBridge';

function formatSliceRangeLabel(slots: PrimeProblemSlot[], fallback: string): string {
  if (slots.length === 0) return fallback;
  const firstNum = parseInt(slots[0].code, 10);
  const lastNum = parseInt(slots[slots.length - 1].code, 10);
  if (Number.isNaN(firstNum) || Number.isNaN(lastNum)) return fallback;
  return firstNum === lastNum ? `A問題 No.${firstNum}` : `A問題 No.${firstNum}〜${lastNum}`;
}

function buildCompositionLabel(origCount: number, succeedCount: number, aiCount: number): string {
  const parts = [`原題${origCount}`];
  if (succeedCount > 0) parts.push(`サクシード${succeedCount}`);
  if (aiCount > 0) parts.push(`AI${aiCount}`);
  return parts.join('＋');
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
  const needCount = totalCount - origCount;
  const { succeedCount, aiCount } = computeSupplementSplit(unit.unitId, needCount);
  const rangeLabel = partSuffix
    ? formatSliceRangeLabel(slice, unit.rangeLabel)
    : unit.rangeLabel;
  const partTag = partSuffix ? `・${partSuffix}` : '';
  const compLabel = buildCompositionLabel(origCount, succeedCount, aiCount);

  const supplementDesc =
    succeedCount > 0 && aiCount > 0
      ? `同範囲の**サクシード ${succeedCount}問** と **AI類題 ${aiCount}問** を補充した全 **${totalCount}問**`
      : succeedCount > 0
        ? `同範囲の**サクシード ${succeedCount}問** を補充した全 **${totalCount}問**`
        : `**AI類題 ${aiCount}問** を補充した全 **${totalCount}問**`;

  return {
    id,
    stage: unit.stage,
    category: unit.category,
    title: `【PRIME】${unit.sectionTitle}（${rangeLabel}${partTag}｜${compLabel}）`,
    questionCount: totalCount,
    explanation:
      `学校問題集『改訂版 PRIME ${unit.subject}』の **${rangeLabel}**（原題 **${origCount}問**）をそのまま収録し、${supplementDesc} のドリルです。` +
      `90%未満でやり直したときは、**PRIME原題 ${origCount}問 はそのまま必ず出題**され、補充の類題部分だけが新しい問題に入れ替わります。\n\n` +
      unit.explanation,
    template: 'prime_workbook',
    remediationIds: [...extraRemediation, ...unit.remediationIds],
    params: {
      unitId: unit.unitId,
      sliceStart,
      sliceEnd,
      primeOriginalCount: origCount,
      succeedSupplementCount: succeedCount,
      aiSupplementCount: aiCount,
    },
  };
}

function unitsToMicroSteps(units: PrimeUnitDef[]): MicroStepSpec[] {
  const specs: MicroStepSpec[] = [];
  for (const unit of units) {
    const n = unit.slots.length;
    if (n >= 20) {
      const mid = Math.ceil(n / 2);
      specs.push(
        makeUnifiedSpec(unit, `${unit.unitId}-A1`, 0, mid, '前半'),
        makeUnifiedSpec(unit, `${unit.unitId}-A2`, mid, n, '後半', [`${unit.unitId}-A1`])
      );
    } else {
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

/**
 * 指定した unitId 配列に対応する PRIME ステップ群をそのまま返す（各分野の直後に差し込む用）
 */
export function buildPrimeStepsByUnitIds(
  unitIds: string[],
  categoryOverride?: string
): MicroStepSpec[] {
  const units: PrimeUnitDef[] = [];
  for (const id of unitIds) {
    const found = PRIME_UNITS_BY_ID.get(id);
    if (found) {
      units.push(categoryOverride ? { ...found, category: categoryOverride } : found);
    }
  }
  return unitsToMicroSteps(units);
}
