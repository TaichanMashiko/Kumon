import type {
  FeedbackExportLog,
  FeedbackStepLog,
  RemediationOutcomeRecord,
  StepRange,
  StudentProgress,
  StudyGoal,
  TestScope,
} from '../types/curriculum';
import { getNextStepId, getStepSummary, resolveStepId } from './contentLoader';

const STORE_KEY = 'mathstep_progress_store_v2';
export const DEFAULT_PASS_THRESHOLD = 90;

export type ProgressMap = Record<string, StudentProgress>;

function createInitialProgress(): ProgressMap {
  return {
    'stu-001': {
      studentId: 'stu-001',
      selfStudyEnabled: true, // 冬休み自習モード開放済み（すぐ体験可能）
      passThresholdPercent: DEFAULT_PASS_THRESHOLD,
      completedStepIds: ['E-CALC-001', 'E-CALC-002', 'J1-EQ-001', 'M3-INT-010', 'M3-INT-011', 'M3-INT-011b'],
      currentStepId: 'M3-INT-012',
      streakCount: 3,
      totalSolvedProblems: 28,
      activeVariantByStep: {},
      reviewQueueStepIds: [],
      clarityRatings: {
        'M3-INT-010': {
          stepId: 'M3-INT-010',
          score: 5,
          updatedAt: '2026-11-21T10:15:00+09:00',
        },
        'M3-INT-011': {
          stepId: 'M3-INT-011',
          score: 4,
          updatedAt: '2026-11-23T14:20:00+09:00',
        },
        'M3-INT-012': {
          stepId: 'M3-INT-012',
          score: 2,
          updatedAt: '2026-11-25T09:10:00+09:00',
        },
      },
      confusionNotes: [
        {
          id: 'note-init-1',
          stepId: 'M3-INT-012',
          text: 'tに置いた後のdxからdtへの変換が分からない',
          createdAt: '2026-11-25T09:12:00+09:00',
        },
      ],
      approvals: [
        {
          id: 'app-init-1',
          stepId: 'M3-INT-010',
          accuracyPercent: 100,
          correctCount: 4,
          totalCount: 4,
          passed: true,
          mode: 'teacher',
          approvedBy: '山田 太郎 先生',
          approvedAt: '2026-11-21T10:35:00+09:00',
          comment: '計算が丁寧で検算もできています。',
        },
        {
          id: 'app-init-2',
          stepId: 'M3-INT-011',
          accuracyPercent: 100,
          correctCount: 5,
          totalCount: 5,
          passed: true,
          mode: 'teacher',
          approvedBy: '山田 太郎 先生',
          approvedAt: '2026-11-23T14:45:00+09:00',
          comment: '塊の見つけ方はバッチリです。',
        },
      ],
    },
    'stu-002': {
      studentId: 'stu-002',
      selfStudyEnabled: false, // 通常モード（教員のみ承認可能）
      passThresholdPercent: DEFAULT_PASS_THRESHOLD,
      completedStepIds: [],
      currentStepId: 'E-CALC-001',
      streakCount: 0,
      totalSolvedProblems: 0,
      activeVariantByStep: {},
      reviewQueueStepIds: [],
      clarityRatings: {},
      confusionNotes: [],
      approvals: [],
    },
    'stu-003': {
      studentId: 'stu-003',
      selfStudyEnabled: true,
      passThresholdPercent: DEFAULT_PASS_THRESHOLD,
      completedStepIds: [
        'E-CALC-001',
        'E-CALC-002',
        'J1-EQ-001',
        'M3-INT-010',
        'M3-INT-011',
        'M3-INT-011b',
        'M3-INT-012',
      ],
      currentStepId: 'M3-INT-013',
      streakCount: 5,
      totalSolvedProblems: 36,
      activeVariantByStep: {},
      reviewQueueStepIds: ['M3-INT-012'],
      clarityRatings: {
        'M3-INT-012': {
          stepId: 'M3-INT-012',
          score: 3,
          updatedAt: '2026-11-24T16:10:00+09:00',
        },
      },
      confusionNotes: [
        {
          id: 'note-init-2',
          stepId: 'M3-INT-012',
          text: '2xが式の外にないときどう変形すればいいか迷った',
          createdAt: '2026-11-24T16:15:00+09:00',
        },
      ],
      approvals: [
        {
          id: 'app-init-6',
          stepId: 'M3-INT-012',
          accuracyPercent: 100,
          correctCount: 4,
          totalCount: 4,
          passed: true,
          mode: 'self-study',
          approvedBy: '高橋 蓮（自習自己採点）',
          approvedAt: '2026-11-24T16:30:00+09:00',
        },
      ],
    },
  };
}

