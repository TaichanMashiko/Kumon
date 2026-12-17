import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Trash2, X } from 'lucide-react';
import { getStepSummary } from '../lib/contentLoader';
import { toJstDateKey, type ProgressMap } from '../lib/store';
import type { ApprovalRecord, UserAccount } from '../types/curriculum';

interface DateDataCleanupModalProps {
  students: UserAccount[];
  progressStore: ProgressMap;
  onExecutePurge: (targetDateJst: string, studentIds: string[]) => Promise<void>;
  onClose: () => void;
}

interface StudentDateAnalysis {
  student: UserAccount;
  dayApprovals: ApprovalRecord[];
  otherDayCount: number;
  passedCount: number;
  uniqueStepCount: number;
  minStepNum: number;
  maxStepNum: number;
  stepSpan: number;
  avgAccuracy: number;
  minGapSec: number | null;
  medianGapSec: number | null;
  timeRangeText: string;
  likelyExperiment: boolean;
  reasonLabel: string;
}

function formatSec(sec: number | null): string {
  if (sec === null) return '単発';
  if (sec < 60) return `${sec}秒`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m}分` : `${m}分${s}秒`;
}

export function DateDataCleanupModal({
  students,
  progressStore,
  onExecutePurge,
  onClose,
}: DateDataCleanupModalProps) {
  // Discover all dates that have submissions (newest first)
  const availableDates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const stu of students) {
      const apps = progressStore[stu.id]?.approvals ?? [];
      for (const a of apps) {
        const key = toJstDateKey(a.approvedAt);
        if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([dateKey, count]) => ({ dateKey, count }))
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [students, progressStore]);

  // Default to the most recent Dec 15 in the data (or newest available date)
  const defaultDate = useMemo(() => {
    const dec15 = availableDates.find((d) => d.dateKey.endsWith('-12-15'));
    return dec15?.dateKey || availableDates[0]?.dateKey || '2026-12-15';
  }, [availableDates]);

  const [targetDate, setTargetDate] = useState<string>(defaultDate);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const analyses = useMemo<StudentDateAnalysis[]>(() => {
    const list: StudentDateAnalysis[] = [];

    for (const stu of students) {
      const prog = progressStore[stu.id];
      if (!prog) continue;
      const allApps = prog.approvals ?? [];
      const dayApps = allApps.filter((a) => toJstDateKey(a.approvedAt) === targetDate);
      if (dayApps.length === 0) continue;

      const chrono = [...dayApps].sort(
        (a, b) => Date.parse(a.approvedAt) - Date.parse(b.approvedAt)
      );
      const passedCount = chrono.filter((a) => a.passed).length;
      const stepNums = chrono.map((a) => getStepSummary(a.stepId).index + 1);
      const uniqueStepCount = new Set(chrono.map((a) => a.stepId)).size;
      const minStepNum = Math.min(...stepNums);
      const maxStepNum = Math.max(...stepNums);
      const stepSpan = maxStepNum - minStepNum + 1;
      const avgAccuracy = Math.round(
        chrono.reduce((s, a) => s + a.accuracyPercent, 0) / chrono.length
      );

      // Compute intervals between consecutive submissions on this date
      const gaps: number[] = [];
      for (let i = 1; i < chrono.length; i += 1) {
        const diffSec = Math.max(
          0,
          Math.round((Date.parse(chrono[i].approvedAt) - Date.parse(chrono[i - 1].approvedAt)) / 1000)
        );
        gaps.push(diffSec);
      }
      gaps.sort((a, b) => a - b);
      const minGapSec = gaps.length > 0 ? gaps[0] : null;
      const medianGapSec = gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : null;

      const fmtHm = (iso: string) =>
        new Date(iso).toLocaleTimeString('ja-JP', {
          timeZone: 'Asia/Tokyo',
          hour: '2-digit',
          minute: '2-digit',
        });
      const timeRangeText =
        chrono.length === 1
          ? fmtHm(chrono[0].approvedAt)
          : `${fmtHm(chrono[0].approvedAt)}〜${fmtHm(chrono[chrono.length - 1].approvedAt)}`;

      // Heuristic: classify experimental burst vs. normal few-step study
      const hasRapidBurst = minGapSec !== null && minGapSec <= 20;
      const manySteps = uniqueStepCount >= 6 || chrono.length >= 8;
      const likelyExperiment = manySteps || (hasRapidBurst && chrono.length >= 4);

      let reasonLabel = '通常学習候補（数ステップ）';
      if (manySteps && hasRapidBurst) {
        reasonLabel = `実験候補（${chrono.length}回・最短${formatSec(minGapSec)}）`;
      } else if (manySteps) {
        reasonLabel = `実験候補（${uniqueStepCount}ステップ進捗）`;
      } else if (hasRapidBurst && chrono.length >= 4) {
        reasonLabel = `実験候補（短時間連打・最短${formatSec(minGapSec)}）`;
      }

      list.push({
        student: stu,
        dayApprovals: chrono,
        otherDayCount: allApps.length - dayApps.length,
        passedCount,
        uniqueStepCount,
        minStepNum,
        maxStepNum,
        stepSpan,
        avgAccuracy,
        minGapSec,
        medianGapSec,
        timeRangeText,
        likelyExperiment,
        reasonLabel,
      });
    }

    return list.sort((a, b) => b.dayApprovals.length - a.dayApprovals.length);
  }, [students, progressStore, targetDate]);

  // Pre-select likely experimental rows whenever date changes
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const row of analyses) {
      next[row.student.id] = row.likelyExperiment;
    }
    setSelectedIds(next);
  }, [analyses]);

  const checkedList = analyses.filter((a) => selectedIds[a.student.id]);
  const totalSelectedApprovals = checkedList.reduce((s, a) => s + a.dayApprovals.length, 0);

  const handleConfirm = async () => {
    if (checkedList.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      await onExecutePurge(
        targetDate,
        checkedList.map((c) => c.student.id)
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="日付別の提出記録整理"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-900 sm:text-base">
                日付別の提出記録整理（実験データの削除）
              </h2>
              <p className="text-[11px] text-neutral-500">
                対象日の提出履歴を生徒ごとに確認し、チェックを入れた生徒のみ該当日分を削除して進捗を再計算します
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Date Picker & Quick Available Dates */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-white px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-bold text-neutral-700" htmlFor="cleanup-date-input">
              対象日（日本時間）:
            </label>
            <input
              id="cleanup-date-input"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="rounded-lg border border-neutral-300 px-2.5 py-1 font-mono text-xs font-semibold text-neutral-900"
            />
            <div className="flex flex-wrap items-center gap-1">
              {availableDates.slice(0, 8).map((d) => (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => setTargetDate(d.dateKey)}
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold transition ${
                    targetDate === d.dateKey
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }`}
                >
                  {d.dateKey.slice(5)}（{d.count}件）
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                const next: Record<string, boolean> = {};
                for (const a of analyses) next[a.student.id] = true;
                setSelectedIds(next);
              }}
              className="rounded-md border border-neutral-200 px-2 py-1 font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              すべて選択
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds({})}
              className="rounded-md border border-neutral-200 px-2 py-1 font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              選択解除
            </button>
          </div>
        </div>

        {/* Student Breakdown Table */}
        <div className="flex-1 overflow-y-auto p-5">
          {analyses.length === 0 ? (
            <p className="py-12 text-center text-xs text-neutral-400">
              {targetDate} の提出記録はありません。
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-neutral-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600">
                  <tr>
                    <th className="w-10 px-3 py-2.5 text-center">削除</th>
                    <th className="px-3 py-2.5">生徒・クラス</th>
                    <th className="px-3 py-2.5">判定目安</th>
                    <th className="px-3 py-2.5 text-right">提出 / 合格</th>
                    <th className="px-3 py-2.5">進んだSTEP</th>
                    <th className="px-3 py-2.5">時間帯・提出間隔</th>
                    <th className="px-3 py-2.5 text-right">平均正答率</th>
                    <th className="px-3 py-2.5 text-right">他日の提出</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {analyses.map((row) => {
                    const checked = Boolean(selectedIds[row.student.id]);
                    return (
                      <tr
                        key={row.student.id}
                        onClick={() =>
                          setSelectedIds((prev) => ({
                            ...prev,
                            [row.student.id]: !prev[row.student.id],
                          }))
                        }
                        className={`cursor-pointer transition ${
                          checked ? 'bg-rose-50/50 hover:bg-rose-50' : 'hover:bg-neutral-50'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            aria-label={`${row.student.name} の記録を削除対象にする`}
                            className="h-4 w-4 accent-rose-600"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-neutral-900">{row.student.name}</div>
                          <div className="text-[10px] text-neutral-500">
                            {row.student.classLabel}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              row.likelyExperiment
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {row.likelyExperiment ? (
                              <AlertTriangle className="h-3 w-3" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                            <span>{row.reasonLabel}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-neutral-800">
                          {row.dayApprovals.length}回 / {row.passedCount}合格
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-neutral-700">
                          S{row.minStepNum} → S{row.maxStepNum}（{row.uniqueStepCount}単元）
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-neutral-600">
                          <div>{row.timeRangeText}</div>
                          <div className="text-[10px] text-neutral-400">
                            最短 {formatSec(row.minGapSec)} / 中央 {formatSec(row.medianGapSec)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-neutral-800">
                          {row.avgAccuracy}%
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-neutral-500">
                          {row.otherDayCount}回
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-slate-50 px-5 py-3.5 text-xs">
          <div className="text-neutral-600">
            選択中：<strong className="text-rose-700">{checkedList.length}名</strong>（
            <strong>{totalSelectedApprovals}件</strong>の提出を削除・残す生徒はそのまま保持）
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-neutral-300 bg-white px-4 py-2 font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              キャンセル
            </button>
            <button
              type="button"
              disabled={checkedList.length === 0 || submitting}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {submitting
                  ? '削除・再計算中...'
                  : `選択した ${checkedList.length}名 の ${targetDate} 記録を削除`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
