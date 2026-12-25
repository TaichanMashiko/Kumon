import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Lock,
  Search,
  Unlock,
  User,
  Users,
  X,
} from 'lucide-react';
import { getStepSummary, MICRO_STEPS_BY_ID, resolveStepId } from '../lib/contentLoader';
import { getGroupColorTheme } from '../lib/groupColors';
import type { ProgressMap } from '../lib/store';
import {
  expandStepRangesToStepIds,
  isGroupAssignmentSelfStudyDisallowedForStudent,
} from '../lib/testScopeUtils';
import type { TeacherGroup, UserAccount } from '../types/curriculum';

export interface SessionGradedEntry {
  stepNumber: number;
  passed: boolean;
  accuracyPercent: number;
  gradedAtMs: number;
}

interface GroupGradingRosterCardProps {
  group: TeacherGroup;
  members: UserAccount[];
  progressStore: ProgressMap;
  recentlyGradedByStudent: Record<string, SessionGradedEntry>;
  activeView: 'list' | 'analytics';
  onChangeView: (view: 'list' | 'analytics') => void;
  onStartGrading: (studentId: string) => void;
  onSelectStudent: (studentId: string) => void;
  onUpdateGroupSelfStudy: (
    group: TeacherGroup,
    targetStudentIds: string[],
    allowSelfStudy: boolean
  ) => Promise<void>;
  onOpenGroupManager: () => void;
}

function getShortClassLabel(u: UserAccount): string {
  if (u.grade && u.classNumber) {
    const shortGrade = u.grade
      .replace('高校', '高')
      .replace('中学', '中')
      .replace('小学', '小')
      .replace('年', '');
    return `${shortGrade}-${u.classNumber}`;
  }
  return u.classLabel || '';
}

