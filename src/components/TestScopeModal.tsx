import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  FlaskConical,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  resolveStepId,
  STAGE_GROUPS,
  type StageGroup,
} from '../lib/contentLoader';
import { addDaysToDateStr, getTodayDateStr } from '../lib/goalCalculator';
import { searchPrimeSteps, type PrimeSubjectFilter } from '../lib/primeSearch';
import {
  expandStepRangesToStepIds,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import type { ProgressMap } from '../lib/store';
import type { StepRange, TestScope, UserAccount } from '../types/curriculum';

export interface TestScopeClassGroup {
  label: string;
  members: UserAccount[];
}

interface TestScopeModalProps {
  teacherName: string;
  students: UserAccount[];
  classGroups: TestScopeClassGroup[];
  progressStore: ProgressMap;
  /** 初期選択しておく生徒ID（名簿チェック選択中や個別生徒選択中から開いた場合） */
  initialStudentIds?: string[];
  onApplyTestScope: (studentIds: string[], scope: TestScope | null) => void;
  onClose: () => void;
}

interface DraftScopeRow {
  uid: string;
  stage: StageGroup;
  startStepId: string;
  endStepId: string;
  label: string;
}

function makeScopeRow(
  stage: StageGroup,
  startStepId?: string,
  endStepId?: string,
  label = ''
): DraftScopeRow {
  const list = MICRO_STEPS_BY_STAGE[stage] ?? [];
  const first = startStepId || list[0]?.id || ALL_MICRO_STEPS[0].id;
  const last = endStepId || list[Math.min(list.length - 1, 9)]?.id || first;
  return {
    uid: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    stage,
    startStepId: first,
    endStepId: last,
    label,
  };
}

export function TestScopeModal({
  teacherName,
  students,
  classGroups,
  progressStore,
  initialStudentIds,
  onApplyTestScope,
  onClose,
}: TestScopeModalProps) {
  const defaultTargetIds = useMemo(() => {
    if (initialStudentIds && initialStudentIds.length > 0) {
      return initialStudentIds;
    }
    return students.map((s) => s.id);
  }, [initialStudentIds, students]);

  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(defaultTargetIds);

  // 初期値：選択中生徒の誰かに既存テスト範囲があればそれをプリフィル
  const existingScope = useMemo(() => {
    for (const sid of defaultTargetIds) {
      const sc = progressStore[sid]?.testScope;
      if (sc && sc.ranges.length > 0) return sc;
    }
    return null;
  }, [defaultTargetIds, progressStore]);

  const [title, setTitle] = useState<string>(existingScope?.title || '定期テスト範囲');
  const [examDate, setExamDate] = useState<string>(
    existingScope?.examDate || addDaysToDateStr(14)
  );
  const [useExamDate, setUseExamDate] = useState<boolean>(
    existingScope ? Boolean(existingScope.examDate) : true
  );

  const [rows, setRows] = useState<DraftScopeRow[]>(() => {
    if (existingScope && existingScope.ranges.length > 0) {
      return existingScope.ranges.map((r) => {
        const sSum = getStepSummary(resolveStepId(r.startStepId));
        const eSum = getStepSummary(resolveStepId(r.endStepId));
        return makeScopeRow(
          sSum.stage as StageGroup,
          sSum.id,
          eSum.id,
          r.label || sSum.stage
        );
      });
    }
    const math1Stage = STAGE_GROUPS.find((s) => s.includes('数学Ⅰ')) || STAGE_GROUPS[0];
    const mathAStage = STAGE_GROUPS.find((s) => s.includes('数学A'));
    return mathAStage
      ? [
          makeScopeRow(math1Stage, undefined, undefined, '数学Ⅰ'),
          makeScopeRow(mathAStage, undefined, undefined, '数学A'),
        ]
      : [makeScopeRow(math1Stage, undefined, undefined, math1Stage)];
  });

  // 範囲設定中の補助ツール：PRIME問題番号クイック検索
  const [showPrimeHelper, setShowPrimeHelper] = useState(false);
  const [primeQuery, setPrimeQuery] = useState('');
  const [primeSubject, setPrimeSubject] = useState<PrimeSubjectFilter>('all');

  const primeResults = useMemo(
    () => (showPrimeHelper ? searchPrimeSteps(primeQuery, primeSubject).slice(0, 8) : []),
    [showPrimeHelper, primeQuery, primeSubject]
  );

  const selectedSet = useMemo(() => new Set(selectedStudentIds), [selectedStudentIds]);

  const toggleClassGroup = (memberIds: string[]) => {
    const allChecked = memberIds.length > 0 && memberIds.every((id) => selectedSet.has(id));
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        memberIds.forEach((id) => next.delete(id));
      } else {
        memberIds.forEach((id) => next.add(id));
      }
      return Array.from(next);
    });
  };

  const updateRow = (uid: string, patch: Partial<DraftScopeRow>) => {
    setRows((prev) => prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  };

  const handleStageChange = (uid: string, nextStage: StageGroup) => {
    const list = MICRO_STEPS_BY_STAGE[nextStage] ?? [];
    const firstId = list[0]?.id || ALL_MICRO_STEPS[0].id;
    const endId = list[Math.min(list.length - 1, 9)]?.id || firstId;
    updateRow(uid, {
      stage: nextStage,
      startStepId: firstId,
      endStepId: endId,
      label: nextStage.replace(/^高校\s*/, ''),
    });
  };

  const handleAddRow = () => {
    if (rows.length >= 10) return;
    const used = new Set(rows.map((r) => r.stage));
    const mathAStage = STAGE_GROUPS.find((s) => s.includes('数学A'));
    const math1Stage = STAGE_GROUPS.find((s) => s.includes('数学Ⅰ'));
    const nextStage =
      (mathAStage && !used.has(mathAStage) ? mathAStage : null) ||
      (math1Stage && !used.has(math1Stage) ? math1Stage : null) ||
      STAGE_GROUPS.find((s) => !used.has(s)) ||
      rows[rows.length - 1]?.stage ||
      STAGE_GROUPS[0];
    setRows((prev) => [
      ...prev,
      makeScopeRow(nextStage, undefined, undefined, nextStage.replace(/^高校\s*/, '')),
    ]);
  };

  const handleRemoveRow = (uid: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.uid !== uid) : prev));
  };

  const normalizedRanges: StepRange[] = useMemo(() => {
    return rows
      .filter((r) => r.startStepId && r.endStepId)
      .map((r) => {
        const sum = summarizeStepRange({
          startStepId: r.startStepId,
          endStepId: r.endStepId,
          label: r.label.trim().slice(0, 40) || undefined,
        });
        return {
          startStepId: sum.startStepId,
          endStepId: sum.endStepId,
          ...(r.label.trim() ? { label: r.label.trim().slice(0, 40) } : {}),
        };
      });
  }, [rows]);

  const totalUniqueSteps = useMemo(
    () => expandStepRangesToStepIds(normalizedRanges).length,
    [normalizedRanges]
  );

  const selectedWithExistingScopeCount = useMemo(
    () =>
      selectedStudentIds.filter((sid) => Boolean(progressStore[sid]?.testScope?.ranges?.length))
        .length,
    [selectedStudentIds, progressStore]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0 || normalizedRanges.length === 0) return;
    const trimmedTitle = title.trim().slice(0, 80) || 'テスト範囲';
    const scope: TestScope = {
      title: trimmedTitle,
      ...(useExamDate && examDate ? { examDate } : {}),
      ranges: normalizedRanges,
      updatedBy: teacherName,
      updatedAt: new Date().toISOString(),
    };
    onApplyTestScope(selectedStudentIds, scope);
    onClose();
  };

  const handleClearScope = () => {
    if (selectedStudentIds.length === 0) return;
    onApplyTestScope(selectedStudentIds, null);
    onClose();
  };

  const todayStr = getTodayDateStr();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="テスト範囲の設定"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-indigo-200 bg-gradient-to-r from-indigo-700 to-teal-700 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 shrink-0" />
            <div>
              <h2 className="text-sm font-black tracking-tight">
                テスト範囲を設定する（クラス・複数範囲対応）
              </h2>
              <p className="text-[11px] text-indigo-100">
                強制移動はせず、ステップ自由選択OFFの生徒でもテスト範囲のステップだけは選べるようになります
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* 1. 対象クラス・生徒の選択 */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Users className="h-3.5 w-3.5 text-indigo-700" />
                <span>
                  適用対象（選択中：
                  <span className="font-mono text-indigo-700">
                    {selectedStudentIds.length}
                  </span>{' '}
                  / {students.length} 名）
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds(students.map((s) => s.id))}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 font-bold text-slate-700 hover:bg-slate-100"
                >
                  全生徒を選択
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds([])}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-500 hover:bg-slate-100"
                >
                  すべて解除
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {classGroups.map((group) => {
                const memberIds = group.members.map((m) => m.id);
                const checkedCount = memberIds.filter((id) => selectedSet.has(id)).length;
                const allChecked = memberIds.length > 0 && checkedCount === memberIds.length;
                const someChecked = checkedCount > 0 && !allChecked;
                const activeScopeCount = memberIds.filter((id) =>
                  Boolean(progressStore[id]?.testScope?.ranges?.length)
                ).length;

                return (
                  <button
                    key={group.label}
                    type="button"
                    onClick={() => toggleClassGroup(memberIds)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                      allChecked
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                        : someChecked
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border text-[9px] ${
                        allChecked
                          ? 'border-white bg-white text-indigo-700'
                          : someChecked
                          ? 'border-indigo-500 bg-indigo-500 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {allChecked ? <Check className="h-2.5 w-2.5" /> : someChecked ? '−' : null}
                    </span>
                    <span>{group.label}</span>
                    <span className="font-mono text-[10px] opacity-80">
                      ({checkedCount}/{group.members.length})
                    </span>
                    {activeScopeCount > 0 && (
                      <span
                        className={`rounded px-1 py-0.2 text-[9px] font-black ${
                          allChecked
                            ? 'bg-amber-300 text-slate-950'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        TEST設定中
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. テスト名＆テスト日 */}
          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                テスト名（生徒のステップ選択・目標連携に表示）
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例：2学期期末テスト（数Ⅰ・数A）"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="flex items-center gap-1 text-xs font-bold text-slate-800">
                  <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                  <span>テスト日（任意）</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <input
                    type="checkbox"
                    checked={useExamDate}
                    onChange={(e) => setUseExamDate(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  <span>設定する</span>
                </label>
              </div>
              <input
                type="date"
                min={todayStr}
                disabled={!useExamDate}
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          {/* 3. 複数範囲（数学Ⅰ・数学Aなど） */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">
                  テスト範囲の指定（複数科目・単元の組み合わせ可）
                </span>
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-mono text-[11px] font-black text-indigo-900">
                  合計 {totalUniqueSteps} STEP
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPrimeHelper((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    showPrimeHelper
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Search className="h-3 w-3" />
                  <span>PRIME番号からSTEPを調べる</span>
                </button>
                {rows.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    <Plus className="h-3 w-3" />
                    <span>範囲を追加</span>
                  </button>
                )}
              </div>
            </div>

            {/* 補助：PRIME番号クイック逆引き */}
            {showPrimeHelper && (
              <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-teal-200 bg-white p-0.5 text-[11px] font-bold">
                    {(['all', '数学Ⅰ', '数学A'] as const).map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setPrimeSubject(sub)}
                        className={`rounded-md px-2 py-1 ${
                          primeSubject === sub
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {sub === 'all' ? 'すべて' : sub}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={primeQuery}
                    onChange={(e) => setPrimeQuery(e.target.value)}
                    placeholder="PRIME番号を入力（例：45、123(2)、因数分解）"
                    className="min-w-[200px] flex-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div className="max-h-36 space-y-1 overflow-y-auto">
                  {primeResults.length === 0 ? (
                    <p className="text-[11px] text-slate-500">一致するPRIMEステップがありません</p>
                  ) : (
                    primeResults.map((m) => (
                      <div
                        key={m.entry.stepId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] ring-1 ring-teal-200/80"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="mr-1.5 rounded bg-teal-700 px-1.5 py-0.5 font-mono text-[10px] font-black text-white">
                            STEP {m.entry.stepNumber}
                          </span>
                          <span className="mr-1.5 font-bold text-teal-900">
                            {m.entry.subject} {m.entry.rangeLabel}
                          </span>
                          <span className="text-slate-700">{m.entry.sectionTitle}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const targetRow = rows[rows.length - 1];
                              if (targetRow) {
                                updateRow(targetRow.uid, {
                                  stage: m.entry.stage as StageGroup,
                                  startStepId: m.entry.stepId,
                                });
                              }
                            }}
                            className="rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100"
                          >
                            開始にセット
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const targetRow = rows[rows.length - 1];
                              if (targetRow) {
                                updateRow(targetRow.uid, {
                                  stage: m.entry.stage as StageGroup,
                                  endStepId: m.entry.stepId,
                                });
                              }
                            }}
                            className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 hover:bg-teal-100"
                          >
                            終了にセット
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {rows.map((row, rIdx) => {
                const rowSteps = MICRO_STEPS_BY_STAGE[row.stage] ?? [];
                const sum = summarizeStepRange({
                  startStepId: row.startStepId,
                  endStepId: row.endStepId,
                  label: row.label,
                });
                return (
                  <div
                    key={row.uid}
                    className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                          TEST範囲 {rIdx + 1}
                        </span>
                        <input
                          type="text"
                          maxLength={40}
                          value={row.label}
                          onChange={(e) => updateRow(row.uid, { label: e.target.value })}
                          placeholder="科目・ラベル（例：数学Ⅰ）"
                          className="w-40 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
                        />
                        <span className="font-mono text-[11px] font-bold text-indigo-800">
                          STEP {sum.startStepNumber}〜{sum.endStepNumber}（{sum.stepCount}問セット）
                        </span>
                      </div>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.uid)}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="この範囲を削除"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <div>
                        <span className="mb-1 block text-[10px] font-bold text-slate-500">
                          学年・科目
                        </span>
                        <select
                          value={row.stage}
                          onChange={(e) =>
                            handleStageChange(row.uid, e.target.value as StageGroup)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                        >
                          {STAGE_GROUPS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <span className="mb-1 block text-[10px] font-bold text-slate-500">
                          開始ステップ
                        </span>
                        <select
                          value={row.startStepId}
                          onChange={(e) =>
                            updateRow(row.uid, { startStepId: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none"
                        >
                          {rowSteps.map((s) => {
                            const gIdx = ALL_MICRO_STEPS.findIndex((x) => x.id === s.id);
                            return (
                              <option key={s.id} value={s.id}>
                                STEP {gIdx + 1}：{s.title}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <span className="mb-1 block text-[10px] font-bold text-slate-500">
                          終了ステップ
                        </span>
                        <select
                          value={row.endStepId}
                          onChange={(e) =>
                            updateRow(row.uid, { endStepId: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none"
                        >
                          {rowSteps.map((s) => {
                            const gIdx = ALL_MICRO_STEPS.findIndex((x) => x.id === s.id);
                            return (
                              <option key={s.id} value={s.id}>
                                STEP {gIdx + 1}：{s.title}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {selectedWithExistingScopeCount > 0 ? (
              <button
                type="button"
                onClick={handleClearScope}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>選択中 {selectedStudentIds.length}名のテスト範囲を解除</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                テスト終了後はここからいつでも解除できます
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={selectedStudentIds.length === 0 || totalUniqueSteps === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-40"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                <span>
                  {selectedStudentIds.length}名にテスト範囲を適用（{totalUniqueSteps} STEP）
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
