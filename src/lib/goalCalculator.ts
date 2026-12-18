import { ALL_MICRO_STEPS, getStepSummary, resolveStepId } from './contentLoader';
import type { StudentProgress, StudyGoal } from '../types/curriculum';

export interface GoalPaceSummary {
  goal: StudyGoal;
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
 * 生徒の現在位置・今日クリアした実績・目標ステップ＆目標日から、
 * 「今日は STEP ○○ まで進めると目標達成！」をブレずに算出する
 */
export function computeGoalPace(
  progress: StudentProgress,
  goalOverride?: StudyGoal
): GoalPaceSummary | null {
  const goal = goalOverride ?? progress.studyGoal;
  if (!goal || !goal.targetStepId || !goal.targetDate) return null;

  const resolvedTargetId = resolveStepId(goal.targetStepId);
  const resolvedCurrentId = resolveStepId(progress.currentStepId);

  const targetSummary = getStepSummary(resolvedTargetId);
  const currentSummary = getStepSummary(resolvedCurrentId);

  const targetIndex = targetSummary.index;
  const currentIndex = currentSummary.index;

  const completedSet = new Set(progress.completedStepIds.map((id) => resolveStepId(id)));

  // 目標達成判定：現在位置が目標を超えている、または目標ステップ自体をクリア済みかつ現在位置が目標以上
  let remainingSteps = 0;
  if (currentIndex > targetIndex) {
    remainingSteps = 0;
  } else if (currentIndex === targetIndex) {
    remainingSteps = completedSet.has(resolvedTargetId) ? 0 : 1;
  } else {
    // currentIndex .. targetIndex までの未クリアステップ数をカウント
    for (let i = currentIndex; i <= targetIndex; i++) {
      if (!completedSet.has(ALL_MICRO_STEPS[i].id)) {
        remainingSteps += 1;
      }
    }
  }

  const isGoalAchieved = remainingSteps === 0;

  // 日数計算（今日を含めた残り日数）
  const todayStr = getTodayDateStr();
  const todayMs = parseLocalDateMiddayMs(todayStr);
  const targetMs = parseLocalDateMiddayMs(goal.targetDate);
  const diffDays = Math.round((targetMs - todayMs) / (24 * 60 * 60 * 1000));
  const isOverdue = diffDays < 0 && !isGoalAchieved;
  const overdueDays = isOverdue ? Math.abs(diffDays) : 0;
  const daysRemaining = diffDays >= 0 ? diffDays + 1 : 1;

  // 今日すでに合格（クリア）したステップ数（重複ステップは1回カウント）
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStartMs = todayStart.getTime();
  const todayClearedStepIds = new Set<string>();
  for (const app of progress.approvals) {
    if (!app.passed) continue;
    const ms = Date.parse(app.approvedAt);
    if (!Number.isNaN(ms) && ms >= todayStartMs) {
      const sid = resolveStepId(app.stepId);
      const sIdx = ALL_MICRO_STEPS.findIndex((s) => s.id === sid);
      if (sIdx >= 0 && sIdx <= targetIndex) {
        todayClearedStepIds.add(sid);
      }
    }
  }
  const todayClearedCount = todayClearedStepIds.size;

  // 今日の開始時点での残りステップ数から1日ノルマを算出（今日クリアしても今日のゴールが逃げない！）
  const remainingAtStartOfToday = remainingSteps + todayClearedCount;
  const dailyQuota = isGoalAchieved
    ? 0
    : Math.max(1, Math.ceil(remainingAtStartOfToday / daysRemaining));

  const todayRemainingSteps = isGoalAchieved
    ? 0
    : Math.max(0, Math.min(remainingSteps, dailyQuota - todayClearedCount));
  const isTodayGoalMet = isGoalAchieved || todayRemainingSteps === 0;

  // 「今日はこのステップまで終わらせよう！」の具体的な着地ステップを算出
  let todayTargetIndex = targetIndex;
  if (!isGoalAchieved) {
    if (isTodayGoalMet) {
      // 今日のノルマ完了時は、直近クリアした到達ラインを表示
      todayTargetIndex = Math.min(targetIndex, Math.max(0, currentIndex - 1));
    } else {
      // currentIndex から未クリアステップを todayRemainingSteps 個数えた地点が今日の着地ステップ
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

  // 目標ステップまでの全体達成率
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
