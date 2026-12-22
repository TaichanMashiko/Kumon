import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Table2,
  X,
} from 'lucide-react';
import { ALL_MICRO_STEPS, getStepSummary, resolveStepId } from '../lib/contentLoader';
import type { ProgressMap } from '../lib/store';
import { expandStepRangesToStepIds } from '../lib/testScopeUtils';
import type { TestScope, UserAccount } from '../types/curriculum';

interface TeacherProgressMatrixModalProps {
  students: UserAccount[];
  progressStore: ProgressMap;
  initialClassKey: string;
  onSelectStudent?: (studentId: string) => void;
  onClose: () => void;
}

function getClassLabel(stu: UserAccount): string {
  if (stu.grade && typeof stu.classNumber === 'number') {
    return `${stu.grade} ${stu.classNumber}組`;
  }
  if (stu.grade) return stu.grade;
  const match = (stu.classLabel || '').match(/^([^\s]+(?:\s+\d+組)?)/);
  if (match && match[1] && !match[1].includes('番')) return match[1];
  return stu.classLabel || 'クラス未設定';
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadCsvWithBom(filename: string, rows: Array<Array<string | number>>) {
  const csvBody = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  // UTF-8 BOM付きで出力するため Windows Excel で日本語が文字化けしない
  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function TeacherProgressMatrixModal({
  students,
  progressStore,
  initialClassKey,
  onSelectStudent,
  onClose,
}: TeacherProgressMatrixModalProps) {
  const [selectedClass, setSelectedClass] = useState<string>(initialClassKey || 'ALL');
  const [rangeMode, setRangeMode] = useState<'test_scope' | 'custom'>('test_scope');
  const [customStart, setCustomStart] = useState<number>(473);
  const [customEnd, setCustomEnd] = useState<number>(488);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) set.add(getClassLabel(s));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [students]);

  const scopedStudents = useMemo(() => {
    const base =
      selectedClass === 'ALL'
        ? students
        : students.filter((s) => getClassLabel(s) === selectedClass);
    return [...base].sort((a, b) => {
      const cCmp = getClassLabel(a).localeCompare(getClassLabel(b), 'ja');
      if (cCmp !== 0) return cCmp;
      const nCmp = (a.studentNumber ?? 999) - (b.studentNumber ?? 999);
      if (nCmp !== 0) return nCmp;
      return a.name.localeCompare(b.name, 'ja');
    });
  }, [students, selectedClass]);

  // 対象クラス内で設定されているテスト範囲を自動検出
  const detectedTestScope = useMemo<TestScope | null>(() => {
    for (const stu of scopedStudents) {
      const ts = progressStore[stu.id]?.testScope;
      if (ts && ts.ranges?.length > 0) return ts;
    }
    for (const stu of students) {
      const ts = progressStore[stu.id]?.testScope;
      if (ts && ts.ranges?.length > 0) return ts;
    }
    return null;
  }, [scopedStudents, students, progressStore]);

  const effectiveRangeMode =
    rangeMode === 'test_scope' && detectedTestScope ? 'test_scope' : 'custom';

  // 表示するSTEP列一覧（最大60列まで見やすく表示）
  const stepColumns = useMemo(() => {
    if (effectiveRangeMode === 'test_scope' && detectedTestScope) {
      const ids = expandStepRangesToStepIds(detectedTestScope.ranges);
      return ids
        .map((id) => {
          const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === id);
          if (idx < 0) return null;
          return { id, stepNumber: idx + 1, title: ALL_MICRO_STEPS[idx].title };
        })
        .filter((x): x is { id: string; stepNumber: number; title: string } => x !== null);
    }

    const total = ALL_MICRO_STEPS.length;
    const s = Math.min(total, Math.max(1, Math.round(customStart)));
    const e = Math.min(total, Math.max(s, Math.min(s + 59, Math.round(customEnd))));
    return ALL_MICRO_STEPS.slice(s - 1, e).map((st, offset) => ({
      id: st.id,
      stepNumber: s + offset,
      title: st.title,
    }));
  }, [effectiveRangeMode, detectedTestScope, customStart, customEnd]);

  // 各生徒 × 各STEP のステータス算出（〇: 合格済 / △: 挑戦中・不合格あり / 未: 未着手）
  const matrixRows = useMemo(() => {
    return scopedStudents.map((stu) => {
      const prog = progressStore[stu.id];
      const completedSet = new Set(
        (prog?.completedStepIds ?? []).map((id) => resolveStepId(id))
      );
      const apps = prog?.approvals ?? [];
      const attemptedByStep = new Map<string, { attempts: number; bestAcc: number }>();
      let accSum = 0;
      let latestAt = '';

      for (const app of apps) {
        accSum += app.accuracyPercent;
        if (!latestAt || app.approvedAt > latestAt) latestAt = app.approvedAt;
        const rid = resolveStepId(app.stepId);
        const cur = attemptedByStep.get(rid) ?? { attempts: 0, bestAcc: 0 };
        cur.attempts += 1;
        cur.bestAcc = Math.max(cur.bestAcc, app.accuracyPercent);
        attemptedByStep.set(rid, cur);
      }

      const avgAccuracy = apps.length > 0 ? Math.round(accSum / apps.length) : null;
      const currentStepSum = prog ? getStepSummary(prog.currentStepId) : null;

      let clearedInScope = 0;
      const cells = stepColumns.map((col) => {
        const isCleared = completedSet.has(col.id);
        const attemptInfo = attemptedByStep.get(col.id);
        if (isCleared) clearedInScope += 1;
        const status: 'pass' | 'try' | 'none' = isCleared
          ? 'pass'
          : attemptInfo
            ? 'try'
            : 'none';
        return {
          stepId: col.id,
          stepNumber: col.stepNumber,
          title: col.title,
          status,
          attempts: attemptInfo?.attempts ?? 0,
          bestAcc: attemptInfo?.bestAcc ?? null,
        };
      });

      const scopeRate =
        stepColumns.length > 0
          ? Math.round((clearedInScope / stepColumns.length) * 100)
          : 0;

      return {
        student: stu,
        classGroup: getClassLabel(stu),
        currentStepNum: currentStepSum ? currentStepSum.index + 1 : 1,
        totalCompleted: completedSet.size,
        totalSolved: prog?.totalSolvedProblems ?? 0,
        attemptCount: apps.length,
        avgAccuracy,
        latestAt,
        clearedInScope,
        scopeRate,
        cells,
      };
    });
  }, [scopedStudents, progressStore, stepColumns]);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const classSlug = selectedClass === 'ALL' ? '全クラス' : selectedClass.replace(/\s+/g, '');

  const handleExportMatrixCsv = () => {
    const header = [
      'クラス',
      '出席番号',
      '氏名',
      '現在STEP',
      '範囲クリア数',
      '範囲達成率(%)',
      '全体平均正答率(%)',
      ...stepColumns.map((c) => `STEP${c.stepNumber} ${c.title}`),
    ];
    const rows = matrixRows.map((r) => [
      r.classGroup,
      r.student.studentNumber ?? '',
      r.student.name,
      r.currentStepNum,
      `${r.clearedInScope}/${stepColumns.length}`,
      r.scopeRate,
      r.avgAccuracy ?? '',
      ...r.cells.map((c) => (c.status === 'pass' ? '〇' : c.status === 'try' ? '△' : '')),
    ]);
    downloadCsvWithBom(`マスステップ進捗表_${classSlug}_${dateStamp}.csv`, [header, ...rows]);
  };

  const handleExportSummaryCsv = () => {
    const header = [
      'クラス',
      '出席番号',
      '氏名',
      '現在STEP',
      '累計クリアSTEP数',
      '全制覇率(%)',
      '累計解答問題数',
      '提出回数',
      '平均正答率(%)',
      '最終提出日時',
    ];
    const rows = matrixRows.map((r) => [
      r.classGroup,
      r.student.studentNumber ?? '',
      r.student.name,
      r.currentStepNum,
      r.totalCompleted,
      Math.round((r.totalCompleted / Math.max(1, ALL_MICRO_STEPS.length)) * 1000) / 10,
      r.totalSolved,
      r.attemptCount,
      r.avgAccuracy ?? '',
      r.latestAt ? new Date(r.latestAt).toLocaleString('ja-JP') : '',
    ]);
    downloadCsvWithBom(`マスステップ生徒サマリー_${classSlug}_${dateStamp}.csv`, [
      header,
      ...rows,
    ]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="クラス×テスト範囲 進捗マトリクス＆CSV出力"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/20 ring-1 ring-teal-400/40">
              <Table2 className="h-4 w-4 text-teal-300" />
            </div>
            <div>
              <h2 className="text-sm font-black sm:text-base">
                進捗マトリクス表 ＆ CSV出力（Excel対応）
              </h2>
              <p className="text-[11px] text-slate-300">
                〇＝合格済 ／ △＝挑戦中・不合格あり ／ 空欄＝未着手（セルにカーソルで詳細表示）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20 hover:text-white"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500">対象クラス</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="ALL">全クラス（{students.length}名）</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500">表示範囲</label>
              <div className="mt-1 inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-bold">
                <button
                  type="button"
                  disabled={!detectedTestScope}
                  onClick={() => setRangeMode('test_scope')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition disabled:opacity-40 ${
                    effectiveRangeMode === 'test_scope'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FlaskConical className="h-3 w-3" />
                  <span>
                    {detectedTestScope
                      ? `TEST範囲（${detectedTestScope.title}）`
                      : 'TEST範囲なし'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRangeMode('custom')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    effectiveRangeMode === 'custom'
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  STEP番号指定
                </button>
              </div>
            </div>

            {effectiveRangeMode === 'custom' && (
              <div className="flex items-center gap-1.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500">開始STEP</label>
                  <input
                    type="number"
                    min={1}
                    max={ALL_MICRO_STEPS.length}
                    value={customStart}
                    onChange={(e) => setCustomStart(Number(e.target.value) || 1)}
                    className="mt-1 w-20 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs font-bold text-slate-900"
                  />
                </div>
                <span className="mt-5 text-xs font-bold text-slate-400">〜</span>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500">終了STEP</label>
                  <input
                    type="number"
                    min={1}
                    max={ALL_MICRO_STEPS.length}
                    value={customEnd}
                    onChange={(e) => setCustomEnd(Number(e.target.value) || customStart)}
                    className="mt-1 w-20 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs font-bold text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportMatrixCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>この進捗表をCSV出力</span>
            </button>
            <button
              type="button"
              onClick={handleExportSummaryCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>生徒サマリーCSV</span>
            </button>
          </div>
        </div>

        {/* Scrollable Sticky Matrix Table */}
        <div className="flex-1 overflow-auto">
          {matrixRows.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              表示対象の生徒がいません。
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-20 bg-slate-100 text-[11px] font-bold text-slate-700">
                <tr>
                  <th className="sticky left-0 z-30 min-w-[175px] border-r border-b border-slate-300 bg-slate-100 px-3 py-2.5">
                    生徒（{matrixRows.length}名）
                  </th>
                  <th className="min-w-[78px] border-r border-b border-slate-300 px-2 py-2.5 text-center">
                    達成率
                  </th>
                  <th className="min-w-[66px] border-r border-b border-slate-300 px-2 py-2.5 text-center">
                    平均%
                  </th>
                  {stepColumns.map((col) => (
                    <th
                      key={col.id}
                      title={`STEP ${col.stepNumber}: ${col.title}`}
                      className="min-w-[44px] border-r border-b border-slate-200 px-1 py-2 text-center font-mono text-[10px]"
                    >
                      S{col.stepNumber}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {matrixRows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-teal-50/40">
                    <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStudent?.(row.student.id);
                          onClose();
                        }}
                        className="text-left hover:text-teal-800"
                      >
                        <div className="font-bold text-slate-900">
                          {row.student.studentNumber ? (
                            <span className="mr-1 font-mono text-[10px] text-slate-400">
                              {row.student.studentNumber}
                            </span>
                          ) : null}
                          {row.student.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {row.classGroup} · 現在 S{row.currentStepNum}
                        </div>
                      </button>
                    </td>

                    <td className="border-r border-slate-200 px-2 py-2 text-center font-mono">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-black ${
                          row.scopeRate === 100
                            ? 'bg-emerald-100 text-emerald-800'
                            : row.scopeRate >= 50
                              ? 'bg-teal-50 text-teal-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.clearedInScope}/{stepColumns.length}
                      </span>
                    </td>

                    <td className="border-r border-slate-200 px-2 py-2 text-center font-mono text-[11px] font-bold text-slate-700">
                      {row.avgAccuracy !== null ? `${row.avgAccuracy}%` : '—'}
                    </td>

                    {row.cells.map((cell) => (
                      <td
                        key={`${row.student.id}-${cell.stepId}`}
                        title={`STEP ${cell.stepNumber}「${cell.title}」: ${
                          cell.status === 'pass'
                            ? `合格済（最高 ${cell.bestAcc ?? 100}% / ${cell.attempts}回）`
                            : cell.status === 'try'
                              ? `挑戦中（最高 ${cell.bestAcc ?? 0}% / ${cell.attempts}回）`
                              : '未着手'
                        }`}
                        className={`border-r border-slate-100 px-1 py-2 text-center font-mono text-xs font-black ${
                          cell.status === 'pass'
                            ? 'bg-emerald-50/70 text-emerald-700'
                            : cell.status === 'try'
                              ? 'bg-amber-50/80 text-amber-700'
                              : 'text-slate-300'
                        }`}
                      >
                        {cell.status === 'pass' ? '〇' : cell.status === 'try' ? '△' : '·'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              〇 合格済
            </span>
            <span className="font-bold text-amber-700">△ 挑戦中（90%未満）</span>
            <span className="text-slate-400">· 未着手</span>
          </div>
          <span>表示列数：{stepColumns.length} STEP（最大60列まで一覧表示）</span>
        </div>
      </div>
    </div>
  );
}
