import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Flame,
  Users,
  XCircle,
} from 'lucide-react';
import { getStepSummary } from '../lib/contentLoader';
import { isFollowUpAckActive, type ProgressMap } from '../lib/store';
import type { UserAccount } from '../types/curriculum';

export interface RecentActivityItem {
  id: string;
  studentId: string;
  studentName: string;
  classGroup: string;
  classLabel: string;
  stepId: string;
  stepNumber: number;
  stepStage: string;
  stepTitle: string;
  passed: boolean;
  accuracyPercent: number;
  correctCount?: number;
  totalCount?: number;
  mode: 'teacher' | 'self-study';
  timestamp: string;
  timeMs: number;
}

interface TeacherOverviewDashboardProps {
  students: UserAccount[];
  progressStore: ProgressMap;
  selectedClassKey: string;
  recentActivities: RecentActivityItem[];
  onSelectStudent: (studentId: string) => void;
  onOpenRoster: () => void;
  onToggleFollowUpAck?: (studentId: string, acknowledged: boolean) => void;
}

function formatRelativeTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return '今';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}時間前`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}日前`;
  return new Date(ms).toLocaleDateString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
  });
}

function toLocalDateKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function TeacherOverviewDashboard({
  students,
  progressStore,
  selectedClassKey,
  recentActivities,
  onSelectStudent,
  onOpenRoster,
  onToggleFollowUpAck,
}: TeacherOverviewDashboardProps) {
  const [activityFilter, setActivityFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [followUpFilter, setFollowUpFilter] = useState<
    'action' | 'urgent' | 'watch' | 'acked' | 'healthy'
  >('action');

  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

  // 1. Aggregate 7-day activity, per-student follow-up status, and failed-unit breakdown
  const overview = useMemo(() => {
    let activeStudents7d = 0;
    let attempts7d = 0;

    interface AtRiskStudent {
      student: UserAccount;
      avgAccuracy: number | null;
      currentStepNum: number;
      currentStepTitle: string;
      reasons: string[];
      severity: number; // higher = more urgent
      lastActiveMs: number | null;
      isAcknowledged: boolean;
      acknowledgedBy?: string;
    }

    interface FailedStudentEntry {
      student: UserAccount;
      failCount: number;
      lastFailAccuracy: number;
      lastFailMs: number;
      passedLater: boolean;
    }

    const atRiskList: AtRiskStudent[] = [];
    const ackedList: AtRiskStudent[] = [];
    const healthyList: AtRiskStudent[] = [];
    const stepStatsMap = new Map<
      string,
      {
        stepId: string;
        attempts: number;
        fails: number;
        accSum: number;
        failedStudents: Map<string, FailedStudentEntry>;
      }
    >();

    for (const stu of students) {
      const prog = progressStore[stu.id];
      if (!prog) continue;

      const apps = prog.approvals ?? [];
      const completedSet = new Set(prog.completedStepIds ?? []);

      let stuAccSum = 0;
      let stuActive7d = false;
      let lastMs: number | null = null;

      for (const app of apps) {
        stuAccSum += app.accuracyPercent;

        const ms = Date.parse(app.approvedAt);
        const safeMs = Number.isNaN(ms) ? 0 : ms;
        if (!Number.isNaN(ms)) {
          if (lastMs === null || ms > lastMs) lastMs = ms;
          if (ms >= sevenDaysAgoMs) {
            stuActive7d = true;
            attempts7d += 1;
          }
        }

        const st = stepStatsMap.get(app.stepId) ?? {
          stepId: app.stepId,
          attempts: 0,
          fails: 0,
          accSum: 0,
          failedStudents: new Map<string, FailedStudentEntry>(),
        };
        st.attempts += 1;
        st.accSum += app.accuracyPercent;
        if (!app.passed) {
          st.fails += 1;
          const prevFail = st.failedStudents.get(stu.id);
          if (prevFail) {
            prevFail.failCount += 1;
            if (safeMs >= prevFail.lastFailMs) {
              prevFail.lastFailMs = safeMs;
              prevFail.lastFailAccuracy = app.accuracyPercent;
            }
          } else {
            st.failedStudents.set(stu.id, {
              student: stu,
              failCount: 1,
              lastFailAccuracy: app.accuracyPercent,
              lastFailMs: safeMs,
              passedLater: completedSet.has(app.stepId),
            });
          }
        }
        stepStatsMap.set(app.stepId, st);
      }

      if (stuActive7d) activeStudents7d += 1;

      const avgAcc = apps.length > 0 ? Math.round(stuAccSum / apps.length) : null;
      const curSum = getStepSummary(prog.currentStepId);

      // Count consecutive recent failures on current step
      let currentFails = 0;
      for (const app of apps) {
        if (app.stepId === prog.currentStepId && !app.passed) {
          currentFails += 1;
        } else if (app.stepId === prog.currentStepId && app.passed) {
          break;
        }
      }

      const reasons: string[] = [];
      let severity = 0;
      if (currentFails >= 2) {
        reasons.push(`現在STEPで${currentFails}回連続不合格`);
        severity += 40 + currentFails * 10;
      } else if (currentFails === 1) {
        reasons.push('現在STEPで再挑戦中');
        severity += 20;
      }
      if (avgAcc !== null && avgAcc < 75) {
        reasons.push(`平均正答率 ${avgAcc}%`);
        severity += 30;
      }
      if ((prog.reviewQueueStepIds?.length ?? 0) >= 2) {
        reasons.push(`未消化の復習 ${prog.reviewQueueStepIds.length}件`);
        severity += 15;
      }
      if (apps.length === 0) {
        reasons.push('提出履歴なし');
        severity += 8;
      } else if (lastMs !== null && lastMs < sevenDaysAgoMs) {
        const daysIdle = Math.floor((nowMs - lastMs) / (24 * 60 * 60 * 1000));
        reasons.push(`${daysIdle}日間未提出`);
        severity += 12;
      }

      const isAcknowledged = isFollowUpAckActive(prog);
      const entry: AtRiskStudent = {
        student: stu,
        avgAccuracy: avgAcc,
        currentStepNum: curSum.index + 1,
        currentStepTitle: curSum.title,
        reasons,
        severity,
        lastActiveMs: lastMs,
        isAcknowledged,
        acknowledgedBy: prog.followUpAcknowledged?.acknowledgedBy,
      };

      if (reasons.length > 0) {
        if (isAcknowledged) {
          ackedList.push(entry);
        } else {
          atRiskList.push(entry);
        }
      } else {
        healthyList.push(entry);
      }
    }

    atRiskList.sort((a, b) => b.severity - a.severity);
    ackedList.sort((a, b) => b.severity - a.severity);
    healthyList.sort((a, b) => b.currentStepNum - a.currentStepNum);

    // Steps with failures, including the exact list of students who failed each step
    const weakSteps = Array.from(stepStatsMap.values())
      .filter((st) => st.fails > 0)
      .map((st) => {
        const avgAcc = Math.round(st.accSum / Math.max(1, st.attempts));
        const failedStudentList = Array.from(st.failedStudents.values()).sort((a, b) => {
          // 未クリアの生徒を先に、次に不合格回数が多い順
          if (a.passedLater !== b.passedLater) return a.passedLater ? 1 : -1;
          if (b.failCount !== a.failCount) return b.failCount - a.failCount;
          return b.lastFailMs - a.lastFailMs;
        });
        return {
          stepId: st.stepId,
          summary: getStepSummary(st.stepId),
          attempts: st.attempts,
          fails: st.fails,
          avgAcc,
          failedStudentList,
        };
      })
      .sort((a, b) => b.fails - a.fails || a.avgAcc - b.avgAcc)
      .slice(0, 12);

    return {
      activeStudents7d,
      attempts7d,
      atRiskList,
      ackedList,
      healthyList,
      weakSteps,
    };
  }, [students, progressStore, nowMs, sevenDaysAgoMs]);

  // 2. Last 7 days daily counts for compact activity sparkline
  const last7Days = useMemo(() => {
    const days: Array<{
      dateKey: string;
      label: string;
      count: number;
      passed: number;
      failed: number;
    }> = [];
    const byKey = new Map<string, (typeof days)[number]>();

    for (let i = 6; i >= 0; i -= 1) {
      const ms = nowMs - i * 24 * 60 * 60 * 1000;
      const d = new Date(ms);
      const key = toLocalDateKey(ms);
      const entry = {
        dateKey: key,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        count: 0,
        passed: 0,
        failed: 0,
      };
      days.push(entry);
      byKey.set(key, entry);
    }

    for (const act of recentActivities) {
      if (!act.timeMs) continue;
      const bucket = byKey.get(toLocalDateKey(act.timeMs));
      if (bucket) {
        bucket.count += 1;
        if (act.passed) bucket.passed += 1;
        else bucket.failed += 1;
      }
    }

    return days;
  }, [recentActivities, nowMs]);

  const max7d = Math.max(2, ...last7Days.map((d) => d.count));
  const activeRatioPct =
    students.length > 0 ? Math.round((overview.activeStudents7d / students.length) * 100) : 0;

  const passedActivityCount = useMemo(
    () => recentActivities.filter((a) => a.passed).length,
    [recentActivities]
  );
  const failedActivityCount = recentActivities.length - passedActivityCount;

  const compactActivities = useMemo(() => {
    const base =
      activityFilter === 'passed'
        ? recentActivities.filter((a) => a.passed)
        : activityFilter === 'failed'
          ? recentActivities.filter((a) => !a.passed)
          : recentActivities;
    return base.slice(0, 30);
  }, [recentActivities, activityFilter]);

  const urgentList = overview.atRiskList.filter((r) => r.severity >= 40);
  const watchList = overview.atRiskList.filter((r) => r.severity >= 20 && r.severity < 40);
  const urgentCount = urgentList.length;
  const watchCount = watchList.length;
  const ackedCount = overview.ackedList.length;
  const healthyDisplayList = [
    ...overview.healthyList,
    ...overview.ackedList,
    ...overview.atRiskList.filter((r) => r.severity < 20),
  ];

  const visibleFollowUpList =
    followUpFilter === 'urgent'
      ? urgentList
      : followUpFilter === 'watch'
        ? watchList
        : followUpFilter === 'acked'
          ? overview.ackedList
          : followUpFilter === 'healthy'
            ? healthyDisplayList
            : overview.atRiskList;

  return (
    <div className="space-y-5">
      {/* Row 1: Compact 7-Day Activity (4 cols) + Recent Activity with Passed & Failed (8 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: 直近7日の活動 */}
        <section className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-2xs lg:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500">
                  <Flame className="h-3.5 w-3.5 text-blue-600" />
                  <span>直近7日の活動</span>
                  {selectedClassKey !== 'ALL' && (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                      {selectedClassKey}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-black tracking-tight text-neutral-950">
                    {overview.activeStudents7d}
                  </span>
                  <span className="text-xs font-semibold text-neutral-400">
                    / {students.length} 名（{activeRatioPct}%）
                  </span>
                </div>
              </div>
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-blue-700">
                提出 {overview.attempts7d}回
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-neutral-400">
              過去7日間に1回以上提出した生徒数と日別提出回数
            </p>
          </div>

          {/* 7-Day Visual Sparkline Bars */}
          <div className="mt-5 flex h-24 items-end gap-2">
            {last7Days.map((d) => {
              const hPct = d.count > 0 ? Math.max(16, Math.round((d.count / max7d) * 100)) : 6;
              return (
                <div
                  key={d.dateKey}
                  className="flex flex-1 flex-col items-center gap-1"
                  title={`${d.label}: 提出 ${d.count}回（合格 ${d.passed}回 / 不合格 ${d.failed}回）`}
                >
                  <span className="font-mono text-[10px] font-bold text-neutral-500">
                    {d.count > 0 ? d.count : ''}
                  </span>
                  <div className="flex h-14 w-full items-end">
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        d.count > 0 ? 'bg-blue-500' : 'bg-neutral-100'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-neutral-400">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: 直近の動き（合格・不合格の両方を切替・一覧表示） */}
        <section className="flex flex-col rounded-2xl border border-neutral-200/90 bg-white shadow-2xs lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
            <div className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-teal-700" />
              <h2 className="text-sm font-bold text-neutral-900">直近の動き</h2>
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-bold text-neutral-600">
                {recentActivities.length}件
              </span>
            </div>
            <div className="flex rounded-lg bg-neutral-100 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setActivityFilter('all')}
                className={`rounded-md px-2.5 py-1 transition ${
                  activityFilter === 'all'
                    ? 'bg-white text-neutral-900 shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                すべて
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('passed')}
                className={`rounded-md px-2.5 py-1 transition ${
                  activityFilter === 'passed'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                合格 ({passedActivityCount})
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('failed')}
                className={`rounded-md px-2.5 py-1 transition ${
                  activityFilter === 'failed'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                不合格 ({failedActivityCount})
              </button>
            </div>
          </div>

          <div className="max-h-[250px] flex-1 divide-y divide-neutral-100 overflow-y-auto">
            {compactActivities.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-neutral-400">
                {activityFilter === 'failed'
                  ? '不合格の提出記録はありません。'
                  : activityFilter === 'passed'
                    ? '合格の提出記録はまだありません。'
                    : 'まだ提出記録がありません。'}
              </p>
            ) : (
              compactActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onSelectStudent(act.studentId)}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition hover:bg-teal-50/40"
                >
                  {act.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-neutral-900">
                          {act.studentName}
                        </span>
                        <span className="shrink-0 text-[10px] text-neutral-400">
                          {act.classGroup}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black ${
                            act.passed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {act.passed ? '合格' : '不合格'}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-neutral-400">
                        {formatRelativeTime(act.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-neutral-600">
                      <span className="font-mono font-bold text-teal-800">
                        STEP {act.stepNumber}
                      </span>{' '}
                      <span className="text-neutral-700">{act.stepTitle}</span>
                      <span
                        className={`ml-2 font-mono font-bold ${
                          act.passed ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {act.accuracyPercent}%
                      </span>
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 2: Priority Support (At-Risk Students) + Failed Steps with Student Names */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: 要フォロー・個別確認おすすめ生徒 */}
        <section className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                要フォロー・個別確認おすすめ生徒
              </h2>
              <p className="mt-0.5 text-[11px] text-neutral-400">
                生徒クリックで個別データへ移動／問題なければ「確認済み」でクリアできます
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRoster}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-50"
            >
              <Users className="h-3.5 w-3.5" />
              <span>全員の名簿</span>
            </button>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'action', label: '要対応すべて', count: overview.atRiskList.length, activeCls: 'bg-neutral-900 text-white' },
                { id: 'urgent', label: '優先', count: urgentCount, activeCls: 'bg-rose-600 text-white' },
                { id: 'watch', label: '確認', count: watchCount, activeCls: 'bg-amber-500 text-white' },
                { id: 'acked', label: '確認済み', count: ackedCount, activeCls: 'bg-teal-700 text-white' },
                { id: 'healthy', label: '順調', count: healthyDisplayList.length, activeCls: 'bg-emerald-600 text-white' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFollowUpFilter(tab.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  followUpFilter === tab.id
                    ? tab.activeCls
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] opacity-85">{tab.count}</span>
              </button>
            ))}
          </div>

          {visibleFollowUpList.length === 0 ? (
            <div className="rounded-xl bg-emerald-50/60 py-8 text-center text-xs font-semibold text-emerald-800">
              {followUpFilter === 'acked'
                ? '現在「確認済み（現状維持OK）」になっている生徒はいません。'
                : followUpFilter === 'healthy'
                  ? '順調カテゴリの生徒はまだいません。'
                  : 'この区分に該当する要フォロー生徒はいません。順調に進んでいます！'}
            </div>
          ) : (
            <div className="max-h-96 divide-y divide-neutral-100 overflow-y-auto pr-1">
              {visibleFollowUpList.map((item) => (
                <div
                  key={item.student.id}
                  className="group flex items-center justify-between gap-2 py-2.5 transition hover:bg-neutral-50/80"
                >
                  <button
                    type="button"
                    onClick={() => onSelectStudent(item.student.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-neutral-900 group-hover:text-teal-800">
                        {item.student.name}
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        {item.student.classLabel}
                      </span>
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-800">
                        STEP {item.currentStepNum}
                      </span>
                      {item.isAcknowledged && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <Check className="h-2.5 w-2.5" />
                          確認済み
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {item.reasons.length > 0 ? (
                        item.reasons.map((r) => (
                          <span
                            key={r}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              item.isAcknowledged
                                ? 'bg-neutral-100 text-neutral-500'
                                : item.severity >= 40
                                  ? 'bg-rose-50 text-rose-700'
                                  : item.severity >= 20
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-neutral-100 text-neutral-600'
                            }`}
                          >
                            {r}
                          </span>
                        ))
                      ) : (
                        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          順調に進行中
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {onToggleFollowUpAck && item.reasons.length > 0 && !item.isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => onToggleFollowUpAck(item.student.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                        title="レベルを戻さずこのまま進めてOKとして確認済みにする"
                      >
                        <Check className="h-3 w-3" />
                        <span>確認済み</span>
                      </button>
                    )}
                    {onToggleFollowUpAck && item.isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => onToggleFollowUpAck(item.student.id, false)}
                        className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[10px] font-semibold text-neutral-500 transition hover:border-amber-300 hover:text-amber-800"
                        title="確認済みを解除して要フォロー一覧へ戻す"
                      >
                        解除
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectStudent(item.student.id)}
                      className="rounded-lg p-1 text-neutral-300 transition hover:bg-neutral-100 hover:text-teal-700"
                      title="個別データを開く"
                      aria-label={`${item.student.name}の個別データを開く`}
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: 不合格が出た単元（誰が不合格になったかを生徒チップで表示） */}
        <section className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-2xs">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-neutral-900">
              不合格が出た単元（授業フォロー推奨）
            </h2>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              不合格になった生徒名をクリックすると個別データへ移動します（済＝のちに合格済み）
            </p>
          </div>

          {overview.weakSteps.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 py-8 text-center text-xs text-neutral-400">
              現在、不合格が出ている単元はありません。
            </div>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {overview.weakSteps.map((ws) => (
                <div
                  key={ws.stepId}
                  className="rounded-xl border border-neutral-200/80 bg-neutral-50/40 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-neutral-700 ring-1 ring-neutral-200">
                        STEP {ws.summary.index + 1}
                      </span>
                      <span className="truncate font-bold text-neutral-900">
                        {ws.summary.stage}・{ws.summary.title}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-bold text-rose-700">
                      不合格 {ws.fails}回（{ws.failedStudentList.length}名）
                    </span>
                  </div>

                  {/* 不合格になった生徒一覧（クリックで個別画面へ） */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ws.failedStudentList.map((fs) => (
                      <button
                        key={fs.student.id}
                        type="button"
                        onClick={() => onSelectStudent(fs.student.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                          fs.passedLater
                            ? 'border-neutral-200 bg-white text-neutral-600 hover:border-teal-400 hover:text-teal-800'
                            : 'border-rose-200 bg-rose-50/90 text-rose-800 hover:bg-rose-600 hover:text-white'
                        }`}
                        title={`${fs.student.name}（${fs.student.classLabel}）: 不合格 ${fs.failCount}回・直近 ${fs.lastFailAccuracy}%${fs.passedLater ? '（のちに合格済み）' : '（未合格）'}`}
                      >
                        <span>{fs.student.name}</span>
                        <span className="font-mono text-[10px] opacity-80">
                          {fs.failCount > 1 ? `${fs.failCount}回・` : ''}
                          {fs.lastFailAccuracy}%
                        </span>
                        {fs.passedLater && (
                          <span className="rounded bg-emerald-100 px-1 text-[9px] font-black text-emerald-700">
                            済
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
