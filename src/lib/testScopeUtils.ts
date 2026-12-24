import { ALL_MICRO_STEPS, getStepSummary, resolveStepId } from './contentLoader';
import type {
  GroupAssignment,
  GroupColorKey,
  StepRange,
  StudentProgress,
  TeacherGroup,
  TestScope,
} from '../types/curriculum';

/**
 * 指定生徒に対して、このグループ課題の区間が「自習モード禁止」になっているかを判定する。
 * （生徒全体の selfStudyEnabled や他グループの課題には影響しない、このグループ課題限定の判定）
 */
export function isGroupAssignmentSelfStudyDisallowedForStudent(
  assignment: GroupAssignment | undefined,
  studentId: string
): boolean {
  if (!assignment) return false;
  if (assignment.disallowSelfStudy) {
    return !(assignment.selfStudyAllowedStudentIds ?? []).includes(studentId);
  }
  return (assignment.selfStudyBlockedStudentIds ?? []).includes(studentId);
}

/**
 * グループ課題限定の自習モード設定（指定生徒たちを許可 or 禁止に更新した新しい GroupAssignment を返す）
 */
export function applyGroupAssignmentSelfStudyForStudents(
  assignment: GroupAssignment,
  targetStudentIds: string[],
  allowSelfStudy: boolean,
  updatedBy: string,
  allMemberStudentIds?: string[]
): GroupAssignment {
  const targetSet = new Set(targetStudentIds);
  const memberSet = allMemberStudentIds ? new Set(allMemberStudentIds) : null;

  // グループ全員を一括切替する場合はベース設定（disallowSelfStudy）自体を切り替えてシンプルに保つ
  if (
    memberSet &&
    memberSet.size > 0 &&
    Array.from(memberSet).every((id) => targetSet.has(id))
  ) {
    const next: GroupAssignment = {
      ...assignment,
      updatedBy: updatedBy.slice(0, 100) || assignment.updatedBy,
      updatedAt: new Date().toISOString(),
    };
    delete next.selfStudyBlockedStudentIds;
    delete next.selfStudyAllowedStudentIds;
    if (allowSelfStudy) {
      delete next.disallowSelfStudy;
    } else {
      next.disallowSelfStudy = true;
    }
    return next;
  }

  const next: GroupAssignment = {
    ...assignment,
    updatedBy: updatedBy.slice(0, 100) || assignment.updatedBy,
    updatedAt: new Date().toISOString(),
  };

  if (assignment.disallowSelfStudy) {
    // デフォルト禁止モード：selfStudyAllowedStudentIds を増減
    const allowed = new Set(assignment.selfStudyAllowedStudentIds ?? []);
    for (const id of targetStudentIds) {
      if (allowSelfStudy) allowed.add(id);
      else allowed.delete(id);
    }
    const list = Array.from(allowed).slice(0, 500);
    if (list.length > 0) next.selfStudyAllowedStudentIds = list;
    else delete next.selfStudyAllowedStudentIds;
    delete next.selfStudyBlockedStudentIds;
  } else {
    // デフォルト許可モード：selfStudyBlockedStudentIds を増減
    const blocked = new Set(assignment.selfStudyBlockedStudentIds ?? []);
    for (const id of targetStudentIds) {
      if (allowSelfStudy) blocked.delete(id);
      else blocked.add(id);
    }
    const list = Array.from(blocked).slice(0, 500);
    if (list.length > 0) next.selfStudyBlockedStudentIds = list;
    else delete next.selfStudyBlockedStudentIds;
    delete next.selfStudyAllowedStudentIds;
  }

  return next;
}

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

export interface StudentAssignmentItem {
  id: string;
  kind: 'group' | 'test';
  groupId?: string;
  groupName: string;
  teacherName: string;
  subjectLabel?: string;
  title: string;
  dueDate?: string;
  color: GroupColorKey;
  /** true のとき、この課題区間内のみ自習モード（自己採点提出）を禁止 */
  disallowSelfStudy?: boolean;
  ranges: StepRange[];
  stepIds: string[];
  stepIdSet: Set<string>;
  completedCount: number;
  totalCount: number;
  percent: number;
  nextUncompletedStepId: string | null;
}

