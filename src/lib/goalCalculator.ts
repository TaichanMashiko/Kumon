import { ALL_MICRO_STEPS, getStepSummary, resolveStepId } from './contentLoader';
import { expandStepRangesToIndices, summarizeStepRange } from './testScopeUtils';
import type { StudentProgress, StudyGoal } from '../types/curriculum';

export interface GoalRangeBreakdown {
  label: string;
  startStepNumber: number;
  endStepNumber: number;
  startStepId: string;
  endStepId: string;
  total: number;
  completed: number;
  remaining: number;
}

export interface GoalPaceSummary {
  goal: StudyGoal;
  isMultiRange: boolean;
  rangeBreakdown: GoalRangeBreakdown[];
  targetIndex: number; // 0-based
  targetStepNumber: number; // 1-based
  targetStage: string;
  targetTitle: string;
  currentIndex: number; // 0-based
  currentStepNumber: number; // 1-based
  /** 目標ステップまであと何ステップ残っているか（0 = 目標達成！） */
  remainingSteps: number;
  /** 目標達成済みか */
  isGoalAchieved: boolean;
  /** 目標期限日（YYYY-MM-DD）まで今日を含めてあと何日か（最低1） */
  daysRemaining: number;
  /** 期限超過しているか */
  isOverdue: boolean;
  overdueDays: number;
  /** 目標日までの1日あたり必要ステップ数 */
  dailyQuota: number;
  /** 今日すでに目標に向けてクリアしたステップ数 */
  todayClearedCount: number;
  /** 今日の目標達成まであと何ステップ必要か（0 = 今日のノルマ達成！） */
  todayRemainingSteps: number;
  /** 今日のノルマを達成したか */
  isTodayGoalMet: boolean;
  /** 「今日はこのステップまで終わらせよう！」のステップ情報 */
  todayTargetStepNumber: number;
  todayTargetStepId: string;
  todayTargetStage: string;
  todayTargetTitle: string;
  /** 目標全体に対する進捗率（0..100%） */
  goalProgressPercent: number;
}

