import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  FlaskConical,
  GraduationCap,
  LogOut,
  MessageSquarePlus,
  Pencil,
  Search,
  Target,
  Trophy,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  resolveStepId,
  STAGE_GROUPS,
  type StageGroup,
} from '../lib/contentLoader';
import { computeGoalPace, formatGoalDateJa } from '../lib/goalCalculator';
import {
  getTestScopeProgress,
  getTestScopeStepIdSet,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import type { StudentProgress, UserAccount } from '../types/curriculum';

interface NavbarProps {
  user: UserAccount;
  stepSubtitle?: string;
  onOpenFeedback?: () => void;
  onOpenProfileEdit?: () => void;
  onOpenPrimeSearch?: () => void;
  /** 生徒用：一番上のバナーに配置する「目標設定＆今日のゴール」と「ステップ選択（自由選択＆テスト範囲）」 */
  studentProgress?: StudentProgress | null;
  studentSelectedViewStepId?: string | null;
  onStudentSelectViewStepId?: (stepId: string | null) => void;
  onOpenStudentGoalModal?: () => void;
  /** 教員用：一番上のバーに配置するベル通知（要望・自動修正一覧） */
  teacherNotificationCount?: number;
  teacherNotificationActive?: boolean;
  onToggleTeacherNotifications?: () => void;
  /** 教員アカウントが生徒モードを体験表示しているときの現在の表示ロール */
  effectiveRole?: 'student' | 'teacher';
  onSwitchTeacherViewMode?: (mode: 'teacher' | 'student') => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  stepSubtitle,
  onOpenFeedback,
  onOpenProfileEdit,
  onOpenPrimeSearch,
  studentProgress,
  studentSelectedViewStepId,
  onStudentSelectViewStepId,
  onOpenStudentGoalModal,
  teacherNotificationCount = 0,
  teacherNotificationActive = false,
  onToggleTeacherNotifications,
  effectiveRole,
  onSwitchTeacherViewMode,
  onLogout,
}: NavbarProps) {
  const isActualTeacher = user.role === 'teacher';
  const viewRole = effectiveRole ?? user.role;
  const isTeacher = viewRole === 'teacher';
  const isStudent = viewRole === 'student';

  const [stepPickerOpen, setStepPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'all' | 'test'>('all');
  const [onlyUncompleted, setOnlyUncompleted] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const assignedStepId = studentProgress ? resolveStepId(studentProgress.currentStepId) : null;
  const activeStepId = studentSelectedViewStepId ?? assignedStepId;
  const activeSummary = activeStepId ? getStepSummary(activeStepId) : null;
  const assignedSummary = assignedStepId ? getStepSummary(assignedStepId) : null;
  const isFreeSelectEnabled = Boolean(studentProgress?.freeSelectEnabled);
  const isViewingOtherStep =
    Boolean(studentSelectedViewStepId) && studentSelectedViewStepId !== assignedStepId;

  const completedSet = useMemo(
    () =>
      new Set(
        (studentProgress?.completedStepIds ?? []).map((id) => resolveStepId(id))
      ),
    [studentProgress?.completedStepIds]
  );

  const testScope = studentProgress?.testScope;
  const testScopeIdSet = useMemo(() => getTestScopeStepIdSet(testScope), [testScope]);
  const testScopeProgress = useMemo(
    () => (studentProgress ? getTestScopeProgress(studentProgress) : null),
    [studentProgress]
  );
  const hasTestScope = Boolean(testScopeProgress && testScopeProgress.total > 0);
  const canOpenStepPicker = isFreeSelectEnabled || hasTestScope;

  const [pickerStage, setPickerStage] = useState<StageGroup>(
    (activeSummary?.stage as StageGroup) || STAGE_GROUPS[0]
  );

  useEffect(() => {
    if (activeSummary?.stage) {
      setPickerStage(activeSummary.stage as StageGroup);
    }
  }, [activeSummary?.stage]);

  useEffect(() => {
    if (!isFreeSelectEnabled && hasTestScope) {
      setPickerTab('test');
    } else if (!hasTestScope && pickerTab === 'test') {
      setPickerTab('all');
    }
  }, [isFreeSelectEnabled, hasTestScope, pickerTab]);

  useEffect(() => {
    if (!stepPickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setStepPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStepPickerOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [stepPickerOpen]);

  const goalPace = isStudent && studentProgress ? computeGoalPace(studentProgress) : null;

  const testScopeSteps = useMemo(() => {
    if (!testScopeProgress) return [];
    return testScopeProgress.stepIds
      .map((sid) => {
        const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === sid);
        return idx >= 0 ? { step: ALL_MICRO_STEPS[idx], globalIdx: idx } : null;
      })
      .filter((x): x is { step: (typeof ALL_MICRO_STEPS)[number]; globalIdx: number } =>
        Boolean(x)
      );
  }, [testScopeProgress]);

  const displayedPickerSteps = useMemo(() => {
    const raw =
      pickerTab === 'test' || !isFreeSelectEnabled
        ? testScopeSteps
        : (MICRO_STEPS_BY_STAGE[pickerStage] ?? []).map((step) => ({
            step,
            globalIdx: ALL_MICRO_STEPS.findIndex((item) => item.id === step.id),
          }));
    return onlyUncompleted
      ? raw.filter(({ step }) => !completedSet.has(step.id))
      : raw;
  }, [
    pickerTab,
    isFreeSelectEnabled,
    testScopeSteps,
    pickerStage,
    onlyUncompleted,
    completedSet,
  ]);

  return (
    <header className="sticky top-0 z-30 border-b border-teal-900/10 bg-white/95 backdrop-blur-md">
      <div
        className={`mx-auto flex h-14 items-center justify-between gap-2 px-4 sm:px-6 ${
          isTeacher ? 'max-w-[1440px] lg:px-10' : 'max-w-6xl'
        }`}
      >
        {/* Left: App Brand */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
            <BookOpen className="h-4 w-4" />
          </div>
          <span className="shrink-0 text-sm font-bold tracking-tight text-slate-900">
            マスステップ
          </span>
          {isActualTeacher && onSwitchTeacherViewMode && (
            <div
              role="tablist"
              aria-label="教員・生徒モード切替"
              className="ml-1 inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isTeacher}
                onClick={() => onSwitchTeacherViewMode('teacher')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition ${
                  isTeacher
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="教員用ダッシュボードを表示"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>教員</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isStudent}
                onClick={() => onSwitchTeacherViewMode('student')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition ${
                  isStudent
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="生徒画面に切り替えて操作感やバグを確認する（本番データには影響しません）"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>生徒体験</span>
              </button>
            </div>
          )}
          {stepSubtitle && isTeacher && (
            <>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">
                {stepSubtitle}
              </span>
            </>
          )}
        </div>

        {/* Right: Context Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* 生徒用：目標設定＆「今日は残り〇STEP」横長見やすいゴールピル（上のバナーに常駐） */}
          {isStudent && onOpenStudentGoalModal && (
            <button
              type="button"
              onClick={onOpenStudentGoalModal}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                !goalPace
                  ? 'border-teal-200 bg-teal-50/80 text-teal-800 hover:bg-teal-100'
                  : goalPace.isGoalAchieved
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : goalPace.isTodayGoalMet
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  : goalPace.isOverdue
                  ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                  : 'border-teal-600/30 bg-teal-700 text-white shadow-2xs hover:bg-teal-800'
              }`}
              title={
                goalPace
                  ? goalPace.isMultiRange
                    ? `最終目標（${formatGoalDateJa(goalPace.goal.targetDate)}）：${goalPace.rangeBreakdown
                        .map((r) => `${r.label} 残り${r.remaining}`)
                        .join(' ／ ')}（1日 ${goalPace.dailyQuota} STEPペース）`
                    : `最終目標：${formatGoalDateJa(goalPace.goal.targetDate)} までに STEP ${goalPace.targetStepNumber}「${goalPace.targetTitle}」（1日 ${goalPace.dailyQuota} STEPペース）`
                  : '「いつまでに・どこまで」の学習目標を設定する（数Ⅰ＋数Aなど複数単元対応）'
              }
            >
              {!goalPace ? (
                <>
                  <Target className="h-3.5 w-3.5 shrink-0" />
                  <span>目標を設定する</span>
                </>
              ) : goalPace.isGoalAchieved ? (
                <>
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span className="whitespace-nowrap">
                    目標達成！
                    <span className="ml-1.5 hidden text-[11px] font-semibold text-amber-800 sm:inline">
                      {goalPace.isMultiRange
                        ? `${goalPace.targetStage} 完了・次の目標を設定`
                        : `STEP ${goalPace.targetStepNumber} 完了・次の目標を設定`}
                    </span>
                  </span>
                </>
              ) : goalPace.isTodayGoalMet ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="whitespace-nowrap">
                    今日は{' '}
                    <strong className="rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[11px] font-black text-white">
                      残り 0 STEP
                    </strong>
                    <span className="ml-1.5 hidden text-[11px] font-bold text-emerald-800 sm:inline">
                      今日の目標クリア！（今日 {goalPace.todayClearedCount} STEP 達成）
                    </span>
                  </span>
                </>
              ) : goalPace.isOverdue ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span className="whitespace-nowrap">
                    目標期限超過・
                    <strong className="rounded-md bg-rose-600 px-1.5 py-0.5 font-mono text-[11px] font-black text-white">
                      残り {goalPace.remainingSteps} STEP
                    </strong>
                    <span className="ml-1.5 hidden text-[11px] font-semibold sm:inline">
                      目標を再設定
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <Target className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span>今日は</span>
                    <strong className="rounded-md bg-amber-300 px-1.5 py-0.5 font-mono text-[11px] font-black text-slate-950">
                      残り {goalPace.todayRemainingSteps} STEP
                    </strong>
                    <span className="hidden text-[11px] font-semibold text-teal-100 sm:inline">
                      （
                      {goalPace.isMultiRange
                        ? `全体残り ${goalPace.remainingSteps} STEP`
                        : `STEP ${goalPace.todayTargetStepNumber} まで`}
                      {goalPace.todayClearedCount > 0
                        ? `・今日 ${goalPace.todayClearedCount}/${goalPace.dailyQuota} 完了`
                        : ''}
                      ）
                    </span>
                  </span>
                </>
              )}
            </button>
          )}

          {/* 生徒用：ステップ選択ドロップダウン（自由選択ON、またはテスト範囲が設定されている場合に表示） */}
          {isStudent && canOpenStepPicker && onStudentSelectViewStepId && (
            <div className="relative" ref={pickerRef}>
              <button
                type="button"
                onClick={() => setStepPickerOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  !isFreeSelectEnabled && hasTestScope
                    ? stepPickerOpen || isViewingOtherStep
                      ? 'border-indigo-700 bg-indigo-600 text-white shadow-2xs'
                      : 'border-indigo-300 bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
                    : stepPickerOpen || isViewingOtherStep
                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:text-teal-800'
                }`}
                title={
                  isFreeSelectEnabled
                    ? 'ステップ選択（TEST範囲・クリア済み表示あり）'
                    : `テスト範囲（${testScope?.title}）からステップを選ぶ`
                }
              >
                {!isFreeSelectEnabled && hasTestScope ? (
                  <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                )}
                <span className="hidden sm:inline">
                  {!isFreeSelectEnabled && hasTestScope ? 'テスト範囲' : 'ステップ選択'}
                </span>
                {hasTestScope && testScopeProgress && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black ${
                      !isFreeSelectEnabled
                        ? stepPickerOpen || isViewingOtherStep
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-600 text-white'
                        : 'bg-indigo-600 text-white'
                    }`}
                  >
                    TEST {testScopeProgress.completed}/{testScopeProgress.total}
                  </span>
                )}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition ${stepPickerOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {stepPickerOpen && (
                <div className="absolute right-0 z-40 mt-2 w-[335px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[440px]">
                  {/* Picker Header */}
                  <div className="border-b border-slate-100 bg-slate-50/90 px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">
                        {isFreeSelectEnabled
                          ? `ステップ選択（全 ${ALL_MICRO_STEPS.length}）`
                          : `テスト範囲：${testScope?.title || 'テスト対策'}`}
                      </span>
                      {isViewingOtherStep && assignedSummary && (
                        <button
                          type="button"
                          onClick={() => {
                            onStudentSelectViewStepId(null);
                            setStepPickerOpen(false);
                          }}
                          className="rounded-md bg-teal-700 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-teal-800"
                        >
                          通常進度 S{assignedSummary.index + 1} へ戻る
                        </button>
                      )}
                    </div>

                    {/* Mode Tabs & Uncompleted Filter */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      {isFreeSelectEnabled && hasTestScope ? (
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => setPickerTab('all')}
                            className={`rounded-md px-2.5 py-1 transition ${
                              pickerTab === 'all'
                                ? 'bg-teal-700 text-white'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            全ステップ
                          </button>
                          <button
                            type="button"
                            onClick={() => setPickerTab('test')}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                              pickerTab === 'test'
                                ? 'bg-indigo-600 text-white'
                                : 'text-indigo-700 hover:bg-indigo-50'
                            }`}
                          >
                            <FlaskConical className="h-3 w-3" />
                            <span>TEST範囲 ({testScopeProgress?.total})</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-500">
                          {hasTestScope && testScope
                            ? testScope.ranges
                                .map((r) => {
                                  const s = summarizeStepRange(r);
                                  return `${s.label}(S${s.startStepNumber}〜${s.endStepNumber})`;
                                })
                                .join(' ＋ ')
                            : '緑色＝クリア済みステップ'}
                        </span>
                      )}

                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-600">
                        <input
                          type="checkbox"
                          checked={onlyUncompleted}
                          onChange={(e) => setOnlyUncompleted(e.target.checked)}
                          className="h-3.5 w-3.5 accent-teal-700"
                        />
                        <span>未クリアのみ</span>
                      </label>
                    </div>

                    {/* Stage Selector (when viewing all steps) */}
                    {isFreeSelectEnabled && pickerTab === 'all' && (
                      <div className="mt-2">
                        <select
                          value={pickerStage}
                          onChange={(e) => setPickerStage(e.target.value as StageGroup)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          {STAGE_GROUPS.map((st) => {
                            const list = MICRO_STEPS_BY_STAGE[st] ?? [];
                            const testCnt = list.filter((x) => testScopeIdSet.has(x.id)).length;
                            const doneCnt = list.filter((x) => completedSet.has(x.id)).length;
                            return (
                              <option key={st} value={st}>
                                {testCnt > 0 ? '[TEST含] ' : ''}
                                {st}（クリア {doneCnt}/{list.length}）
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Color-Coded Scrollable Step List */}
                  <div className="max-h-72 space-y-1 overflow-y-auto p-2.5">
                    {displayedPickerSteps.length === 0 ? (
                      <p className="py-8 text-center text-xs font-semibold text-emerald-700">
                        {onlyUncompleted
                          ? 'この表示範囲のステップはすべてクリア済みです！'
                          : '表示できるステップがありません'}
                      </p>
                    ) : (
                      displayedPickerSteps.map(({ step, globalIdx }) => {
                        const isCleared = completedSet.has(step.id);
                        const isTest = testScopeIdSet.has(step.id);
                        const isActive = step.id === activeStepId;
                        const isAssigned = step.id === assignedStepId;

                        return (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => {
                              onStudentSelectViewStepId(step.id);
                              setStepPickerOpen(false);
                            }}
                            className={`flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                              isActive
                                ? 'border-teal-700 bg-teal-50 ring-1 ring-teal-600/40'
                                : isCleared
                                ? 'border-emerald-200/90 bg-emerald-50/75 hover:border-emerald-400 hover:bg-emerald-50'
                                : isTest
                                ? 'border-indigo-200/90 bg-indigo-50/40 hover:border-indigo-400 hover:bg-indigo-50/80'
                                : 'border-slate-200/80 bg-white hover:border-teal-300 hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black ${
                                isActive
                                  ? 'bg-teal-700 text-white'
                                  : isCleared
                                  ? 'bg-emerald-600 text-white'
                                  : isTest
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              S{globalIdx + 1}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1">
                                {isTest && (
                                  <span className="rounded bg-indigo-600 px-1.5 py-0.2 text-[9px] font-black tracking-wide text-white">
                                    TEST
                                  </span>
                                )}
                                {isCleared && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.2 text-[9px] font-black text-white">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    クリア済
                                  </span>
                                )}
                                {isAssigned && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-black text-amber-900">
                                    通常進度
                                  </span>
                                )}
                                <span className="text-[10px] font-semibold text-slate-500">
                                  [{step.category}]
                                </span>
                              </div>
                              <div
                                className={`mt-0.5 text-xs font-bold leading-snug ${
                                  isCleared ? 'text-emerald-950' : 'text-slate-900'
                                }`}
                              >
                                {step.title}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Legend Footer */}
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[10px] font-semibold text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                        クリア済
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                        TEST範囲
                      </span>
                    </div>
                    {!isFreeSelectEnabled && (
                      <span>通常進度は保持されます</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 共通（生徒＆教員）：PRIME問題番号からステップ検索 */}
          {onOpenPrimeSearch && (
            <button
              type="button"
              onClick={onOpenPrimeSearch}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-teal-500 hover:bg-teal-50/70 hover:text-teal-900"
              title="PRIMEの問題番号から該当ステップを検索する"
            >
              <Search className="h-3.5 w-3.5 text-teal-700" />
              <span className="hidden md:inline">PRIME検索</span>
            </button>
          )}

          {/* 教員用：要望・自動修正のベル通知アイコン */}
          {isTeacher && onToggleTeacherNotifications && (
            <button
              type="button"
              onClick={onToggleTeacherNotifications}
              className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                teacherNotificationActive
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                  : teacherNotificationCount > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
              title={`要望・自動修正通知（未対応 ${teacherNotificationCount}件）`}
              aria-label={`要望・自動修正通知（未対応 ${teacherNotificationCount}件）`}
            >
              <Bell className="h-4 w-4" />
              {teacherNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-black text-white ring-2 ring-white">
                  {teacherNotificationCount}
                </span>
              )}
            </button>
          )}

          {/* 生徒用：ご意見・報告（コンパクトアイコン） */}
          {isStudent && onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:border-teal-400 hover:text-teal-800"
              title="ご意見・バグ報告を送る"
              aria-label="ご意見・報告"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">報告</span>
            </button>
          )}

          {isStudent && onOpenProfileEdit ? (
            <button
              type="button"
              onClick={onOpenProfileEdit}
              className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-[11px] font-semibold text-teal-900 transition hover:border-teal-400 hover:bg-teal-100/70"
              title="学年・組・出席番号を修正する"
            >
              <span className="hidden max-w-[100px] truncate text-slate-800 lg:inline">
                {user.name}
              </span>
              <span>{user.classLabel}</span>
              <Pencil className="h-3 w-3 text-teal-700" />
            </button>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-xs font-semibold text-slate-700">{user.name}</span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                {isTeacher ? '教員' : user.classLabel}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            title="ログアウト"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">ログアウト</span>
          </button>
        </div>
      </div>
    </header>
  );
}