export function loadProgressStore(): ProgressMap {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const initial = createInitialProgress();
      localStorage.setItem(STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return createInitialProgress();
  }
}

export function saveProgressStore(store: ProgressMap): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

export function resetProgressStore(): ProgressMap {
  const fresh = createInitialProgress();
  saveProgressStore(fresh);
  return fresh;
}

export function toggleStudentSelfStudy(
  store: ProgressMap,
  studentId: string,
  enabled: boolean
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      selfStudyEnabled: enabled,
    },
  };
  saveProgressStore(updated);
  return updated;
}

/**
 * 教員が「確認済み（現状維持OK）」とした状態が現在も有効かどうかを判定する。
 * 生徒が新しい提出を行ったり別ステップへ移ったりすると自動で再判定（有効解除）される。
 */
export function isFollowUpAckActive(progress: StudentProgress | undefined): boolean {
  const ack = progress?.followUpAcknowledged;
  if (!progress || !ack) return false;
  return (
    ack.stepId === progress.currentStepId &&
    (progress.approvals?.length ?? 0) <= ack.attemptCount
  );
}

/**
 * 教員が要フォロー生徒を「確認済み（レベルを戻さず様子見OK）」または解除する
 */
export function setStudentFollowUpAcknowledged(
  store: ProgressMap,
  studentId: string,
  teacherName: string | null
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const nextStudent: StudentProgress = { ...current };
  if (teacherName) {
    nextStudent.followUpAcknowledged = {
      stepId: current.currentStepId,
      attemptCount: Math.min(5000, current.approvals?.length ?? 0),
      acknowledgedAt: new Date().toISOString(),
      acknowledgedBy: teacherName.slice(0, 100) || '教員',
    };
  } else {
    delete nextStudent.followUpAcknowledged;
  }
  const updated: ProgressMap = {
    ...store,
    [studentId]: nextStudent,
  };
  saveProgressStore(updated);
  return updated;
}

export function toggleFavoriteFriend(
  store: ProgressMap,
  studentId: string,
  friendId: string
): ProgressMap {
  const current = store[studentId];
  if (!current || !friendId || friendId === studentId) return store;
  const existing = Array.isArray(current.favoriteFriendIds)
    ? current.favoriteFriendIds
    : [];
  const nextIds = existing.includes(friendId)
    ? existing.filter((id) => id !== friendId)
    : [...existing, friendId].slice(0, 100);
  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      favoriteFriendIds: nextIds,
    },
  };
  saveProgressStore(updated);
  return updated;
}

export function toggleStudentFreeSelect(
  store: ProgressMap,
  studentId: string,
  enabled: boolean
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      freeSelectEnabled: enabled,
      freeSelectReviewPending: false,
    },
  };
  saveProgressStore(updated);
  return updated;
}

export function updateStudentPassThreshold(
  store: ProgressMap,
  studentId: string,
  threshold: number
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const clamped = Math.min(100, Math.max(50, Math.round(threshold)));
  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      passThresholdPercent: clamped,
    },
  };
  saveProgressStore(updated);
  return updated;
}

