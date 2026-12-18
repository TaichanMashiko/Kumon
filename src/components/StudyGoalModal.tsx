import { useMemo, useState } from 'react';
import {
  Calendar,
  Flag,
  FlaskConical,
  Layers,
  Plus,
  Sparkles,
  Target,
  Trash2,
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
import {
  addDaysToDateStr,
  computeGoalPace,
  formatGoalDateJa,
  getEndOfMonthDateStr,
  getTodayDateStr,
} from '../lib/goalCalculator';
import { getTestScopeStepIdSet, summarizeStepRange } from '../lib/testScopeUtils';
import type { StepRange, StudentProgress, StudyGoal } from '../types/curriculum';

interface StudyGoalModalProps {
  studentName: string;
  progress: StudentProgress;
  editorRole: 'student' | 'teacher';
  onSave: (goal: StudyGoal | null) => void;
  onClose: () => void;
}

interface DraftRangeRow {
  uid: string;
  stage: StageGroup;
  startStepId: string;
  endStepId: string;
  label: string;
}

function makeRangeRow(
  stage: StageGroup,
  startStepId?: string,
  endStepId?: string,
  label = ''
): DraftRangeRow {
  const list = MICRO_STEPS_BY_STAGE[stage] ?? [];
  const first = startStepId || list[0]?.id || ALL_MICRO_STEPS[0].id;
  const last = endStepId || list[Math.min(list.length - 1, 9)]?.id || first;
  return {
    uid: `rng-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    stage,
    startStepId: first,
    endStepId: last,
    label,
  };
}

function buildInitialRows(progress: StudentProgress): DraftRangeRow[] {
  const existing = progress.studyGoal;
  if (existing?.ranges && existing.ranges.length > 0) {
    return existing.ranges.map((r) => {
      const sSum = getStepSummary(resolveStepId(r.startStepId));
      const eSum = getStepSummary(resolveStepId(r.endStepId));
      return makeRangeRow(
        sSum.stage as StageGroup,
        sSum.id,
        eSum.id,
        r.label || ''
      );
    });
  }

  // デフォルトの複数範囲：高校 数学Ⅰ ＋ 高校 数学A（生徒がすぐ並行設定しやすい）
  const math1Stage = STAGE_GROUPS.find((s) => s.includes('数学Ⅰ'));
  const mathAStage = STAGE_GROUPS.find((s) => s.includes('数学A'));
  const curStage = getStepSummary(resolveStepId(progress.currentStepId)).stage as StageGroup;

  if (math1Stage && mathAStage && (curStage === math1Stage || curStage === mathAStage)) {
    return [
      makeRangeRow(math1Stage, undefined, undefined, '数学Ⅰ'),
      makeRangeRow(mathAStage, undefined, undefined, '数学A'),
    ];
  }
  return [makeRangeRow(curStage, resolveStepId(progress.currentStepId), undefined, '')];
}

export function StudyGoalModal({
  studentName,
  progress,
  editorRole,
  onSave,
  onClose,
}: StudyGoalModalProps) {
  const existing = progress.studyGoal;
  const currentSummary = getStepSummary(resolveStepId(progress.currentStepId));
  const completedSet = useMemo(
    () => new Set(progress.completedStepIds.map((id) => resolveStepId(id))),
    [progress.completedStepIds]
  );
  const testScopeIdSet = useMemo(
    () => getTestScopeStepIdSet(progress.testScope),
    [progress.testScope]
  );

  const [goalMode, setGoalMode] = useState<'single' | 'multi'>(
    existing?.ranges && existing.ranges.length > 0 ? 'multi' : 'single'
  );

  // 単一目標用
  const defaultTargetSummary = useMemo(() => {
    if (existing?.targetStepId) {
      return getStepSummary(resolveStepId(existing.targetStepId));
    }
    const targetIdx = Math.min(ALL_MICRO_STEPS.length - 1, currentSummary.index + 10);
    return getStepSummary(ALL_MICRO_STEPS[targetIdx].id);
  }, [existing?.targetStepId, currentSummary.index]);

  const [selectedStage, setSelectedStage] = useState<StageGroup>(
    defaultTargetSummary.stage as StageGroup
  );
  const [targetStepId, setTargetStepId] = useState<string>(defaultTargetSummary.id);

  // 複数範囲用（数Ⅰ＋数Aなど単元を跨ぐ目標）
  const [rangeRows, setRangeRows] = useState<DraftRangeRow[]>(() =>
    buildInitialRows(progress)
  );

  const [targetDate, setTargetDate] = useState<string>(
    existing?.targetDate || progress.testScope?.examDate || addDaysToDateStr(14)
  );
  const [label, setLabel] = useState<string>(existing?.label || '');

  const stageSteps = useMemo(
    () => MICRO_STEPS_BY_STAGE[selectedStage] ?? [],
    [selectedStage]
  );

  const handleStageChange = (nextStage: StageGroup) => {
    setSelectedStage(nextStage);
    const list = MICRO_STEPS_BY_STAGE[nextStage] ?? [];
    if (list.length > 0) {
      setTargetStepId(list[list.length - 1].id);
    }
  };

  const handleImportTestScope = () => {
    const scope = progress.testScope;
    if (!scope || scope.ranges.length === 0) return;
    setGoalMode('multi');
    setRangeRows(
      scope.ranges.map((r) => {
        const sSum = getStepSummary(resolveStepId(r.startStepId));
        const eSum = getStepSummary(resolveStepId(r.endStepId));
        return makeRangeRow(
          sSum.stage as StageGroup,
          sSum.id,
          eSum.id,
          r.label || sSum.stage
        );
      })
    );
    if (scope.examDate) setTargetDate(scope.examDate);
    if (scope.title) setLabel(scope.title);
  };

  const updateRangeRow = (uid: string, patch: Partial<DraftRangeRow>) => {
    setRangeRows((prev) =>
      prev.map((row) => (row.uid === uid ? { ...row, ...patch } : row))
    );
  };

  const handleRowStageChange = (uid: string, nextStage: StageGroup) => {
    const list = MICRO_STEPS_BY_STAGE[nextStage] ?? [];
    const firstId = list[0]?.id || ALL_MICRO_STEPS[0].id;
    const endId = list[Math.min(list.length - 1, 9)]?.id || firstId;
    updateRangeRow(uid, {
      stage: nextStage,
      startStepId: firstId,
      endStepId: endId,
    });
  };

  const handleAddRangeRow = () => {
    if (rangeRows.length >= 10) return;
    const usedStages = new Set(rangeRows.map((r) => r.stage));
    const mathAStage = STAGE_GROUPS.find((s) => s.includes('数学A'));
    const math1Stage = STAGE_GROUPS.find((s) => s.includes('数学Ⅰ'));
    const nextStage =
      (mathAStage && !usedStages.has(mathAStage) ? mathAStage : null) ||
      (math1Stage && !usedStages.has(math1Stage) ? math1Stage : null) ||
      STAGE_GROUPS.find((s) => !usedStages.has(s)) ||
      rangeRows[rangeRows.length - 1]?.stage ||
      STAGE_GROUPS[0];
    setRangeRows((prev) => [...prev, makeRangeRow(nextStage)]);
  };

  const handleRemoveRangeRow = (uid: string) => {
    setRangeRows((prev) => (prev.length > 1 ? prev.filter((r) => r.uid !== uid) : prev));
  };

  const buildDraftGoal = (): StudyGoal | null => {
    if (!targetDate) return null;
    const trimmed = label.trim().slice(0, 80);
    if (goalMode === 'multi') {
      const normalizedRanges: StepRange[] = rangeRows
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
      if (normalizedRanges.length === 0) return null;
      const lastEndId = normalizedRanges[normalizedRanges.length - 1].endStepId;
      return {
        targetStepId: lastEndId,
        targetDate,
        ranges: normalizedRanges,
        ...(trimmed ? { label: trimmed } : {}),
        setBy: editorRole,
        updatedAt: new Date().toISOString(),
      };
    }

    if (!targetStepId) return null;
    return {
      targetStepId,
      targetDate,
      ...(trimmed ? { label: trimmed } : {}),
      setBy: editorRole,
      updatedAt: new Date().toISOString(),
    };
  };

  // ライブシミュレーション：選んだ目標で「今日どこまでやればいいか」を即座にプレビュー
  const previewPace = useMemo(() => {
    const draft = buildDraftGoal();
    if (!draft) return null;
    return computeGoalPace(progress, draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, goalMode, targetStepId, rangeRows, targetDate, label, editorRole]);

  const todayStr = getTodayDateStr();

  const formatStepOption = (stepId: string, title: string) => {
    const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === stepId);
    const flags: string[] = [];
    if (testScopeIdSet.has(stepId)) flags.push('[TEST]');
    if (completedSet.has(stepId)) flags.push('✓済');
    const prefix = flags.length > 0 ? `${flags.join(' ')} ` : '';
    return `${prefix}STEP ${idx + 1}：${title}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const goal = buildDraftGoal();
    if (!goal) return;
    onSave(goal);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="学習目標の設定"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-teal-700 to-emerald-600 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-black tracking-tight">
                学習目標を設定する
                {editorRole === 'teacher' ? `（${studentName}）` : ''}
              </h2>
              <p className="text-[11px] text-teal-100">
                1つの目標ステップまで、または数学Ⅰ＋数学Aなど複数単元を跨ぐ目標を設定できます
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

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* 教員が設定したテスト範囲があれば1クリックで取り込み可能 */}
          {progress.testScope && progress.testScope.ranges.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950">
                  <FlaskConical className="h-3.5 w-3.5 text-indigo-600" />
                  <span>先生のテスト範囲「{progress.testScope.title}」が設定されています</span>
                </div>
                <p className="mt-0.5 text-[11px] text-indigo-800/80">
                  {progress.testScope.ranges
                    .map((r) => {
                      const s = summarizeStepRange(r);
                      return `${s.label}（STEP ${s.startStepNumber}〜${s.endStepNumber}）`;
                    })
                    .join(' ＋ ')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleImportTestScope}
                className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-black text-white shadow-2xs transition hover:bg-indigo-700"
              >
                テスト範囲を目標に読み込む
              </button>
            </div>
          )}

          {/* 目標タイプ切り替えタブ */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setGoalMode('single')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                goalMode === 'single'
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>1つのステップまで進める</span>
            </button>
            <button
              type="button"
              onClick={() => setGoalMode('multi')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                goalMode === 'multi'
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>複数単元を並行（数Ⅰ＋数Aなど）</span>
            </button>
          </div>

          {/* 1. いつまでに（目標日） */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Calendar className="h-3.5 w-3.5 text-teal-700" />
              <span>いつまでに達成したい？</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                required
                min={todayStr}
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '1週間後', value: addDaysToDateStr(7) },
                  { label: '2週間後', value: addDaysToDateStr(14) },
                  { label: '今月末', value: getEndOfMonthDateStr() },
                  { label: '1ヶ月後', value: addDaysToDateStr(30) },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTargetDate(preset.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                      targetDate === preset.value
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. 目標範囲の選択 */}
          {goalMode === 'single' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Flag className="h-3.5 w-3.5 text-teal-700" />
                  <span>どこまで進めたい？（目標ステップ）</span>
                </label>
                <span className="font-mono text-[11px] text-slate-500">
                  現在：STEP {currentSummary.index + 1}
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-[175px_1fr]">
                <select
                  value={selectedStage}
                  onChange={(e) => handleStageChange(e.target.value as StageGroup)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                >
                  {STAGE_GROUPS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  value={targetStepId}
                  onChange={(e) => setTargetStepId(e.target.value)}
                  className="min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                >
                  {stageSteps.map((step) => (
                    <option key={step.id} value={step.id}>
                      {formatStepOption(step.id, step.title)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Layers className="h-3.5 w-3.5 text-teal-700" />
                  <span>目標に含める範囲（最大10区間・単元跨ぎOK）</span>
                </label>
                {rangeRows.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddRangeRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-100"
                  >
                    <Plus className="h-3 w-3" />
                    <span>範囲を追加</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {rangeRows.map((row, rIdx) => {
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
                          <span className="rounded-md bg-teal-700 px-2 py-0.5 text-[10px] font-black text-white">
                            範囲 {rIdx + 1}
                          </span>
                          <input
                            type="text"
                            maxLength={40}
                            value={row.label}
                            onChange={(e) =>
                              updateRangeRow(row.uid, { label: e.target.value })
                            }
                            placeholder={`ラベル（例：${row.stage}）`}
                            className="w-40 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                          />
                          <span className="font-mono text-[11px] font-bold text-teal-800">
                            {sum.stepCount} STEP
                          </span>
                        </div>
                        {rangeRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRangeRow(row.uid)}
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
                              handleRowStageChange(row.uid, e.target.value as StageGroup)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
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
                              updateRangeRow(row.uid, { startStepId: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                          >
                            {rowSteps.map((s) => (
                              <option key={s.id} value={s.id}>
                                {formatStepOption(s.id, s.title)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <span className="mb-1 block text-[10px] font-bold text-slate-500">
                            終了ステップ
                          </span>
                          <select
                            value={row.endStepId}
                            onChange={(e) =>
                              updateRangeRow(row.uid, { endStepId: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                          >
                            {rowSteps.map((s) => (
                              <option key={s.id} value={s.id}>
                                {formatStepOption(s.id, s.title)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. 目標タイトル（任意） */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              目標メモ（任意）
            </label>
            <input
              type="text"
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="例：2学期期末テスト範囲（数Ⅰ＋数A）"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* リアルタイム・ペース計算プレビュー */}
          {previewPace && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-teal-800">
                <Sparkles className="h-3.5 w-3.5" />
                <span>目標ペースの自動計算結果</span>
              </div>
              {previewPace.isGoalAchieved ? (
                <p className="mt-1.5 text-xs font-bold text-emerald-800">
                  指定した範囲はすべてクリア済みです！もう少し先のステップや別範囲を追加してみよう。
                </p>
              ) : (
                <div className="mt-1.5 space-y-1.5 text-xs text-slate-800">
                  <p>
                    <strong className="font-mono text-teal-900">
                      {formatGoalDateJa(previewPace.goal.targetDate)}
                    </strong>
                    （あと <strong>{previewPace.daysRemaining}日</strong>）までに合計残り{' '}
                    <strong className="font-mono text-teal-900">
                      {previewPace.remainingSteps} STEP
                    </strong>{' '}
                    →{' '}
                    <span className="rounded-md bg-teal-700 px-1.5 py-0.5 font-mono text-[11px] font-black text-white">
                      1日 {previewPace.dailyQuota} STEPペース
                    </span>
                  </p>
                  {previewPace.isMultiRange && previewPace.rangeBreakdown.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {previewPace.rangeBreakdown.map((rb, idx) => (
                        <span
                          key={idx}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            rb.remaining === 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-white text-slate-700 ring-1 ring-teal-200'
                          }`}
                        >
                          {rb.label}：
                          {rb.remaining === 0
                            ? '✓ 完了'
                            : `残り ${rb.remaining}/${rb.total} STEP`}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="font-bold text-teal-950">
                    🎯 今日は{' '}
                    <span className="underline decoration-teal-500 decoration-2 underline-offset-2">
                      残り {previewPace.todayRemainingSteps} STEP
                    </span>
                    （目安：STEP {previewPace.todayTargetStepNumber}「{previewPace.todayTargetTitle}」）
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {existing ? (
              <button
                type="button"
                onClick={() => {
                  onSave(null);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>目標を解除</span>
              </button>
            ) : (
              <span />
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
              >
                <Target className="h-3.5 w-3.5" />
                <span>この目標を保存する</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
