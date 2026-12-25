import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Calendar,
  CheckCircle2,
  Compass,
  Filter,
  FlaskConical,
  Lock,
  Search,
  User,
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
  activeAssignmentId?: string | null;
  isFreeSelectEnabled: boolean;
  /** 第2引数 assignmentId: 課題絞り込みから選んだ場合はその課題ID、通常進度・自由選択から選んだ場合は null */
  onSelectStep: (stepId: string | null, assignmentId?: string | null) => void;
  onClose: () => void;
}

export function StudentStepPickerModal({
  studentProgress,
  assignments,
  activeStepId,
  assignedStepId,
  activeAssignmentId,
  isFreeSelectEnabled,
  onSelectStep,
  onClose,
}: StudentStepPickerModalProps) {
  const activeSummary = getStepSummary(activeStepId);
  const assignedSummary = getStepSummary(assignedStepId);
  const isViewingAssignedStep =
    resolveStepId(activeStepId) === resolveStepId(assignedStepId) && !activeAssignmentId;

  // チェックボックスで絞り込み中の所属グループ課題ID一覧（空配列 = 絞り込みなし・自分の進度/全ステップ表示）
  const [checkedAssignmentIds, setCheckedAssignmentIds] = useState<string[]>(() => {
    if (activeAssignmentId && assignments.some((a) => a.id === activeAssignmentId)) {
      return [activeAssignmentId];
    }
    if (!isFreeSelectEnabled && assignments.length > 0) {
      const firstUncompleted = assignments.find((a) => a.completedCount < a.totalCount);
      return [(firstUncompleted ?? assignments[0]).id];
    }
    return [];
  });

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

  const checkedAssignmentIdSet = useMemo(
    () => new Set(checkedAssignmentIds),
    [checkedAssignmentIds]
  );

  const checkedAssignments = useMemo(
    () => assignments.filter((a) => checkedAssignmentIdSet.has(a.id)),
    [assignments, checkedAssignmentIdSet]
  );

  // 課題フィルタモード（1つ以上のグループ課題チェックがON、または自由選択OFFで課題のみ閲覧可能なとき）
  const isFilteringByAssignments =
    checkedAssignments.length > 0 || (!isFreeSelectEnabled && assignments.length > 0);

  // 実際に絞り込み対象となる課題一覧（自由選択OFFかつ全解除時は所属課題すべてを表示して空白を防ぐ）
  const effectiveFilterAssignments = useMemo(() => {
    if (checkedAssignments.length > 0) return checkedAssignments;
    if (!isFreeSelectEnabled) return assignments;
    return [];
  }, [checkedAssignments, isFreeSelectEnabled, assignments]);

  const toggleAssignmentCheckbox = (assignmentId: string) => {
    setCheckedAssignmentIds((prev) =>
      prev.includes(assignmentId)
        ? prev.filter((id) => id !== assignmentId)
        : [...prev, assignmentId]
    );
  };

  // 表示するステップ一覧
  const displayedSteps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let source: Array<{ step: (typeof ALL_MICRO_STEPS)[number]; globalIdx: number }>;
    if (isFilteringByAssignments) {
      const seen = new Set<string>();
      const collected: Array<{ step: (typeof ALL_MICRO_STEPS)[number]; globalIdx: number }> = [];
      for (const asgn of effectiveFilterAssignments) {
        for (const sid of asgn.stepIds) {
          const resolved = resolveStepId(sid);
          if (seen.has(resolved)) continue;
          seen.add(resolved);
          const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === resolved);
          if (idx >= 0) {
            collected.push({ step: ALL_MICRO_STEPS[idx], globalIdx: idx });
          }
        }
      }
      source = collected;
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
    isFilteringByAssignments,
    effectiveFilterAssignments,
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

  const handlePickStep = (stepId: string, explicitAssignmentId?: string | null) => {
    if (explicitAssignmentId !== undefined) {
      onSelectStep(stepId, explicitAssignmentId);
      onClose();
      return;
    }
    if (isFilteringByAssignments) {
      const resolved = resolveStepId(stepId);
      const matched =
        effectiveFilterAssignments.find((a) => a.stepIdSet.has(resolved)) ??
        effectiveFilterAssignments[0] ??
        null;
      onSelectStep(stepId, matched ? matched.id : null);
    } else {
      // 「自分の進度・全ステップ」から選んだときは通常自習モード（assignmentId = null）で開く
      onSelectStep(stepId, null);
    }
    onClose();
  };

  const activeAssignmentObj = useMemo(
    () => (activeAssignmentId ? assignments.find((a) => a.id === activeAssignmentId) ?? null : null),
    [activeAssignmentId, assignments]
  );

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
                「自分の通常進度」と「所属しているグループ課題」を分けて選べます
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

        {/* Section 1: 自分の進度 vs グループ課題 チェックボックス絞り込みエリア */}
        <div className="space-y-3 border-b border-slate-200 bg-white px-5 py-3.5">
          {/* 1-A. 自分で進めている学習（通常進度）バー */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-700 px-2 py-0.5 text-[10.5px] font-black text-white">
                <User className="h-3 w-3" />
                自分の通常進度
              </span>
              <span className="font-mono text-xs font-black text-teal-950">
                STEP {assignedSummary.index + 1}
              </span>
              <span className="truncate text-xs font-bold text-slate-800">
                {assignedSummary.title}
              </span>
              {activeAssignmentObj && (
                <span className="rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                  ※ いまは課題モード（{activeAssignmentObj.groupName}）を開いています
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isViewingAssignedStep ? (
                <span className="inline-flex items-center gap-1 rounded-xl bg-teal-700/15 px-3 py-1.5 text-[11px] font-black text-teal-900">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>通常進度を表示中</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSelectStep(null, null);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-teal-800"
                >
                  <span>自分の通常進度（S{assignedSummary.index + 1}）を開く</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 1-B. 所属グループ課題のチェックボックス絞り込みバー */}
          {assignments.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-700">
                  <Filter className="h-3.5 w-3.5 text-rose-600" />
                  <span>所属グループ課題で絞り込む（チェックを入れると課題ステップだけ表示）</span>
                </div>
                <div className="flex items-center gap-2">
                  {assignments.length > 1 && checkedAssignmentIds.length < assignments.length && (
                    <button
                      type="button"
                      onClick={() => setCheckedAssignmentIds(assignments.map((a) => a.id))}
                      className="text-[11px] font-bold text-indigo-700 hover:underline"
                    >
                      すべての課題をチェック
                    </button>
                  )}
                  {isFreeSelectEnabled && checkedAssignmentIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCheckedAssignmentIds([])}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                    >
                      絞り込み解除（全ステップ表示）
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                {assignments.map((item) => {
                  const theme = getGroupColorTheme(item.color);
                  const checked = checkedAssignmentIdSet.has(item.id);
                  const remaining = Math.max(0, item.totalCount - item.completedCount);
                  const isDone = remaining === 0;

                  return (
                    <label
                      key={item.id}
                      className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${
                        checked
                          ? `${theme.cardBorder} ${theme.cardBg} ${theme.text} shadow-2xs ring-2 ring-slate-900/10`
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAssignmentCheckbox(item.id)}
                        className="h-4 w-4 rounded accent-slate-900"
                      />
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${theme.dot}`} />
                      <span className="inline-flex items-center gap-1 font-black text-slate-900">
                        {item.kind === 'test' ? (
                          <FlaskConical className="h-3 w-3 shrink-0 text-indigo-600" />
                        ) : (
                          <BookMarked className="h-3 w-3 shrink-0" />
                        )}
                        <span>{item.groupName}</span>
                      </span>
                      <span className="text-[10.5px] font-semibold text-slate-500">
                        （{item.teacherName}
                        {item.subjectLabel ? `・${item.subjectLabel}` : ''}）
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black ${
                          isDone
                            ? 'bg-emerald-100 text-emerald-800'
                            : checked
                              ? theme.badgeSolid
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isDone ? '完了' : `残${remaining}`}
                      </span>
                      {item.disallowSelfStudy && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[9.5px] font-black text-rose-700"
                          title="この課題範囲は自習モード禁止です（先生確認が必要）"
                        >
                          <Lock className="h-2.5 w-2.5" />
                          先生確認
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* チェック中のグループ課題の進捗＆「次の未クリア課題へ進む」ショートカット */}
              {effectiveFilterAssignments.length > 0 && (
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {effectiveFilterAssignments.map((item) => {
                    const theme = getGroupColorTheme(item.color);
                    const isDone = item.completedCount >= item.totalCount;
                    return (
                      <div
                        key={`summary-${item.id}`}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 ${theme.cardBorder} ${theme.cardBg}`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-black ${theme.badgeSolid}`}>
                              {item.title}
                            </span>
                            {item.dueDate && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-600">
                                <Calendar className="h-2.5 w-2.5" />
                                {formatGoalDateJa(item.dueDate)}まで
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/80">
                              <div
                                className={`h-full rounded-full ${isDone ? 'bg-emerald-500' : theme.bar}`}
                                style={{ width: `${Math.max(4, item.percent)}%` }}
                              />
                            </div>
                            <span className="shrink-0 font-mono text-[10px] font-black text-slate-700">
                              {item.completedCount}/{item.totalCount}
                            </span>
                          </div>
                        </div>
                        {item.nextUncompletedStepId && (
                          <button
                            type="button"
                            onClick={() => handlePickStep(item.nextUncompletedStepId!, item.id)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-black text-white shadow-2xs transition hover:opacity-90 ${theme.badgeSolid}`}
                          >
                            <span>次の課題へ</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 1-C. 検索 & 未クリアのみフィルタ行 */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isFilteringByAssignments
                    ? 'チェック中の課題内から番号（S471など）や単元名で検索...'
                    : '全ステップから番号（S471など）や単元名で検索...'
                }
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
              <span
                className={`rounded-lg px-2.5 py-1 text-[11px] font-black ${
                  isFilteringByAssignments
                    ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200'
                    : 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                }`}
              >
                {isFilteringByAssignments
                  ? `課題で絞り込み中（${displayedSteps.length}件）`
                  : `全ステップ表示中（${displayedSteps.length}件）`}
              </span>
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

        {/* Main Content: Stage Sidebar (when viewing all steps & not searching) + 2-Column Step Cards */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {!isFilteringByAssignments && isFreeSelectEnabled && !searchQuery.trim() && (
            <aside className="w-44 shrink-0 overflow-y-auto border-r border-slate-100 bg-slate-50/60 p-2.5 sm:w-52">
              <div className="mb-1.5 px-2 text-[10px] font-black tracking-wide text-slate-400">
                学年・単元（自分の進度）
              </div>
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
            {/* Mode Guidance Strip so students immediately know how passing behaves */}
            <div
              className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-[11px] font-bold ${
                isFilteringByAssignments
                  ? 'bg-rose-50/80 text-rose-900 ring-1 ring-rose-200/80'
                  : 'bg-slate-100/80 text-slate-700'
              }`}
            >
              <span>
                {isFilteringByAssignments
                  ? '📌 グループ課題モード：ここから開いて合格すると、同じグループ課題の次のステップへ自動で進みます。'
                  : '🧭 自分の進度・自由選択：ここから開くと通常の順番で進みます（グループ課題だけ表示したいときは上のチェックボックスをONにしてください）。'}
              </span>
            </div>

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
                              自分の通常進度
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