export function recordClarityRating(
  store: ProgressMap,
  studentId: string,
  stepId: string,
  score: 1 | 2 | 3 | 4 | 5
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;

  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      clarityRatings: {
        ...current.clarityRatings,
        [stepId]: {
          stepId,
          score,
          updatedAt: new Date().toISOString(),
        },
      },
    },
  };
  saveProgressStore(updated);
  return updated;
}

export function recordConfusionNote(
  store: ProgressMap,
  studentId: string,
  stepId: string,
  text: string
): ProgressMap {
  const current = store[studentId];
  if (!current || !text.trim()) return store;

  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      confusionNotes: [
        {
          id: `note-${Date.now()}`,
          stepId,
          text: text.trim(),
          createdAt: new Date().toISOString(),
        },
        ...current.confusionNotes,
      ],
    },
  };
  saveProgressStore(updated);
  return updated;
}

export interface SubmitAttemptParams {
  studentId: string;
  stepId: string;
  accuracyPercent: number;
  correctCount?: number;
  totalCount?: number;
  wrongProblemNumbers?: number[];
  /** グループ課題として提出・採点された場合のグループID */
  groupId?: string;
  /** 合格時に通常+1ではなく指定ステップ（次のグループ課題等）へ進める場合の上書き先 */
  nextStepOverride?: string | null;
  mode: 'teacher' | 'self-study';
  approvedBy: string;
  variantId?: string;
  comment?: string;
}

