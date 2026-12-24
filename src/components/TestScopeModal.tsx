import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  FlaskConical,
  Lock,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { type StageGroup } from '../lib/contentLoader';
import {
  addDaysToDateStr,
  formatGoalDateJa,
  getTodayDateStr,
} from '../lib/goalCalculator';
import {
  expandStepRangesToStepIds,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import type { ProgressMap } from '../lib/store';
import type { StepRange, TestScope, UserAccount } from '../types/curriculum';
import {
  getFullStageRange,
  getShortStageLabel,
  MAX_STEP_RANGES,
  WizardRangePicker,
  WizardSubjectPicker,
} from './StepRangeWizardSteps';

export interface TestScopeClassGroup {
  label: string;
  members: UserAccount[];
}

interface TestScopeModalProps {
  teacherName: string;
  students: UserAccount[];
  classGroups: TestScopeClassGroup[];
  progressStore: ProgressMap;
  initialStudentIds?: string[];
  onApplyTestScope: (studentIds: string[], scope: TestScope | null) => void;
  onClose: () => void;
}

type TestWizardStep = 'target' | 'subject' | 'range' | 'more';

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

  const existingScope = useMemo(() => {
    for (const sid of defaultTargetIds) {
      const sc = progressStore[sid]?.testScope;
      if (sc && sc.ranges.length > 0) return sc;
    }
    return null;
  }, [defaultTargetIds, progressStore]);

  // 一問一答ウィザード：target(Q1: クラス＆テスト日) → subject(Q2: 教科) → range(Q3: STEP範囲) → more(Q4: 次の範囲？)
  const [step, setStep] = useState<TestWizardStep>('target');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(defaultTargetIds);
  const [title, setTitle] = useState<string>(existingScope?.title || '定期テスト範囲');
  const [examDate, setExamDate] = useState<string>(
    existingScope?.examDate || addDaysToDateStr(14)
  );
  const [useExamDate, setUseExamDate] = useState<boolean>(
    existingScope ? Boolean(existingScope.examDate) : true
  );
  const [disallowSelfStudy, setDisallowSelfStudy] = useState<boolean>(
    Boolean(existingScope?.disallowSelfStudy)
  );
  const [ranges, setRanges] = useState<StepRange[]>(
    () => existingScope?.ranges ?? []
  );
  const [selectedSubject, setSelectedSubject] = useState<StageGroup>('高校 数学Ⅰ');

  const selectedSet = useMemo(() => new Set(selectedStudentIds), [selectedStudentIds]);

  const addedStageSet = useMemo(() => {
    const s = new Set<StageGroup>();
    for (const r of ranges) {
      s.add(summarizeStepRange(r).startStage as StageGroup);
    }
    return s;
  }, [ranges]);

  const totalUniqueSteps = useMemo(
    () => expandStepRangesToStepIds(ranges).length,
    [ranges]
  );

  const selectedWithExistingScopeCount = useMemo(
    () =>
      selectedStudentIds.filter((sid) => Boolean(progressStore[sid]?.testScope?.ranges?.length))
        .length,
    [selectedStudentIds, progressStore]
  );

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
    if (selectedStudentIds.length === 0 || ranges.length === 0) return;
    const scope: TestScope = {
      title: title.trim().slice(0, 80) || 'テスト範囲',
      ...(useExamDate && examDate ? { examDate } : {}),
      ranges,
      ...(disallowSelfStudy ? { disallowSelfStudy: true } : {}),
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
  const stepNumber =
    step === 'target' ? 1 : step === 'subject' ? 2 : step === 'range' ? 3 : 4;

  const questionHeadline =
    step === 'target'
      ? 'どのクラス・いつまでのテスト範囲を設定しますか？'
      : step === 'subject'
      ? 'どの教科をテスト範囲にしますか？'
      : step === 'range'
      ? `「${getShortStageLabel(selectedSubject)}」の STEP いくつからいくつまでを範囲にしますか？`
      : '次の範囲もテスト範囲に追加しますか？';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="テスト範囲の設定"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress Header */}
        <div className="border-b border-indigo-900/15 bg-gradient-to-r from-indigo-700 to-teal-700 px-6 py-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-[11px] font-black">
                <FlaskConical className="h-3.5 w-3.5" />
                Q{stepNumber} / 4
              </span>
              <span className="text-xs font-bold text-indigo-100">
                テスト範囲の設定（生徒の通常進度は強制変更されません）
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
              { num: 1, label: '対象・テスト日' },
              { num: 2, label: '教科選択' },
              { num: 3, label: 'STEP範囲' },
              { num: 4, label: '追加・適用' },
            ].map((item) => (
              <div key={item.num} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-all ${
                    item.num <= stepNumber ? 'bg-amber-300' : 'bg-white/25'
                  }`}
                />
                <div
                  className={`text-[10px] font-bold ${
                    item.num === stepNumber ? 'text-white' : 'text-indigo-100/75'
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
          {/* Q1: 対象クラス・テスト名・テスト日 */}
          {/* =============================================================== */}
          {step === 'target' && (
            <div className="space-y-5">
              {/* クラス選択 */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                    <Users className="h-4 w-4 text-indigo-600" />
                    <span>
                      適用するクラス・生徒（選択中：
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
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
                    >
                      全生徒を選択
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      すべて解除
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {classGroups.map((group) => {
                    const memberIds = group.members.map((m) => m.id);
                    const checkedCount = memberIds.filter((id) => selectedSet.has(id)).length;
                    const allChecked =
                      memberIds.length > 0 && checkedCount === memberIds.length;
                    const someChecked = checkedCount > 0 && !allChecked;
                    const activeScopeCount = memberIds.filter((id) =>
                      Boolean(progressStore[id]?.testScope?.ranges?.length)
                    ).length;

                    return (
                      <button
                        key={group.label}
                        type="button"
                        onClick={() => toggleClassGroup(memberIds)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                          allChecked
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                            : someChecked
                            ? 'border-indigo-400 bg-indigo-50 text-indigo-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                            allChecked
                              ? 'border-white bg-white text-indigo-700'
                              : someChecked
                              ? 'border-indigo-500 bg-indigo-500 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {allChecked ? (
                            <Check className="h-3 w-3" />
                          ) : someChecked ? (
                            '−'
                          ) : null}
                        </span>
                        <span>{group.label}</span>
                        <span className="font-mono text-[10px] opacity-85">
                          ({checkedCount}/{group.members.length})
                        </span>
                        {activeScopeCount > 0 && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-black ${
                              allChecked
                                ? 'bg-amber-300 text-slate-950'
                                : 'bg-indigo-100 text-indigo-800'
                            }`}
                          >
                            TEST中
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* テスト名 */}
              <div className="space-y-1.5">
                <label className="block text-xs font-black text-slate-800">
                  テスト名（生徒の画面に表示されます）
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例：2学期期末テスト（数Ⅰ・数A）"
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* テスト日（いつまで？） */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <Calendar className="h-4 w-4 text-indigo-600" />
                    <span>テスト日（いつまで？）</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-600">
                    <input
                      type="checkbox"
                      checked={useExamDate}
                      onChange={(e) => setUseExamDate(e.target.checked)}
                      className="h-3.5 w-3.5 accent-indigo-600"
                    />
                    <span>日付を設定する</span>
                  </label>
                </div>

                {useExamDate && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="date"
                      min={todayStr}
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2 font-mono text-sm font-black text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                    {[
                      { label: '1週間後', value: addDaysToDateStr(7) },
                      { label: '2週間後', value: addDaysToDateStr(14) },
                      { label: '3週間後', value: addDaysToDateStr(21) },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setExamDate(p.value)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          examDate === p.value
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {p.label}（{formatGoalDateJa(p.value)}）
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* このテスト範囲のみ自習モード禁止トグル */}
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3.5 text-xs transition ${
                  disallowSelfStudy
                    ? 'border-rose-300 bg-rose-50/80 text-rose-950'
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100/70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={disallowSelfStudy}
                  onChange={(e) => setDisallowSelfStudy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-rose-600"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-black">
                    <Lock className="h-3.5 w-3.5 text-rose-600" />
                    <span>このテスト範囲区間のみ自習モードを禁止する（先生確認必須）</span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium opacity-80">
                    ONにすると、この範囲のステップでは生徒による自己採点提出ができなくなります（範囲外のステップは通常通り自習モードで使えます）。
                  </p>
                </div>
              </label>

              {/* 既存範囲がある場合の確認画面ショートカット */}
              {ranges.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs">
                  <span className="font-bold text-indigo-950">
                    現在 {ranges.length}つのテスト範囲（計 {totalUniqueSteps} STEP）が入力済みです
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep('more')}
                    className="font-black text-indigo-800 underline hover:text-indigo-950"
                  >
                    範囲の確認・適用画面へ →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* Q2: どの教科をテスト範囲にしますか？ */}
          {/* =============================================================== */}
          {step === 'subject' && (
            <div className="space-y-4">
              {ranges.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-indigo-950">
                      選択済み（{ranges.length}範囲）：
                    </span>
                    {ranges.map((r, i) => {
                      const s = summarizeStepRange(r);
                      return (
                        <span
                          key={i}
                          className="rounded-md bg-white px-2 py-0.5 font-bold text-slate-800 ring-1 ring-indigo-200"
                        >
                          {s.label}（S{s.startStepNumber}〜{s.endStepNumber}）
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('more')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-indigo-700"
                  >
                    <span>確認・適用へ進む</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <WizardSubjectPicker
                accent="indigo"
                addedStages={addedStageSet}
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
          {/* Q3: STEPいくつからいくつまで？ */}
          {/* =============================================================== */}
          {step === 'range' && (
            <WizardRangePicker
              stage={selectedSubject}
              accent="indigo"
              onConfirmRange={handleAddConfirmedRange}
            />
          )}

          {/* =============================================================== */}
          {/* Q4: 次の範囲も追加しますか？（確認＆適用） */}
          {/* =============================================================== */}
          {step === 'more' && (
            <div className="space-y-4">
              {/* サマリーヘッダー */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-black text-indigo-950">
                    {title || 'テスト範囲'}
                    {useExamDate && examDate ? `（${formatGoalDateJa(examDate)} まで）` : ''}
                  </div>
                  <div className="font-semibold text-indigo-800">
                    対象：<strong>{selectedStudentIds.length}名</strong> ／ 合計{' '}
                    <strong className="font-mono">{totalUniqueSteps} STEP</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('target')}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  対象クラス・日付を変更
                </button>
              </div>

              {/* 追加済みテスト範囲一覧 */}
              {ranges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs font-semibold text-slate-500">
                  テスト範囲がまだ選ばれていません。下の「範囲を追加する」を押してください。
                </div>
              ) : (
                <div className="space-y-2">
                  {ranges.map((r, idx) => {
                    const s = summarizeStepRange(r);
                    return (
                      <div
                        key={`${r.startStepId}-${r.endStepId}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                              TEST範囲 {idx + 1}
                            </span>
                            <span className="text-sm font-black text-slate-900">
                              {s.label}
                            </span>
                            <span className="font-mono text-xs font-bold text-indigo-800">
                              STEP {s.startStepNumber} 〜 STEP {s.endStepNumber}（{s.stepCount} STEP）
                            </span>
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

              {/* 大きな2択アクション */}
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={ranges.length >= MAX_STEP_RANGES}
                  onClick={() => setStep('subject')}
                  className="flex items-center justify-center gap-2 rounded-2xl border-2 border-indigo-600 bg-white px-4 py-3.5 text-sm font-black text-indigo-800 transition hover:bg-indigo-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  <span>はい、次の範囲を追加する</span>
                </button>

                <button
                  type="button"
                  disabled={selectedStudentIds.length === 0 || totalUniqueSteps === 0}
                  onClick={handleSave}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    いいえ、{selectedStudentIds.length}名に適用する
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-3.5">
          <div className="flex items-center gap-2">
            {step === 'target' ? (
              selectedWithExistingScopeCount > 0 ? (
                <button
                  type="button"
                  onClick={handleClearScope}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>選択中 {selectedStudentIds.length}名のテスト範囲を解除</span>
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
                  if (step === 'subject') setStep(ranges.length > 0 ? 'more' : 'target');
                  else if (step === 'range') setStep('subject');
                  else if (step === 'more') setStep('target');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>前の質問に戻る</span>
              </button>
            )}
          </div>

          {step === 'target' && (
            <button
              type="button"
              disabled={selectedStudentIds.length === 0}
              onClick={() => setStep('subject')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-40"
            >
              <span>次へ（教科を選ぶ）</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 'more' && selectedWithExistingScopeCount > 0 && (
            <button
              type="button"
              onClick={handleClearScope}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>テスト範囲を解除</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
