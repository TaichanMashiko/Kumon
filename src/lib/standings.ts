import { ALL_MICRO_STEPS, getStepSummary, resolveStepId } from './contentLoader';
import type { StudentProgress, UserAccount } from '../types/curriculum';

export interface RecentClearInfo {
  stepNumber: number;
  stepTitle: string;
  clearedAt: string;
}

export interface FriendNiceReaction {
  id: string;
  targetStudentId: string;
  fromStudentId: string;
  fromDisplayName: string;
  stepNumber: number;
  clearedAt: string;
  createdAt: string;
}

export interface AnonymousStandingEntry {
  studentId: string;
  /** フレンド欄検索・表示用の氏名（メールアドレスや出席番号は含まない） */
  displayName?: string;
  classGroup: string;
  completedCount: number;
  currentStepNumber: number;
  weeklyClearedCount: number;
  weeklySolvedCount: number;
  totalSolvedProblems: number;
  /** 直近でステップを合格クリアした記録（フレンド欄の過去1時間吹き出し用） */
  recentClear?: RecentClearInfo;
  updatedAt: string;
}

export interface StudentStandingsSummary {
  classGroup: string;
  myCompletedCount: number;
  classRank: number;
  classTotal: number;
  classTopPercent: number;
  classAvgSteps: number;
  classMaxSteps: number;
  classWeeklySolved: number;
  stepsToNextClassRank: number | null;
  schoolRank: number;
  schoolTotal: number;
  schoolTopPercent: number;
  schoolAvgSteps: number;
  schoolMaxSteps: number;
  schoolWeeklySolved: number;
}

export function getClassGroupForStanding(user: UserAccount): string {
  if (user.grade && typeof user.classNumber === 'number') {
    return `${user.grade} ${user.classNumber}組`;
  }
  if (user.grade) return user.grade.slice(0, 60);
  const match = (user.classLabel || '').match(/^([^\s]+(?:\s+\d+組)?)/);
  if (match && match[1] && !match[1].includes('番')) {
    return match[1].slice(0, 60);
  }
  return (user.classLabel || '未設定').slice(0, 60);
}

