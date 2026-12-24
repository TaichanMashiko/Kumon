import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { StageGroup } from '../lib/contentLoader';
import {
  expandStepRangesToStepIds,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import type { ProgressMap } from '../lib/store';
import type { StepRange, UserAccount } from '../types/curriculum';
import {
  getFullStageRange,
  MAX_STEP_RANGES,
  WizardRangePicker,
  WizardSubjectPicker,
} from './StepRangeWizardSteps';
import type { TestScopeClassGroup } from './TestScopeModal';

interface SelfStudyBlockRangesModalProps {
  students: UserAccount[];
  classGroups: TestScopeClassGroup[];
  progressStore: ProgressMap;
  initialStudentIds?: string[];
  onApplyBlockedRanges: (studentIds: string[], ranges: StepRange[] | null) => void;
  onClose: () => void;
}

type BlockWizardStep = 'target' | 'subject' | 'range' | 'more';

export function SelfStudyBlockRangesModal({
  students,
  classGroups,
  progressStore,
  initialStudentIds,
  onApplyBlockedRanges,
  onClose,
}: SelfStudyBlockRangesModalProps) {
  const defaultTargetIds = useMemo(() => {
    if (initialStudentIds && initialStudentIds.length > 0) {
      return initialStudentIds;
    }
    return students.map((s) => s.id);
  }, [initialStudentIds, students]);

  const existingRanges = useMemo(() => {
    for (const sid of defaultTargetIds) {
      const r = progressStore[sid]?.selfStudyBlockedRanges;
      if (r && r.length > 0) return r;
    }
    return [];
  }, [defaultTargetIds, progressStore]);

  const [step, setStep] = useState<BlockWizardStep>('target');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(defaultTargetIds);
  const [ranges, setRanges] = useState<StepRange[]>(existingRanges);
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

  const selectedWithExistingCount = useMemo(
    () =>
      selectedStudentIds.filter((sid) =>
        Boolean(progressStore[sid]?.selfStudyBlockedRanges?.length)
      ).length,
    [selectedStudentIds, progressStore]
  );

  const toggleClassGroup = (memberIds: string[]) => {
    const allChecked =
      memberIds.length > 0 && memberIds.every((id) => selectedSet.has(id));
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

  const handleSave = () => {
    if (selectedStudentIds.length === 0 || ranges.length === 0) return;
    onApplyBlockedRanges(selectedStudentIds, ranges);
    onClose();
  };

  const handleClear = () => {
    if (selectedStudentIds.length === 0) return;
    onApplyBlockedRanges(selectedStudentIds, null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="自習モード禁止区間の設定"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-rose-100 bg-rose-50/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-2xs">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900">
                自習モード禁止区間の設定
              </h2>
              <p className="text-[11px] font-medium text-rose-900/80">
                指定したSTEP区間のみ自己採点提出を禁止し、先生確認必須にします（区間外は自習モードのまま）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-100 hover:text-slate-800"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'target' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-black text-slate-900">
                    <Users className="h-4 w-4 text-rose-600" />
                    対象クラス・生徒（選択中：{selectedStudentIds.length}名）
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds(students.map((s) => s.id))}
                      className="font-bold text-rose-700 hover:underline"
                    >
                      全員
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="font-bold text-slate-500 hover:underline"
                    >
                      解除
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {classGroups.map((cg) => {
                    const ids = cg.members.map((m) => m.id);
                    const checkedCnt = ids.filter((id) => selectedSet.has(id)).length;
                    const allChecked = ids.length > 0 && checkedCnt === ids.length;
                    return (
                      <button
                        key={cg.label}
                        type="button"
                        onClick={() => toggleClassGroup(ids)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          allChecked
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : checkedCnt > 0
                              ? 'border-rose-300 bg-rose-50 text-rose-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {allChecked && <Check className="h-3.5 w-3.5" />}
                        <span>{cg.label}</span>
                        <span className="font-mono text-[10px] opacity-85">
                          ({checkedCnt}/{ids.length})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {ranges.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/50 p-3.5">
                  <div className="text-xs font-black text-rose-950">
                    現在の自習禁止区間（{ranges.length}区間・合計 {totalUniqueSteps} STEP）
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ranges.map((r, idx) => {
                      const s = summarizeStepRange(r);
                      return (
                        <span
                          key={`${r.startStepId}-${r.endStepId}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-800"
                        >
                          <span>
                            {s.label}（S{s.startStepNumber}〜{s.endStepNumber}）
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRanges((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 'subject' && (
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
          )}

          {step === 'range' && (
            <WizardRangePicker
              stage={selectedSubject}
              accent="indigo"
              onConfirmRange={handleAddConfirmedRange}
            />
          )}

          {step === 'more' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
                <div className="text-xs font-black text-rose-950">
                  自習モード禁止にする区間（合計 {totalUniqueSteps} STEP ／ 対象 {selectedStudentIds.length}名）
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {ranges.map((r, idx) => {
                    const s = summarizeStepRange(r);
                    return (
                      <div
                        key={`${r.startStepId}-${r.endStepId}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-rose-200/80 bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900">{s.label}</span>
                          <span className="ml-2 font-mono text-[11px] font-bold text-rose-700">
                            STEP {s.startStepNumber}〜{s.endStepNumber}（{s.stepCount}個）
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setRanges((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {ranges.length < MAX_STEP_RANGES && (
                <button
                  type="button"
                  onClick={() => setStep('subject')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50/40 py-3 text-xs font-black text-rose-800 transition hover:bg-rose-100/60"
                >
                  <Plus className="h-4 w-4" />
                  <span>別の教科・単元の禁止区間をさらに追加する</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/90 px-5 py-3.5">
          <div className="flex items-center gap-2">
            {step !== 'target' && (
              <button
                type="button"
                onClick={() =>
                  setStep(step === 'range' ? 'subject' : step === 'subject' ? 'target' : 'subject')
                }
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>戻る</span>
              </button>
            )}
            {selectedWithExistingCount > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
              >
                自習禁止を解除（{selectedWithExistingCount}名）
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step === 'target' && (
              <>
                {ranges.length > 0 && (
                  <button
                    type="button"
                    disabled={selectedStudentIds.length === 0}
                    onClick={handleSave}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    このまま保存（{totalUniqueSteps} STEP）
                  </button>
                )}
                <button
                  type="button"
                  disabled={selectedStudentIds.length === 0}
                  onClick={() => setStep('subject')}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <span>禁止する区間を選ぶ</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {step === 'subject' && ranges.length > 0 && (
              <button
                type="button"
                onClick={() => setStep('more')}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white hover:bg-rose-700"
              >
                <span>確認へ進む（{totalUniqueSteps} STEP）</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            {step === 'more' && (
              <button
                type="button"
                disabled={selectedStudentIds.length === 0 || ranges.length === 0}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {selectedStudentIds.length}名に自習禁止区間を適用（{totalUniqueSteps} STEP）
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
