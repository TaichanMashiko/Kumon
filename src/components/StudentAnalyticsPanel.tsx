import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CornerUpLeft,
  Download,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getRemediationSteps,
  getStepSummary,
  getWorksheetData,
  MICRO_STEPS_BY_STAGE,
  STAGE_GROUPS,
  STAGE_TO_KUMON_RANK,
} from '../lib/contentLoader';
import type { ApprovalRecord, StudentProgress, UserAccount } from '../types/curriculum';

interface StudentAnalyticsPanelProps {
  student: UserAccount;
  progress: StudentProgress;
  onExportLogs: () => void;
  onAssignRemediation?: (
    stepId: string,
    remediationMeta: { fromTargetStepId: string; lastAccuracy: number }
  ) => void;
}

function toLocalDateKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function StudentAnalyticsPanel({
  student,
  progress,
  onExportLogs,
  onAssignRemediation,
}: StudentAnalyticsPanelProps) {
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [showRawLog, setShowRawLog] = useState(false);
  const [showNotesAndRem, setShowNotesAndRem] = useState(false);

  const approvals = progress.approvals;
  const threshold = progress.passThresholdPercent ?? 90;
  const currentSummary = getStepSummary(progress.currentStepId);

  // Chronological (oldest -> newest) for trend chart (latest 20 attempts)
  const trendData = useMemo(() => {
    const chrono = [...approvals].reverse();
    return chrono.slice(-20);
  }, [approvals]);

  // Group attempts per step for step-by-step bar chart & first-try pass rate
  const stepBars = useMemo(() => {
    const map = new Map<
      string,
      {
        stepId: string;
        attempts: ApprovalRecord[];
        everPassed: boolean;
      }
    >();
    for (const app of approvals) {
      const ex = map.get(app.stepId);
      if (ex) {
        ex.attempts.push(app);
        if (app.passed) ex.everPassed = true;
      } else {
        map.set(app.stepId, {
          stepId: app.stepId,
          attempts: [app],
          everPassed: app.passed,
        });
      }
    }
    return Array.from(map.values()).map((g) => {
      const chrono = [...g.attempts].reverse();
      const first = chrono[0];
      const latest = chrono[chrono.length - 1];
      const summary = getStepSummary(g.stepId);
      return {
        stepId: g.stepId,
        summary,
        attemptCount: chrono.length,
        firstAccuracy: first.accuracyPercent,
        firstPassed: first.passed,
        latestAccuracy: latest.accuracyPercent,
        everPassed: g.everPassed,
        chronological: chrono,
      };
    });
  }, [approvals]);

  // ステップ別・間違えた問題番号の集計（提出時に指定された問題番号を集計）
  const missedProblemsByStep = useMemo(() => {
    const byStep = new Map<string, Map<number, number>>();
    for (const app of approvals) {
      if (!Array.isArray(app.wrongProblemNumbers) || app.wrongProblemNumbers.length === 0) {
        continue;
      }
      let numMap = byStep.get(app.stepId);
      if (!numMap) {
        numMap = new Map<number, number>();
        byStep.set(app.stepId, numMap);
      }
      for (const n of app.wrongProblemNumbers) {
        if (typeof n === 'number' && n >= 1) {
          numMap.set(n, (numMap.get(n) ?? 0) + 1);
        }
      }
    }
    return Array.from(byStep.entries())
      .map(([stepId, numMap]) => {
        const summary = getStepSummary(stepId);
        let wsProblems: Array<{ prompt: string }> = [];
        try {
          wsProblems = getWorksheetData(stepId, 0).problems;
        } catch {
          wsProblems = [];
        }
        const items = Array.from(numMap.entries())
          .map(([problemNumber, count]) => {
            const prompt = wsProblems[problemNumber - 1]?.prompt ?? '';
            const m = prompt.match(/^\*\*【(PRIME[^】]+)】\*\*/);
            return {
              problemNumber,
              count,
              primeTag: m ? m[1].trim() : null,
            };
          })
          .sort((a, b) => b.count - a.count || a.problemNumber - b.problemNumber);
        const totalMisses = items.reduce((s, it) => s + it.count, 0);
        return {
          stepId,
          summary,
          items,
          totalMisses,
        };
      })
      .sort((a, b) => b.totalMisses - a.totalMisses || b.summary.index - a.summary.index);
  }, [approvals]);

  // Summary KPIs including first-try pass rate & 7-day learning pace
  const stats = useMemo(() => {
    const total = approvals.length;
    const passed = approvals.filter((a) => a.passed).length;
    const selfStudy = approvals.filter((a) => a.mode === 'self-study').length;
    const avgAccuracy =
      total > 0
        ? Math.round(approvals.reduce((sum, a) => sum + a.accuracyPercent, 0) / total)
        : null;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : null;

    const firstTryTotal = stepBars.length;
    const firstTryPassed = stepBars.filter((s) => s.firstPassed).length;
    const firstTryPassRate =
      firstTryTotal > 0 ? Math.round((firstTryPassed / firstTryTotal) * 100) : null;

    const nowMs = Date.now();
    const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    let attempts7d = 0;
    let latestMs: number | null = null;
    for (const a of approvals) {
      const ms = Date.parse(a.approvedAt);
      if (!Number.isNaN(ms)) {
        if (latestMs === null || ms > latestMs) latestMs = ms;
        if (ms >= sevenDaysAgo) attempts7d += 1;
      }
    }
    const daysSinceLast =
      latestMs !== null ? Math.floor((nowMs - latestMs) / (24 * 60 * 60 * 1000)) : null;

    // Recent trend delta (last 5 vs previous 5)
    const chrono = [...approvals].reverse();
    let trendDelta: number | null = null;
    if (chrono.length >= 6) {
      const recent5 = chrono.slice(-5);
      const prev5 = chrono.slice(-10, -5);
      const avgR = recent5.reduce((s, a) => s + a.accuracyPercent, 0) / recent5.length;
      const avgP = prev5.reduce((s, a) => s + a.accuracyPercent, 0) / prev5.length;
      trendDelta = Math.round(avgR - avgP);
    }

    return {
      total,
      passed,
      selfStudy,
      avgAccuracy,
      passRate,
      firstTryPassRate,
      firstTryPassed,
      firstTryTotal,
      attempts7d,
      daysSinceLast,
      trendDelta,
    };
  }, [approvals, stepBars]);

  // Current step stumbling check & remediation suggestions
  const currentStepFails = useMemo(() => {
    let fails = 0;
    let lastAcc = 0;
    for (const app of approvals) {
      if (app.stepId === progress.currentStepId && !app.passed) {
        if (fails === 0) lastAcc = app.accuracyPercent;
        fails += 1;
      } else if (app.stepId === progress.currentStepId && app.passed) {
        break;
      }
    }
    return { fails, lastAcc };
  }, [approvals, progress.currentStepId]);

  const remediationSteps = useMemo(() => {
    const linked = getRemediationSteps(currentSummary.id);
    if (linked.length > 0) return linked;
    if (currentSummary.index > 0) {
      const prev = ALL_MICRO_STEPS[currentSummary.index - 1];
      return [
        {
          id: prev.id,
          stage: prev.stage,
          category: prev.category,
          title: prev.title,
          index: currentSummary.index - 1,
        },
      ];
    }
    return [];
  }, [currentSummary]);

  // 14-day personal study consistency bars
  const habit14d = useMemo(() => {
    const nowMs = Date.now();
    const list: Array<{
      key: string;
      label: string;
      count: number;
      passed: number;
    }> = [];
    const byKey = new Map<string, (typeof list)[number]>();
    for (let i = 13; i >= 0; i -= 1) {
      const ms = nowMs - i * 24 * 60 * 60 * 1000;
      const d = new Date(ms);
      const key = toLocalDateKey(ms);
      const item = { key, label: `${d.getMonth() + 1}/${d.getDate()}`, count: 0, passed: 0 };
      list.push(item);
      byKey.set(key, item);
    }
    for (const a of approvals) {
      const ms = Date.parse(a.approvedAt);
      if (Number.isNaN(ms)) continue;
      const bucket = byKey.get(toLocalDateKey(ms));
      if (bucket) {
        bucket.count += 1;
        if (a.passed) bucket.passed += 1;
      }
    }
    const activeDays = list.filter((d) => d.count > 0).length;
    const maxDay = Math.max(3, ...list.map((d) => d.count));
    return { list, activeDays, maxDay };
  }, [approvals]);

  // Stage progress bars
  const stageProgress = useMemo(() => {
    const completedSet = new Set(progress.completedStepIds);
    return STAGE_GROUPS.map((stage) => {
      const steps = MICRO_STEPS_BY_STAGE[stage] ?? [];
      const doneCount = steps.filter((s) => completedSet.has(s.id)).length;
      const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
      return {
        stage,
        doneCount,
        totalCount: steps.length,
        pct,
        isCurrent: currentSummary.stage === stage,
      };
    }).filter((row) => row.doneCount > 0 || row.isCurrent);
  }, [progress.completedStepIds, currentSummary.stage]);

  // SVG Line Chart geometry
  const chartW = 600;
  const chartH = 215;
  const padL = 40;
  const padR = 18;
  const padT = 18;
  const padB = 32;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const points = useMemo(() => {
    const n = trendData.length;
    return trendData.map((item, i) => {
      const x = n <= 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
      const clampedAcc = Math.max(0, Math.min(100, item.accuracyPercent));
      const y = padT + plotH - (clampedAcc / 100) * plotH;
      return { x, y, item, summary: getStepSummary(item.stepId) };
    });
  }, [trendData, plotW, plotH]);

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length >= 2
      ? `M ${points[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : '';
  const thresholdY = padT + plotH - (threshold / 100) * plotH;

  const activeHover =
    hoveredPointIdx !== null && points[hoveredPointIdx] ? points[hoveredPointIdx] : null;

  return (
    <div className="space-y-5">
      {/* 1. 4 Core Academic Growth KPIs */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-teal-900">平均正答率</span>
            <Target className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold text-teal-950">
              {stats.avgAccuracy !== null ? `${stats.avgAccuracy}%` : '—'}
            </span>
            {stats.trendDelta !== null && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  stats.trendDelta >= 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {stats.trendDelta >= 0 ? `+${stats.trendDelta}%` : `${stats.trendDelta}%`}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-teal-800/75">
            全 {stats.total} 回提出（自習 {stats.selfStudy} 回）
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900">一発合格率</span>
            <Sparkles className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold text-emerald-950">
              {stats.firstTryPassRate !== null ? `${stats.firstTryPassRate}%` : '—'}
            </span>
            {stats.passRate !== null && (
              <span className="text-[11px] font-semibold text-emerald-700">
                全体 {stats.passRate}%
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-emerald-800/75">
            初回合格 {stats.firstTryPassed} / {stats.firstTryTotal} 単元
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/90 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-600">直近7日ペース</span>
            <Flame className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-extrabold text-neutral-950">
              {stats.attempts7d}
            </span>
            <span className="text-xs font-semibold text-neutral-400">回提出</span>
          </div>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            連続合格 {progress.streakCount} 回 ・{' '}
            {stats.daysSinceLast === null
              ? '未提出'
              : stats.daysSinceLast === 0
              ? '本日学習済'
              : `${stats.daysSinceLast}日前が最終`}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/90 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-600">到達・演習量</span>
            <BookOpenCheck className="h-4 w-4 text-slate-600" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-extrabold text-neutral-950">
              {progress.completedStepIds.length}
            </span>
            <span className="text-xs font-semibold text-neutral-400">
              / {ALL_MICRO_STEPS.length} STEP
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            累計 {progress.totalSolvedProblems} 問 ・ 復習待ち {progress.reviewQueueStepIds.length}{' '}
            件
          </p>
        </div>
      </div>

      {/* 2. Stumbling Alert + One-Click Remediation (only when student is currently struggling) */}
      {currentStepFails.fails > 0 && remediationSteps.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              <span>
                {student.name} さんは現在 STEP {currentSummary.index + 1}「{currentSummary.title}
                」で {currentStepFails.fails} 回再挑戦中（直近 {currentStepFails.lastAcc}%）
              </span>
            </div>
            <span className="text-[11px] font-semibold text-amber-800">
              {STAGE_TO_KUMON_RANK[currentSummary.stage]}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-amber-900/80">
            必要に応じて前提単元へ戻して基礎を固められます（戻り後の正答率回復を自動計測します）：
          </p>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {remediationSteps.map((rem, idx) => (
              <button
                key={rem.id}
                type="button"
                onClick={() =>
                  onAssignRemediation?.(rem.id, {
                    fromTargetStepId: currentSummary.id,
                    lastAccuracy: currentStepFails.lastAcc,
                  })
                }
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/90 bg-white px-3 py-2 text-left text-xs transition hover:bg-amber-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
                    {idx === 0 && (
                      <span className="rounded bg-amber-600 px-1.5 py-0.5 text-white">
                        第1おすすめ
                      </span>
                    )}
                    <span>
                      {rem.stage}（STEP {rem.index + 1}）
                    </span>
                  </div>
                  <div className="mt-0.5 truncate font-bold text-neutral-900">{rem.title}</div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900">
                  <CornerUpLeft className="h-3 w-3" />
                  戻す
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Main Visual Row: Accuracy Trend Line Chart (8 cols) + 14-Day Study Habit (4 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-neutral-200/90 bg-white p-4 sm:p-5 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-bold text-neutral-900">
                正答率の推移（直近 {trendData.length} 回）
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-neutral-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                合格
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                再挑戦
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-rose-400" />
                基準 {threshold}%
              </span>
            </div>
          </div>

          {points.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 py-14 text-center text-xs text-neutral-400">
              まだ提出データがありません。生徒が自習提出または教員が採点すると正答率グラフが表示されます。
            </div>
          ) : (
            <div>
              <div className="relative w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-auto w-full min-w-[400px]"
                  role="img"
                  aria-label={`${student.name} の正答率推移グラフ`}
                >
                  <defs>
                    <linearGradient id="studentAccAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0f766e" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {[0, 25, 50, 75, 100].map((val) => {
                    const y = padT + plotH - (val / 100) * plotH;
                    return (
                      <g key={val}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={chartW - padR}
                          y2={y}
                          stroke="#f1f5f9"
                          strokeWidth="1"
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="#64748b"
                          fontFamily="monospace"
                        >
                          {val}%
                        </text>
                      </g>
                    );
                  })}

                  <line
                    x1={padL}
                    y1={thresholdY}
                    x2={chartW - padR}
                    y2={thresholdY}
                    stroke="#fb7185"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />

                  {areaPath && <path d={areaPath} fill="url(#studentAccAreaGrad)" />}

                  {points.length >= 2 && (
                    <polyline
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />
                  )}

                  {points.map((pt, idx) => {
                    const isHovered = hoveredPointIdx === idx;
                    const dotColor = pt.item.passed ? '#059669' : '#f59e0b';
                    const showXLabel =
                      points.length <= 10 ||
                      idx === 0 ||
                      idx === points.length - 1 ||
                      idx % Math.ceil(points.length / 8) === 0;
                    return (
                      <g
                        key={pt.item.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredPointIdx(idx)}
                        onMouseLeave={() => setHoveredPointIdx(null)}
                        onClick={() =>
                          setHoveredPointIdx((prev) => (prev === idx ? null : idx))
                        }
                      >
                        <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                        {isHovered && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="10"
                            fill={dotColor}
                            fillOpacity="0.18"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 6 : 4.5}
                          fill={dotColor}
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                        {(points.length <= 12 || isHovered) && (
                          <text
                            x={pt.x}
                            y={pt.y - 10}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fill={pt.item.passed ? '#065f46' : '#92400e'}
                          >
                            {pt.item.accuracyPercent}%
                          </text>
                        )}
                        {showXLabel && (
                          <text
                            x={pt.x}
                            y={chartH - 9}
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="#64748b"
                            fontFamily="monospace"
                          >
                            S{pt.summary.index + 1}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-2 min-h-[36px] rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
                {activeHover ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(activeHover.item.approvedAt).toLocaleString('ja-JP', {
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-teal-800 ring-1 ring-teal-200">
                        STEP {activeHover.summary.index + 1}
                      </span>
                      <span className="font-bold text-neutral-900">
                        {activeHover.summary.stage}・{activeHover.summary.title}
                      </span>
                    </div>
                    <span
                      className={`font-bold ${
                        activeHover.item.passed ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {activeHover.item.passed ? '合格' : '再挑戦'}{' '}
                      {activeHover.item.correctCount !== undefined && activeHover.item.totalCount
                        ? `${activeHover.item.correctCount}/${activeHover.item.totalCount}問（${activeHover.item.accuracyPercent}%）`
                        : `${activeHover.item.accuracyPercent}%`}
                      （{activeHover.item.mode === 'self-study' ? '自習' : '対面'}）
                    </span>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    グラフの点にカーソルを合わせる（またはタップ）と、単元名・日時・正解数を確認できます
                  </span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right: 14-Day Personal Study Consistency */}
        <section className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-4 sm:p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-teal-700" />
                <h3 className="text-sm font-bold text-neutral-900">学習リズム（14日間）</h3>
              </div>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-bold text-teal-800">
                {habit14d.activeDays} / 14日
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              日別の提出回数（緑＝合格あり ／ 黄＝再挑戦のみ）
            </p>
          </div>

          <div className="mt-5 flex h-36 items-end gap-1.5 px-1">
            {habit14d.list.map((d) => {
              const hPct = d.count === 0 ? 6 : Math.max(18, Math.round((d.count / habit14d.maxDay) * 100));
              const barColor =
                d.count === 0
                  ? 'bg-neutral-100'
                  : d.passed > 0
                  ? 'bg-emerald-500'
                  : 'bg-amber-400';
              return (
                <div
                  key={d.key}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  title={`${d.label}: ${d.count}回提出（合格 ${d.passed}回）`}
                >
                  <div
                    className={`w-full rounded-t-md transition-all ${barColor}`}
                    style={{ height: `${hPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-neutral-400">
            <span>{habit14d.list[0]?.label}</span>
            <span>7日前</span>
            <span>今日</span>
          </div>
        </section>
      </div>

      {/* 4. Step-by-Step Accuracy Bar Chart + Stage Progress */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-neutral-200/90 bg-white p-4 sm:p-5 lg:col-span-7">
          <h3 className="mb-3 text-sm font-bold text-neutral-900">
            ステップ別 正答率と伸び（{stepBars.length}単元）
          </h3>

          {stepBars.length === 0 ? (
            <p className="py-8 text-center text-xs text-neutral-400">
              まだステップ別の記録はありません。
            </p>
          ) : (
            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {stepBars.map((row) => {
                const barColor =
                  row.latestAccuracy >= threshold
                    ? 'bg-emerald-500'
                    : row.latestAccuracy >= 70
                    ? 'bg-amber-400'
                    : 'bg-rose-400';
                const textColor =
                  row.latestAccuracy >= threshold
                    ? 'text-emerald-700'
                    : row.latestAccuracy >= 70
                    ? 'text-amber-700'
                    : 'text-rose-700';

                return (
                  <div key={row.stepId} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-neutral-600">
                          STEP {row.summary.index + 1}
                        </span>
                        <span className="truncate font-semibold text-neutral-800">
                          {row.summary.title}
                        </span>
                        {row.attemptCount >= 2 && (
                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            {row.attemptCount}回
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1 font-mono text-[11px] font-bold">
                        {row.attemptCount >= 2 && (
                          <span className="text-[10px] font-normal text-neutral-400">
                            {row.firstAccuracy}%→
                          </span>
                        )}
                        <span className={textColor}>{row.latestAccuracy}%</span>
                      </div>
                    </div>

                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.max(4, row.latestAccuracy)}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-px bg-rose-400/80"
                        style={{ left: `${threshold}%` }}
                        title={`合格基準 ${threshold}%`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-neutral-200/90 bg-white p-4 sm:p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-neutral-900">学年・科目別の到達度</h3>
            <button
              type="button"
              onClick={onExportLogs}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-50"
            >
              <Download className="h-3 w-3" />
              <span>ログJSON</span>
            </button>
          </div>
          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {stageProgress.map((sp) => (
              <div key={sp.stage} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-neutral-800">{sp.stage}</span>
                    {sp.isCurrent && (
                      <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                        学習中
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-neutral-600">
                    {sp.doneCount} / {sp.totalCount}（{sp.pct}%）
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${sp.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4.5 Wrong Problem Number Aggregation (per step) */}
      {missedProblemsByStep.length > 0 && (
        <section className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-2xs">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="text-xs font-black text-slate-900">
              間違えた問題番号の集計（ステップ別）
            </h3>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
              {missedProblemsByStep.length} ステップ記録あり
            </span>
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {missedProblemsByStep.map((entry) => (
              <div
                key={`miss-step-${entry.stepId}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-black text-white">
                    S{entry.summary.index + 1}
                  </span>
                  <span className="truncate font-bold text-slate-800">
                    {entry.summary.title}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {entry.items.map((it) => (
                    <span
                      key={it.problemNumber}
                      className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 font-mono text-[10.5px] font-black text-rose-800"
                    >
                      <span>
                        問{it.problemNumber}
                        {it.primeTag ? `(${it.primeTag})` : ''}
                      </span>
                      {it.count > 1 && (
                        <span className="rounded bg-rose-600 px-1 text-[9px] text-white">
                          {it.count}回
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Collapsible Raw Logs & Notes (tucked cleanly out of sight until needed) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white">
          <button
            type="button"
            onClick={() => setShowRawLog((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-neutral-700 hover:bg-neutral-50"
          >
            <span className="inline-flex items-center gap-1.5">
              {showRawLog ? (
                <ChevronDown className="h-4 w-4 text-neutral-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-neutral-500" />
              )}
              <span>全提出の詳細履歴（{approvals.length}件）</span>
            </span>
            <span className="text-[11px] font-normal text-neutral-400">
              {showRawLog ? 'たたむ' : '開く'}
            </span>
          </button>

          {showRawLog && (
            <div className="max-h-64 divide-y divide-neutral-100 overflow-y-auto border-t border-neutral-100">
              {approvals.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-neutral-400">
                  履歴はありません。
                </p>
              ) : (
                approvals.map((app) => {
                  const s = getStepSummary(app.stepId);
                  const dateText = new Date(app.approvedAt).toLocaleString('ja-JP', {
                    month: 'numeric',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <div
                      key={app.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-neutral-400">
                            {dateText}
                          </span>
                          <span className="font-semibold text-neutral-900">
                            STEP {s.index + 1} {s.title}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              app.mode === 'self-study'
                                ? 'bg-teal-50 text-teal-800'
                                : 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {app.mode === 'self-study' ? '自習' : '対面'}
                          </span>
                        </div>
                        {app.wrongProblemNumbers && app.wrongProblemNumbers.length > 0 && (
                          <p className="mt-0.5 text-[11px] font-bold text-rose-700">
                            間違えた問題：{app.wrongProblemNumbers.map((n) => `問${n}`).join('・')}
                          </p>
                        )}
                        {app.comment && (
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            コメント: {app.comment}
                          </p>
                        )}
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 font-bold ${
                          app.passed ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {app.passed && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {app.passed ? '合格' : '再挑戦'} {app.accuracyPercent}%
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white">
          <button
            type="button"
            onClick={() => setShowNotesAndRem((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-neutral-700 hover:bg-neutral-50"
          >
            <span className="inline-flex items-center gap-1.5">
              {showNotesAndRem ? (
                <ChevronDown className="h-4 w-4 text-neutral-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-neutral-500" />
              )}
              <span>
                戻り学習効果・つまずきメモ（
                {(progress.remediationOutcomes?.length ?? 0) + progress.confusionNotes.length}件）
              </span>
            </span>
            <span className="text-[11px] font-normal text-neutral-400">
              {showNotesAndRem ? 'たたむ' : '開く'}
            </span>
          </button>

          {showNotesAndRem && (
            <div className="max-h-64 space-y-4 overflow-y-auto border-t border-neutral-100 p-4 text-xs">
              <div>
                <h4 className="font-bold text-neutral-600">戻り学習の効果測定ログ</h4>
                {(progress.remediationOutcomes?.length ?? 0) === 0 ? (
                  <p className="mt-1 text-neutral-400">まだ記録はありません。</p>
                ) : (
                  <div className="mt-1.5 divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                    {progress.remediationOutcomes?.map((rec) => {
                      const targetS = getStepSummary(rec.targetStepId);
                      const remS = getStepSummary(rec.remediationStepId);
                      return (
                        <div
                          key={rec.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                        >
                          <div>
                            <span className="font-semibold text-neutral-900">
                              {targetS.title}
                            </span>
                            <span className="mx-1.5 text-neutral-400">←</span>
                            <span className="text-neutral-600">{remS.title}</span>
                          </div>
                          <span
                            className={`font-bold ${
                              rec.passedAfter ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {rec.accuracyBefore}% → {rec.accuracyAfter}%（
                            {rec.accuracyGain >= 0 ? `+${rec.accuracyGain}` : rec.accuracyGain}
                            %）
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold text-neutral-600">質問・つまずきメモ</h4>
                {progress.confusionNotes.length === 0 ? (
                  <p className="mt-1 text-neutral-400">メモはありません。</p>
                ) : (
                  <div className="mt-1.5 space-y-1.5">
                    {progress.confusionNotes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-neutral-700"
                      >
                        <span className="mr-2 font-mono text-[10px] text-neutral-400">
                          {n.stepId}
                        </span>
                        {n.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
