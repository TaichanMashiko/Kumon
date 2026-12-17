import { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  STAGE_GROUPS,
} from '../lib/contentLoader';
import type { ApprovalRecord, StudentProgress, UserAccount } from '../types/curriculum';

interface StudentAnalyticsPanelProps {
  student: UserAccount;
  progress: StudentProgress;
  onExportLogs: () => void;
  onClose: () => void;
}

export function StudentAnalyticsPanel({
  student,
  progress,
  onExportLogs,
  onClose,
}: StudentAnalyticsPanelProps) {
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [showRawLog, setShowRawLog] = useState(false);
  const [showNotesAndRem, setShowNotesAndRem] = useState(false);

  const approvals = progress.approvals;
  const threshold = progress.passThresholdPercent ?? 90;

  // Chronological (oldest -> newest) for trend chart (latest 20 attempts)
  const trendData = useMemo(() => {
    const chrono = [...approvals].reverse();
    return chrono.slice(-20);
  }, [approvals]);

  // Summary KPIs
  const stats = useMemo(() => {
    const total = approvals.length;
    const passed = approvals.filter((a) => a.passed).length;
    const selfStudy = approvals.filter((a) => a.mode === 'self-study').length;
    const avgAccuracy =
      total > 0
        ? Math.round(approvals.reduce((sum, a) => sum + a.accuracyPercent, 0) / total)
        : null;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : null;
    return { total, passed, selfStudy, avgAccuracy, passRate };
  }, [approvals]);

  // Group attempts per step for step-by-step bar chart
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
        latestAccuracy: latest.accuracyPercent,
        everPassed: g.everPassed,
        chronological: chrono,
      };
    });
  }, [approvals]);

  // Stage progress bars (only stages with completed steps OR current stage)
  const stageProgress = useMemo(() => {
    const completedSet = new Set(progress.completedStepIds);
    const currentSum = getStepSummary(progress.currentStepId);
    return STAGE_GROUPS.map((stage) => {
      const steps = MICRO_STEPS_BY_STAGE[stage] ?? [];
      const doneCount = steps.filter((s) => completedSet.has(s.id)).length;
      const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
      return {
        stage,
        doneCount,
        totalCount: steps.length,
        pct,
        isCurrent: currentSum.stage === stage,
      };
    }).filter((row) => row.doneCount > 0 || row.isCurrent);
  }, [progress.completedStepIds, progress.currentStepId]);

  // SVG Line Chart geometry
  const chartW = 640;
  const chartH = 220;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 34;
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${student.name} の学習データ・正答率グラフ`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-slate-50/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-neutral-900">{student.name}</h2>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                  {student.classLabel}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500">
                正答率の推移・ステップ別達成度・提出履歴のビジュアル分析
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportLogs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON出力</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              <X className="h-3.5 w-3.5" />
              <span>閉じる</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* 1. KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-teal-800">平均正答率</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-teal-900">
                {stats.avgAccuracy !== null ? `${stats.avgAccuracy}%` : '—'}
              </div>
              <div className="mt-0.5 text-[10px] text-teal-700/80">
                全 {stats.total} 回提出（自習 {stats.selfStudy} 回）
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-emerald-800">合格率</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-900">
                {stats.passRate !== null ? `${stats.passRate}%` : '—'}
              </div>
              <div className="mt-0.5 text-[10px] text-emerald-700/80">
                合格 {stats.passed} / {stats.total} 回（基準 {threshold}%）
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5">
              <div className="text-[11px] font-semibold text-neutral-600">クリア済ステップ</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-neutral-900">
                {progress.completedStepIds.length}
                <span className="ml-1 text-xs font-semibold text-neutral-400">
                  / {ALL_MICRO_STEPS.length}
                </span>
              </div>
              <div className="mt-0.5 text-[10px] text-neutral-500">
                連続合格 {progress.streakCount} 回
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5">
              <div className="text-[11px] font-semibold text-neutral-600">累計演習問題数</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-neutral-900">
                {progress.totalSolvedProblems}
                <span className="ml-0.5 text-xs font-semibold text-neutral-400">問</span>
              </div>
              <div className="mt-0.5 text-[10px] text-neutral-500">
                復習キュー {progress.reviewQueueStepIds.length} 件
              </div>
            </div>
          </div>

          {/* 2. Accuracy Trend Line Chart */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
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
                  合格ライン ({threshold}%)
                </span>
              </div>
            </div>

            {points.length === 0 ? (
              <div className="rounded-xl bg-neutral-50 py-12 text-center text-xs text-neutral-400">
                まだ提出データがありません。生徒が自習提出または教員が採点すると正答率グラフが表示されます。
              </div>
            ) : (
              <div>
                <div className="relative w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartW} ${chartH}`}
                    className="h-auto w-full min-w-[440px]"
                    role="img"
                    aria-label="正答率の推移グラフ"
                  >
                    <defs>
                      <linearGradient id="accAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0f766e" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid Lines (0, 25, 50, 75, 100) */}
                    {[0, 25, 50, 75, 100].map((val) => {
                      const y = padT + plotH - (val / 100) * plotH;
                      return (
                        <g key={val}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={chartW - padR}
                            y2={y}
                            stroke="#e5e7eb"
                            strokeWidth="1"
                          />
                          <text
                            x={padL - 8}
                            y={y + 4}
                            textAnchor="end"
                            fontSize="10"
                            fill="#6b7280"
                            fontFamily="monospace"
                          >
                            {val}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Pass Threshold Dashed Line */}
                    <line
                      x1={padL}
                      y1={thresholdY}
                      x2={chartW - padR}
                      y2={thresholdY}
                      stroke="#fb7185"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />

                    {/* Area Fill */}
                    {areaPath && <path d={areaPath} fill="url(#accAreaGrad)" />}

                    {/* Line Path */}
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

                    {/* Data Points & Labels */}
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
                          {/* Invisible larger hit target */}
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
                              y={chartH - 10}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#6b7280"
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

                {/* Hover / Tap Detail Bar */}
                <div className="mt-2 min-h-[38px] rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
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
                      グラフ上の丸い点にカーソルを合わせる（またはクリック）すると、その回の単元名・日時・正解数が表示されます。
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 3. Step-by-Step Accuracy Bar Chart + Stage Progress */}
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
              <h3 className="mb-3 text-sm font-bold text-neutral-900">
                ステップ別 最新正答率と挑戦回数（{stepBars.length}単元）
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
                          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-bold">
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

            <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
              <h3 className="mb-3 text-sm font-bold text-neutral-900">学年・科目別の到達度</h3>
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

          {/* 4. On-Demand Collapsible Raw Attempt Log */}
          <section className="rounded-2xl border border-neutral-200 bg-white">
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
                <span>全提出の詳細ログを見る（{approvals.length}件・新しい順）</span>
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
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-neutral-400">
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
                          {app.passed ? '合格' : '再挑戦'}{' '}
                          {app.correctCount !== undefined && app.totalCount
                            ? `${app.correctCount}/${app.totalCount}問（${app.accuracyPercent}%）`
                            : `${app.accuracyPercent}%`}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>

          {/* 5. On-Demand Collapsible Remediation & Confusion Notes */}
          <section className="rounded-2xl border border-neutral-200 bg-white">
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
                  戻り学習の効果ログ・つまずきメモを見る（
                  {(progress.remediationOutcomes?.length ?? 0) + progress.confusionNotes.length}件）
                </span>
              </span>
              <span className="text-[11px] font-normal text-neutral-400">
                {showNotesAndRem ? 'たたむ' : '開く'}
              </span>
            </button>

            {showNotesAndRem && (
              <div className="space-y-4 border-t border-neutral-100 p-4 text-xs">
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
    </div>
  );
}