function getStartOfThisWeekMs(): number {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

/**
 * 生徒の個人名・メールアドレス・出席番号を一切含まない完全匿名スタッツを生成
 */
export function buildAnonymousStandingEntry(
  user: UserAccount,
  progress: StudentProgress
): AnonymousStandingEntry {
  const weekStartMs = getStartOfThisWeekMs();
  let weeklySolvedCount = 0;
  const weeklyPassed = new Set<string>();
  for (const app of progress.approvals || []) {
    const ts = Date.parse(app.approvedAt);
    if (!Number.isNaN(ts) && ts >= weekStartMs) {
      weeklySolvedCount += app.totalCount ?? getStepSummary(app.stepId).questionCount;
      if (app.passed) {
        weeklyPassed.add(resolveStepId(app.stepId));
      }
    }
  }

  const curIdx = Math.max(
    0,
    ALL_MICRO_STEPS.findIndex((s) => s.id === resolveStepId(progress.currentStepId))
  );

  const cleanName = (user.name || '').trim().slice(0, 100);

  // 直近の合格クリア記録（フレンド欄の1時間吹き出し用）
  let recentClear: RecentClearInfo | undefined;
  let latestPassMs = -1;
  for (const app of progress.approvals || []) {
    if (!app.passed || !app.approvedAt) continue;
    const ts = Date.parse(app.approvedAt);
    if (!Number.isNaN(ts) && ts > latestPassMs) {
      latestPassMs = ts;
      const sum = getStepSummary(app.stepId);
      recentClear = {
        stepNumber: Math.min(1000, Math.max(1, sum.index + 1)),
        stepTitle: (sum.title || `STEP ${sum.index + 1}`).slice(0, 120),
        clearedAt: app.approvedAt,
      };
    }
  }

  return {
    studentId: user.id,
    ...(cleanName ? { displayName: cleanName } : {}),
    classGroup: getClassGroupForStanding(user),
    completedCount: Math.min(1000, Math.max(0, progress.completedStepIds?.length ?? 0)),
    currentStepNumber: Math.min(1000, Math.max(1, curIdx + 1)),
    weeklyClearedCount: Math.min(1000, weeklyPassed.size),
    weeklySolvedCount: Math.min(100000, Math.max(0, Math.round(weeklySolvedCount))),
    totalSolvedProblems: Math.min(
      10000000,
      Math.max(0, Math.round(progress.totalSolvedProblems ?? 0))
    ),
    ...(recentClear ? { recentClear } : {}),
    updatedAt: new Date().toISOString(),
  };
}

export function buildFriendNiceId(
  targetStudentId: string,
  fromStudentId: string,
  clearedAt: string
): string {
  const safeTs = (clearedAt || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'now';
  return `${targetStudentId.slice(0, 48)}_${fromStudentId.slice(0, 48)}_${safeTs}`;
}

function scoreEntry(e: AnonymousStandingEntry): number {
  // 完了ステップ数を最優先し、同数の場合は総解答数で安定順位付け
  return e.completedCount * 1000000 + e.totalSolvedProblems;
}

export function computeStudentStandings(
  myEntry: AnonymousStandingEntry,
  allEntries: AnonymousStandingEntry[]
): StudentStandingsSummary {
  // 自分の最新エントリーを必ず含めて重複排除
  const byId = new Map<string, AnonymousStandingEntry>();
  for (const e of allEntries) {
    if (e?.studentId) byId.set(e.studentId, e);
  }
  byId.set(myEntry.studentId, myEntry);

  const schoolList = Array.from(byId.values()).sort((a, b) => scoreEntry(b) - scoreEntry(a));
  const classList = schoolList.filter((e) => e.classGroup === myEntry.classGroup);

  const myScore = scoreEntry(myEntry);
  // 同率順位（自分より厳密に上位の人数 + 1）
  const classRank = classList.filter((e) => scoreEntry(e) > myScore).length + 1;
  const schoolRank = schoolList.filter((e) => scoreEntry(e) > myScore).length + 1;

  const classTotal = Math.max(1, classList.length);
  const schoolTotal = Math.max(1, schoolList.length);

  const classTopPercent = Math.max(1, Math.min(100, Math.round((classRank / classTotal) * 100)));
  const schoolTopPercent = Math.max(
    1,
    Math.min(100, Math.round((schoolRank / schoolTotal) * 100))
  );

  const classAvgSteps =
    Math.round(
      (classList.reduce((acc, e) => acc + e.completedCount, 0) / classTotal) * 10
    ) / 10;
  const schoolAvgSteps =
    Math.round(
      (schoolList.reduce((acc, e) => acc + e.completedCount, 0) / schoolTotal) * 10
    ) / 10;

  const classMaxSteps = classList.reduce((m, e) => Math.max(m, e.completedCount), 0);
  const schoolMaxSteps = schoolList.reduce((m, e) => Math.max(m, e.completedCount), 0);

  const classWeeklySolved = classList.reduce((acc, e) => acc + e.weeklySolvedCount, 0);
  const schoolWeeklySolved = schoolList.reduce((acc, e) => acc + e.weeklySolvedCount, 0);

  // クラス内で自分のすぐ上にいる人との差（STEP数）
  const strictlyHigherInClass = classList.filter((e) => e.completedCount > myEntry.completedCount);
  let stepsToNextClassRank: number | null = null;
  if (strictlyHigherInClass.length > 0) {
    const nearestHigher = strictlyHigherInClass[strictlyHigherInClass.length - 1];
    stepsToNextClassRank = Math.max(1, nearestHigher.completedCount - myEntry.completedCount);
  }

  return {
    classGroup: myEntry.classGroup,
    myCompletedCount: myEntry.completedCount,
    classRank,
    classTotal,
    classTopPercent,
    classAvgSteps,
    classMaxSteps,
    classWeeklySolved,
    stepsToNextClassRank,
    schoolRank,
    schoolTotal,
    schoolTopPercent,
    schoolAvgSteps,
    schoolMaxSteps,
    schoolWeeklySolved,
  };
}