export function getTodayDateStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function addDaysToDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function getEndOfMonthDateStr(): string {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(
    end.getDate()
  ).padStart(2, '0')}`;
}

function parseLocalDateMiddayMs(yyyyMmDd: string): number {
  const parts = yyyyMmDd.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return Date.now();
  }
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0).getTime();
}

export function formatGoalDateJa(yyyyMmDd: string): string {
  const parts = yyyyMmDd.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return yyyyMmDd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const w = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
  return `${parts[1]}/${parts[2]}(${w})`;
}

/**
 * 生徒の現在位置・今日クリアした実績・目標ステップ（単一目標 or 複数単元レンジ）＆目標日から、
 * 「今日は残り ○ STEP（STEP ○○ まで）」をブレずに算出する
 */
export function computeGoalPace(
  progress: StudentProgress,
  goalOverride?: StudyGoal
): GoalPaceSummary | null {
  const goal = goalOverride ?? progress.studyGoal;
  if (!goal || !goal.targetDate) return null;

  const hasMultiRanges = Boolean(goal.ranges && goal.ranges.length > 0);
  if (!hasMultiRanges && !goal.targetStepId) return null;

  const resolvedCurrentId = resolveStepId(progress.currentStepId);
  const currentSummary = getStepSummary(resolvedCurrentId);
  const currentIndex = currentSummary.index;

  const completedSet = new Set(progress.completedStepIds.map((id) => resolveStepId(id)));

  // 今日すでに合格（クリア）したステップID集合
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStartMs = todayStart.getTime();
  const allTodayClearedIds = new Set<string>();
  for (const app of progress.approvals) {
    if (!app.passed) continue;
    const ms = Date.parse(app.approvedAt);
    if (!Number.isNaN(ms) && ms >= todayStartMs) {
      allTodayClearedIds.add(resolveStepId(app.stepId));
    }
  }

  // 日数計算（今日を含めた残り日数）
  const todayStr = getTodayDateStr();
  const todayMs = parseLocalDateMiddayMs(todayStr);
  const targetMs = parseLocalDateMiddayMs(goal.targetDate);
  const diffDays = Math.round((targetMs - todayMs) / (24 * 60 * 60 * 1000));

  // =========================================================================
  // モードA: 複数単元・複数範囲モード（例：数学Ⅰ STEP 501〜520 ＋ 数学A STEP 610〜625）
  // =========================================================================
  if (hasMultiRanges && goal.ranges) {
    const targetIndices = expandStepRangesToIndices(goal.ranges);
    if (targetIndices.length === 0) return null;

    const targetIdSet = new Set(targetIndices.map((idx) => ALL_MICRO_STEPS[idx].id));
    const remainingIndices = targetIndices.filter(
      (idx) => !completedSet.has(ALL_MICRO_STEPS[idx].id)
    );
    const remainingSteps = remainingIndices.length;
    const isGoalAchieved = remainingSteps === 0;

    const isOverdue = diffDays < 0 && !isGoalAchieved;
    const overdueDays = isOverdue ? Math.abs(diffDays) : 0;
    const daysRemaining = diffDays >= 0 ? diffDays + 1 : 1;

    let todayClearedCount = 0;
    for (const sid of allTodayClearedIds) {
      if (targetIdSet.has(sid)) todayClearedCount += 1;
    }

    const remainingAtStartOfToday = remainingSteps + todayClearedCount;
    const dailyQuota = isGoalAchieved
      ? 0
      : Math.max(1, Math.ceil(remainingAtStartOfToday / daysRemaining));

    const todayRemainingSteps = isGoalAchieved
      ? 0
      : Math.max(0, Math.min(remainingSteps, dailyQuota - todayClearedCount));
    const isTodayGoalMet = isGoalAchieved || todayRemainingSteps === 0;

    const lastIdx = targetIndices[targetIndices.length - 1];
    const lastStep = ALL_MICRO_STEPS[lastIdx];

    // 今日の着地ステップ：現在位置以降の未クリア目標ステップから順に数え、足りなければ先頭から折り返す
    let todayTargetIndex = lastIdx;
    if (!isGoalAchieved) {
      if (isTodayGoalMet) {
        todayTargetIndex = remainingIndices[0] ?? lastIdx;
      } else {
        const orderedRemaining = [
          ...remainingIndices.filter((idx) => idx >= currentIndex),
          ...remainingIndices.filter((idx) => idx < currentIndex),
        ];
        todayTargetIndex =
          orderedRemaining[Math.min(todayRemainingSteps - 1, orderedRemaining.length - 1)] ??
          lastIdx;
      }
    }
    const todayTargetStep = ALL_MICRO_STEPS[todayTargetIndex] ?? lastStep;

    const completedCount = targetIndices.length - remainingSteps;
    const goalProgressPercent = isGoalAchieved
      ? 100
      : Math.min(99, Math.round((completedCount / Math.max(1, targetIndices.length)) * 100));

    const rangeBreakdown: GoalRangeBreakdown[] = goal.ranges.map((r) => {
      const sum = summarizeStepRange(r);
      let comp = 0;
      for (let i = sum.startIndex; i <= sum.endIndex; i++) {
        if (completedSet.has(ALL_MICRO_STEPS[i].id)) comp += 1;
      }
      return {
        label: sum.label,
        startStepNumber: sum.startStepNumber,
        endStepNumber: sum.endStepNumber,
        startStepId: sum.startStepId,
        endStepId: sum.endStepId,
        total: sum.stepCount,
        completed: comp,
        remaining: Math.max(0, sum.stepCount - comp),
      };
    });

    const multiStageLabel =
      rangeBreakdown.length === 1
        ? rangeBreakdown[0].label
        : rangeBreakdown.map((b) => b.label).join(' ＋ ');

    return {
      goal,
      isMultiRange: true,
      rangeBreakdown,
      targetIndex: lastIdx,
      targetStepNumber: lastIdx + 1,
      targetStage: multiStageLabel,
      targetTitle:
        goal.label?.trim() ||
        `${rangeBreakdown.length}範囲（全${targetIndices.length}STEP）`,
      currentIndex,
      currentStepNumber: currentIndex + 1,
      remainingSteps,
      isGoalAchieved,
      daysRemaining,
      isOverdue,
      overdueDays,
      dailyQuota,
      todayClearedCount,
      todayRemainingSteps,
      isTodayGoalMet,
      todayTargetStepNumber: todayTargetIndex + 1,
      todayTargetStepId: todayTargetStep.id,
      todayTargetStage: todayTargetStep.stage,
      todayTargetTitle: todayTargetStep.title,
      goalProgressPercent,
    };
  }

  // =========================================================================
  // モードB: 従来の単一目標ステップモード（現在位置 〜 targetStepId）
  // =========================================================================
  const resolvedTargetId = resolveStepId(goal.targetStepId);
  const targetSummary = getStepSummary(resolvedTargetId);
  const targetIndex = targetSummary.index;

  let remainingSteps = 0;
  if (currentIndex > targetIndex) {
    remainingSteps = 0;
  } else if (currentIndex === targetIndex) {
    remainingSteps = completedSet.has(resolvedTargetId) ? 0 : 1;
  } else {
    for (let i = currentIndex; i <= targetIndex; i++) {
      if (!completedSet.has(ALL_MICRO_STEPS[i].id)) {
        remainingSteps += 1;
      }
    }
  }

  const isGoalAchieved = remainingSteps === 0;
  const isOverdue = diffDays < 0 && !isGoalAchieved;
  const overdueDays = isOverdue ? Math.abs(diffDays) : 0;
  const daysRemaining = diffDays >= 0 ? diffDays + 1 : 1;

  let todayClearedCount = 0;
  for (const sid of allTodayClearedIds) {
    const sIdx = ALL_MICRO_STEPS.findIndex((s) => s.id === sid);
    if (sIdx >= 0 && sIdx <= targetIndex) {
      todayClearedCount += 1;
    }
  }

  const remainingAtStartOfToday = remainingSteps + todayClearedCount;
  const dailyQuota = isGoalAchieved
    ? 0
    : Math.max(1, Math.ceil(remainingAtStartOfToday / daysRemaining));

  const todayRemainingSteps = isGoalAchieved
    ? 0
    : Math.max(0, Math.min(remainingSteps, dailyQuota - todayClearedCount));
  const isTodayGoalMet = isGoalAchieved || todayRemainingSteps === 0;

  let todayTargetIndex = targetIndex;
  if (!isGoalAchieved) {
    if (isTodayGoalMet) {
      todayTargetIndex = Math.min(targetIndex, Math.max(0, currentIndex - 1));
    } else {
      let needed = todayRemainingSteps;
      let cursor = currentIndex;
      while (cursor <= targetIndex) {
        if (!completedSet.has(ALL_MICRO_STEPS[cursor].id)) {
          needed -= 1;
          if (needed <= 0) {
            todayTargetIndex = cursor;
            break;
          }
        }
        cursor += 1;
      }
    }
  }

  const todayTargetStep = ALL_MICRO_STEPS[todayTargetIndex] ?? ALL_MICRO_STEPS[targetIndex];

  const goalTotalSpan = Math.max(1, targetIndex + 1);
  let completedUpToTarget = 0;
  for (let i = 0; i <= targetIndex; i++) {
    if (completedSet.has(ALL_MICRO_STEPS[i].id) || i < currentIndex) {
      completedUpToTarget += 1;
    }
  }
  const goalProgressPercent = isGoalAchieved
    ? 100
    : Math.min(99, Math.round((completedUpToTarget / goalTotalSpan) * 100));

  return {
    goal,
    isMultiRange: false,
    rangeBreakdown: [],
    targetIndex,
    targetStepNumber: targetIndex + 1,
    targetStage: targetSummary.stage,
    targetTitle: targetSummary.title,
    currentIndex,
    currentStepNumber: currentIndex + 1,
    remainingSteps,
    isGoalAchieved,
    daysRemaining,
    isOverdue,
    overdueDays,
    dailyQuota,
    todayClearedCount,
    todayRemainingSteps,
    isTodayGoalMet,
    todayTargetStepNumber: todayTargetIndex + 1,
    todayTargetStepId: todayTargetStep.id,
    todayTargetStage: todayTargetStep.stage,
    todayTargetTitle: todayTargetStep.title,
    goalProgressPercent,
  };
}