export function submitStepAttempt(
  store: ProgressMap,
  params: SubmitAttemptParams
): {
  store: ProgressMap;
  passed: boolean;
  nextStepId: string | null;
  newRemediationOutcome?: RemediationOutcomeRecord;
} {
  const current = store[params.studentId];
  if (!current) return { store, passed: false, nextStepId: null };

  // 自習モードでは正答率90%以上でない限り絶対に合格としない
  const baseThreshold = current.passThresholdPercent ?? DEFAULT_PASS_THRESHOLD;
  const effectiveThreshold =
    params.mode === 'self-study' ? Math.max(90, baseThreshold) : baseThreshold;
  const passed = params.accuracyPercent >= effectiveThreshold;
  const solvedDelta = params.totalCount ?? 10;

  const completedSet = new Set(current.completedStepIds);
  const reviewSet = new Set(current.reviewQueueStepIds);
  let nextCurrentStepId = current.currentStepId;
  let nextStepId: string | null = null;
  const nextVariantMap = { ...current.activeVariantByStep };
  let nextActiveRemediation = current.activeRemediation;
  let nextOutcomes = [...(current.remediationOutcomes ?? [])];
  let newRemediationOutcome: RemediationOutcomeRecord | undefined;

  const resolvedParamStep = resolveStepId(params.stepId);

  // 戻り学習の因果相関トラッキング
  if (nextActiveRemediation) {
    // 1. 戻り先ステップに合格した場合 -> 元のつまずきステップへ戻す準備を記録
    if (
      passed &&
      resolveStepId(nextActiveRemediation.remediationStepId) === resolvedParamStep
    ) {
      nextActiveRemediation = {
        ...nextActiveRemediation,
        remediationPassed: true,
      };
    }
    // 2. 元のつまずきステップに再挑戦した場合 -> 改善効果（相関データ）を記録！
    else if (
      resolveStepId(nextActiveRemediation.targetStepId) === resolvedParamStep &&
      nextActiveRemediation.remediationPassed
    ) {
      newRemediationOutcome = {
        id: `rem-${Date.now()}`,
        studentId: params.studentId,
        targetStepId: resolvedParamStep,
        remediationStepId: nextActiveRemediation.remediationStepId,
        accuracyBefore: nextActiveRemediation.accuracyBefore,
        accuracyAfter: params.accuracyPercent,
        accuracyGain: params.accuracyPercent - nextActiveRemediation.accuracyBefore,
        passedAfter: passed,
        recordedAt: new Date().toISOString(),
      };
      nextOutcomes = [newRemediationOutcome, ...nextOutcomes];
      if (passed) {
        nextActiveRemediation = undefined;
      }
    }
  }

  if (passed) {
    completedSet.add(params.stepId);
    reviewSet.delete(params.stepId);
    // 戻り学習ステップに合格した直後は、元のつまずきステップへ自動復帰させて効果検証！
    if (
      nextActiveRemediation?.remediationPassed &&
      resolveStepId(nextActiveRemediation.remediationStepId) === resolvedParamStep
    ) {
      nextStepId = nextActiveRemediation.targetStepId;
      nextCurrentStepId = nextActiveRemediation.targetStepId;
    } else if (params.nextStepOverride) {
      nextStepId = params.nextStepOverride;
      if (resolveStepId(current.currentStepId) === resolvedParamStep) {
        nextCurrentStepId = params.nextStepOverride;
      }
    } else {
      nextStepId = getNextStepId(params.stepId);
      if (
        resolveStepId(current.currentStepId) === resolvedParamStep &&
        nextStepId
      ) {
        nextCurrentStepId = nextStepId;
      }
    }
    delete nextVariantMap[params.stepId];
  } else {
    // 90%未満は次へ進めず、同レベルの類題番号をインクリメントして再挑戦へ
    reviewSet.add(params.stepId);
    nextVariantMap[params.stepId] = (nextVariantMap[params.stepId] ?? 0) + 1;
  }

  const normalizedWrongNumbers = Array.isArray(params.wrongProblemNumbers)
    ? Array.from(
        new Set(
          params.wrongProblemNumbers
            .map((n) => Math.floor(Number(n)))
            .filter((n) => Number.isFinite(n) && n >= 1 && n <= Math.max(solvedDelta, 100))
        )
      ).sort((a, b) => a - b)
    : undefined;

  const approvalRecord = {
    id: `app-${Date.now()}`,
    stepId: params.stepId,
    accuracyPercent: params.accuracyPercent,
    passed,
    mode: params.mode,
    approvedBy: params.approvedBy,
    approvedAt: new Date().toISOString(),
    ...(params.correctCount !== undefined ? { correctCount: params.correctCount } : {}),
    ...(params.totalCount !== undefined ? { totalCount: params.totalCount } : {}),
    ...(normalizedWrongNumbers && normalizedWrongNumbers.length > 0
      ? { wrongProblemNumbers: normalizedWrongNumbers }
      : {}),
    ...(params.groupId ? { groupId: params.groupId } : {}),
    ...(params.variantId ? { variantId: params.variantId } : {}),
    ...(params.comment?.trim() ? { comment: params.comment.trim() } : {}),
  };

  const nextViewingStepId = passed ? nextStepId ?? nextCurrentStepId : params.stepId;
  const updated: ProgressMap = {
    ...store,
    [params.studentId]: {
      ...current,
      completedStepIds: Array.from(completedSet),
      currentStepId: nextCurrentStepId,
      activeViewingStepId: nextViewingStepId,
      activeViewingUpdatedAt: new Date().toISOString(),
      streakCount: passed ? current.streakCount + 1 : 0,
      totalSolvedProblems: current.totalSolvedProblems + solvedDelta,
      activeVariantByStep: nextVariantMap,
      reviewQueueStepIds: Array.from(reviewSet),
      ...(nextActiveRemediation ? { activeRemediation: nextActiveRemediation } : { activeRemediation: undefined }),
      remediationOutcomes: nextOutcomes,
      approvals: [approvalRecord, ...current.approvals],
    },
  };
  saveProgressStore(updated);
  return { store: updated, passed, nextStepId, newRemediationOutcome };
}

export function assignStudentStep(
  store: ProgressMap,
  studentId: string,
  stepId: string,
  remediationMeta?: { fromTargetStepId: string; lastAccuracy: number }
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const nextVariantMap = { ...current.activeVariantByStep };
  delete nextVariantMap[stepId];
  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      currentStepId: stepId,
      activeVariantByStep: nextVariantMap,
      activeRemediation: remediationMeta
        ? {
            targetStepId: remediationMeta.fromTargetStepId,
            remediationStepId: stepId,
            accuracyBefore: remediationMeta.lastAccuracy,
            startedAt: new Date().toISOString(),
            remediationPassed: false,
          }
        : current.activeRemediation,
    },
  };
  saveProgressStore(updated);
  return updated;
}

