import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Flame,
  Users,
  XCircle,
} from 'lucide-react';
import { getStepSummary, getWorksheetData } from '../lib/contentLoader';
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
  onStartGrading?: (studentId: string) => void;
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

/** タイトルの長い接頭辞・括弧注記を省いて視認性を高める */
function cleanShortStepTitle(raw: string): string {
  return raw
    .replace(/^【PRIME】\s*/, '')
    .replace(/\s*[（(]A問題[^）)]*[）)]/g, '')
    .trim();
}

export function TeacherOverviewDashboard({
  students,
  progressStore,
  selectedClassKey,
  recentActivities,
  onSelectStudent,
  onStartGrading,
  onOpenRoster,
  onToggleFollowUpAck,
}: TeacherOverviewDashboardProps) {
  const [activityFilter, setActivityFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [followUpFilter, setFollowUpFilter] = useState<
    'action' | 'urgent' | 'watch' | 'acked' | 'healthy'
  >('action');
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>({});

  const nowMs = useMemo(
    () => Date.now(),
    [students, progressStore, recentActivities]
  );
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

  // 1. Aggregate 7-day activity, per-student follow-up status, and failed-unit breakdown
  const overview = useMemo(() => {
    let activeStudents7d = 0;
    let attempts7d = 0;

    interface ReasonTag {
      text: string;
      tone: 'rose' | 'amber' | 'slate';
    }

    interface AtRiskStudent {
      student: UserAccount;
      avgAccuracy: number | null;
      currentStepNum: number;
      currentStepTitle: string;
      tags: ReasonTag[];
      severity: number;
      isAcknowledged: boolean;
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
        passedCount: number;
        failedStudents: Map<string, FailedStudentEntry>;
        wrongNumberCounts: Map<number, number>;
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
          passedCount: 0,
          failedStudents: new Map<string, FailedStudentEntry>(),
          wrongNumberCounts: new Map<number, number>(),
        };
        st.attempts += 1;
        if (Array.isArray(app.wrongProblemNumbers)) {
          for (const num of app.wrongProblemNumbers) {
            if (typeof num === 'number' && num >= 1) {
              st.wrongNumberCounts.set(num, (st.wrongNumberCounts.get(num) ?? 0) + 1);
            }
          }
        }
        if (app.passed) {
          st.passedCount += 1;
        } else {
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

      let currentFails = 0;
      for (const app of apps) {
        if (app.stepId === prog.currentStepId && !app.passed) {
          currentFails += 1;
        } else if (app.stepId === prog.currentStepId && app.passed) {
          break;
        }
      }

      const tags: ReasonTag[] = [];
      let severity = 0;
      if (currentFails >= 2) {
        tags.push({ text: `${currentFails}連続×`, tone: 'rose' });
        severity += 40 + currentFails * 10;
      } else if (currentFails === 1) {
        tags.push({ text: '再挑戦中', tone: 'amber' });
        severity += 20;
      }
      if (avgAcc !== null && avgAcc < 75) {
        tags.push({ text: `正答率 ${avgAcc}%`, tone: 'rose' });
        severity += 30;
      }
      if ((prog.reviewQueueStepIds?.length ?? 0) >= 2) {
        tags.push({ text: `復習 ${prog.reviewQueueStepIds.length}`, tone: 'amber' });
        severity += 15;
      }
      if (apps.length === 0) {
        tags.push({ text: '未提出', tone: 'slate' });
        severity += 8;
      } else if (lastMs !== null && lastMs < sevenDaysAgoMs) {
        const daysIdle = Math.floor((nowMs - lastMs) / (24 * 60 * 60 * 1000));
        tags.push({ text: `${daysIdle}日未提出`, tone: 'slate' });
        severity += 12;
      }

      const isAcknowledged = isFollowUpAckActive(prog);
      const entry: AtRiskStudent = {
        student: stu,
        avgAccuracy: avgAcc,
        currentStepNum: curSum.index + 1,
        currentStepTitle: curSum.title,
        tags,
        severity,
        isAcknowledged,
      };

      if (tags.length > 0) {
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

    const weakSteps = Array.from(stepStatsMap.values())
      .filter((st) => st.fails > 0)
      .map((st) => {
        const passPct = Math.round((st.passedCount / Math.max(1, st.attempts)) * 100);
        const failedStudentList = Array.from(st.failedStudents.values()).sort((a, b) => {
          if (a.passedLater !== b.passedLater) return a.passedLater ? 1 : -1;
          if (b.failCount !== a.failCount) return b.failCount - a.failCount;
          return b.lastFailMs - a.lastFailMs;
        });
        const stillUnpassedCount = failedStudentList.filter((f) => !f.passedLater).length;
        let wsProblems: Array<{ prompt: string }> = [];
        if (st.wrongNumberCounts.size > 0) {
          try {
            wsProblems = getWorksheetData(st.stepId, 0).problems;
          } catch {
            wsProblems = [];
          }
        }
        const topWrongProblems = Array.from(st.wrongNumberCounts.entries())
          .map(([problemNumber, count]) => {
            const prompt = wsProblems[problemNumber - 1]?.prompt ?? '';
            const m = prompt.match(/^\*\*【(PRIME[^】]+)】\*\*/);
            return {
              problemNumber,
              count,
              primeTag: m ? m[1].trim() : null,
            };
          })
          .sort((a, b) => b.count - a.count || a.problemNumber - b.problemNumber)
          .slice(0, 6);
        return {
          stepId: st.stepId,
          summary: getStepSummary(st.stepId),
          attempts: st.attempts,
          fails: st.fails,
          passPct,
          stillUnpassedCount,
          failedStudentList,
          topWrongProblems,
        };
      })
      .sort(
        (a, b) =>
          b.stillUnpassedCount - a.stillUnpassedCount ||
          b.fails - a.fails ||
          a.passPct - b.passPct
      )
      .slice(0, 10);

    return {
      activeStudents7d,
      attempts7d,
      atRiskList,
      ackedList,
      healthyList,
      weakSteps,
    };
  }, [students, progressStore, nowMs, sevenDaysAgoMs]);

  // 2. Last 7 days daily counts (passed vs failed stacked bars)
  const last7Days = useMemo(() => {
    const days: Array<{
      dateKey: string;
      label: string;
      weekday: string;
      count: number;
      passed: number;
      failed: number;
    }> = [];
    const byKey = new Map<string, (typeof days)[number]>();
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];

    for (let i = 6; i >= 0; i -= 1) {
      const ms = nowMs - i * 24 * 60 * 60 * 1000;
      const d = new Date(ms);
      const key = toLocalDateKey(ms);
      const entry = {
        dateKey: key,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        weekday: weekdays[d.getDay()],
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

  // Mini Donut Ring for 7-day active rate
  const ringR = 22;
  const ringC = 2 * Math.PI * ringR;
  const ringDash = (activeRatioPct / 100) * ringC;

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
    <div className="space-y-6">
      {/* Row 1: Visual 7-Day Activity (5 cols) + Clean Activity Timeline (7 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: 直近7日の活動（リングゲージ＋合格/不合格2色バー） */}
        <section className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Flame className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-bold text-neutral-900">直近7日</h2>
                {selectedClassKey !== 'ALL' && (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                    {selectedClassKey}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-black tracking-tight text-neutral-950">
                  {overview.activeStudents7d}
                </span>
                <span className="text-xs font-semibold text-neutral-400">
                  / {students.length} 名
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  {overview.attempts7d} 提出
                </span>
              </div>
            </div>

            {/* Active Rate Ring */}
            <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0" aria-label={`参加率 ${activeRatioPct}%`}>
              <circle cx="28" cy="28" r={ringR} fill="none" stroke="#f1f5f9" strokeWidth="6" />
              <circle
                cx="28"
                cy="28"
                r={ringR}
                fill="none"
                stroke="#2563eb"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${ringDash} ${ringC}`}
                transform="rotate(-90 28 28)"
              />
              <text
                x="28"
                y="31.5"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
                fill="#0f172a"
              >
                {activeRatioPct}%
              </text>
            </svg>
          </div>

          {/* 7-Day Stacked Bar Chart (Passed = Emerald, Failed = Rose) */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-end gap-3 text-[10px] font-bold text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                合格
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                不合格
              </span>
            </div>
            <div className="flex h-28 items-end gap-2 rounded-xl bg-slate-50/80 px-3 pt-3 pb-2">
              {last7Days.map((d) => {
                const totalPct = d.count > 0 ? Math.max(14, Math.round((d.count / max7d) * 100)) : 6;
                const failSharePct = d.count > 0 ? Math.round((d.failed / d.count) * 100) : 0;
                const passSharePct = 100 - failSharePct;
                return (
                  <div
                    key={d.dateKey}
                    className="flex flex-1 flex-col items-center gap-1"
                    title={`${d.label}(${d.weekday}): 合格 ${d.passed} / 不合格 ${d.failed}`}
                  >
                    <span className="h-3 font-mono text-[10px] font-bold text-slate-500">
                      {d.count > 0 ? d.count : ''}
                    </span>
                    <div className="flex h-16 w-full max-w-[26px] items-end">
                      {d.count > 0 ? (
                        <div
                          className="flex w-full flex-col overflow-hidden rounded-t-md shadow-2xs transition-all"
                          style={{ height: `${totalPct}%` }}
                        >
                          {d.failed > 0 && (
                            <div
                              className="w-full bg-rose-400"
                              style={{ height: `${failSharePct}%` }}
                            />
                          )}
                          {d.passed > 0 && (
                            <div
                              className="w-full bg-emerald-500"
                              style={{ height: `${passSharePct}%` }}
                            />
                          )}
                        </div>
                      ) : (
                        <div className="h-1.5 w-full rounded-full bg-slate-200/80" />
                      )}
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-slate-400">
                      {d.weekday}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: 直近の動き（スッキリしたビジュアル行・右端正答率揃え） */}
        <section className="flex flex-col rounded-2xl border border-neutral-200/80 bg-white shadow-2xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <Activity className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-bold text-neutral-900">直近の動き</h2>
            </div>

            <div className="flex rounded-xl bg-neutral-100 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setActivityFilter('all')}
                className={`rounded-lg px-2.5 py-1 transition ${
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
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                  activityFilter === 'passed'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-neutral-500 hover:text-emerald-700'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                合格 {passedActivityCount}
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('failed')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                  activityFilter === 'failed'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-neutral-500 hover:text-rose-700'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                不合格 {failedActivityCount}
              </button>
            </div>
          </div>

          <div className="max-h-[252px] flex-1 divide-y divide-neutral-100 overflow-y-auto px-2 py-1">
            {compactActivities.length === 0 ? (
              <p className="px-4 py-12 text-center text-xs text-neutral-400">
                該当する記録はありません
              </p>
            ) : (
              compactActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onSelectStudent(act.studentId)}
                  title={`${act.studentName}（${act.classGroup}） STEP ${act.stepNumber}: ${act.stepTitle}`}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50"
                >
                  {/* Visual pass/fail icon badge */}
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      act.passed
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {act.passed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                  </span>

                  {/* Middle: 2 crisp lines only */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-bold text-neutral-900">
                        {act.studentName}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-bold text-teal-700">
                        S{act.stepNumber}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-neutral-400">
                      {cleanShortStepTitle(act.stepTitle)}
                    </p>
                  </div>

                  {/* Right: Score pill + relative time */}
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`min-w-[46px] rounded-lg px-2 py-1 text-center font-mono text-xs font-black ${
                        act.passed
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {act.accuracyPercent}%
                    </span>
                    <span className="w-11 text-right font-mono text-[10px] text-neutral-400">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 2: Follow-up Students (Left) + Failed Units with Visual Ratio & Student Chips (Right) */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: 要フォロー生徒 */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-neutral-900">要フォロー生徒</h2>
            <button
              type="button"
              onClick={onOpenRoster}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 transition hover:bg-neutral-50"
            >
              <Users className="h-3.5 w-3.5" />
              <span>名簿</span>
            </button>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'action', label: '要対応', count: overview.atRiskList.length, activeCls: 'bg-neutral-900 text-white' },
                { id: 'urgent', label: '優先', count: urgentCount, activeCls: 'bg-rose-600 text-white' },
                { id: 'watch', label: '確認', count: watchCount, activeCls: 'bg-amber-500 text-white' },
                { id: 'acked', label: '済', count: ackedCount, activeCls: 'bg-teal-700 text-white' },
                { id: 'healthy', label: '順調', count: healthyDisplayList.length, activeCls: 'bg-emerald-600 text-white' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFollowUpFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  followUpFilter === tab.id
                    ? tab.activeCls
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] opacity-80">{tab.count}</span>
              </button>
            ))}
          </div>

          {visibleFollowUpList.length === 0 ? (
            <div className="rounded-xl bg-emerald-50/50 py-10 text-center text-xs font-semibold text-emerald-700">
              該当する生徒はいません
            </div>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {visibleFollowUpList.map((item) => {
                const accentBar = item.isAcknowledged
                  ? 'bg-teal-400'
                  : item.severity >= 40
                    ? 'bg-rose-500'
                    : item.severity >= 20
                      ? 'bg-amber-400'
                      : item.tags.length === 0
                        ? 'bg-emerald-400'
                        : 'bg-slate-300';

                const avatarStyle = item.isAcknowledged
                  ? 'bg-teal-50 text-teal-700'
                  : item.severity >= 40
                    ? 'bg-rose-50 text-rose-700'
                    : item.severity >= 20
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-slate-100 text-slate-600';

                return (
                  <div
                    key={item.student.id}
                    className="group relative flex shrink-0 items-center gap-3 rounded-xl border border-neutral-200/80 bg-white py-2.5 pr-2.5 pl-3.5 transition hover:border-teal-300 hover:shadow-2xs"
                  >
                    {/* Left severity stripe */}
                    <span className={`absolute inset-y-0 left-0 w-1 rounded-l-xl ${accentBar}`} />

                    {/* Initial avatar */}
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${avatarStyle}`}
                    >
                      {item.student.initials || item.student.name.slice(0, 1)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectStudent(item.student.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-bold text-neutral-900 group-hover:text-teal-800">
                          {item.student.name}
                        </span>
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          S{item.currentStepNum}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.tags.length > 0 ? (
                          item.tags.map((tag) => (
                            <span
                              key={tag.text}
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                item.isAcknowledged
                                  ? 'bg-neutral-100 text-neutral-500'
                                  : tag.tone === 'rose'
                                    ? 'bg-rose-50 text-rose-700'
                                    : tag.tone === 'amber'
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {tag.text}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            順調
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      {onStartGrading && (
                        <button
                          type="button"
                          onClick={() => onStartGrading(item.student.id)}
                          className="inline-flex items-center gap-0.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-black text-rose-700 transition hover:bg-rose-600 hover:text-white"
                          title={`${item.student.name} の解答を表示して〇付け・結果送信を行う`}
                        >
                          <ClipboardCheck className="h-3 w-3" />
                          <span>〇付け</span>
                        </button>
                      )}
                      {onToggleFollowUpAck && item.tags.length > 0 && !item.isAcknowledged && (
                        <button
                          type="button"
                          onClick={() => onToggleFollowUpAck(item.student.id, true)}
                          className="inline-flex items-center gap-0.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                          title="レベル維持でOKとして確認済みにする"
                        >
                          <Check className="h-3 w-3" />
                          <span>OK</span>
                        </button>
                      )}
                      {onToggleFollowUpAck && item.isAcknowledged && (
                        <button
                          type="button"
                          onClick={() => onToggleFollowUpAck(item.student.id, false)}
                          className="rounded-lg border border-neutral-200 px-2 py-1 text-[10px] font-semibold text-neutral-500 hover:border-amber-300 hover:text-amber-800"
                          title="確認済みを解除"
                        >
                          戻す
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectStudent(item.student.id)}
                        className="rounded-lg p-1 text-neutral-300 transition hover:bg-neutral-100 hover:text-teal-700"
                        aria-label={`${item.student.name}を開く`}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: 不合格が出た単元（ビジュアル比率バー＋コンパクト展開式生徒チップ） */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-neutral-900">不合格が出た単元</h2>
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-rose-700">
              {overview.weakSteps.length} 単元
            </span>
          </div>

          {overview.weakSteps.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 py-10 text-center text-xs text-neutral-400">
              不合格が出ている単元はありません
            </div>
          ) : (
            <div className="max-h-[456px] space-y-3 overflow-y-auto pr-1">
              {overview.weakSteps.map((ws) => {
                const isExpanded = Boolean(expandedStepIds[ws.stepId]);
                const defaultVisibleCount = 4;
                const visibleStudents = isExpanded
                  ? ws.failedStudentList
                  : ws.failedStudentList.slice(0, defaultVisibleCount);
                const hiddenCount = ws.failedStudentList.length - visibleStudents.length;

                return (
                  <div
                    key={ws.stepId}
                    className="rounded-xl border border-neutral-200/80 bg-slate-50/50 p-3.5 transition hover:border-rose-200"
                  >
                    {/* Header: Step chip + short title + visual fail badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-black text-white">
                          S{ws.summary.index + 1}
                        </span>
                        <span
                          className="truncate text-xs font-bold text-neutral-900"
                          title={`${ws.summary.stage}・${ws.summary.title}`}
                        >
                          {cleanShortStepTitle(ws.summary.title)}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-black text-rose-700">
                        × {ws.failedStudentList.length}名
                      </span>
                    </div>

                    {/* Visual pass vs fail ratio bar */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-rose-200/80">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${ws.passPct}%` }}
                        />
                      </div>
                      <span className="shrink-0 font-mono text-[10px] font-bold text-neutral-500">
                        合格率 {ws.passPct}%
                      </span>
                    </div>

                    {/* Aggregated Most-Missed Problem Numbers */}
                    {ws.topWrongProblems.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1 text-[10.5px]">
                        <span className="font-bold text-slate-500">ミス多発:</span>
                        {ws.topWrongProblems.map((wp) => (
                          <span
                            key={`wp-${ws.stepId}-${wp.problemNumber}`}
                            className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 font-mono font-black text-amber-900"
                          >
                            <span>
                              問{wp.problemNumber}
                              {wp.primeTag ? `(${wp.primeTag})` : ''}
                            </span>
                            <span className="rounded bg-amber-700 px-1 text-[9px] text-white">
                              ×{wp.count}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Student chips (compact, clickable to jump to student detail) */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {visibleStudents.map((fs) => (
                        <button
                          key={fs.student.id}
                          type="button"
                          onClick={() => onSelectStudent(fs.student.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-1 text-[11px] font-bold transition ${
                            fs.passedLater
                              ? 'border-neutral-200 bg-white text-neutral-500 hover:border-teal-400 hover:text-teal-800'
                              : 'border-rose-200 bg-white text-rose-800 shadow-2xs hover:bg-rose-600 hover:text-white'
                          }`}
                          title={`${fs.student.name}（${fs.student.classLabel}）: 不合格${fs.failCount}回・${fs.lastFailAccuracy}%${fs.passedLater ? '（のちに合格済）' : ''}`}
                        >
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-black ${
                              fs.passedLater
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {fs.passedLater ? '✓' : fs.student.initials || fs.student.name.slice(0, 1)}
                          </span>
                          <span>{fs.student.name}</span>
                          <span className="font-mono text-[10px] opacity-75">
                            {fs.lastFailAccuracy}%
                          </span>
                        </button>
                      ))}

                      {(hiddenCount > 0 || isExpanded) && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedStepIds((prev) => ({
                              ...prev,
                              [ws.stepId]: !prev[ws.stepId],
                            }))
                          }
                          className="inline-flex items-center gap-0.5 rounded-full bg-neutral-200/80 px-2.5 py-1 text-[10px] font-bold text-neutral-700 transition hover:bg-neutral-300"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="h-3 w-3" />
                              <span>折りたたむ</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3 w-3" />
                              <span>他 {hiddenCount}名</span>
                            </>
                          )}
                        </button>
                      )}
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
