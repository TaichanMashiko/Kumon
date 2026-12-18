import { Bell, BookOpen, LogOut, MessageSquarePlus, Pencil } from 'lucide-react';
import type { UserAccount } from '../types/curriculum';

interface NavbarProps {
  user: UserAccount;
  stepSubtitle?: string;
  onOpenFeedback?: () => void;
  onOpenProfileEdit?: () => void;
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
  teacherNotificationCount = 0,
  teacherNotificationActive = false,
  onToggleTeacherNotifications,
  onLogout,
}: NavbarProps) {
  const isTeacher = user.role === 'teacher';

  return (
    <header className="sticky top-0 z-30 border-b border-teal-900/10 bg-white/95 backdrop-blur-md">
      <div
        className={`mx-auto flex h-14 items-center justify-between px-4 sm:px-6 ${
          isTeacher ? 'max-w-[1440px] lg:px-10' : 'max-w-5xl'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
            <BookOpen className="h-4 w-4" />
          </div>
          <span className="shrink-0 text-sm font-bold tracking-tight text-slate-900">
            マスステップ
          </span>
          {stepSubtitle && (
            <>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">
                {stepSubtitle}
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* 教員用：要望・自動修正のベル通知アイコン（一番上のバーに常駐） */}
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

          {/* 生徒用：ご意見・報告ボタン */}
          {!isTeacher && onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-teal-400 hover:text-teal-800"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">ご意見・報告</span>
            </button>
          )}

          {user.role === 'student' && onOpenProfileEdit ? (
            <button
              type="button"
              onClick={onOpenProfileEdit}
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-[11px] font-semibold text-teal-900 transition hover:border-teal-400 hover:bg-teal-100/70"
              title="学年・組・出席番号を修正する"
            >
              <span className="hidden max-w-[120px] truncate text-slate-800 sm:inline">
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
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            title="ログアウト"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ログアウト</span>
          </button>
        </div>
      </div>
    </header>
  );
}
