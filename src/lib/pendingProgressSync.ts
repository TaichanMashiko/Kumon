import type {
  ApprovalRecord,
  ClarityRating,
  ConfusionNoteEntry,
  RemediationOutcomeRecord,
  StudentProgress,
} from '../types/curriculum';

const PENDING_PROGRESS_PREFIX = 'mathstep_pending_progress_v1:';

export interface PendingProgressEnvelope {
  progress: StudentProgress;
  savedAt: string;
  errorCode?: string;
}

export function loadPendingProgress(studentId: string): PendingProgressEnvelope | null {
  try {
    const raw = localStorage.getItem(`${PENDING_PROGRESS_PREFIX}${studentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingProgressEnvelope;
    if (
      parsed &&
      parsed.progress &&
      parsed.progress.studentId === studentId &&
      typeof parsed.progress.currentStepId === 'string'
    ) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function savePendingProgress(
  progress: StudentProgress,
  errorCode?: string
): void {
  try {
    const payload: PendingProgressEnvelope = {
      progress,
      savedAt: new Date().toISOString(),
      ...(errorCode ? { errorCode } : {}),
    };
    localStorage.setItem(
      `${PENDING_PROGRESS_PREFIX}${progress.studentId}`,
      JSON.stringify(payload)
    );
  } catch {
    // ignore storage errors
  }
}

export function clearPendingProgress(studentId: string): void {
  try {
    localStorage.removeItem(`${PENDING_PROGRESS_PREFIX}${studentId}`);
  } catch {
    // ignore storage errors
  }
}

function mergeUniqueStrings(base: string[], extra: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of [...base, ...extra]) {
    if (!seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

function mergeApprovals(
  remote: ApprovalRecord[],
  pending: ApprovalRecord[]
): ApprovalRecord[] {
  const byId = new Map<string, ApprovalRecord>();
  for (const a of remote) {
    byId.set(a.id, a);
  }
  for (const a of pending) {
    byId.set(a.id, a);
  }
  return Array.from(byId.values()).sort((a, b) =>
    (b.approvedAt || '').localeCompare(a.approvedAt || '')
  );
}

function mergeClarityRatings(
  remote: Record<string, ClarityRating>,
  pending: Record<string, ClarityRating>
): Record<string, ClarityRating> {
  const merged: Record<string, ClarityRating> = { ...remote };
  for (const [stepId, rating] of Object.entries(pending)) {
    const existing = merged[stepId];
    if (!existing || (rating.updatedAt || '') >= (existing.updatedAt || '')) {
      merged[stepId] = rating;
    }
  }
  return merged;
}

function mergeNotes(
  remote: ConfusionNoteEntry[],
  pending: ConfusionNoteEntry[]
): ConfusionNoteEntry[] {
  const byId = new Map<string, ConfusionNoteEntry>();
  for (const n of remote) byId.set(n.id, n);
  for (const n of pending) byId.set(n.id, n);
  return Array.from(byId.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}

function mergeRemediationOutcomes(
  remote: RemediationOutcomeRecord[] | undefined,
  pending: RemediationOutcomeRecord[] | undefined
): RemediationOutcomeRecord[] | undefined {
  if (!remote && !pending) return undefined;
  const byId = new Map<string, RemediationOutcomeRecord>();
  for (const r of remote ?? []) byId.set(r.id, r);
  for (const r of pending ?? []) byId.set(r.id, r);
  return Array.from(byId.values()).sort((a, b) =>
    (b.recordedAt || '').localeCompare(a.recordedAt || '')
  );
}

/**
 * クラウド側の進捗（remote）と端末に保護していた未送信進捗（pending）を安全にマージする。
 * ・生徒が進めた完了ステップ・解答履歴・問題数・メモ・お気に入り等は1問も失わず合算
 * ・教員のみ変更可能な管理フィールド（自習/自由選択/合格基準/テスト範囲/確認済み）は
 *   remote側を優先して引き継ぎ、Firestoreセキュリティルール違反を防ぐ
 */
export function mergePendingWithRemote(
  remote: StudentProgress,
  pending: StudentProgress
): StudentProgress {
  const mergedCompleted = mergeUniqueStrings(
    remote.completedStepIds ?? [],
    pending.completedStepIds ?? []
  );
  const mergedApprovals = mergeApprovals(
    remote.approvals ?? [],
    pending.approvals ?? []
  );
  const remoteLatestAt = remote.approvals?.[0]?.approvedAt || '';
  const pendingLatestAt = pending.approvals?.[0]?.approvedAt || '';
  const pendingIsNewer =
    pendingLatestAt > remoteLatestAt ||
    (pending.completedStepIds?.length ?? 0) > (remote.completedStepIds?.length ?? 0) ||
    (pending.totalSolvedProblems ?? 0) > (remote.totalSolvedProblems ?? 0);

  const mergedOutcomes = mergeRemediationOutcomes(
    remote.remediationOutcomes,
    pending.remediationOutcomes
  );

  const merged: StudentProgress = {
    ...remote,
    // 生徒の学習成果を優先マージ
    completedStepIds: mergedCompleted,
    approvals: mergedApprovals,
    totalSolvedProblems: Math.max(
      remote.totalSolvedProblems ?? 0,
      pending.totalSolvedProblems ?? 0
    ),
    streakCount: pendingIsNewer
      ? pending.streakCount ?? remote.streakCount ?? 0
      : Math.max(remote.streakCount ?? 0, pending.streakCount ?? 0),
    currentStepId: pendingIsNewer ? pending.currentStepId : pending.currentStepId || remote.currentStepId,
    activeVariantByStep: {
      ...(remote.activeVariantByStep ?? {}),
      ...(pending.activeVariantByStep ?? {}),
    },
    reviewQueueStepIds: pending.reviewQueueStepIds ?? remote.reviewQueueStepIds ?? [],
    clarityRatings: mergeClarityRatings(
      remote.clarityRatings ?? {},
      pending.clarityRatings ?? {}
    ),
    confusionNotes: mergeNotes(
      remote.confusionNotes ?? [],
      pending.confusionNotes ?? []
    ),
    ...(pending.activeRemediation !== undefined
      ? { activeRemediation: pending.activeRemediation }
      : remote.activeRemediation !== undefined
        ? { activeRemediation: remote.activeRemediation }
        : {}),
    ...(mergedOutcomes ? { remediationOutcomes: mergedOutcomes } : {}),
    ...(pending.studyGoal !== undefined
      ? { studyGoal: pending.studyGoal }
      : remote.studyGoal !== undefined
        ? { studyGoal: remote.studyGoal }
        : {}),
    ...(pending.favoriteFriendIds !== undefined
      ? { favoriteFriendIds: pending.favoriteFriendIds }
      : remote.favoriteFriendIds !== undefined
        ? { favoriteFriendIds: remote.favoriteFriendIds }
        : {}),
    ...(() => {
      const pStep = pending.activeViewingStepId;
      const rStep = remote.activeViewingStepId;
      if (!pStep && !rStep) return {};
      if (pStep && !rStep) {
        return {
          activeViewingStepId: pStep,
          ...(pending.activeViewingUpdatedAt
            ? { activeViewingUpdatedAt: pending.activeViewingUpdatedAt }
            : {}),
        };
      }
      if (!pStep && rStep) {
        return {
          activeViewingStepId: rStep,
          ...(remote.activeViewingUpdatedAt
            ? { activeViewingUpdatedAt: remote.activeViewingUpdatedAt }
            : {}),
        };
      }
      const pAt = pending.activeViewingUpdatedAt || '';
      const rAt = remote.activeViewingUpdatedAt || '';
      return pAt >= rAt
        ? {
            activeViewingStepId: pStep,
            ...(pending.activeViewingUpdatedAt
              ? { activeViewingUpdatedAt: pending.activeViewingUpdatedAt }
              : {}),
          }
        : {
            activeViewingStepId: rStep,
            ...(remote.activeViewingUpdatedAt
              ? { activeViewingUpdatedAt: remote.activeViewingUpdatedAt }
              : {}),
          };
    })(),
    // 教員管理フィールドは必ず remote を維持（ルール違反による書き込み失敗を防止）
    selfStudyEnabled: remote.selfStudyEnabled,
    passThresholdPercent: remote.passThresholdPercent,
  };

  if (remote.freeSelectEnabled !== undefined) {
    merged.freeSelectEnabled = remote.freeSelectEnabled;
  } else {
    delete merged.freeSelectEnabled;
  }
  if (remote.freeSelectReviewPending !== undefined) {
    merged.freeSelectReviewPending = remote.freeSelectReviewPending;
  } else {
    delete merged.freeSelectReviewPending;
  }
  if (remote.testScope !== undefined) {
    merged.testScope = remote.testScope;
  } else {
    delete merged.testScope;
  }
  if (remote.selfStudyBlockedRanges !== undefined) {
    merged.selfStudyBlockedRanges = remote.selfStudyBlockedRanges;
  } else {
    delete merged.selfStudyBlockedRanges;
  }
  if (remote.followUpAcknowledged !== undefined) {
    merged.followUpAcknowledged = remote.followUpAcknowledged;
  } else {
    delete merged.followUpAcknowledged;
  }

  return merged;
}

/**
 * マージ結果が remote と比べて新たにクラウドへ送るべき差分を持つか判定する
 */
export function hasProgressDiffFromRemote(
  remote: StudentProgress,
  merged: StudentProgress
): boolean {
  if ((merged.completedStepIds?.length ?? 0) !== (remote.completedStepIds?.length ?? 0)) {
    return true;
  }
  if ((merged.approvals?.length ?? 0) !== (remote.approvals?.length ?? 0)) {
    return true;
  }
  if ((merged.totalSolvedProblems ?? 0) !== (remote.totalSolvedProblems ?? 0)) {
    return true;
  }
  if (merged.currentStepId !== remote.currentStepId) {
    return true;
  }
  if (
    JSON.stringify(merged.studyGoal ?? null) !== JSON.stringify(remote.studyGoal ?? null)
  ) {
    return true;
  }
  if (
    JSON.stringify(merged.favoriteFriendIds ?? []) !==
    JSON.stringify(remote.favoriteFriendIds ?? [])
  ) {
    return true;
  }
  if ((merged.confusionNotes?.length ?? 0) !== (remote.confusionNotes?.length ?? 0)) {
    return true;
  }
  if (
    Object.keys(merged.clarityRatings ?? {}).length !==
    Object.keys(remote.clarityRatings ?? {}).length
  ) {
    return true;
  }
  return false;
}
