import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Calendar,
  CheckCircle2,
  Compass,
  FlaskConical,
  Lock,
  Search,
  X,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  resolveStepId,
  STAGE_GROUPS,
  type StageGroup,
} from '../lib/contentLoader';
import { formatGoalDateJa } from '../lib/goalCalculator';
import { getGroupColorTheme } from '../lib/groupColors';
import {
  getAssignmentsByStepId,
  getSelfStudyBlockedStepIdSet,
  type StudentAssignmentItem,
} from '../lib/testScopeUtils';
import type { StudentProgress } from '../types/curriculum';

interface StudentStepPickerModalProps {
  studentProgress: StudentProgress;
  assignments: StudentAssignmentItem[];
  activeStepId: string;
  assignedStepId: string;
  isFreeSelectEnabled: boolean;
  /** 第2引数 assignmentId: 課題カードから選んだ場合はその課題ID、通常進度・自由選択から選んだ場合は null */
  onSelectStep: (stepId: string | null, assignmentId?: string | null) => void;
  onClose: () => void;
}

export function StudentStepPickerModal({
  studentProgress,
  assignments,
  activeStepId,
  assignedStepId,
  isFreeSelectEnabled,
  onSelectStep,
  onClose,
}: StudentStepPickerModalProps) {
  const activeSummary = getStepSummary(activeStepId);
  const assignedSummary = getStepSummary(assignedStepId);
  const isViewingOtherStep = resolveStepId(activeStepId) !== resolveStepId(assignedStepId);

  // デフォルト表示：課題がある場合は最初の未完了課題（なければ先頭課題）、課題が無ければ全ステップ
  const defaultTab = useMemo(() => {
    if (assignments.length > 0) {
      const uncompleted = assignments.find((a) => a.completedCount < a.totalCount);
      return (uncompleted ?? assignments[0]).id;
    }
    return 'all';
  }, [assignments]);

  const [selectedTab, setSelectedTab] = useState<string>(defaultTab);
  const [selectedStage, setSelectedStage] = useState<StageGroup>(
    (activeSummary?.stage as StageGroup) || STAGE_GROUPS[0]
  );
  const [onlyUncompleted, setOnlyUncompleted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const completedSet = useMemo(
    () =>
      new Set(
        (studentProgress.completedStepIds ?? []).map((id) => resolveStepId(id))
      ),
    [studentProgress.completedStepIds]
  );

  const assignmentsByStep = useMemo(
    () => getAssignmentsByStepId(assignments),
    [assignments]
  );

  const blockedStepIdSet = useMemo(
    () => getSelfStudyBlockedStepIdSet(studentProgress, assignments),
    [studentProgress, assignments]
  );

  const selectedAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedTab) ?? null,
    [assignments, selectedTab]
  );

  // 検索クエリがあるときは、許可されている全範囲から横断検索する
  const displayedSteps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let source: Array<{ step: (typeof ALL_MICRO_STEPS)[number]; globalIdx: number }>;
    if (selectedAssignment) {
      source = selectedAssignment.stepIds
        .map((sid) => {
          const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === sid);
          return idx >= 0 ? { step: ALL_MICRO_STEPS[idx], globalIdx: idx } : null;
        })
        .filter((x): x is { step: (typeof ALL_MICRO_STEPS)[number]; globalIdx: number } =>
          Boolean(x)
        );
    } else if (isFreeSelectEnabled) {
      if (q) {
        source = ALL_MICRO_STEPS.map((step, globalIdx) => ({ step, globalIdx }));
      } else {
        source = (MICRO_STEPS_BY_STAGE[selectedStage] ?? []).map((step) => ({
          step,
          globalIdx: ALL_MICRO_STEPS.findIndex((item) => item.id === step.id),
        }));
      }
    } else {
      source = [];
    }

    return source.filter(({ step, globalIdx }) => {
      if (onlyUncompleted && completedSet.has(step.id)) return false;
      if (!q) return true;
      const hay = `s${globalIdx + 1} step${globalIdx + 1} ${step.stage} ${step.category} ${step.title}`.toLowerCase();
      return hay.includes(q);
    });
  }, [
    selectedAssignment,
    isFreeSelectEnabled,
    selectedStage,
    searchQuery,
    onlyUncompleted,
    completedSet,
  ]);

  // 各学年/教科にどの担当色の課題が含まれているか（左サイドリストのカラードット用）
  const stageMeta = useMemo(() => {
    return STAGE_GROUPS.map((stage) => {
      const list = MICRO_STEPS_BY_STAGE[stage] ?? [];
      let done = 0;
      const colorSet = new Set<string>();
      for (const st of list) {
        if (completedSet.has(st.id)) done += 1;
        const hits = assignmentsByStep.get(st.id);
        if (hits) {
          for (const h of hits) colorSet.add(h.color);
        }
      }
      return {
        stage,
        total: list.length,
        done,
        colors: Array.from(colorSet),
      };
    });
  }, [completedSet, assignmentsByStep]);

  const handlePickStep = (stepId: string) => {
    onSelectStep(stepId, selectedAssignment ? selectedAssignment.id : null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="ステップ・宿題を選ぶ"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-2xs">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900">
                ステップ・宿題を選ぶ
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                担当の先生ごとに色分けされた課題や、自分の進度からステップを選べます
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isViewingOtherStep && (
              <button
                type="button"
                onClick={() => {
                  onSelectStep(null, null);
                  onClose();
                }}
                className="rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-teal-800"
              >
                通常進度 S{assignedSummary.index + 1} へ戻る
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-800"
              aria-label="閉じる"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Assignment Color-Coded Cards Strip (Teachers' Homework + Test Scope + All Steps) */}
        <div className="border-b border-slate-100 bg-white px-5 py-3.5">
          <div className="flex flex-wrap items-stretch gap-2.5">
            {assignments.map((item) => {
              const theme = getGroupColorTheme(item.color);
              const active = selectedTab === item.id;
              const isDone = item.completedCount >= item.totalCount;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedTab(item.id)}
                  className={`flex min-w-[205px] max-w-[270px] flex-1 flex-col justify-between rounded-2xl border-2 p-3 text-left transition ${
                    active
                      ? `${theme.cardBorder} ${theme.cardBg} ring-2 ring-offset-1 ring-slate-900/15`
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex max-w-[170px] items-center gap-1 truncate rounded-full px-2 py-0.5 text-[10px] font-black ${theme.badgeSolid}`}
                      >
                        {item.kind === 'test' ? (
                          <FlaskConical className="h-2.5 w-2.5 shrink-0" />
                        ) : (
                          <BookMarked className="h-2.5 w-2.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {item.teacherName}
                          {item.subjectLabel ? `・${item.subjectLabel}` : ''}
                        </span>
                      </span>
                      {item.dueDate && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-slate-500">
                          <Calendar className="h-2.5 w-2.5" />
                          {formatGoalDateJa(item.dueDate)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate text-xs font-black text-slate-900">
                        {item.title}
                      </span>
                      {item.disallowSelfStudy && (
                        <span
                          className="inline-flex shrink-0 items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[9.5px] font-black text-rose-700"
                          title="この範囲は自習モード禁止です（先生確認が必要）"
                        >
                          <Lock className="h-2.5 w-2.5" />
                          自習禁止
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
                      <span className={isDone ? 'text-emerald-700' : theme.text}>
                        {isDone
                          ? 'クリア完了！'
                          : `残り ${item.totalCount - item.completedCount} STEP`}
                      </span>
                      <span className="font-mono text-slate-600">
                        {item.completedCount}/{item.totalCount}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isDone ? 'bg-emerald-500' : theme.bar
                        }`}
                        style={{ width: `${Math.max(4, item.percent)}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}

            {isFreeSelectEnabled && (
              <button
                type="button"
                onClick={() => setSelectedTab('all')}
                className={`flex min-w-[165px] flex-col justify-between rounded-2xl border-2 p-3 text-left transition ${
                  selectedTab === 'all'
                    ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20 ring-offset-1'
                    : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-black text-white">
                    <Compass className="h-2.5 w-2.5" />
                    自由選択
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-black text-slate-900">
                  すべてのステップ
                </div>
                <div className="mt-2 font-mono text-[10px] font-bold text-slate-500">
                  全 {ALL_MICRO_STEPS.length} STEP から検索・選択
                </div>
              </button>
            )}
          </div>

          {/* Search & Filter Row */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ステップ番号（例：S473）や単元名で検索..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pr-8 pl-8 text-xs font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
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

            <div className="flex items-center gap-3">
              {selectedAssignment?.nextUncompletedStepId && (
                <button
                  type="button"
                  onClick={() =>
                    handlePickStep(selectedAssignment.nextUncompletedStepId!)
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white shadow-2xs transition hover:opacity-90 ${
                    getGroupColorTheme(selectedAssignment.color).badgeSolid
                  }`}
                >
                  <span>次の未クリア課題へ進む</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={onlyUncompleted}
                  onChange={(e) => setOnlyUncompleted(e.target.checked)}
                  className="h-4 w-4 accent-teal-700"
                />
                <span>未クリアのみ表示</span>
              </label>
            </div>
          </div>
        </div>

        {/* Main Content: Stage Sidebar (when "all" & not searching) + 2-Column Step Cards */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {selectedTab === 'all' && isFreeSelectEnabled && !searchQuery.trim() && (
            <aside className="w-44 shrink-0 overflow-y-auto border-r border-slate-100 bg-slate-50/60 p-2.5 sm:w-52">
              <div className="space-y-1">
                {stageMeta.map((sm) => {
                  const active = selectedStage === sm.stage;
                  return (
                    <button
                      key={sm.stage}
                      type="button"
                      onClick={() => setSelectedStage(sm.stage)}
                      className={`flex w-full items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? 'bg-teal-700 font-black text-white shadow-2xs'
                          : 'font-bold text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate">{sm.stage}</span>
                        {sm.colors.length > 0 && (
                          <span className="flex shrink-0 items-center gap-0.5">
                            {sm.colors.slice(0, 3).map((c) => (
                              <span
                                key={c}
                                className={`h-2 w-2 rounded-full ring-1 ring-white ${
                                  getGroupColorTheme(c).dot
                                }`}
                              />
                            ))}
                          </span>
                        )}
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] ${
                          active ? 'text-teal-100' : 'text-slate-400'
                        }`}
                      >
                        {sm.done}/{sm.total}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Step Cards Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            {displayedSteps.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 py-14 text-center text-xs font-bold text-slate-500">
                {onlyUncompleted
                  ? 'この範囲のステップはすべてクリア済みです！'
                  : '条件に一致するステップが見つかりませんでした。'}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {displayedSteps.map(({ step, globalIdx }) => {
                  const isCleared = completedSet.has(step.id);
                  const isActive = resolveStepId(step.id) === resolveStepId(activeStepId);
                  const isAssigned = resolveStepId(step.id) === resolveStepId(assignedStepId);
                  const isSelfStudyBlocked = blockedStepIdSet.has(step.id);
                  const stepAssignments = assignmentsByStep.get(step.id) ?? [];
                  const primaryTheme =
                    stepAssignments.length > 0
                      ? getGroupColorTheme(stepAssignments[0].color)
                      : null;

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handlePickStep(step.id)}
                      className={`group flex items-start gap-2.5 rounded-2xl border-2 p-3 text-left transition ${
                        isActive
                          ? 'border-teal-700 bg-teal-50/90 ring-2 ring-teal-500/20'
                          : isCleared
                            ? 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-400'
                            : primaryTheme
                              ? `${primaryTheme.cardBorder} ${primaryTheme.cardBg} hover:brightness-98`
                              : 'border-slate-200/90 bg-white hover:border-teal-400 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 min-w-[42px] shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-black ${
                          isActive
                            ? 'bg-teal-700 text-white'
                            : isCleared
                              ? 'bg-emerald-600 text-white'
                              : primaryTheme
                                ? primaryTheme.badgeSolid
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        S{globalIdx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        {/* Color-coded teacher assignment badges + status badges */}
                        <div className="flex flex-wrap items-center gap-1">
                          {stepAssignments.map((asgn) => {
                            const t = getGroupColorTheme(asgn.color);
                            return (
                              <span
                                key={asgn.id}
                                className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9.5px] font-black ${t.badgeSolid}`}
                              >
                                {asgn.teacherName}
                                {asgn.kind === 'test'
                                  ? '・TEST'
                                  : asgn.subjectLabel
                                    ? `・${asgn.subjectLabel}`
                                    : ''}
                              </span>
                            );
                          })}
                          {isSelfStudyBlocked && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-md bg-rose-100 px-1.5 py-0.5 text-[9.5px] font-black text-rose-700"
                              title="このステップは自習モード禁止です（先生にノートを見せてください）"
                            >
                              <Lock className="h-2.5 w-2.5" />
                              先生確認
                            </span>
                          )}
                          {isCleared && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[9.5px] font-black text-white">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              クリア済
                            </span>
                          )}
                          {isAssigned && (
                            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-black text-amber-900">
                              通常進度
                            </span>
                          )}
                        </div>

                        <div
                          className={`mt-1 text-xs font-bold leading-snug ${
                            isCleared ? 'text-emerald-950' : 'text-slate-900'
                          }`}
                        >
                          {step.title}
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                          {step.stage} ／ {step.category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
