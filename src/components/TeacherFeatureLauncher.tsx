import { useState } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FlaskConical,
  FolderKanban,
  LayoutGrid,
  Lock,
  Settings,
  Table2,
  UserCheck,
  Users,
} from 'lucide-react';
import { getGroupColorTheme } from '../lib/groupColors';
import type { TeacherGroup } from '../types/curriculum';

export interface TeacherLauncherClassItem {
  label: string;
  count: number;
}

interface TeacherFeatureLauncherProps {
  totalStudentCount: number;
  classTabs: TeacherLauncherClassItem[];
  teacherGroups: TeacherGroup[];
  selectedClassKey: string;
  pendingFirstLoginCount: number;
  openFeedbackCount: number;
  sharedVariantCount: number;
  onSelectClassKey: (key: string) => void;
  onSelectGroupForGrading: (groupId: string) => void;
  onOpenRoster: () => void;
  onOpenGroupManager: () => void;
  onOpenProgressMatrix: () => void;
  onOpenTestScope: () => void;
  onOpenSelfStudyBlock: () => void;
  onOpenVariants: () => void;
  onOpenFeedback: () => void;
  onOpenBulkTools: () => void;
  onOpenFirstLoginReview: () => void;
}

const LAUNCHER_COLLAPSED_KEY = 'mathstep_teacher_launcher_collapsed_v1';

