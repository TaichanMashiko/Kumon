import { useState } from 'react';
import {
  ArrowRight,
  CornerUpLeft,
  Loader2,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { buildAuthJsonHeaders } from '../lib/apiClient';

export interface RemediationCandidate {
  id: string;
  stage: string;
  category: string;
  title: string;
  index: number;
}

interface RemediationDiagnosisModalProps {
  currentStepNumber: number;
  currentStepTitle: string;
  currentStepStage: string;
  lastAccuracy: number;
  passThreshold: number;
  failCount: number;
  candidates: RemediationCandidate[];
  onAcceptRemediation: (stepId: string, reasonText: string) => void;
  onStayOnCurrent: (reasonText?: string) => void;
}

const SYMPTOM_OPTIONS = [
  '途中の計算（分数・符号・展開など）でミスをしてしまう',
  '公式や解き方の手順があいまいになっている',
  '問題の最初の一歩（式の立て方・置き換え）がわからない',
  '時間がかかりすぎて最後まで集中が続かない',
];

export function RemediationDiagnosisModal({
  currentStepNumber,
  currentStepTitle,
  currentStepStage,
  lastAccuracy,
  passThreshold,
  failCount,
  candidates,
  onAcceptRemediation,
  onStayOnCurrent,
}: RemediationDiagnosisModalProps) {
  const [view, setView] = useState<'choice' | 'diagnose'>('choice');
  const [selectedSymptom, setSelectedSymptom] = useState<string>(SYMPTOM_OPTIONS[0]);
  const [freeText, setFreeText] = useState('');
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<{
    recommendedStep: RemediationCandidate;
    explanation: string;
  } | null>(null);

  const combinedReason = [selectedSymptom, freeText.trim()].filter(Boolean).join(' ／ ');

  const handleDiagnose = async () => {
    if (candidates.length === 0) return;
    setDiagnosing(true);
    try {
      const headers = await buildAuthJsonHeaders();
      const res = await fetch('/api/diagnose-remediation', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          currentStep: {
            stage: currentStepStage,
            title: currentStepTitle,
          },
          studentReason: combinedReason,
          candidates,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const matched =
        candidates.find((c) => c.id === data.recommendedStepId) ?? candidates[0];
      setDiagnosis({
        recommendedStep: matched,
        explanation:
          data.explanation ||
          `まずは土台となる「${matched.title}」を90%以上でクリアしてから戻ると、このステップもスムーズに解けるようになります。`,
      });
    } catch {
      const fallback = candidates[0];
      setDiagnosis({
        recommendedStep: fallback,
        explanation: `まずは土台となる「${fallback.title}」を復習してから、もう一度このステップに挑戦しましょう。`,
      });
    } finally {
      setDiagnosing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="不合格時の次のステップ選択"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        {/* Top Score Status Pill */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[11px] font-black text-amber-900">
            正答率 {lastAccuracy}%（合格基準 {passThreshold}%）
          </span>
          {failCount >= 2 && (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-800">
              {failCount}回連続
            </span>
          )}
        </div>

        {view === 'choice' ? (
          <>
            <h2 className="mt-2.5 text-lg font-black text-slate-900">
              次はどうしますか？
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              STEP {currentStepNumber}「{currentStepTitle}」 — このまま新しい類題で再挑戦するか、関連する前のステップへ戻って基礎から復習するか選べます。
            </p>

            {/* Choice 1: Retry current step with fresh variant */}
            <button
              type="button"
              onClick={() => onStayOnCurrent()}
              className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-teal-600 bg-teal-700 px-4 py-3.5 text-left text-white shadow-sm transition hover:bg-teal-800"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <RotateCw className="h-4 w-4 text-white" />
                </div>
                <div>
                  <div className="text-sm font-black">
                    このステップの新しい類題で再挑戦する
                  </div>
                  <div className="mt-0.5 text-[11px] text-teal-100">
                    別の類題に切り替わっているので、そのままもう一度リベンジ！
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-teal-100" />
            </button>

            {/* Choice 2: Return to related prerequisite step */}
            {candidates.length > 0 && (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <CornerUpLeft className="h-4 w-4 text-amber-600" />
                    <span>前の関連ステップに戻って復習する</span>
                  </div>
                  {failCount >= 2 && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                      おすすめ
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  ※ 選んだ基礎ステップを90%以上でクリアすると、自動で STEP {currentStepNumber} へ戻ります。
                </p>

                <div className="mt-3 space-y-2">
                  {candidates.slice(0, 4).map((cand, idx) => (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() =>
                        onAcceptRemediation(
                          cand.id,
                          `不合格時選択（STEP ${cand.index + 1}「${cand.title}」へ戻る）`
                        )
                      }
                      className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-teal-600 hover:bg-teal-50/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-teal-100 px-1.5 py-0.5 font-mono text-[10px] font-black text-teal-900">
                            STEP {cand.index + 1}
                          </span>
                          {idx === 0 && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 ring-1 ring-amber-200">
                              関連基礎
                            </span>
                          )}
                          <span className="text-[10.5px] font-semibold text-slate-400">
                            {cand.stage}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-xs font-bold text-slate-900 group-hover:text-teal-900">
                          {cand.title}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition group-hover:bg-teal-700 group-hover:text-white">
                        <span>戻る</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </button>
                  ))}
                </div>

                {candidates.length > 1 && (
                  <div className="mt-3 border-t border-slate-200/80 pt-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => setView('diagnose')}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>どれに戻ればいいか迷う（つまずき診断でおすすめを調べる）</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700">
                <Sparkles className="h-4 w-4" />
                <span>つまずき診断</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDiagnosis(null);
                  setView('choice');
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-900"
              >
                ← 2択へ戻る
              </button>
            </div>

            <h2 className="mt-1.5 text-lg font-bold text-slate-900">
              どこがいちばん難しく感じましたか？
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              つまずいた理由を教えてもらえると、最適な戻りステップを提案します。
            </p>

            {!diagnosis ? (
              <div className="mt-4 space-y-4">
                <div className="space-y-2">
                  {SYMPTOM_OPTIONS.map((opt) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                        selectedSymptom === opt
                          ? 'border-teal-600 bg-teal-50/70 text-teal-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="symptom"
                        checked={selectedSymptom === opt}
                        onChange={() => setSelectedSymptom(opt)}
                        className="accent-teal-700"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    具体的にわからないところがあれば書いてください（任意）
                  </label>
                  <input
                    type="text"
                    value={freeText}
                    onChange={(e) => setFreeText(e.target.value)}
                    placeholder="例：分数の通分で迷う、移項の符号を間違える など"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onStayOnCurrent(freeText.trim() || undefined)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    このまま同じステップで再挑戦
                  </button>
                  <button
                    type="button"
                    disabled={diagnosing}
                    onClick={handleDiagnose}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
                  >
                    {diagnosing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>おすすめの戻りステップを診断する</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                  <div className="text-[11px] font-bold text-teal-800">
                    おすすめの戻り学習ステップ
                  </div>
                  <div className="mt-1 text-base font-bold text-slate-900">
                    ステップ {diagnosis.recommendedStep.index + 1}：{diagnosis.recommendedStep.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {diagnosis.recommendedStep.stage} ／ {diagnosis.recommendedStep.category}
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                    {diagnosis.explanation}
                  </p>
                  <p className="mt-2 text-[11px] text-teal-900/80">
                    ※ この基礎ステップを90%以上でクリアすると、自動的に元のステップへ戻ります。
                  </p>
                </div>

                {candidates.length > 1 && (
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                      別の戻り先を選ぶ場合：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {candidates
                        .filter((c) => c.id !== diagnosis.recommendedStep.id)
                        .map((alt) => (
                          <button
                            key={alt.id}
                            type="button"
                            onClick={() =>
                              setDiagnosis({
                                recommendedStep: alt,
                                explanation: `「${alt.title}」から復習して、土台をしっかり固めてから元のステップへ戻りましょう。`,
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-teal-400"
                          >
                            STEP {alt.index + 1} {alt.title}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onStayOnCurrent(combinedReason)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    元のステップで再挑戦する
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAcceptRemediation(diagnosis.recommendedStep.id, combinedReason)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
                  >
                    <CornerUpLeft className="h-3.5 w-3.5" />
                    <span>この基礎ステップに戻って復習する</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