export function setActiveVariantForStep(
  store: ProgressMap,
  studentId: string,
  stepId: string,
  variantNumber: number
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const updated: ProgressMap = {
    ...store,
    [studentId]: {
      ...current,
      activeVariantByStep: {
        ...current.activeVariantByStep,
        [stepId]: variantNumber,
      },
    },
  };
  saveProgressStore(updated);
  return updated;
}

export function updateStudentStudyGoal(
  store: ProgressMap,
  studentId: string,
  goal: StudyGoal | null
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const nextProgress: StudentProgress = { ...current };
  if (goal) {
    nextProgress.studyGoal = goal;
  } else {
    delete nextProgress.studyGoal;
  }
  const updated: ProgressMap = {
    ...store,
    [studentId]: nextProgress,
  };
  saveProgressStore(updated);
  return updated;
}

export function updateStudentTestScope(
  store: ProgressMap,
  studentId: string,
  testScope: TestScope | null
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const nextProgress: StudentProgress = { ...current };
  if (testScope && testScope.ranges.length > 0) {
    nextProgress.testScope = testScope;
  } else {
    delete nextProgress.testScope;
  }
  const updated: ProgressMap = {
    ...store,
    [studentId]: nextProgress,
  };
  saveProgressStore(updated);
  return updated;
}

export function updateStudentSelfStudyBlockedRanges(
  store: ProgressMap,
  studentId: string,
  ranges: StepRange[] | null
): ProgressMap {
  const current = store[studentId];
  if (!current) return store;
  const nextProgress: StudentProgress = { ...current };
  if (ranges && ranges.length > 0) {
    nextProgress.selfStudyBlockedRanges = ranges.slice(0, 30);
  } else {
    delete nextProgress.selfStudyBlockedRanges;
  }
  const updated: ProgressMap = {
    ...store,
    [studentId]: nextProgress,
  };
  saveProgressStore(updated);
  return updated;
}

