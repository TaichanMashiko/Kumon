import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Lock,
  Search,
  X,
} from 'lucide-react';
import { ALL_MICRO_STEPS, resolveStepId } from '../lib/contentLoader';
import {
  searchPrimeSteps,
  type PrimeSubjectFilter,
} from '../lib/primeSearch';
import { getTestScopeStepIdSet } from '../lib/testScopeUtils';
import type { StudentProgress } from '../types/curriculum';

interface PrimeSearchModalProps {
  role: 'student' | 'teacher';
  studentProgress?: StudentProgress | null;
  onSelectStep?: (stepId: string) => void;
  onClose: () => void;
}

export function PrimeSearchModal({
  role,
  studentProgress,
  onSelectStep,
  onClose,
}: PrimeSearchModalProps) {
  const [subject, setSubject] = useState<PrimeSubjectFilter>('all');
  const [query, setQuery] = useState('');

  const results = useMemo(
    () => searchPrimeSteps(query, subject),
    [query, subject]
  );

  const completedSet = useMemo(
    () =>
      new Set(
        (studentProgress?.completedStepIds ?? []).map((id) => resolveStepId(id))
      ),
    [studentProgress?.completedStepIds]
  );

  const testScopeIdSet = useMemo(
    () => getTestScopeStepIdSet(studentProgress?.testScope),
    [studentProgress?.testScope]
  );

  const highestReachedIndex = useMemo(() => {
    if (!studentProgress) return -1;
    let maxIdx = ALL_MICRO_STEPS.findIndex(
      (s) => s.id === resolveStepId(studentProgress.currentStepId)
    );
    for (const cid of studentProgress.completedStepIds) {
      const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === resolveStepId(cid));
      if (idx > maxIdx) maxIdx = idx;
    }
    return maxIdx;
  }, [studentProgress]);

  const canStudentOpenStep = (stepId: string, stepNumber: number): boolean => {
    if (role !== 'student' || !studentProgress) return Boolean(onSelectStep);
    if (studentProgress.freeSelectEnabled) return true;
    if (testScopeIdSet.has(stepId)) return true;
    if (stepNumber - 1 <= highestReachedIndex) return true;
    return false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="PRIME 問題番号からステップ検索"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-teal-200 bg-gradient-to-r from-teal-800 to-emerald-700 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 shrink-0" />
            <div>
              <h2 className="text-sm font-black tracking-tight">
                PRIME 問題番号からステップ検索
              </h2>
              <p className="text-[11px] text-teal-100">
                PRIME冊子の問題番号（例：12、45(2)、数A 20）を入れると、類似問題が解けるステップが見つかります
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

        {/* Search Controls */}
        <div className="space-y-2.5 border-b border-slate-200 bg-slate-50/90 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
              {(['all', '数学Ⅰ', '数学A'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubject(sub)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    subject === sub
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sub === 'all' ? 'すべて' : sub}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="問題番号を入力（例：45、123(2)、因数分解）"
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-8 pl-9 text-sm font-bold text-slate-900 placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                  aria-label="クリア"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              検索結果：<strong className="font-mono text-slate-800">{results.length}</strong>{' '}
              ステップ（PRIME 数学Ⅰ・数学A 全問題対応）
            </span>
            <span>「数Ⅰ 45」「数A 12」のように科目付き検索もOK</span>
          </div>
        </div>

        {/* Result List */}
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {results.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
              <p className="text-sm font-bold text-slate-700">
                一致するPRIMEステップが見つかりませんでした
              </p>
              <p className="mt-1 text-xs text-slate-500">
                科目タブ（「すべて」「数学Ⅰ」「数学A」）や問題番号を確認してみてください（B問題は対象外です）。
              </p>
            </div>
          ) : (
            results.map(({ entry, matchKind, matchedCodes }) => {
              const isCleared = completedSet.has(entry.stepId);
              const isTest = testScopeIdSet.has(entry.stepId);
              const canOpen = canStudentOpenStep(entry.stepId, entry.stepNumber);

              return (
                <div
                  key={entry.stepId}
                  className={`flex flex-col gap-2 rounded-xl border p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
                    isCleared
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : isTest
                      ? 'border-indigo-200 bg-indigo-50/40'
                      : 'border-slate-200 bg-white hover:border-teal-300'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-teal-700 px-2 py-0.5 font-mono text-[11px] font-black text-white">
                        STEP {entry.stepNumber}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-black ${
                          entry.subject === '数学Ⅰ'
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-purple-100 text-purple-900'
                        }`}
                      >
                        PRIME {entry.subject} {entry.rangeLabel}
                      </span>
                      {isTest && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                          <FlaskConical className="h-2.5 w-2.5" />
                          TEST
                        </span>
                      )}
                      {isCleared && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          クリア済
                        </span>
                      )}
                      {matchKind === 'exact_code' || matchKind === 'exact_number' ? (
                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                          該当番号あり
                        </span>
                      ) : matchKind === 'range_hit' ? (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          同範囲の類題
                        </span>
                      ) : null}
                    </div>

                    <div className="text-xs font-bold text-slate-900">
                      {entry.sectionTitle}
                      <span className="ml-1.5 font-normal text-slate-500">
                        （{entry.category}・全{entry.questionCount}問）
                      </span>
                    </div>

                    {matchedCodes.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] font-bold text-slate-500">収録番号:</span>
                        {matchedCodes.slice(0, 8).map((c) => (
                          <span
                            key={c}
                            className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-900"
                          >
                            PRIME {c}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="truncate text-[10px] text-slate-500">
                        収録問題：{entry.codes.slice(0, 10).map((c) => `No.${c}`).join(', ')}
                        {entry.codes.length > 10 ? ' …' : ''}
                      </div>
                    )}
                  </div>

                  {role === 'student' && onSelectStep ? (
                    canOpen ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStep(entry.stepId);
                          onClose();
                        }}
                        className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-black text-white shadow-2xs transition hover:bg-teal-800"
                      >
                        <span>このステップを開く</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-500">
                        <Lock className="h-3 w-3" />
                        <span>自由選択OFF（STEP {entry.stepNumber}）</span>
                      </span>
                    )
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
