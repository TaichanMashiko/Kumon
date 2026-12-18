import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  LogOut,
  MessageSquarePlus,
  Pencil,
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
import type { StudentProgress, UserAccount } from '../types/curriculum';

interface NavbarProps {
  user: UserAccount;
  stepSubtitle?: string;
  onOpenFeedback?: () => void;
  onOpenProfileEdit?: () => void;
  /** 生徒用：一番上のバナーに配置する「目標設定＆今日のゴール」と「ステップ自由選択」 */
  studentProgress?: StudentProgress | null;
  studentSelectedViewStepId?: string | null;
  onStudentSelectViewStepId?: (stepId: string | null) => void;
  onOpenStudentGoalModal?: () => void;
  /** 教員用：一番上のバーに配置するベル通知（要望・自動修正一覧） */
  teacherNotificationCount?: number;
  teacherNotificationActive?: boolean;
  onToggleTeacherNotifications?: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  stepSubtitle,
  onOpenFeedback,
  onOpenProfileEdit,
  studentProgress,
  studentSelectedViewStepId,
  onStudentSelectViewStepId,
  onOpenStudentGoalModal,
  teacherNotificationCount = 0,
  teacherNotificationActive = false,
  onToggleTeacherNotifications,
  onLogout,
}: NavbarProps) {
  const isTeacher = user.role === 'teacher';
  const isStudent = user.role === 'student';

  const [stepPickerOpen, setStepPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const assignedStepId = studentProgress ? resolveStepId(studentProgress.currentStepId) : null;
  const activeStepId = studentSelectedViewStepId ?? assignedStepId;
  const activeSummary = activeStepId ? getStepSummary(activeStepId) : null;
  const assignedSummary = assignedStepId ? getStepSummary(assignedStepId) : null;
  const isFreeSelectEnabled = Boolean(studentProgress?.freeSelectEnabled);
  const isViewingOtherStep =
    Boolean(studentSelectedViewStepId) && studentSelectedViewStepId !== assignedStepId;

  const [pickerStage, setPickerStage] = useState<StageGroup>(
    (activeSummary?.stage as StageGroup) || STAGE_GROUPS[0]
  );

  useEffect(() => {
    if (activeSummary?.stage) {
      setPickerStage(activeSummary.stage as StageGroup);
    }
  }, [activeSummary?.stage]);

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
                  ? `最終目標：${formatGoalDateJa(goalPace.goal.targetDate)} までに STEP ${goalPace.targetStepNumber}「${goalPace.targetTitle}」（1日 ${goalPace.dailyQuota} STEPペース）`
                  : '「いつまでに・どこまで」の学習目標を設定する'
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
                      STEP {goalPace.targetStepNumber} 完了・次の目標を設定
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
                      （STEP {goalPace.todayTargetStepNumber} まで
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

          {/* 生徒用：ステップ自由選択ドロップダウン（上のバナーに統合・教員がONにした生徒のみ） */}
          {isStudent && isFreeSelectEnabled && onStudentSelectViewStepId && (
            <div className="relative" ref={pickerRef}>
              <button
                type="button"
                onClick={() => setStepPickerOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  stepPickerOpen || isViewingOtherStep
                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:text-teal-800'
                }`}
                title="全ステップから自由に選択"
              >
                <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                <span className="hidden sm:inline">ステップ選択</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition ${stepPickerOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {stepPickerOpen && (
                <div className="absolute right-0 z-40 mt-2 w-[310px] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl sm:w-[380px]">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      ステップ自由選択（全 {ALL_MICRO_STEPS.length}）
                    </span>
                    {isViewingOtherStep && assignedSummary && (
                      <button
                        type="button"
                        onClick={() => {
                          onStudentSelectViewStepId(null);
                          setStepPickerOpen(false);
                        }}
                        className="text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        元の STEP {assignedSummary.index + 1} へ戻る
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <select
                      value={pickerStage}
                      onChange={(e) => {
                        const nextStage = e.target.value as StageGroup;
                        setPickerStage(nextStage);
                        const first = MICRO_STEPS_BY_STAGE[nextStage]?.[0];
                        if (first) onStudentSelectViewStepId(first.id);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                    >
                      {STAGE_GROUPS.map((st) => (
                        <option key={st} value={st}>
                          {st} ({MICRO_STEPS_BY_STAGE[st].length})
                        </option>
                      ))}
                    </select>

                    <select
                      value={activeStepId || ''}
                      onChange={(e) => {
                        onStudentSelectViewStepId(e.target.value);
                        setStepPickerOpen(false);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                    >
                      {(MICRO_STEPS_BY_STAGE[pickerStage] ?? []).map((s) => {
                        const gIdx = ALL_MICRO_STEPS.findIndex((item) => item.id === s.id);
                        return (
                          <option key={s.id} value={s.id}>
                            STEP {gIdx + 1}：[{s.category}] {s.title}（{s.questionCount}問）
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              )}
            </div>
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
            aria-label="ログアウト"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">ログアウト</span>
          </button>
        </div>
      </div>
    </header>
  );
}