export function GroupGradingRosterCard({
  group,
  members,
  progressStore,
  recentlyGradedByStudent,
  activeView,
  onChangeView,
  onStartGrading,
  onSelectStudent,
  onUpdateGroupSelfStudy,
  onOpenGroupManager,
}: GroupGradingRosterCardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'number' | 'remaining' | 'recent'>('number');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [savingSelfStudy, setSavingSelfStudy] = useState(false);

  const hasAssignment = Boolean(group.assignment?.ranges?.length);

  const theme = getGroupColorTheme(group.color);

  const assignmentStepIds = useMemo(() => {
    if (!group.assignment?.ranges?.length) return [];
    return expandStepRangesToStepIds(group.assignment.ranges);
  }, [group.assignment]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const m of members) {
      const lbl = getShortClassLabel(m);
      if (lbl) set.add(lbl);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [members]);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return members
      .map((stu) => {
        const prog = progressStore[stu.id];
        const completedSet = new Set(
          (prog?.completedStepIds ?? []).map((id) => resolveStepId(id))
        );

        let completedInGroup = 0;
        let nextStepId: string | null = null;
        if (assignmentStepIds.length > 0) {
          for (const sid of assignmentStepIds) {
            if (completedSet.has(sid)) {
              completedInGroup += 1;
            } else if (!nextStepId) {
              nextStepId = sid;
            }
          }
        }

        const liveViewingStepId =
          prog?.activeViewingStepId &&
          MICRO_STEPS_BY_ID[resolveStepId(prog.activeViewingStepId)]
            ? resolveStepId(prog.activeViewingStepId)
            : null;
        const targetStepId =
          liveViewingStepId ??
          nextStepId ??
          (prog ? resolveStepId(prog.currentStepId) : null);
        const targetSummary = targetStepId ? getStepSummary(targetStepId) : null;
        const retryVariant =
          targetStepId && prog?.activeVariantByStep
            ? prog.activeVariantByStep[targetStepId] ?? 0
            : 0;

        const latestApp = prog?.approvals?.[0] ?? null;
        const latestAppMs = latestApp ? Date.parse(latestApp.approvedAt) || 0 : 0;
        const shortClass = getShortClassLabel(stu);

        const globalSelfOn = Boolean(prog?.selfStudyEnabled);
        const groupAssignmentSelfStudyAllowed = hasAssignment
          ? !isGroupAssignmentSelfStudyDisallowedForStudent(group.assignment, stu.id)
          : globalSelfOn;

        return {
          student: stu,
          shortClass,
          globalSelfOn,
          groupAssignmentSelfStudyAllowed,
          completedInGroup,
          totalInGroup: assignmentStepIds.length,
          remainingInGroup:
            assignmentStepIds.length > 0
              ? assignmentStepIds.length - completedInGroup
              : 0,
          isAllDoneInGroup:
            assignmentStepIds.length > 0 &&
            completedInGroup >= assignmentStepIds.length,
          hasLiveViewingStep: Boolean(liveViewingStepId),
          targetSummary,
          retryVariant,
          latestAppMs,
          sessionGraded: recentlyGradedByStudent[stu.id] ?? null,
        };
      })
      .filter((row) => {
        if (classFilter !== 'ALL' && row.shortClass !== classFilter) return false;
        if (!q) return true;
        const hay = `${row.student.name} ${row.student.classLabel} ${row.shortClass} ${row.student.studentNumber ?? ''}番`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sortMode === 'remaining') {
          if (b.remainingInGroup !== a.remainingInGroup) {
            return b.remainingInGroup - a.remainingInGroup;
          }
        } else if (sortMode === 'recent') {
          const aMs = Math.max(a.sessionGraded?.gradedAtMs ?? 0, a.latestAppMs);
          const bMs = Math.max(b.sessionGraded?.gradedAtMs ?? 0, b.latestAppMs);
          if (bMs !== aMs) return bMs - aMs;
        }
        const clsCmp = a.shortClass.localeCompare(b.shortClass, 'ja');
        if (clsCmp !== 0) return clsCmp;
        const numCmp =
          (a.student.studentNumber ?? 999) - (b.student.studentNumber ?? 999);
        if (numCmp !== 0) return numCmp;
        return a.student.name.localeCompare(b.student.name, 'ja');
      });
  }, [
    members,
    progressStore,
    assignmentStepIds,
    recentlyGradedByStudent,
    searchQuery,
    classFilter,
    sortMode,
    hasAssignment,
    group.assignment,
  ]);

  const assignmentAllowedCount = useMemo(
    () => rows.filter((r) => r.groupAssignmentSelfStudyAllowed).length,
    [rows]
  );
  const visibleStudentIds = useMemo(
    () => rows.map((r) => r.student.id),
    [rows]
  );
  const isFiltered = classFilter !== 'ALL' || searchQuery.trim().length > 0;

  const handleUpdateSelfStudy = async (targetIds: string[], allow: boolean) => {
    if (!hasAssignment || savingSelfStudy || targetIds.length === 0) return;
    setSavingSelfStudy(true);
    try {
      await onUpdateGroupSelfStudy(group, targetIds, allow);
    } finally {
      setSavingSelfStudy(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      {/* Compact Group Header Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${theme.cardBg} ${theme.cardBorder}`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={`h-3 w-3 shrink-0 rounded-full ${theme.dot}`} />
          <h2 className="truncate text-base font-black text-slate-900">
            {group.name}
          </h2>
          <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-xs font-black text-slate-700 ring-1 ring-slate-200/80">
            {members.length}名
          </span>
          {group.assignment && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200/80">
              <BookMarked className="h-3 w-3 text-slate-500" />
              <span>
                {group.assignment.title}（全{assignmentStepIds.length}STEP）
              </span>
            </span>
          )}
          {hasAssignment && members.length > 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-black ${
                assignmentAllowedCount === 0
                  ? 'bg-rose-600 text-white'
                  : assignmentAllowedCount === rows.length
                    ? 'bg-blue-600 text-white'
                    : 'bg-amber-100 text-amber-950 ring-1 ring-amber-300'
              }`}
              title="このグループの課題区間限定の自習許可状況（通常進度や他グループには影響しません）"
            >
              {assignmentAllowedCount === 0 ? (
                <>
                  <Lock className="h-3 w-3" />
                  <span>この課題のみ自習禁止（全員）</span>
                </>
              ) : assignmentAllowedCount === rows.length ? (
                <>
                  <Unlock className="h-3 w-3" />
                  <span>この課題のみ自習許可（全員）</span>
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  <span>
                    この課題の自習：許可{assignmentAllowedCount}名／禁止
                    {rows.length - assignmentAllowedCount}名
                  </span>
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Toggle: Clean Grading List vs Overview Analytics */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => onChangeView('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                activeView === 'list'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>〇付けリスト</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('analytics')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                activeView === 'analytics'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>全体分析</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenGroupManager}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-900 hover:text-white"
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span>メンバー・課題設定</span>
          </button>
        </div>
      </div>

      {/* Member Grading List Body */}
      {activeView === 'list' && (
        <div>
          {members.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Users className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2.5 text-sm font-bold text-slate-700">
                このグループにはまだ生徒が振り分けられていません
              </p>
              <p className="mt-1 text-xs text-slate-500">
                「メンバー・課題設定」からクラスや生徒を追加すると、ここに〇付け用のメンバー一覧が表示されます。
              </p>
              <button
                type="button"
                onClick={onOpenGroupManager}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
              >
                <FolderKanban className="h-4 w-4" />
                <span>メンバーを振り分ける</span>
              </button>
            </div>
          ) : (
            <>
              {/* Compact Search + Class Filter + Sort Row */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5">
                <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="名前・出席番号で絞り込み..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pr-8 pl-8 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {classOptions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setClassFilter('ALL')}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          classFilter === 'ALL'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        全組
                      </button>
                      {classOptions.map((cls) => (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => setClassFilter(cls)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            classFilter === cls
                              ? 'bg-slate-900 text-white'
                              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {cls}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
                    {(
                      [
                        { id: 'number', label: '番号順' },
                        { id: 'remaining', label: '未完了順' },
                        { id: 'recent', label: '直近順' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSortMode(s.id)}
                        className={`rounded-md px-2 py-1 transition ${
                          sortMode === s.id
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {/* Group-Assignment-Only Bulk Self-Study Controls */}
                  {hasAssignment && rows.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-1.5 text-[11px]">
                      <span className="font-black text-blue-950">
                        {isFiltered ? `表示中${rows.length}名` : 'グループ全員'}・この課題のみ自習
                        <span className="ml-1 font-mono text-[10px] text-blue-700">
                          (許可 {assignmentAllowedCount}/{rows.length})
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={savingSelfStudy}
                        onClick={() => void handleUpdateSelfStudy(visibleStudentIds, true)}
                        className="rounded-md bg-blue-600 px-2.5 py-0.5 text-[10.5px] font-black text-white shadow-2xs transition hover:bg-blue-700 disabled:opacity-50"
                        title={`「${group.name}」の課題区間のみ自習を許可します（通常進度や他グループの自習設定は変わりません）`}
                      >
                        一括許可
                      </button>
                      <button
                        type="button"
                        disabled={savingSelfStudy}
                        onClick={() => void handleUpdateSelfStudy(visibleStudentIds, false)}
                        className="rounded-md bg-rose-600 px-2.5 py-0.5 text-[10.5px] font-black text-white shadow-2xs transition hover:bg-rose-700 disabled:opacity-50"
                        title={`「${group.name}」の課題区間のみ自習禁止（先生確認必須）にします（通常進度や他グループの自習設定は変わりません）`}
                      >
                        一括禁止
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* First-time-friendly scope clarification note */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-5 py-2 text-[11px]">
                {hasAssignment ? (
                  <span className="font-medium text-slate-500">
                    ※ この画面の自習設定は{' '}
                    <strong className="font-bold text-slate-800">
                      「{group.name}」の課題範囲（全{assignmentStepIds.length}STEP）のみ
                    </strong>{' '}
                    に適用されます（生徒の通常進度や他グループの自習権利には影響しません）。
                  </span>
                ) : (
                  <span className="font-medium text-amber-800">
                    ※ 課題範囲を設定すると、このグループ課題限定の自習許可／禁止を生徒別・一括で切り替えられます。
                  </span>
                )}
              </div>

              {/* Clean Scannable Member List */}
              {rows.length === 0 ? (
                <div className="py-12 text-center text-xs font-bold text-slate-400">
                  条件に一致する生徒が見つかりません。
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {rows.map((row) => {
                    const pct =
                      row.totalInGroup > 0
                        ? Math.round((row.completedInGroup / row.totalInGroup) * 100)
                        : 0;

                    return (
                      <div
                        key={row.student.id}
                        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition hover:bg-slate-50/90 ${
                          row.sessionGraded ? 'bg-emerald-50/30' : 'bg-white'
                        }`}
                      >
                        {/* Left: Class / Number / Student Name */}
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="flex shrink-0 items-center gap-1.5">
                            {row.shortClass && (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                                {row.shortClass}
                              </span>
                            )}
                            {typeof row.student.studentNumber === 'number' && (
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-black text-white">
                                {String(row.student.studentNumber).padStart(2, '0')}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-black text-slate-900">
                                {row.student.name}
                              </span>

                              {/* Target / Live Active Step Badge */}
                              {row.targetSummary && (
                                <span
                                  className={`inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ring-1 ${
                                    row.hasLiveViewingStep
                                      ? 'bg-emerald-50 text-emerald-950 ring-emerald-300'
                                      : 'bg-teal-50 text-teal-900 ring-teal-200/80'
                                  }`}
                                >
                                  {row.hasLiveViewingStep && (
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                                  )}
                                  <span className="shrink-0 font-mono font-black">
                                    {row.hasLiveViewingStep ? '取組中 ' : ''}S
                                    {row.targetSummary.index + 1}
                                  </span>
                                  <span className="max-w-[155px] truncate">
                                    {row.targetSummary.title}
                                  </span>
                                </span>
                              )}

                              {row.isAllDoneInGroup && (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3" />
                                  課題完了
                                </span>
                              )}

                              {row.retryVariant > 0 && (
                                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-black text-amber-900">
                                  やり直し #{row.retryVariant}
                                </span>
                              )}

                              {row.sessionGraded && (
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-black ${
                                    row.sessionGraded.passed
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-amber-500 text-white'
                                  }`}
                                >
                                  直前採点：S{row.sessionGraded.stepNumber}{' '}
                                  {row.sessionGraded.passed ? '合格' : '再挑戦'}{' '}
                                  {row.sessionGraded.accuracyPercent}%
                                </span>
                              )}
                            </div>

                            {/* Compact Group Progress Bar */}
                            {row.totalInGroup > 0 && (
                              <div className="mt-1.5 flex max-w-xs items-center gap-2">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      row.isAllDoneInGroup ? 'bg-emerald-500' : theme.bar
                                    }`}
                                    style={{ width: `${Math.max(row.completedInGroup > 0 ? 4 : 0, pct)}%` }}
                                  />
                                </div>
                                <span className="shrink-0 font-mono text-[10.5px] font-bold text-slate-500">
                                  {row.completedInGroup}/{row.totalInGroup} STEP
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Group-Assignment-Only Self-Study Toggle + Primary 〇付け Button + Optional Detail Icon */}
                        <div className="flex shrink-0 items-center gap-2">
                          {hasAssignment && (
                            <div className="flex flex-col items-end gap-0.5">
                              <button
                                type="button"
                                disabled={savingSelfStudy}
                                onClick={() =>
                                  void handleUpdateSelfStudy(
                                    [row.student.id],
                                    !row.groupAssignmentSelfStudyAllowed
                                  )
                                }
                                className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black transition disabled:opacity-50 ${
                                  row.groupAssignmentSelfStudyAllowed
                                    ? 'bg-blue-600 text-white shadow-2xs hover:bg-blue-700'
                                    : 'border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white'
                                }`}
                                title={`「${group.name}」の課題区間のみ自習を${
                                  row.groupAssignmentSelfStudyAllowed ? '禁止' : '許可'
                                }にする（通常進度や他グループには影響しません）`}
                              >
                                {row.groupAssignmentSelfStudyAllowed ? (
                                  <>
                                    <Unlock className="h-3.5 w-3.5" />
                                    <span>課題自習 許可</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="h-3.5 w-3.5" />
                                    <span>課題自習 禁止</span>
                                  </>
                                )}
                              </button>
                              {row.groupAssignmentSelfStudyAllowed && !row.globalSelfOn && (
                                <span
                                  className="text-[9.5px] font-bold text-amber-700"
                                  title="この生徒は本人の全体自習モードがOFFのため、実際に自習させるには生徒名簿から全体自習をONにしてください"
                                >
                                  ※本人の全体自習OFF中
                                </span>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectStudent(row.student.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-bold text-slate-500 transition hover:border-slate-400 hover:text-slate-900"
                            title={`${row.student.name} の個別データ・グラフを見る`}
                          >
                            <User className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">個別データ</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onStartGrading(row.student.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-rose-700 active:scale-[0.98]"
                            title={`${row.student.name} の解答を表示して〇付けを開始`}
                          >
                            <ClipboardCheck className="h-4 w-4" />
                            <span>〇付け</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