function buildAssignmentProgress(
  ranges: StepRange[],
  completedSet: Set<string>,
  afterStepId?: string
): {
  stepIds: string[];
  stepIdSet: Set<string>;
  completedCount: number;
  totalCount: number;
  percent: number;
  nextUncompletedStepId: string | null;
} {
  const stepIds = expandStepRangesToStepIds(ranges);
  const stepIdSet = new Set(stepIds);
  let completedCount = 0;
  for (const sid of stepIds) {
    if (completedSet.has(sid)) completedCount += 1;
  }

  let nextUncompletedStepId: string | null = null;
  if (afterStepId) {
    const resolvedAfter = resolveStepId(afterStepId);
    const pos = stepIds.indexOf(resolvedAfter);
    if (pos >= 0) {
      for (let i = pos + 1; i < stepIds.length; i += 1) {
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

  const totalCount = stepIds.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return {
    stepIds,
    stepIdSet,
    completedCount,
    totalCount,
    percent,
    nextUncompletedStepId,
  };
}

/**
 * 生徒に課されている「各教員・グループの課題」と従来の「テスト範囲」を統一リストとして取得する。
 * 生徒が複数グループに所属している場合、それぞれの教員の課題が色分けされたまますべて返る。
 */
export function getStudentAssignments(
  progress: StudentProgress,
  teacherGroups: TeacherGroup[],
  afterStepId?: string,
  includeAllGroupsPreview = false
): StudentAssignmentItem[] {
  const completedSet = new Set(
    (progress.completedStepIds ?? []).map((id) => resolveStepId(id))
  );
  const items: StudentAssignmentItem[] = [];

  for (const grp of teacherGroups) {
    if (!grp.assignment || !grp.assignment.ranges?.length) continue;
    if (!includeAllGroupsPreview && !grp.memberStudentIds.includes(progress.studentId)) {
      continue;
    }
    const stat = buildAssignmentProgress(grp.assignment.ranges, completedSet, afterStepId);
    if (stat.totalCount === 0) continue;
    const isDisallowedForStu = isGroupAssignmentSelfStudyDisallowedForStudent(
      grp.assignment,
      progress.studentId
    );
    items.push({
      id: `grp:${grp.id}`,
      kind: 'group',
      groupId: grp.id,
      groupName: grp.name,
      teacherName: grp.teacherName || grp.assignment.updatedBy || '担当教員',
      subjectLabel: grp.subjectLabel,
      title: grp.assignment.title || grp.name,
      dueDate: grp.assignment.dueDate,
      color: grp.color || 'indigo',
      ...(isDisallowedForStu ? { disallowSelfStudy: true } : {}),
      ranges: grp.assignment.ranges,
      ...stat,
    });
  }

  // 従来のクラス・個別テスト範囲（testScope）もそのまま統合表示
  if (progress.testScope?.ranges?.length) {
    const stat = buildAssignmentProgress(progress.testScope.ranges, completedSet, afterStepId);
    if (stat.totalCount > 0) {
      items.push({
        id: 'test-scope',
        kind: 'test',
        groupName: 'テスト範囲',
        teacherName: progress.testScope.updatedBy || '担当教員',
        title: progress.testScope.title || 'テスト範囲',
        dueDate: progress.testScope.examDate,
        color: 'indigo',
        ...(progress.testScope.disallowSelfStudy ? { disallowSelfStudy: true } : {}),
        ranges: progress.testScope.ranges,
        ...stat,
      });
    }
  }

  return items;
}

export function getAssignmentsByStepId(
  assignments: StudentAssignmentItem[]
): Map<string, StudentAssignmentItem[]> {
  const map = new Map<string, StudentAssignmentItem[]>();
  for (const item of assignments) {
    for (const sid of item.stepIds) {
      const list = map.get(sid);
      if (list) {
        list.push(item);
      } else {
        map.set(sid, [item]);
      }
    }
  }
  return map;
}

export function getAllAssignedStepIdSet(
  assignments: StudentAssignmentItem[]
): Set<string> {
  const set = new Set<string>();
  for (const item of assignments) {
    for (const sid of item.stepIds) {
      set.add(sid);
    }
  }
  return set;
}

export interface SelfStudyBlockInfo {
  blocked: boolean;
  reasons: string[];
}

/**
 * 生徒の自習モードが禁止されているステップIDの全集合を返す
 * （独立の自習禁止区間 ＋ disallowSelfStudy=true のグループ課題 ＋ disallowSelfStudy=true のテスト範囲）
 */
export function getSelfStudyBlockedStepIdSet(
  progress: StudentProgress,
  assignments: StudentAssignmentItem[]
): Set<string> {
  const set = new Set<string>();
  if (progress.selfStudyBlockedRanges?.length) {
    for (const sid of expandStepRangesToStepIds(progress.selfStudyBlockedRanges)) {
      set.add(sid);
    }
  }
  if (progress.testScope?.disallowSelfStudy && progress.testScope.ranges?.length) {
    for (const sid of expandStepRangesToStepIds(progress.testScope.ranges)) {
      set.add(sid);
    }
  }
  for (const item of assignments) {
    if (!item.disallowSelfStudy) continue;
    for (const sid of item.stepIds) {
      set.add(sid);
    }
  }
  return set;
}

/**
 * 指定ステップが自習モード禁止区間に該当するか、およびその理由一覧を返す
 */
export function getSelfStudyBlockInfo(
  stepId: string,
  progress: StudentProgress,
  assignments: StudentAssignmentItem[]
): SelfStudyBlockInfo {
  const resolved = resolveStepId(stepId);
  const reasons: string[] = [];

  if (progress.selfStudyBlockedRanges?.length) {
    const blockedIds = expandStepRangesToStepIds(progress.selfStudyBlockedRanges);
    if (blockedIds.includes(resolved)) {
      reasons.push('先生指定の自習禁止区間');
    }
  }

  for (const item of assignments) {
    if (!item.disallowSelfStudy) continue;
    if (item.stepIdSet.has(resolved)) {
      const label =
        item.kind === 'test'
          ? `テスト範囲「${item.title}」`
          : `${item.teacherName}「${item.title}」`;
      if (!reasons.includes(label)) {
        reasons.push(label);
      }
    }
  }

  return {
    blocked: reasons.length > 0,
    reasons,
  };
}