export function toJstDateKey(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const jst = new Date(ms + 9 * 60 * 60 * 1000);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(jst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 指定日（JST YYYY-MM-DD）の提出記録を削除し、進捗・正答数・現在ステップ等を整合再計算する
 */
export function purgeDateRecordsForStudent(
  progress: StudentProgress,
  targetDateJst: string
): StudentProgress {
  const removedApprovals = progress.approvals.filter(
    (a) => toJstDateKey(a.approvedAt) === targetDateJst
  );
  if (removedApprovals.length === 0) {
    return progress;
  }

  const remainingApprovals = progress.approvals.filter(
    (a) => toJstDateKey(a.approvedAt) !== targetDateJst
  );

  const removedStepIds = new Set(removedApprovals.map((a) => a.stepId));
  const passedOnOtherDays = new Set(
    remainingApprovals.filter((a) => a.passed).map((a) => a.stepId)
  );

  const nextCompleted = progress.completedStepIds.filter(
    (id) => !removedStepIds.has(id) || passedOnOtherDays.has(id)
  );
  for (const id of passedOnOtherDays) {
    if (!nextCompleted.includes(id)) nextCompleted.push(id);
  }

  // Recompute totalSolvedProblems from remaining approvals
  const nextTotalSolved = remainingApprovals.reduce(
    (sum, a) => sum + (a.totalCount ?? getStepSummary(a.stepId).questionCount ?? 10),
    0
  );

  // Recompute streakCount from newest remaining approvals
  let nextStreak = 0;
  for (const a of remainingApprovals) {
    if (a.passed) nextStreak += 1;
    else break;
  }

  // Recompute reviewQueueStepIds & activeVariantByStep from remaining approvals
  const latestByStep = new Map<string, (typeof remainingApprovals)[number]>();
  const failCountByStep = new Map<string, number>();
  for (const a of remainingApprovals) {
    if (!latestByStep.has(a.stepId)) {
      latestByStep.set(a.stepId, a);
    }
    if (!a.passed) {
      failCountByStep.set(a.stepId, (failCountByStep.get(a.stepId) ?? 0) + 1);
    }
  }
  const nextReviewQueue: string[] = [];
  const nextVariantMap: Record<string, number> = {};
  for (const [stepId, latest] of latestByStep.entries()) {
    if (!latest.passed && !nextCompleted.includes(stepId)) {
      nextReviewQueue.push(stepId);
      const fc = failCountByStep.get(stepId) ?? 1;
      if (fc > 0) nextVariantMap[stepId] = fc;
    }
  }

  // Recompute currentStepId cleanly
  let nextCurrentStepId = progress.currentStepId;
  if (remainingApprovals.length > 0) {
    const latest = remainingApprovals[0];
    nextCurrentStepId = latest.passed
      ? getNextStepId(latest.stepId) ?? latest.stepId
      : latest.stepId;
  } else {
    // Roll back to the chronologically earliest step attempted on targetDateJst
    const chronoRemoved = [...removedApprovals].sort(
      (a, b) => Date.parse(a.approvedAt) - Date.parse(b.approvedAt)
    );
    nextCurrentStepId = chronoRemoved[0]?.stepId || 'E1-ADD1-001';
  }

  const nextRemediationOutcomes = (progress.remediationOutcomes ?? []).filter(
    (r) => toJstDateKey(r.recordedAt) !== targetDateJst
  );

  const nextActiveRemediation =
    progress.activeRemediation &&
    toJstDateKey(progress.activeRemediation.startedAt) === targetDateJst
      ? undefined
      : progress.activeRemediation;

  const cleaned: StudentProgress = {
    ...progress,
    completedStepIds: nextCompleted,
    currentStepId: resolveStepId(nextCurrentStepId),
    streakCount: nextStreak,
    totalSolvedProblems: nextTotalSolved,
    activeVariantByStep: nextVariantMap,
    reviewQueueStepIds: nextReviewQueue,
    approvals: remainingApprovals,
    remediationOutcomes: nextRemediationOutcomes,
  };

  if (nextActiveRemediation) {
    cleaned.activeRemediation = nextActiveRemediation;
  } else {
    delete cleaned.activeRemediation;
  }

  return cleaned;
}

export function buildFeedbackExportLog(store: ProgressMap): FeedbackExportLog {
  const byStep = new Map<string, FeedbackStepLog>();

  const ensureStep = (stepId: string): FeedbackStepLog => {
    let entry = byStep.get(stepId);
    if (!entry) {
      entry = {
        step_id: stepId,
        new_attempts: 0,
        accuracy_samples: [],
        clarity_scores: [],
        confused_notes: [],
      };
      byStep.set(stepId, entry);
    }
    return entry;
  };

  for (const progress of Object.values(store)) {
    for (const rating of Object.values(progress.clarityRatings)) {
      ensureStep(rating.stepId).clarity_scores.push(rating.score);
    }
    for (const note of progress.confusionNotes) {
      const entry = ensureStep(note.stepId);
      if (!entry.confused_notes.includes(note.text)) {
        entry.confused_notes.push(note.text);
      }
    }
    for (const app of progress.approvals) {
      const entry = ensureStep(app.stepId);
      entry.new_attempts += 1;
      entry.accuracy_samples.push(app.accuracyPercent);
    }
  }

  const allRemediationOutcomes: RemediationOutcomeRecord[] = [];
  for (const progress of Object.values(store)) {
    if (progress.remediationOutcomes?.length) {
      allRemediationOutcomes.push(...progress.remediationOutcomes);
    }
  }

  return {
    exported_at: new Date().toISOString(),
    source: 'mathstep-web-app',
    steps: Array.from(byStep.values()),
    remediation_outcomes: allRemediationOutcomes,
  };
}
