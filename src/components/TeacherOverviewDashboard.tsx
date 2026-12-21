import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Flame,
  RotateCcw,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ALL_MICRO_STEPS, getStepSummary } from '../lib/contentLoader';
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
  const [activityFilter, setActivityFilter] = useState<'all' | 'passed'>('all');
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [followUpFilter, setFollowUpFilter] = useState<
    'action' | 'urgent' | 'watch' | 'acked' | 'healthy'
  >('action');
  const [highlightFollowUp, setHighlightFollowUp] = useState(false);
  const followUpSectionRef = useRef<HTMLElement | null>(null);

  const jumpToFollowUp = (filter: 'action' | 'urgent' | 'watch' | 'acked' | 'healthy') => {
    setFollowUpFilter(filter);
    setHighlightFollowUp(true);
    followUpSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => setHighlightFollowUp(false), 1500);
  };

  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

  // 1. Aggregate school/class-wide KPIs & per-student risk detection
  const overview = useMemo(() => {
    let totalAttempts = 0;
    let totalPassed = 0;
    let accuracySum = 0;
    let totalSolvedProblems = 0;
    let totalCompletedSteps = 0;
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
        studentIds: Set<string>;
        failStudentIds: Set<string>;
      }
    >();

    for (const stu of students) {
      const prog = progressStore[stu.id];
      if (!prog) continue;

      const apps = prog.approvals ?? [];
      totalSolvedProblems += prog.totalSolvedProblems ?? 0;
      totalCompletedSteps += prog.completedStepIds?.length ?? 0;

      let stuAccSum = 0;
      let stuActive7d = false;
      let lastMs: number | null = null;

      for (const app of apps) {
        totalAttempts += 1;
        if (app.passed) totalPassed += 1;
        accuracySum += app.accuracyPercent;
        stuAccSum += app.accuracyPercent;

        const ms = Date.parse(app.approvedAt);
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
          studentIds: new Set<string>(),
          failStudentIds: new Set<string>(),
        };
        st.attempts += 1;
        if (!app.passed) {
          st.fails += 1;
          st.failStudentIds.add(stu.id);
        }
        st.accSum += app.accuracyPercent;
        st.studentIds.add(stu.id);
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

    // Weakest / highest-stumble steps across the group
    const weakSteps = Array.from(stepStatsMap.values())
      .map((st) => {
        const avgAcc = Math.round(st.accSum / Math.max(1, st.attempts));
        const failRate = Math.round((st.fails / Math.max(1, st.attempts)) * 100);
        return {
          stepId: st.stepId,
          summary: getStepSummary(st.stepId),
          attempts: st.attempts,
          fails: st.fails,
          avgAcc,
          failRate,
          failStudentCount: st.failStudentIds.size,
        };
      })
      .filter((s) => s.fails > 0 || s.avgAcc < 90)
      .sort((a, b) => b.fails - a.fails || a.avgAcc - b.avgAcc)
      .slice(0, 6);

    return {
      totalAttempts,
      totalPassed,
      avgAccuracy: totalAttempts > 0 ? Math.round(accuracySum / totalAttempts) : null,
      passRate: totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : null,
      totalSolvedProblems,
      totalCompletedSteps,
      activeStudents7d,
      attempts7d,
      atRiskList,
      ackedList,
      healthyList,
      weakSteps,
    };
  }, [students, progressStore, nowMs, sevenDaysAgoMs]);

  // 2. Last 14 days daily trend (submission volume + daily avg accuracy)
  const dailyTrend = useMemo(() => {
    const days: Array<{
      dateKey: string;
      label: string;
      count: number;
      passed: number;
      accSum: number;
    }> = [];
    const byKey = new Map<string, (typeof days)[number]>();

    for (let i = 13; i >= 0; i -= 1) {
      const ms = nowMs - i * 24 * 60 * 60 * 1000;
      const d = new Date(ms);
      const key = toLocalDateKey(ms);
      const entry = {
        dateKey: key,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        count: 0,
        passed: 0,
        accSum: 0,
      };
      days.push(entry);
      byKey.set(key, entry);
    }

    for (const act of recentActivities) {
      if (!act.timeMs) continue;
      const key = toLocalDateKey(act.timeMs);
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.count += 1;
        if (act.passed) bucket.passed += 1;
        bucket.accSum += act.accuracyPercent;
      }
    }

    return days.map((d) => ({
      ...d,
      avgAcc: d.count > 0 ? Math.round(d.accSum / d.count) : null,
    }));
  }, [recentActivities, nowMs]);

  // Filtered compact activity list
  const compactActivities = useMemo(() => {
    const base =
      activityFilter === 'passed'
        ? recentActivities.filter((a) => a.passed)
        : recentActivities;
    return base.slice(0, 15);
  }, [recentActivities, activityFilter]);

  // SVG Combo Chart geometry (bars = count, line = avg accuracy)
  const chartW = 560;
  const chartH = 195;
  const padL = 36;
  const padR = 36;
  const padT = 16;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxCount = Math.max(4, ...dailyTrend.map((d) => d.count));

  const dayPoints = dailyTrend.map((d, idx) => {
    const stepW = plotW / dailyTrend.length;
    const cx = padL + stepW * idx + stepW / 2;
    const barW = Math.max(10, stepW * 0.56);
    const barH = (d.count / maxCount) * plotH;
    const barY = padT + plotH - barH;
    const accY = d.avgAcc !== null ? padT + plotH - (d.avgAcc / 100) * plotH : null;
    return { ...d, cx, barX: cx - barW / 2, barW, barH, barY, accY };
  });

  const accLinePoints = dayPoints
    .filter((p) => p.accY !== null)
    .map((p) => `${p.cx.toFixed(1)},${(p.accY as number).toFixed(1)}`)
    .join(' ');

  const hoveredDay = hoveredDayIdx !== null ? dayPoints[hoveredDayIdx] : null;

  // Visual KPI Helpers: Donut Gauge, 7-Day Mini Bars, Class Health Breakdown
  const last7Days = dailyTrend.slice(-7);
  const max7d = Math.max(2, ...last7Days.map((d) => d.count));
  const activeRatioPct =
    students.length > 0 ? Math.round((overview.activeStudents7d / students.length) * 100) : 0;

  const urgentList = overview.atRiskList.filter((r) => r.severity >= 40);
  const watchList = overview.atRiskList.filter((r) => r.severity >= 20 && r.severity < 40);
  const urgentCount = urgentList.length;
  const watchCount = watchList.length;
  const ackedCount = overview.ackedList.length;
  const healthyCount = Math.max(0, students.length - urgentCount - watchCount);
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
  const avgStepsPerStudent =
    students.length > 0 ? Math.round((overview.totalCompletedSteps / students.length) * 10) / 10 : 0;
  const avgCompletionPct = Math.min(
    100,
    Math.round((avgStepsPerStudent / Math.max(1, ALL_MICRO_STEPS.length)) * 1000) / 10
  );

  // Donut Ring Geometry (r=24, C ≈ 150.8)
  const donutR = 24;
  const donutC = 2 * Math.PI * donutR;
  const accVal = overview.avgAccuracy ?? 0;
  const accDash = (accVal / 100) * donutC;
  const accColor =
    accVal >= 90 ? '#10b981' : accVal >= 80 ? '#0d9488' : accVal >= 70 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="space-y-5">
      {/* Row 1: 4 Visual-First Executive KPI Graph Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: 平均正答率・合格率（SVG ドーナツゲージ） */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-2xs">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500">
              <Target className="h-3.5 w-3.5 text-teal-700" />
              <span>平均正答率</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-black tracking-tight text-neutral-950">
                {overview.avgAccuracy !== null ? `${overview.avgAccuracy}%` : '—'}
              </span>
              {overview.passRate !== null && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  合格 {overview.passRate}%
                </span>
              )}
            </div>
            {/* Mini pass-rate progress bar */}
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${overview.passRate ?? 0}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] font-medium text-neutral-400">
              提出 {overview.totalAttempts} 回（合格 {overview.totalPassed}）
            </p>
          </div>

          <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0" aria-hidden="true">
            <circle cx="32" cy="32" r={donutR} fill="none" stroke="#f1f5f9" strokeWidth="7" />
            {overview.avgAccuracy !== null && (
              <circle
                cx="32"
                cy="32"
                r={donutR}
                fill="none"
                stroke={accColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${accDash} ${donutC}`}
                transform="rotate(-90 32 32)"
              />
            )}
            <text
              x="32"
              y="35.5"
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fontFamily="ui-monospace, monospace"
              fill="#0f172a"
            >
              {overview.avgAccuracy !== null ? `${overview.avgAccuracy}%` : '—'}
            </text>
          </svg>
        </div>

        {/* Card 2: 直近7日の活動（7日間ミニ棒グラフ＋アクティブ率バー） */}
        <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500">
                <Flame className="h-3.5 w-3.5 text-blue-600" />
                <span>直近7日の活動</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-black tracking-tight text-neutral-950">
                  {overview.activeStudents7d}
                </span>
                <span className="text-xs font-semibold text-neutral-400">
                  / {students.length} 名（{activeRatioPct}%）
                </span>
              </div>
            </div>
            <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700">
              {overview.attempts7d}回
            </span>
          </div>

          {/* 7-Day Visual Sparkline Bars */}
          <div className="mt-2.5 flex h-11 items-end gap-1.5">
            {last7Days.map((d) => {
              const hPct = d.count > 0 ? Math.max(18, Math.round((d.count / max7d) * 100)) : 8;
              return (
                <div
                  key={d.dateKey}
                  className="flex flex-1 flex-col items-center gap-0.5"
                  title={`${d.label}: 提出 ${d.count}回（合格 ${d.passed}回）`}
                >
                  <div className="flex h-8 w-full items-end">
                    <div
                      className={`w-full rounded-t-sm transition-all ${
                        d.count > 0 ? 'bg-blue-500' : 'bg-neutral-100'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[8.5px] text-neutral-400">
                    {d.label.split('/')[1]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 3: クラス学習コンディション（クリックで該当生徒一覧へジャンプ） */}
        <div
          className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-2xs transition hover:border-amber-300 hover:shadow-xs"
        >
          <button
            type="button"
            onClick={() =>
              jumpToFollowUp(
                urgentCount > 0 ? 'urgent' : watchCount > 0 ? 'watch' : 'action'
              )
            }
            className="flex w-full items-start justify-between gap-2 text-left"
            title="クリックして要フォロー生徒一覧へ移動"
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                <span>要フォロー状況</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-black tracking-tight text-neutral-950">
                  {urgentCount + watchCount}
                </span>
                <span className="text-xs font-semibold text-neutral-400">名（優先対応）</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              <span>一覧へ</span>
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </button>

          <div className="mt-3 space-y-1.5">
            {/* 3-segment clickable stacked health bar */}
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-neutral-100">
              {students.length > 0 && (
                <>
                  {healthyCount > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpToFollowUp('healthy')}
                      className="h-full bg-emerald-500 transition-all hover:brightness-110"
                      style={{ width: `${(healthyCount / students.length) * 100}%` }}
                      title={`順調: ${healthyCount}名（クリックで一覧表示）`}
                      aria-label={`順調 ${healthyCount}名を表示`}
                    />
                  )}
                  {watchCount > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpToFollowUp('watch')}
                      className="h-full bg-amber-400 transition-all hover:brightness-110"
                      style={{ width: `${(watchCount / students.length) * 100}%` }}
                      title={`確認: ${watchCount}名（クリックで一覧表示）`}
                      aria-label={`確認 ${watchCount}名を表示`}
                    />
                  )}
                  {urgentCount > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpToFollowUp('urgent')}
                      className="h-full bg-rose-500 transition-all hover:brightness-110"
                      style={{ width: `${(urgentCount / students.length) * 100}%` }}
                      title={`優先: ${urgentCount}名（クリックで一覧表示）`}
                      aria-label={`優先 ${urgentCount}名を表示`}
                    />
                  )}
                </>
              )}
            </div>
            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-neutral-600">
              <button
                type="button"
                onClick={() => jumpToFollowUp('healthy')}
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition hover:bg-emerald-50 hover:text-emerald-800"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                順調 {healthyCount}
              </button>
              <button
                type="button"
                onClick={() => jumpToFollowUp('watch')}
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition hover:bg-amber-50 hover:text-amber-800"
              >
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                確認 {watchCount}
              </button>
              <button
                type="button"
                onClick={() => jumpToFollowUp('urgent')}
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition hover:bg-rose-50 hover:text-rose-800"
              >
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                優先 {urgentCount}
              </button>
            </div>
          </div>
        </div>

        {/* Card 4: 累計演習量＆平均進捗ゲージ */}
        <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-500">
                <BookOpenCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>累計演習量</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="font-mono text-2xl font-black tracking-tight text-neutral-950">
                  {overview.totalSolvedProblems.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-neutral-400">問</span>
              </div>
            </div>
            <span className="rounded-lg bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-800">
              平均 {avgStepsPerStudent}S
            </span>
          </div>

          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-500">
              <span>クラス平均到達率</span>
              <span className="font-mono font-bold text-teal-800">{avgCompletionPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all"
                style={{ width: `${Math.max(3, avgCompletionPct)}%` }}
              />
            </div>
            <p className="text-[10px] text-neutral-400">
              累計クリア {overview.totalCompletedSteps} STEP（全 {ALL_MICRO_STEPS.length}）
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: 14-Day Trend Chart (8 cols) + Compact Live Activity Feed (4 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: 14-Day Activity & Accuracy Trend Chart */}
        <section className="flex flex-col rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-2xs lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-teal-700" />
                <h2 className="text-sm font-bold text-neutral-900">
                  直近14日間の学習量と平均正答率
                </h2>
                {selectedClassKey !== 'ALL' && (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                    {selectedClassKey}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-neutral-400">
                棒グラフ＝1日あたりの提出回数 ／ 折れ線＝その日の平均正答率（%）
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-neutral-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-200" />
                提出数
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-teal-700" />
                正答率
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-auto w-full min-w-[420px]"
              role="img"
              aria-label="直近14日間の学習量と平均正答率"
            >
              {/* Grid lines for % */}
              {[0, 50, 90, 100].map((pct) => {
                const y = padT + plotH - (pct / 100) * plotH;
                const isPass = pct === 90;
                return (
                  <g key={pct}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke={isPass ? '#fda4af' : '#f1f5f9'}
                      strokeWidth={isPass ? '1.2' : '1'}
                      strokeDasharray={isPass ? '4 3' : undefined}
                    />
                    <text
                      x={chartW - padR + 5}
                      y={y + 3}
                      fontSize="9.5"
                      fill={isPass ? '#e11d48' : '#94a3b8'}
                      fontFamily="monospace"
                    >
                      {pct}%
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {dayPoints.map((p, idx) => {
                const isHov = hoveredDayIdx === idx;
                return (
                  <g
                    key={p.dateKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onMouseLeave={() => setHoveredDayIdx(null)}
                    onClick={() => setHoveredDayIdx((prev) => (prev === idx ? null : idx))}
                  >
                    <rect
                      x={p.barX}
                      y={padT}
                      width={p.barW}
                      height={plotH}
                      fill={isHov ? '#f0fdfa' : 'transparent'}
                      rx="4"
                    />
                    {p.count > 0 && (
                      <rect
                        x={p.barX}
                        y={p.barY}
                        width={p.barW}
                        height={Math.max(3, p.barH)}
                        fill={isHov ? '#14b8a6' : '#99f6e4'}
                        rx="4"
                      />
                    )}
                    {(idx % 2 === 1 || idx === dayPoints.length - 1) && (
                      <text
                        x={p.cx}
                        y={chartH - 8}
                        textAnchor="middle"
                        fontSize="9.5"
                        fill="#64748b"
                        fontFamily="monospace"
                      >
                        {p.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Accuracy Line */}
              {accLinePoints.includes(' ') && (
                <polyline
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={accLinePoints}
                  className="pointer-events-none"
                />
              )}

              {/* Accuracy Dots */}
              {dayPoints.map(
                (p, idx) =>
                  p.accY !== null && (
                    <circle
                      key={`dot-${p.dateKey}`}
                      cx={p.cx}
                      cy={p.accY}
                      r={hoveredDayIdx === idx ? 5 : 3.5}
                      fill="#0f766e"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="pointer-events-none"
                    />
                  )
              )}
            </svg>
          </div>

          <div className="mt-2 flex min-h-[30px] items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
            {hoveredDay ? (
              <>
                <span className="font-bold text-slate-900">{hoveredDay.label}</span>
                <span>
                  提出 <strong>{hoveredDay.count}回</strong>（合格 {hoveredDay.passed}回）・平均正答率{' '}
                  <strong className="text-teal-800">
                    {hoveredDay.avgAcc !== null ? `${hoveredDay.avgAcc}%` : '—'}
                  </strong>
                </span>
              </>
            ) : (
              <span className="text-slate-400">
                棒グラフにカーソルを合わせると日別の提出数と平均正答率を確認できます
              </span>
            )}
          </div>
        </section>

        {/* Right: Compact Recent Activity Widget */}
        <section className="flex flex-col rounded-2xl border border-neutral-200/90 bg-white shadow-2xs lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
            <div className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-teal-700" />
              <h2 className="text-xs font-bold text-neutral-900">直近の動き</h2>
              <span className="rounded-full bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-neutral-600">
                {recentActivities.length}
              </span>
            </div>
            <div className="flex rounded-lg bg-neutral-100 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setActivityFilter('all')}
                className={`rounded-md px-2 py-0.5 transition ${
                  activityFilter === 'all'
                    ? 'bg-white text-neutral-900 shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                すべて
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('passed')}
                className={`rounded-md px-2 py-0.5 transition ${
                  activityFilter === 'passed'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                合格
              </button>
            </div>
          </div>

          <div className="max-h-[268px] flex-1 divide-y divide-neutral-100 overflow-y-auto">
            {compactActivities.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-neutral-400">
                まだ提出記録がありません。
              </p>
            ) : (
              compactActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onSelectStudent(act.studentId)}
                  className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition hover:bg-teal-50/40"
                >
                  {act.passed ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-xs font-bold text-neutral-900">
                        {act.studentName}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-neutral-400">
                        {formatRelativeTime(act.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-neutral-600">
                      <span className="font-mono font-bold text-teal-800">
                        STEP {act.stepNumber}
                      </span>{' '}
                      {act.passed ? 'を合格' : 'に再挑戦'}
                      <span
                        className={`ml-1.5 font-mono font-bold ${
                          act.passed ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {act.accuracyPercent}%
                      </span>
                      <span className="ml-1 text-[10px] text-neutral-400">
                        ({act.stepTitle})
                      </span>
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 3: Priority Support (At-Risk Students) + Class Weakest Steps */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Students Needing Support (Filterable & Acknowledgeable) */}
        <section
          ref={followUpSectionRef}
          className={`scroll-mt-20 rounded-2xl border bg-white p-5 shadow-2xs transition ${
            highlightFollowUp
              ? 'border-amber-400 ring-2 ring-amber-300/70'
              : 'border-neutral-200/90'
          }`}
        >
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                要フォロー・個別確認おすすめ生徒
              </h2>
              <p className="mt-0.5 text-[11px] text-neutral-400">
                生徒クリックで個別データへ移動／レベル維持でOKなら「確認済み」でクリアできます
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

          {/* Filter Tabs (Synced with Top KPI Graph Clicks) */}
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
            <div className="max-h-80 divide-y divide-neutral-100 overflow-y-auto pr-1">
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
                          確認済み（維持OK）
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
                          {item.avgAccuracy !== null ? `（平均正答率 ${item.avgAccuracy}%）` : ''}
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
                        title="レベルを戻さずこのまま進めてOKとして確認済みにする（新しく不合格が増えたら再表示されます）"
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
                      title="個別グラフ・学習データを開く"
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

        {/* Right: Weakest Steps Across Class */}
        <section className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-2xs">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-neutral-900">
              つまずきが多い単元（授業フォロー推奨）
            </h2>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              不合格・再挑戦が多く発生しているステップを平均正答率とともに集計
            </p>
          </div>

          {overview.weakSteps.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 py-8 text-center text-xs text-neutral-400">
              まだつまずきが集中している単元データはありません。
            </div>
          ) : (
            <div className="space-y-3">
              {overview.weakSteps.map((ws) => {
                const barColor =
                  ws.avgAcc >= 85
                    ? 'bg-amber-400'
                    : ws.avgAcc >= 70
                    ? 'bg-orange-400'
                    : 'bg-rose-500';
                return (
                  <div key={ws.stepId} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-neutral-700">
                          STEP {ws.summary.index + 1}
                        </span>
                        <span className="truncate font-semibold text-neutral-800">
                          {ws.summary.stage}・{ws.summary.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                        <span className="text-rose-700 font-bold">
                          不合格 {ws.fails}回（{ws.failStudentCount}名）
                        </span>
                        <span className="font-bold text-neutral-700">平均 {ws.avgAcc}%</span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.max(5, ws.avgAcc)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
