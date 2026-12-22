import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  FlaskConical,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  getStepSummary,
  resolveStepId,
  type StageGroup,
} from '../lib/contentLoader';
import {
  addDaysToDateStr,
  computeGoalPace,
  formatGoalDateJa,
  getEndOfMonthDateStr,
  getTodayDateStr,
} from '../lib/goalCalculator';
import {
  getTestScopeStepIdSet,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import type { StepRange, StudentProgress, StudyGoal } from '../types/curriculum';
import {
  getFullStageRange,
  getShortStageLabel,
  MAX_STEP_RANGES,
  WizardRangePicker,
  WizardSubjectPicker,
} from './StepRangeWizardSteps';

interface StudyGoalModalProps {
  studentName: string;
  progress: StudentProgress;
  editorRole: 'student' | 'teacher';
  onSave: (goal: StudyGoal | null) => void;
  onClose: () => void;
}

type GoalWizardStep = 'date' | 'subject' | 'range' | 'more';

function getInitialRangesFromGoal(progress: StudentProgress): StepRange[] {
  const existing = progress.studyGoal;
  if (!existing) return [];
  if (existing.ranges && existing.ranges.length > 0) {
    return existing.ranges;
  }
  if (existing.targetStepId) {
    const curId = resolveStepId(progress.currentStepId);
    const tgtId = resolveStepId(existing.targetStepId);
    const curIdx = getStepSummary(curId).index;
    const tgtIdx = getStepSummary(tgtId).index;
    if (tgtIdx >= curIdx) {
      return [
        {
          startStepId: curId,
          endStepId: tgtId,
          label: getShortStageLabel(getStepSummary(tgtId).stage as StageGroup),
        },
      ];
    }
  }
  return [];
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

  // 一問一答ウィザードの状態：date(Q1) → subject(Q2) → range(Q3) → more(Q4)
  const [step, setStep] = useState<GoalWizardStep>('date');
  const [targetDate, setTargetDate] = useState<string>(
    existing?.targetDate || progress.testScope?.examDate || addDaysToDateStr(14)
  );
  const [ranges, setRanges] = useState<StepRange[]>(() =>
    getInitialRangesFromGoal(progress)
  );
  const [selectedSubject, setSelectedSubject] = useState<StageGroup>(
    (currentSummary.stage as StageGroup) || '高校 数学Ⅰ'
  );
  const [label, setLabel] = useState<string>(existing?.label || '');

  const todayStr = getTodayDateStr();

  const addedStageSet = useMemo(() => {
    const s = new Set<StageGroup>();
    for (const r of ranges) {
      const sum = summarizeStepRange(r);
      s.add(sum.startStage as StageGroup);
    }
    return s;
  }, [ranges]);

  const draftGoal: StudyGoal | null = useMemo(() => {
    if (!targetDate || ranges.length === 0) return null;
    const trimmed = label.trim().slice(0, 80);
    const lastEndId = ranges[ranges.length - 1].endStepId;
    return {
      targetStepId: lastEndId,
      targetDate,
      ranges,
      ...(trimmed ? { label: trimmed } : {}),
      setBy: editorRole,
      updatedAt: new Date().toISOString(),
    };
  }, [targetDate, ranges, label, editorRole]);

  const previewPace = useMemo(
    () => (draftGoal ? computeGoalPace(progress, draftGoal) : null),
    [progress, draftGoal]
  );

  const handleImportTestScope = () => {
    const scope = progress.testScope;
    if (!scope || scope.ranges.length === 0) return;
    setRanges(scope.ranges);
    if (scope.examDate) setTargetDate(scope.examDate);
    if (scope.title) setLabel(scope.title);
    setStep('more');
  };

  const handleAddConfirmedRange = (
    startStepId: string,
    endStepId: string,
    autoLabel: string
  ) => {
    const sum = summarizeStepRange({ startStepId, endStepId, label: autoLabel });
    setRanges((prev) => [
      ...prev.slice(0, MAX_STEP_RANGES - 1),
      {
        startStepId: sum.startStepId,
        endStepId: sum.endStepId,
        label: autoLabel.slice(0, 40),
      },
    ]);
    setStep('more');
  };

  const handleToggleWholeStage = (stage: StageGroup) => {
    const full = getFullStageRange(stage);
    if (!full) return;
    setRanges((prev) => {
      const hasStage = prev.some(
        (r) => summarizeStepRange(r).startStage === stage
      );
      if (hasStage) {
        return prev.filter((r) => summarizeStepRange(r).startStage !== stage);
      }
      return [...prev, full].slice(0, MAX_STEP_RANGES);
    });
  };

  const handleQuickAddWholeStages = (stages: StageGroup[]) => {
    setRanges((prev) => {
      const existingStages = new Set(
        prev.map((r) => summarizeStepRange(r).startStage as StageGroup)
      );
      const next = [...prev];
      for (const st of stages) {
        if (existingStages.has(st)) continue;
        const full = getFullStageRange(st);
        if (full && next.length < MAX_STEP_RANGES) {
          next.push(full);
          existingStages.add(st);
        }
      }
      return next;
    });
  };

  const handleRemoveRange = (idx: number) => {
    setRanges((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    if (!draftGoal) return;
    onSave(draftGoal);
    onClose();
  };

  const stepNumber =
    step === 'date' ? 1 : step === 'subject' ? 2 : step === 'range' ? 3 : 4;

  const questionHeadline =
    step === 'date'
      ? 'いつまでに行いますか？'
      : step === 'subject'
      ? 'どの教科を行いますか？'
      : step === 'range'
      ? `「${getShortStageLabel(selectedSubject)}」の STEP いくつからいくつまで行いますか？`
      : '次の範囲も追加しますか？';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="学習目標の設定"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress Header */}
        <div className="border-b border-teal-800/15 bg-gradient-to-r from-teal-700 to-emerald-600 px-6 py-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-[11px] font-black">
                <Target className="h-3.5 w-3.5" />
                Q{stepNumber} / 4
              </span>
              <span className="text-xs font-bold text-teal-100">
                学習目標の設定{editorRole === 'teacher' ? `（${studentName}）` : ''}
              </span>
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

          <h2 className="mt-2 text-lg font-black tracking-tight sm:text-xl">
            {questionHeadline}
          </h2>

          {/* 4-dot Step Progress Bar */}
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {[
              { num: 1, label: '期限日' },
              { num: 2, label: '教科選択' },
              { num: 3, label: 'STEP範囲' },
              { num: 4, label: '追加・決定' },
            ].map((item) => (
              <div key={item.num} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-all ${
                    item.num <= stepNumber ? 'bg-amber-300' : 'bg-white/25'
                  }`}
                />
                <div
                  className={`text-[10px] font-bold ${
                    item.num === stepNumber ? 'text-white' : 'text-teal-100/75'
                  }`}
                >
                  {item.num}. {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Body (1 Question at a time!) */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* =============================================================== */}
          {/* Q1: いつまでに行いますか？ */}
          {/* =============================================================== */}
          {step === 'date' && (
            <div className="space-y-5">
              {/* 先生のテスト範囲があれば1タップ取り込み */}
              {progress.testScope && progress.testScope.ranges.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-indigo-200 bg-indigo-50/80 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950">
                      <FlaskConical className="h-4 w-4 text-indigo-600" />
                      <span>先生のテスト範囲「{progress.testScope.title}」が届いています</span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-indigo-800/85">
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
                    className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    テスト範囲をそのまま目標にする →
                  </button>
                </div>
              )}

              {/* プリセットカード */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-600">
                  よくある期限から選ぶ（タップして選択）
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: '1週間後', value: addDaysToDateStr(7) },
                    { label: '2週間後', value: addDaysToDateStr(14) },
                    { label: '今月末', value: getEndOfMonthDateStr() },
                    { label: '1ヶ月後', value: addDaysToDateStr(30) },
                  ].map((preset) => {
                    const active = targetDate === preset.value;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setTargetDate(preset.value)}
                        className={`flex flex-col items-center justify-center rounded-2xl border-2 px-3 py-3.5 transition ${
                          active
                            ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-teal-400 hover:bg-teal-50/50'
                        }`}
                      >
                        <span className="text-sm font-black">{preset.label}</span>
                        <span
                          className={`mt-1 font-mono text-[11px] font-bold ${
                            active ? 'text-teal-100' : 'text-slate-500'
                          }`}
                        >
                          {formatGoalDateJa(preset.value)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* カレンダー直接入力 */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Calendar className="h-4 w-4 text-teal-700" />
                  <span>カレンダーから日付を指定する</span>
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="date"
                    min={todayStr}
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 font-mono text-base font-black text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                  {targetDate && (
                    <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-black text-teal-900">
                      選択中：{formatGoalDateJa(targetDate)} まで
                    </span>
                  )}
                </div>
              </div>

              {/* すでに登録済みの範囲がある場合、確認画面へ直行もできる */}
              {ranges.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs">
                  <span className="font-bold text-emerald-950">
                    現在 {ranges.length}つの範囲が設定されています（期限だけ変えることもできます）
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep('more')}
                    className="font-black text-emerald-800 underline hover:text-emerald-950"
                  >
                    範囲の確認画面へ進む →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* Q2: どの教科を行いますか？ */}
          {/* =============================================================== */}
          {step === 'subject' && (
            <div className="space-y-4">
              {ranges.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-teal-900">
                      選択済み（{ranges.length}範囲）：
                    </span>
                    {ranges.map((r, i) => {
                      const s = summarizeStepRange(r);
                      return (
                        <span
                          key={i}
                          className="rounded-md bg-white px-2 py-0.5 font-bold text-slate-800 ring-1 ring-teal-200"
                        >
                          {s.label}（S{s.startStepNumber}〜{s.endStepNumber}）
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('more')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-teal-800"
                  >
                    <span>確認・保存へ進む</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <WizardSubjectPicker
                accent="teal"
                addedStages={addedStageSet}
                highlightStage={currentSummary.stage as StageGroup}
                onSelectSubject={(stage) => {
                  setSelectedSubject(stage);
                  setStep('range');
                }}
                onToggleWholeStage={handleToggleWholeStage}
                onQuickAddWholeStages={handleQuickAddWholeStages}
              />
            </div>
          )}

          {/* =============================================================== */}
          {/* Q3: STEPいくつからいくつまで行いますか？ */}
          {/* =============================================================== */}
          {step === 'range' && (
            <WizardRangePicker
              stage={selectedSubject}
              accent="teal"
              completedSet={completedSet}
              testScopeIdSet={testScopeIdSet}
              onConfirmRange={handleAddConfirmedRange}
            />
          )}

          {/* =============================================================== */}
          {/* Q4: 次の範囲を選択しますか？（確認＆追加 or 保存） */}
          {/* =============================================================== */}
          {step === 'more' && (
            <div className="space-y-4">
              {/* 設定済み範囲リスト */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-700">
                    選択した目標範囲（期限：{formatGoalDateJa(targetDate)}）
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep('date')}
                    className="text-[11px] font-bold text-teal-700 hover:underline"
                  >
                    期限日を変更
                  </button>
                </div>

                {ranges.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs font-semibold text-slate-500">
                    範囲がまだ選ばれていません。下の「範囲を追加する」を押してください。
                  </div>
                ) : (
                  <div className="space-y-2">
                    {ranges.map((r, idx) => {
                      const s = summarizeStepRange(r);
                      const rb = previewPace?.rangeBreakdown[idx];
                      return (
                        <div
                          key={`${r.startStepId}-${r.endStepId}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-teal-700 px-2 py-0.5 text-[10px] font-black text-white">
                                範囲 {idx + 1}
                              </span>
                              <span className="text-sm font-black text-slate-900">
                                {s.label}
                              </span>
                              <span className="font-mono text-xs font-bold text-teal-800">
                                STEP {s.startStepNumber} 〜 STEP {s.endStepNumber}
                              </span>
                              {rb && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                                    rb.remaining === 0
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-white text-slate-700 ring-1 ring-slate-200'
                                  }`}
                                >
                                  {rb.remaining === 0
                                    ? '✓ 完了済'
                                    : `残り ${rb.remaining} / ${rb.total} STEP`}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-[11px] text-slate-500">
                              {s.startTitle}
                              {s.endStepNumber !== s.startStepNumber ? ` 〜 ${s.endTitle}` : ''}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveRange(idx)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="この範囲を削除"
                            aria-label="この範囲を削除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ペース自動計算プレビュー */}
              {previewPace && (
                <div className="rounded-2xl border-2 border-teal-200 bg-teal-50/80 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-black text-teal-800">
                    <Sparkles className="h-4 w-4" />
                    <span>この目標の1日ペース</span>
                  </div>
                  {previewPace.isGoalAchieved ? (
                    <p className="mt-1.5 text-xs font-bold text-emerald-800">
                      選んだ範囲はすべてクリア済みです！別の範囲を追加してみてください。
                    </p>
                  ) : (
                    <div className="mt-2 space-y-1 text-xs text-slate-800">
                      <p>
                        <strong className="font-mono text-teal-950">
                          {formatGoalDateJa(previewPace.goal.targetDate)}
                        </strong>
                        （今日含めあと <strong>{previewPace.daysRemaining}日</strong>）までに合計残り{' '}
                        <strong className="font-mono text-teal-950">
                          {previewPace.remainingSteps} STEP
                        </strong>{' '}
                        →{' '}
                        <span className="rounded-md bg-teal-700 px-2 py-0.5 font-mono text-xs font-black text-white">
                          1日 {previewPace.dailyQuota} STEP
                        </span>
                      </p>
                      <p className="text-sm font-black text-teal-950">
                        🎯 今日は 残り {previewPace.todayRemainingSteps} STEP で目標達成！
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* 目標メモ（任意） */}
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  目標タイトル（任意・空欄でもOK）
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="例：2学期期末テスト（数Ⅰ＋数A）"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>

              {/* 大きな2択アクション：次の範囲を追加 vs 完了 */}
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={ranges.length >= MAX_STEP_RANGES}
                  onClick={() => setStep('subject')}
                  className="flex items-center justify-center gap-2 rounded-2xl border-2 border-teal-600 bg-white px-4 py-3.5 text-sm font-black text-teal-800 transition hover:bg-teal-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  <span>はい、次の範囲を追加する</span>
                </button>

                <button
                  type="button"
                  disabled={!draftGoal}
                  onClick={handleSave}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  <span>いいえ、この目標で決定する</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation Bar */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-3.5">
          <div className="flex items-center gap-2">
            {step === 'date' ? (
              existing ? (
                <button
                  type="button"
                  onClick={() => {
                    onSave(null);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>現在の目標を解除</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  キャンセル
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (step === 'subject') setStep(ranges.length > 0 ? 'more' : 'date');
                  else if (step === 'range') setStep('subject');
                  else if (step === 'more') setStep('date');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>前の質問に戻る</span>
              </button>
            )}
          </div>

          {step === 'date' && (
            <button
              type="button"
              disabled={!targetDate}
              onClick={() => setStep('subject')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-6 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-40"
            >
              <span>次へ（教科を選ぶ）</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 'more' && existing && (
            <button
              type="button"
              onClick={() => {
                onSave(null);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>目標を解除</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
