import type { MicroStepSpec } from './mathEngine';
import type { PrimeUnitDef } from './primeTypes';
import { PRIME_MATH1_UNITS, PRIME_MATHA_UNITS } from './primeEngine';

function unitsToMicroSteps(units: PrimeUnitDef[]): MicroStepSpec[] {
  const specs: MicroStepSpec[] = [];
  for (const unit of units) {
    specs.push(
      {
        id: `${unit.unitId}-A`,
        stage: unit.stage,
        category: unit.category,
        title: `【PRIME収録】${unit.sectionTitle}（${unit.rangeLabel}）`,
        questionCount: unit.slots.length,
        explanation:
          `学校問題集『改訂版 PRIME ${unit.subject}』の **${unit.rangeLabel}** を全問収録しています（再挑戦時は自動で数値・条件を変えた同型類題が出題されます）。\n\n` +
          unit.explanation,
        template: 'prime_workbook',
        remediationIds: unit.remediationIds,
        params: {
          unitId: unit.unitId,
          isSimilarStep: false,
        },
      },
      {
        id: `${unit.unitId}-SIM`,
        stage: unit.stage,
        category: unit.category,
        title: `【PRIME類題】${unit.sectionTitle}（${unit.rangeLabel}・類題演習）`,
        questionCount: unit.slots.length,
        explanation:
          `学校問題集『改訂版 PRIME ${unit.subject}』の **${unit.rangeLabel}** の各問題に 1対1 で対応する**同型類題**です。解法パターンを定着させましょう。\n\n` +
          unit.explanation,
        template: 'prime_workbook',
        remediationIds: [`${unit.unitId}-A`, ...unit.remediationIds],
        params: {
          unitId: unit.unitId,
          isSimilarStep: true,
        },
      }
    );
  }
  return specs;
}

export function buildPrimeMath1Steps(): MicroStepSpec[] {
  return unitsToMicroSteps(PRIME_MATH1_UNITS);
}

export function buildPrimeMathASteps(): MicroStepSpec[] {
  return unitsToMicroSteps(PRIME_MATHA_UNITS);
}
