import {
  AlertCircle,
  Bell,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  LogOut,
  MessageSquarePlus,
  Pencil,
  Search,
  Target,
  Trophy,
} from 'lucide-react';
import { resolveStepId } from '../lib/contentLoader';
import { computeGoalPace, formatGoalDateJa } from '../lib/goalCalculator';
import { getGroupColorTheme } from '../lib/groupColors';
import type { StudentAssignmentItem } from '../lib/testScopeUtils';
import type { StudentProgress, UserAccount } from '../types/curriculum';

interface NavbarProps {
  user: UserAccount;
  stepSubtitle?: string;
  onOpenFeedback?: () => void;
  onOpenProfileEdit?: () => void;
  onOpenPrimeSearch?: () => void;
  /** 生徒用：一番上のバナーに配置する「目標設定＆今日のゴール」と「ステップ・宿題選択」 */
  studentProgress?: StudentProgress | null;
  studentAssignments?: StudentAssignmentItem[];
  studentSelectedViewStepId?: string | null;
  onOpenStepPicker?: () => void;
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
  studentAssignments = [],
  studentSelectedViewStepId,
  onOpenStepPicker,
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

  const assignedStepId = studentProgress ? resolveStepId(studentProgress.currentStepId) : null;
  const isFreeSelectEnabled = Boolean(studentProgress?.freeSelectEnabled);
  const isViewingOtherStep =
    Boolean(studentSelectedViewStepId) && studentSelectedViewStepId !== assignedStepId;
  const hasAssignments = studentAssignments.length > 0;
  const canOpenStepPicker = isFreeSelectEnabled || hasAssignments;

  const totalRemainingAssignmentSteps = studentAssignments.reduce(
    (sum, item) => sum + Math.max(0, item.totalCount - item.completedCount),
    0
  );

  const goalPace = isStudent && studentProgress ? computeGoalPace(studentProgress) : null;

  return (
    <header className="sticky top-0 z-30 border-b border-teal-900/10 bg-white/95 backdrop-blur-md">
      <div
        className={`mx-auto flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-1.5 sm:px-6 ${
          isTeacher ? 'max-w-[1440px] lg:px-10' : 'max-w-6xl'
        }`}
      >
        {/* Left: App Brand */}
        <div className="flex min-w-0 shrink-0 items-center gap-2">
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
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {/* 生徒用：目標設定＆「今日は残り〇STEP」横長見やすいゴールピル */}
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

          {/* 生徒用：見やすい専用モーダルを開く「ステップ・宿題」ボタン */}
          {isStudent && canOpenStepPicker && onOpenStepPicker && (
            <button
              type="button"
              onClick={onOpenStepPicker}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                hasAssignments && totalRemainingAssignmentSteps > 0
                  ? isViewingOtherStep
                    ? 'border-indigo-700 bg-indigo-600 text-white shadow-2xs'
                    : 'border-indigo-300 bg-indigo-50 text-indigo-950 hover:bg-indigo-100'
                  : isViewingOtherStep
                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:text-teal-800'
              }`}
              title="担当の先生ごとの宿題（色分け）やステップ一覧を見やすく開く"
            >
              {hasAssignments ? (
                <BookMarked className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              )}
              <span>{hasAssignments ? '宿題・ステップ' : 'ステップ選択'}</span>
              {hasAssignments && (
                <span className="inline-flex items-center gap-1">
                  <span className="flex items-center gap-0.5">
                    {studentAssignments.slice(0, 4).map((a) => (
                      <span
                        key={a.id}
                        className={`h-2 w-2 rounded-full ring-1 ring-white ${
                          getGroupColorTheme(a.color).dot
                        }`}
                      />
                    ))}
                  </span>
                  {totalRemainingAssignmentSteps > 0 && (
                    <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] font-black text-white">
                      残{totalRemainingAssignmentSteps}
                    </span>
                  )}
                </span>
              )}
            </button>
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
