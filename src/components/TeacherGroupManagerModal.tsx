import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Calendar,
  Check,
  FolderPlus,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { type StageGroup } from '../lib/contentLoader';
import {
  addDaysToDateStr,
  formatGoalDateJa,
  getTodayDateStr,
} from '../lib/goalCalculator';
import {
  getGroupColorTheme,
  GROUP_COLOR_LIST,
} from '../lib/groupColors';
import {
  buildMoshi2025K1JanGroup,
  MOSHI_2025_K1_JAN_GROUP_ID,
} from '../lib/presetGroups';
import {
  expandStepRangesToStepIds,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import type {
  GroupAssignment,
  GroupColorKey,
  StepRange,
  TeacherGroup,
  UserAccount,
} from '../types/curriculum';
import {
  getFullStageRange,
  MAX_STEP_RANGES,
  WizardRangePicker,
  WizardSubjectPicker,
} from './StepRangeWizardSteps';

export interface ClassGroupOption {
  label: string;
  members: UserAccount[];
}

interface TeacherGroupManagerModalProps {
  teacher: UserAccount;
  students: UserAccount[];
  classGroups: ClassGroupOption[];
  groups: TeacherGroup[];
  /** 左サイドバー名簿でチェック選択した生徒をそのままグループへ振り分けたいときに渡す */
  preselectedStudentIds?: string[];
  onSaveGroup: (group: TeacherGroup) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onClose: () => void;
}

type ModalView = 'list' | 'edit' | 'assignment';
type AssignWizardStep = 'meta' | 'subject' | 'range' | 'more';

function createGroupId(): string {
  const rand = Math.random().toString(36).slice(2, 6);
  return `grp-${Date.now()}-${rand}`;
}

export function TeacherGroupManagerModal({
  teacher,
  students,
  classGroups,
  groups,
  preselectedStudentIds,
  onSaveGroup,
  onDeleteGroup,
  onClose,
}: TeacherGroupManagerModalProps) {
  const [view, setView] = useState<ModalView>('list');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // --- Edit / Create Group State ---
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [teacherName, setTeacherName] = useState(teacher.name);
  const [subjectLabel, setSubjectLabel] = useState('');
  const [color, setColor] = useState<GroupColorKey>('indigo');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');

  // --- Assignment Wizard State ---
  const [assignGroupId, setAssignGroupId] = useState<string | null>(null);
  const [assignStep, setAssignStep] = useState<AssignWizardStep>('meta');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDueDate, setAssignDueDate] = useState(addDaysToDateStr(14));
  const [useDueDate, setUseDueDate] = useState(true);
  const [assignDisallowSelfStudy, setAssignDisallowSelfStudy] = useState(false);
  const [assignRanges, setAssignRanges] = useState<StepRange[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<StageGroup>('高校 数学Ⅰ');

  const validPreselectedIds = useMemo(
    () =>
      (preselectedStudentIds ?? []).filter((id) =>
        students.some((s) => s.id === id)
      ),
    [preselectedStudentIds, students]
  );

  const memberSet = useMemo(() => new Set(memberIds), [memberIds]);
  const assignTargetGroup = useMemo(
    () => groups.find((g) => g.id === assignGroupId) ?? null,
    [groups, assignGroupId]
  );

  const pickNextAutoColor = (): GroupColorKey => {
    const used = new Set(groups.map((g) => g.color));
    const unused = GROUP_COLOR_LIST.find((c) => !used.has(c.key));
    return unused ? unused.key : GROUP_COLOR_LIST[groups.length % GROUP_COLOR_LIST.length].key;
  };

  const openCreateGroup = (initialMembers: string[] = []) => {
    setEditingGroupId(null);
    setGroupName('');
    setTeacherName(teacher.name);
    setSubjectLabel('');
    setColor(pickNextAutoColor());
    setMemberIds(initialMembers);
    setMemberSearch('');
    setErrorMsg(null);
    setView('edit');
  };

  const openEditGroup = (grp: TeacherGroup) => {
    setEditingGroupId(grp.id);
    setGroupName(grp.name);
    setTeacherName(grp.teacherName || teacher.name);
    setSubjectLabel(grp.subjectLabel || '');
    setColor(grp.color || 'indigo');
    setMemberIds(grp.memberStudentIds ?? []);
    setMemberSearch('');
    setErrorMsg(null);
    setView('edit');
  };

  const openAssignmentEditor = (grp: TeacherGroup) => {
    setAssignGroupId(grp.id);
    setAssignStep('meta');
    setAssignTitle(grp.assignment?.title || `${grp.name} 課題`);
    setAssignDueDate(grp.assignment?.dueDate || addDaysToDateStr(14));
    setUseDueDate(grp.assignment ? Boolean(grp.assignment.dueDate) : true);
    setAssignDisallowSelfStudy(Boolean(grp.assignment?.disallowSelfStudy));
    setAssignRanges(grp.assignment?.ranges ?? []);
    setSelectedSubject('高校 数学Ⅰ');
    setErrorMsg(null);
    setView('assignment');
  };

  const toggleMember = (studentId: string) => {
    setMemberIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const toggleClassMembers = (classMemberIds: string[]) => {
    const allIn =
      classMemberIds.length > 0 && classMemberIds.every((id) => memberSet.has(id));
    setMemberIds((prev) => {
      const next = new Set(prev);
      if (allIn) {
        classMemberIds.forEach((id) => next.delete(id));
      } else {
        classMemberIds.forEach((id) => next.add(id));
      }
      return Array.from(next);
    });
  };

  const hasMoshiPreset = useMemo(
    () => groups.some((g) => g.id === MOSHI_2025_K1_JAN_GROUP_ID),
    [groups]
  );

  const handleAddMoshiPresetGroup = async () => {
    if (saving || hasMoshiPreset) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const preset = buildMoshi2025K1JanGroup(teacher);
      await onSaveGroup(preset);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `模試対策グループの作成に失敗しました: ${err.message}`
          : '模試対策グループの作成に失敗しました。'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddPreselected = async (grp: TeacherGroup) => {
    if (validPreselectedIds.length === 0 || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const merged = Array.from(
        new Set([...(grp.memberStudentIds ?? []), ...validPreselectedIds])
      ).slice(0, 500);
      await onSaveGroup({
        ...grp,
        memberStudentIds: merged,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'グループへの追加に失敗しました。'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGroupForm = async () => {
    const cleanName = groupName.trim().slice(0, 80);
    const cleanTeacher = teacherName.trim().slice(0, 100) || teacher.name;
    const cleanSubject = subjectLabel.trim().slice(0, 60);
    if (!cleanName) {
      setErrorMsg('グループ名を入力してください。');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const existing = editingGroupId
        ? groups.find((g) => g.id === editingGroupId)
        : null;
      const now = new Date().toISOString();
      const nextGroup: TeacherGroup = {
        id: existing ? existing.id : createGroupId(),
        name: cleanName,
        teacherUid: existing?.teacherUid || teacher.id,
        teacherName: cleanTeacher,
        ...(cleanSubject ? { subjectLabel: cleanSubject } : {}),
        color,
        memberStudentIds: Array.from(new Set(memberIds)).slice(0, 500),
        ...(existing?.assignment ? { assignment: existing.assignment } : {}),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await onSaveGroup(nextGroup);
      setView('list');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'グループの保存に失敗しました。'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async (groupId: string) => {
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await onDeleteGroup(groupId);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'グループの削除に失敗しました。'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- Assignment Wizard Helpers ---
  const addedStageSet = useMemo(() => {
    const s = new Set<StageGroup>();
    for (const r of assignRanges) {
      s.add(summarizeStepRange(r).startStage as StageGroup);
    }
    return s;
  }, [assignRanges]);

  const totalUniqueAssignSteps = useMemo(
    () => expandStepRangesToStepIds(assignRanges).length,
    [assignRanges]
  );

  const handleAddAssignRange = (
    startStepId: string,
    endStepId: string,
    autoLabel: string
  ) => {
    const sum = summarizeStepRange({ startStepId, endStepId, label: autoLabel });
    setAssignRanges((prev) => [
      ...prev.slice(0, MAX_STEP_RANGES - 1),
      {
        startStepId: sum.startStepId,
        endStepId: sum.endStepId,
        label: autoLabel.slice(0, 40),
      },
    ]);
    setAssignStep('more');
  };

  const handleToggleWholeStage = (stage: StageGroup) => {
    const full = getFullStageRange(stage);
    if (!full) return;
    setAssignRanges((prev) => {
      const hasStage = prev.some(
        (r) => summarizeStepRange(r).startStage === stage
      );
      if (hasStage) {
        return prev.filter((r) => summarizeStepRange(r).startStage !== stage);
      }
      return [...prev, full].slice(0, MAX_STEP_RANGES);
    });
  };

  const handleQuickAddWholeStages = (stages: StageGroup[]) => {
    setAssignRanges((prev) => {
      const existingStages = new Set(
        prev.map((r) => summarizeStepRange(r).startStage as StageGroup)
      );
      const next = [...prev];
      for (const st of stages) {
        if (existingStages.has(st)) continue;
        const full = getFullStageRange(st);
        if (full && next.length < MAX_STEP_RANGES) {
          next.push(full);
          existingStages.add(st);
        }
      }
      return next;
    });
  };

  const handleSaveAssignment = async () => {
    if (!assignTargetGroup || assignRanges.length === 0 || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const sameDisallowMode =
        assignDisallowSelfStudy === Boolean(assignTargetGroup.assignment?.disallowSelfStudy);
      const assignment: GroupAssignment = {
        title: assignTitle.trim().slice(0, 80) || `${assignTargetGroup.name} 課題`,
        ...(useDueDate && assignDueDate ? { dueDate: assignDueDate } : {}),
        ranges: assignRanges,
        ...(assignDisallowSelfStudy ? { disallowSelfStudy: true } : {}),
        ...(sameDisallowMode && assignTargetGroup.assignment?.selfStudyBlockedStudentIds?.length
          ? { selfStudyBlockedStudentIds: assignTargetGroup.assignment.selfStudyBlockedStudentIds }
          : {}),
        ...(sameDisallowMode && assignTargetGroup.assignment?.selfStudyAllowedStudentIds?.length
          ? { selfStudyAllowedStudentIds: assignTargetGroup.assignment.selfStudyAllowedStudentIds }
          : {}),
        updatedBy: assignTargetGroup.teacherName || teacher.name,
        updatedAt: new Date().toISOString(),
      };
      await onSaveGroup({
        ...assignTargetGroup,
        assignment,
        updatedAt: new Date().toISOString(),
      });
      setView('list');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '課題の保存に失敗しました。'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleClearAssignment = async () => {
    if (!assignTargetGroup || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const nextGroup: TeacherGroup = {
        ...assignTargetGroup,
        updatedAt: new Date().toISOString(),
      };
      delete nextGroup.assignment;
      await onSaveGroup(nextGroup);
      setView('list');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '課題の解除に失敗しました。'
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredClassGroupsForEdit = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return classGroups
      .map((cg) => ({
        label: cg.label,
        members: cg.members.filter((s) => {
          if (!q) return true;
          const hay = `${s.name} ${s.classLabel} ${cg.label} ${s.studentNumber ?? ''}番`.toLowerCase();
          return hay.includes(q);
        }),
      }))
      .filter((cg) => cg.members.length > 0);
  }, [classGroups, memberSearch]);

  const previewTheme = getGroupColorTheme(color);
  const assignTheme = getGroupColorTheme(assignTargetGroup?.color);
  const todayStr = getTodayDateStr();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="グループ管理・課題設定"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/90 px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {view !== 'list' && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setView('list');
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
                title="グループ一覧へ戻る"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-base font-black text-slate-900">
                {view === 'list'
                  ? '生徒グループ管理・グループ別課題'
                  : view === 'edit'
                    ? editingGroupId
                      ? 'グループ設定・メンバー振り分け'
                      : '新しいグループを作成'
                    : `課題・宿題を設定：${assignTargetGroup?.name || ''}`}
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                {view === 'list'
                  ? '教科担当ごとにグループを作成・色分けし、課題を出せます（生徒は複数グループ所属OK）'
                  : view === 'edit'
                    ? '生徒は他の先生・他の教科のグループと重複して所属できます'
                    : `担当：${assignTargetGroup?.teacherName || teacher.name}（生徒画面に色分け表示されます）`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-800"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="border-b border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* === VIEW 1: GROUP LIST === */}
          {view === 'list' && (
            <div className="space-y-4">
              {/* Preselected students quick assign banner (from left roster checkboxes) */}
              {validPreselectedIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/80 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-teal-950">
                    <UserPlus className="h-4 w-4 text-teal-700" />
                    <span>
                      名簿で選択中の <strong className="font-mono">{validPreselectedIds.length}名</strong> をグループへ振り分けられます
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateGroup(validPreselectedIds)}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-teal-800"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    <span>この{validPreselectedIds.length}名で新規グループ作成</span>
                  </button>
                </div>
              )}

              {/* Top Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  登録済みグループ：{groups.length}件
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {!hasMoshiPreset && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleAddMoshiPresetGroup}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-800 shadow-2xs transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                      title="2025年度 高1・1月進研模試（全6大問・50ステップ）の対策グループを追加します"
                    >
                      <BookMarked className="h-3.5 w-3.5" />
                      <span>高1 1月進研模試対策を追加</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openCreateGroup(validPreselectedIds)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>新しいグループを作成</span>
                  </button>
                </div>
              </div>

              {groups.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
                  <Users className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    まだカスタムグループがありません
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    「数学Ⅰ（益子）」「数学A（佐藤）」「補習グループ」など教科担当ごとにグループを作成し、色分けして課題を出せます。
                  </p>
                  <button
                    type="button"
                    onClick={() => openCreateGroup(validPreselectedIds)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-black text-white transition hover:bg-teal-800"
                  >
                    <FolderPlus className="h-4 w-4" />
                    <span>最初のグループを作成する</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {groups.map((grp) => {
                    const theme = getGroupColorTheme(grp.color);
                    const memberCount = (grp.memberStudentIds ?? []).filter((id) =>
                      students.some((s) => s.id === id)
                    ).length;
                    const assignSteps = grp.assignment?.ranges?.length
                      ? expandStepRangesToStepIds(grp.assignment.ranges).length
                      : 0;
                    const isDeleting = confirmDeleteId === grp.id;

                    return (
                      <div
                        key={grp.id}
                        className={`rounded-2xl border-2 bg-white p-4 transition ${theme.cardBorder}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-black ${theme.badgeSolid}`}
                              >
                                <span>{grp.teacherName}</span>
                                {grp.subjectLabel && (
                                  <span className="opacity-85">・{grp.subjectLabel}</span>
                                )}
                              </span>
                              <h3 className="text-sm font-black text-slate-900">
                                {grp.name}
                              </h3>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                                {memberCount}名
                              </span>
                            </div>

                            {/* Current Assignment Preview */}
                            <div className="mt-2.5">
                              {grp.assignment && assignSteps > 0 ? (
                                <div
                                  className={`inline-flex flex-wrap items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${theme.badgeSoft}`}
                                >
                                  <BookMarked className="h-3.5 w-3.5 shrink-0" />
                                  <span className="font-black">
                                    宿題：{grp.assignment.title}
                                  </span>
                                  <span className="font-mono text-[11px] font-bold">
                                    全{assignSteps} STEP
                                  </span>
                                  {grp.assignment.dueDate && (
                                    <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold">
                                      期限 {formatGoalDateJa(grp.assignment.dueDate)}
                                    </span>
                                  )}
                                  {grp.assignment.disallowSelfStudy && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                                      <Lock className="h-2.5 w-2.5" />
                                      自習禁止
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs font-medium text-slate-400">
                                  現在このグループに出されている課題はありません
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {validPreselectedIds.length > 0 && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleQuickAddPreselected(grp)}
                                className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-2.5 py-1.5 text-[11px] font-black text-white transition hover:bg-teal-800 disabled:opacity-50"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                <span>選択{validPreselectedIds.length}名を追加</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openAssignmentEditor(grp)}
                              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black transition ${theme.badgeSolid} hover:opacity-90`}
                            >
                              <BookMarked className="h-3.5 w-3.5" />
                              <span>{grp.assignment ? '課題を編集' : '課題を出す'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditGroup(grp)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>メンバー・設定</span>
                            </button>
                            {isDeleting ? (
                              <div className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2 py-1">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleDeleteConfirmed(grp.id)}
                                  className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-black text-white hover:bg-rose-700"
                                >
                                  削除確定
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 text-[11px] font-bold text-slate-600"
                                >
                                  戻す
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(grp.id)}
                                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                title="このグループを削除"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* === VIEW 2: CREATE / EDIT GROUP & MEMBERS === */}
          {view === 'edit' && (
            <div className="space-y-5">
              {/* Basic Meta */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    グループ名 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="例：高1 数学Ⅰ（習熟）、数A補習"
                    maxLength={80}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      担当教員名
                    </label>
                    <input
                      type="text"
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      placeholder="例：益子"
                      maxLength={100}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      教科メモ（任意）
                    </label>
                    <input
                      type="text"
                      value={subjectLabel}
                      onChange={(e) => setSubjectLabel(e.target.value)}
                      placeholder="例：数学Ⅰ"
                      maxLength={60}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Color Picker + Live Badge Preview */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    生徒画面での識別カラー（どの先生の宿題か一目でわかります）
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${previewTheme.badgeSolid}`}
                  >
                    <span>{teacherName.trim() || teacher.name}</span>
                    <span>｜</span>
                    <span>{groupName.trim() || 'グループ名'}</span>
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {GROUP_COLOR_LIST.map((theme) => {
                    const active = color === theme.key;
                    return (
                      <button
                        key={theme.key}
                        type="button"
                        onClick={() => setColor(theme.key)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? `${theme.tabActive} scale-105`
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`h-3 w-3 rounded-full ${
                            active ? 'bg-white' : theme.dot
                          }`}
                        />
                        <span>{theme.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Student Member Selector (Class Quick Chips + Search + Checkboxes) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900">
                    所属メンバーを選択（現在 <span className="font-mono text-teal-700">{memberIds.length}</span> 名選択中）
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setMemberIds(students.map((s) => s.id))}
                      className="font-bold text-teal-700 hover:underline"
                    >
                      全員選択
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setMemberIds([])}
                      className="font-bold text-slate-500 hover:underline"
                    >
                      すべて解除
                    </button>
                  </div>
                </div>

                {/* Quick Class Toggle Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {classGroups.map((cg) => {
                    const ids = cg.members.map((m) => m.id);
                    const checkedCnt = ids.filter((id) => memberSet.has(id)).length;
                    const allChecked = ids.length > 0 && checkedCnt === ids.length;
                    return (
                      <button
                        key={cg.label}
                        type="button"
                        onClick={() => toggleClassMembers(ids)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          allChecked
                            ? `${previewTheme.tabActive}`
                            : checkedCnt > 0
                              ? `${previewTheme.badgeSoft}`
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {allChecked && <Check className="h-3.5 w-3.5" />}
                        <span>{cg.label}</span>
                        <span className="font-mono text-[10px] opacity-85">
                          ({checkedCnt}/{ids.length})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="生徒名・クラス・出席番号で絞り込み..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-8 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                  {memberSearch && (
                    <button
                      type="button"
                      onClick={() => setMemberSearch('')}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Individual Student Grid by Class */}
                <div className="max-h-64 space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-3">
                  {filteredClassGroupsForEdit.map((cg) => (
                    <div key={cg.label}>
                      <div className="mb-1.5 text-[11px] font-black text-slate-500">
                        {cg.label}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {cg.members.map((stu) => {
                          const checked = memberSet.has(stu.id);
                          return (
                            <label
                              key={stu.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                                checked
                                  ? `${previewTheme.cardBorder} ${previewTheme.cardBg} font-bold text-slate-900`
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleMember(stu.id)}
                                className="h-3.5 w-3.5 shrink-0 accent-teal-700"
                              />
                              <span className="truncate">
                                {typeof stu.studentNumber === 'number'
                                  ? `${String(stu.studentNumber).padStart(2, '0')} `
                                  : ''}
                                {stu.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === VIEW 3: GROUP ASSIGNMENT WIZARD === */}
          {view === 'assignment' && assignTargetGroup && (
            <div className="space-y-4">
              {/* Group Banner */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 ${assignTheme.badgeSoft}`}
              >
                <div className="flex items-center gap-2 text-xs font-black">
                  <span className={`h-3 w-3 rounded-full ${assignTheme.dot}`} />
                  <span>
                    {assignTargetGroup.teacherName} ｜ {assignTargetGroup.name}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold">
                  対象 {assignTargetGroup.memberStudentIds.length}名・現在 {totalUniqueAssignSteps} STEP
                </span>
              </div>

              {assignStep === 'meta' && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      課題・宿題のタイトル
                    </label>
                    <input
                      type="text"
                      value={assignTitle}
                      onChange={(e) => setAssignTitle(e.target.value)}
                      placeholder="例：冬休み課題、中間テスト対策"
                      maxLength={80}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={useDueDate}
                        onChange={(e) => setUseDueDate(e.target.checked)}
                        className="h-4 w-4 accent-teal-700"
                      />
                      <Calendar className="h-3.5 w-3.5 text-teal-700" />
                      <span>提出期限を設定する</span>
                    </label>
                    {useDueDate && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <input
                          type="date"
                          value={assignDueDate}
                          min={todayStr}
                          onChange={(e) => setAssignDueDate(e.target.value)}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { label: '3日後', days: 3 },
                            { label: '1週間後', days: 7 },
                            { label: '2週間後', days: 14 },
                          ].map((preset) => (
                            <button
                              key={preset.days}
                              type="button"
                              onClick={() =>
                                setAssignDueDate(addDaysToDateStr(preset.days))
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* このグループ課題区間のみ自習モード禁止トグル */}
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3.5 text-xs transition ${
                      assignDisallowSelfStudy
                        ? 'border-rose-300 bg-rose-50/80 text-rose-950'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={assignDisallowSelfStudy}
                      onChange={(e) => setAssignDisallowSelfStudy(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-rose-600"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 font-black">
                        <Lock className="h-3.5 w-3.5 text-rose-600" />
                        <span>この課題区間のみ自習モードを禁止する（先生確認必須）</span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium opacity-80">
                        ONにすると、この課題に含まれるステップでは生徒の自己採点提出ができなくなります（区間外や中学復習は通常通り自習モードのままです）。
                      </p>
                    </div>
                  </label>

                  {assignRanges.length > 0 && (
                    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5">
                      <div className="text-xs font-bold text-slate-700">
                        設定済みの範囲（{assignRanges.length}区間・合計 {totalUniqueAssignSteps} STEP）
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {assignRanges.map((r, idx) => {
                          const s = summarizeStepRange(r);
                          return (
                            <span
                              key={`${r.startStepId}-${r.endStepId}-${idx}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800"
                            >
                              <span>
                                {s.label}（S{s.startStepNumber}〜{s.endStepNumber}）
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignRanges((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="text-slate-400 hover:text-rose-600"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {assignStep === 'subject' && (
                <WizardSubjectPicker
                  accent="indigo"
                  addedStages={addedStageSet}
                  onSelectSubject={(stage) => {
                    setSelectedSubject(stage);
                    setAssignStep('range');
                  }}
                  onToggleWholeStage={handleToggleWholeStage}
                  onQuickAddWholeStages={handleQuickAddWholeStages}
                />
              )}

              {assignStep === 'range' && (
                <WizardRangePicker
                  stage={selectedSubject}
                  accent="indigo"
                  onConfirmRange={handleAddAssignRange}
                />
              )}

              {assignStep === 'more' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="text-xs font-black text-slate-900">
                      選択中の課題範囲（合計 {totalUniqueAssignSteps} STEP）
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      {assignRanges.map((r, idx) => {
                        const s = summarizeStepRange(r);
                        return (
                          <div
                            key={`${r.startStepId}-${r.endStepId}-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900">
                                {s.label}
                              </span>
                              <span className="ml-2 font-mono text-[11px] font-bold text-teal-700">
                                STEP {s.startStepNumber}〜{s.endStepNumber}（{s.stepCount}個）
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setAssignRanges((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {assignRanges.length < MAX_STEP_RANGES && (
                    <button
                      type="button"
                      onClick={() => setAssignStep('subject')}
                      className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 py-3 text-xs font-black text-indigo-800 transition hover:bg-indigo-100/70"
                    >
                      <Plus className="h-4 w-4" />
                      <span>別の教科・単元の範囲をさらに追加する（数Ⅰ＋数Aなど）</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/90 px-5 py-3.5">
          {view === 'list' && (
            <div className="flex w-full items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                閉じる
              </button>
            </div>
          )}

          {view === 'edit' && (
            <>
              <button
                type="button"
                onClick={() => setView('list')}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                キャンセル
              </button>
              <button
                type="button"
                disabled={saving || !groupName.trim()}
                onClick={() => void handleSaveGroupForm()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{saving ? '保存中...' : 'この内容で保存する'}</span>
              </button>
            </>
          )}

          {view === 'assignment' && assignTargetGroup && (
            <>
              <div className="flex items-center gap-2">
                {assignTargetGroup.assignment && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleClearAssignment()}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                  >
                    課題を解除
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {assignStep === 'meta' && (
                  <>
                    {assignRanges.length > 0 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSaveAssignment()}
                        className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-black text-white hover:bg-teal-800"
                      >
                        このまま保存（{totalUniqueAssignSteps} STEP）
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAssignStep('subject')}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black text-white hover:bg-slate-800"
                    >
                      <span>教科・範囲を選ぶ</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {assignStep === 'subject' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAssignStep('meta')}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
                    >
                      戻る
                    </button>
                    {assignRanges.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAssignStep('more')}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
                      >
                        <span>確認へ進む（{totalUniqueAssignSteps} STEP）</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </>
                )}

                {assignStep === 'range' && (
                  <button
                    type="button"
                    onClick={() => setAssignStep('subject')}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
                  >
                    教科を選び直す
                  </button>
                )}

                {assignStep === 'more' && (
                  <button
                    type="button"
                    disabled={saving || assignRanges.length === 0}
                    onClick={() => void handleSaveAssignment()}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black text-white shadow-xs transition disabled:opacity-50 ${assignTheme.badgeSolid} hover:opacity-90`}
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {saving
                        ? '保存中...'
                        : `${assignTargetGroup.name} へ課題を配信（${totalUniqueAssignSteps} STEP）`}
                    </span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