export function TeacherFeatureLauncher({
  totalStudentCount,
  classTabs,
  teacherGroups,
  selectedClassKey,
  pendingFirstLoginCount,
  openFeedbackCount,
  sharedVariantCount,
  onSelectClassKey,
  onSelectGroupForGrading,
  onOpenRoster,
  onOpenGroupManager,
  onOpenProgressMatrix,
  onOpenTestScope,
  onOpenSelfStudyBlock,
  onOpenVariants,
  onOpenFeedback,
  onOpenBulkTools,
  onOpenFirstLoginReview,
}: TeacherFeatureLauncherProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LAUNCHER_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LAUNCHER_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Classi / ロイロノート型のカラー分け機能アイコンタイル
  const featureTiles = [
    {
      id: 'roster',
      title: '生徒名簿',
      subtitle: '個別データ・〇付け・権限',
      icon: Users,
      iconBg: 'bg-teal-600 text-white shadow-teal-600/20',
      hoverRing: 'hover:border-teal-300 hover:bg-teal-50/40',
      badge: `${totalStudentCount}名`,
      badgeCls: 'bg-teal-50 text-teal-800',
      onClick: onOpenRoster,
    },
    {
      id: 'groups',
      title: 'グループ・課題',
      subtitle: '色分け課題・〇付けリスト',
      icon: FolderKanban,
      iconBg: 'bg-rose-600 text-white shadow-rose-600/20',
      hoverRing: 'hover:border-rose-300 hover:bg-rose-50/40',
      badge: teacherGroups.length > 0 ? `${teacherGroups.length}件` : undefined,
      badgeCls: 'bg-rose-50 text-rose-700',
      onClick: onOpenGroupManager,
    },
    {
      id: 'matrix',
      title: '進捗表・CSV',
      subtitle: '到達一覧・成績データ出力',
      icon: Table2,
      iconBg: 'bg-emerald-600 text-white shadow-emerald-600/20',
      hoverRing: 'hover:border-emerald-300 hover:bg-emerald-50/40',
      badge: undefined,
      badgeCls: '',
      onClick: onOpenProgressMatrix,
    },
    {
      id: 'test-scope',
      title: 'テスト範囲',
      subtitle: '複数単元跨ぎの範囲指定',
      icon: FlaskConical,
      iconBg: 'bg-indigo-600 text-white shadow-indigo-600/20',
      hoverRing: 'hover:border-indigo-300 hover:bg-indigo-50/40',
      badge: undefined,
      badgeCls: '',
      onClick: onOpenTestScope,
    },
    {
      id: 'self-study-block',
      title: '自習禁止区間',
      subtitle: '指定区間のみ先生確認必須',
      icon: Lock,
      iconBg: 'bg-amber-600 text-white shadow-amber-600/20',
      hoverRing: 'hover:border-amber-300 hover:bg-amber-50/40',
      badge: undefined,
      badgeCls: '',
      onClick: onOpenSelfStudyBlock,
    },
    {
      id: 'variants',
      title: '共有類題バンク',
      subtitle: 'AI生成された類題を確認',
      icon: BookOpen,
      iconBg: 'bg-sky-600 text-white shadow-sky-600/20',
      hoverRing: 'hover:border-sky-300 hover:bg-sky-50/40',
      badge: sharedVariantCount > 0 ? `${sharedVariantCount}` : undefined,
      badgeCls: 'bg-sky-50 text-sky-800',
      onClick: onOpenVariants,
    },
    {
      id: 'feedback',
      title: 'ご意見・要望',
      subtitle: '生徒からの報告・改善依頼',
      icon: Bell,
      iconBg: 'bg-violet-600 text-white shadow-violet-600/20',
      hoverRing: 'hover:border-violet-300 hover:bg-violet-50/40',
      badge: openFeedbackCount > 0 ? `未対応 ${openFeedbackCount}` : undefined,
      badgeCls: 'bg-rose-600 text-white',
      onClick: onOpenFeedback,
    },
    {
      id: 'bulk-settings',
      title: pendingFirstLoginCount > 0 ? '初回確認・管理' : '一括設定・管理',
      subtitle:
        pendingFirstLoginCount > 0
          ? `未確認の新規生徒 ${pendingFirstLoginCount}名`
          : '一括権限・データ整理',
      icon: pendingFirstLoginCount > 0 ? UserCheck : Settings,
      iconBg:
        pendingFirstLoginCount > 0
          ? 'bg-orange-500 text-white shadow-orange-500/25'
          : 'bg-slate-700 text-white shadow-slate-700/20',
      hoverRing:
        pendingFirstLoginCount > 0
          ? 'border-orange-300 bg-orange-50/50 hover:bg-orange-50'
          : 'hover:border-slate-300 hover:bg-slate-50',
      badge:
        pendingFirstLoginCount > 0 ? `要確認 ${pendingFirstLoginCount}` : undefined,
      badgeCls: 'bg-orange-600 text-white',
      onClick:
        pendingFirstLoginCount > 0 ? onOpenFirstLoginReview : onOpenBulkTools,
    },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-2xs">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 border-b border-neutral-100 bg-slate-50/70 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
            <LayoutGrid className="h-3.5 w-3.5" />
          </span>
          <div>
            <h2 className="text-xs font-black text-slate-900 sm:text-sm">
              機能メニュー
            </h2>
            <p className="hidden text-[10.5px] font-medium text-slate-500 sm:block">
              使いたい機能をアイコンからすぐ開けます
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleCollapsed}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100"
        >
          {collapsed ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>メニューを開く</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>折りたたむ</span>
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-4 p-4 sm:p-5">
          {/* 1. Classi-Style App Icon Tile Grid (2 cols mobile, 4 cols tablet, 8 cols desktop) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {featureTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={tile.onClick}
                  className={`group relative flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-2.5 py-3.5 text-center transition hover:-translate-y-0.5 hover:shadow-sm ${tile.hoverRing}`}
                >
                  {tile.badge && (
                    <span
                      className={`absolute top-2 right-2 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-black leading-none ${tile.badgeCls}`}
                    >
                      {tile.badge}
                    </span>
                  )}
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition group-hover:scale-105 ${tile.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-2.5 text-xs font-black text-slate-900">
                    {tile.title}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-tight text-slate-400">
                    {tile.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 2. Quick Access Strip: Groups (Direct 〇付け) & Classes (LoyloNote / Google Classroom Style) */}
          {(teacherGroups.length > 0 || classTabs.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
              {teacherGroups.length > 0 && (
                <>
                  <span className="inline-flex items-center gap-1 text-[11px] font-black text-rose-700">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    <span>グループ〇付け：</span>
                  </span>
                  {teacherGroups.map((grp) => {
                    const theme = getGroupColorTheme(grp.color);
                    const active = selectedClassKey === `GROUP:${grp.id}`;
                    return (
                      <button
                        key={`quick-grp-${grp.id}`}
                        type="button"
                        onClick={() => onSelectGroupForGrading(grp.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                          active
                            ? theme.tabActive
                            : `${theme.cardBorder} ${theme.cardBg} ${theme.text} hover:brightness-95`
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active ? 'bg-white' : theme.dot
                          }`}
                        />
                        <span>{grp.name}</span>
                        <span className="font-mono text-[10px] opacity-80">
                          ({grp.memberStudentIds?.length ?? 0}名)
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              {classTabs.length > 0 && (
                <>
                  {teacherGroups.length > 0 && (
                    <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:inline-block" />
                  )}
                  <span className="text-[11px] font-bold text-slate-500">クラス：</span>
                  <button
                    type="button"
                    onClick={() => onSelectClassKey('ALL')}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                      selectedClassKey === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    全クラス ({totalStudentCount})
                  </button>
                  {classTabs.map((ct) => (
                    <button
                      key={`quick-cls-${ct.label}`}
                      type="button"
                      onClick={() => onSelectClassKey(ct.label)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                        selectedClassKey === ct.label
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-900'
                      }`}
                    >
                      {ct.label} ({ct.count})
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
