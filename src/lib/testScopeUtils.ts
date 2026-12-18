import { ALL_MICRO_STEPS, getStepSummary, resolveStepId } from './contentLoader';
import type { StepRange, StudentProgress, TestScope } from '../types/curriculum';

export interface StepRangeSummary {
  range: StepRange;
  label: string;
  startIndex: number; // 0-based
  endIndex: number; // 0-based
  startStepNumber: number; // 1-based
  endStepNumber: number; // 1-based
  startStepId: string;
  endStepId: string;
  startStage: string;
  endStage: string;
  startTitle: string;
  endTitle: string;
  stepCount: number;
}

/**
 * 複数のステップ区間（例：数学Ⅰ STEP 501〜520 ＋ 数学A STEP 610〜625）を
 * 重複排除・昇順ソートされた 0-based インデックス配列へ展開する
 */
export function expandStepRangesToIndices(ranges?: StepRange[]): number[] {
  if (!ranges || ranges.length === 0) return [];
  const indexSet = new Set<number>();
  for (const r of ranges) {
    if (!r?.startStepId || !r?.endStepId) continue;
    const sIdx = getStepSummary(resolveStepId(r.startStepId)).index;
    const eIdx = getStepSummary(resolveStepId(r.endStepId)).index;
    if (sIdx < 0 || eIdx < 0) continue;
    const lo = Math.min(sIdx, eIdx);
    const hi = Math.max(sIdx, eIdx);
    for (let i = lo; i <= hi && i < ALL_MICRO_STEPS.length; i++) {
      indexSet.add(i);
    }
  }
  return Array.from(indexSet).sort((a, b) => a - b);
}

export function expandStepRangesToStepIds(ranges?: StepRange[]): string[] {
  return expandStepRangesToIndices(ranges)
    .map((idx) => ALL_MICRO_STEPS[idx]?.id)
    .filter((id): id is string => Boolean(id));
}

export function getTestScopeStepIdSet(testScope?: TestScope): Set<string> {
  if (!testScope || !testScope.ranges?.length) return new Set();
  return new Set(expandStepRangesToStepIds(testScope.ranges));
}

export function isStepInTestScope(stepId: string, testScope?: TestScope): boolean {
  if (!stepId || !testScope?.ranges?.length) return false;
  const resolved = resolveStepId(stepId);
  return getTestScopeStepIdSet(testScope).has(resolved);
}

export function summarizeStepRange(range: StepRange): StepRangeSummary {
  const sSum = getStepSummary(resolveStepId(range.startStepId));
  const eSum = getStepSummary(resolveStepId(range.endStepId));
  const loSum = sSum.index <= eSum.index ? sSum : eSum;
  const hiSum = sSum.index <= eSum.index ? eSum : sSum;
  const autoLabel =
    range.label?.trim() ||
    (loSum.stage === hiSum.stage ? loSum.stage : `${loSum.stage}〜${hiSum.stage}`);
  return {
    range,
    label: autoLabel,
    startIndex: loSum.index,
    endIndex: hiSum.index,
    startStepNumber: loSum.index + 1,
    endStepNumber: hiSum.index + 1,
    startStepId: loSum.id,
    endStepId: hiSum.id,
    startStage: loSum.stage,
    endStage: hiSum.stage,
    startTitle: loSum.title,
    endTitle: hiSum.title,
    stepCount: hiSum.index - loSum.index + 1,
  };
}

export interface TestScopeProgressInfo {
  total: number;
  completed: number;
  remaining: number;
  percent: number;
  stepIds: string[];
  nextUncompletedStepId: string | null;
}

export function getTestScopeProgress(
  progress: StudentProgress,
  afterStepId?: string
): TestScopeProgressInfo | null {
  if (!progress.testScope?.ranges?.length) return null;
  const stepIds = expandStepRangesToStepIds(progress.testScope.ranges);
  if (stepIds.length === 0) return null;

  const completedSet = new Set(progress.completedStepIds.map((id) => resolveStepId(id)));
  let completed = 0;
  for (const sid of stepIds) {
    if (completedSet.has(sid)) completed += 1;
  }

  let nextUncompletedStepId: string | null = null;
  if (afterStepId) {
    const resolvedAfter = resolveStepId(afterStepId);
    const pos = stepIds.indexOf(resolvedAfter);
    if (pos >= 0) {
      for (let i = pos + 1; i < stepIds.length; i++) {
        if (!completedSet.has(stepIds[i])) {
          nextUncompletedStepId = stepIds[i];
          break;
        }
      }
    }
  }
  if (!nextUncompletedStepId) {
    nextUncompletedStepId = stepIds.find((sid) => !completedSet.has(sid)) ?? null;
  }

  const remaining = Math.max(0, stepIds.length - completed);
  const percent = Math.round((completed / stepIds.length) * 100);
  return {
    total: stepIds.length,
    completed,
    remaining,
    percent,
    stepIds,
    nextUncompletedStepId,
  };
}
