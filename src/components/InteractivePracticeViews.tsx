import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  X,
  XCircle,
} from 'lucide-react';
import type { VariantProblemItem } from '../types/curriculum';
import { MarkdownMath } from './MarkdownMath';

export type ProblemMark = 'correct' | 'wrong';

export interface ParsedProblemTag {
  tag: string | null;
  kind: 'prime' | 'succeed' | 'ai' | null;
  body: string;
}

interface FlashcardPracticeViewProps {
  problems: VariantProblemItem[];
  stepKey: string;
  marks: Record<number, ProblemMark>;
  passThreshold: number;
  selfStudyEnabled: boolean;
  splitProblemTag: (prompt: string) => ParsedProblemTag;
  onMarkProblem: (index: number, mark: ProblemMark) => void;
  onClearMarks: () => void;
  onRequestSubmitGrade: () => void;
}

/**
 * 1問ずつ表示して解き、カードをめくって丸付け（〇/×）するフラッシュカードモード
 */
export function FlashcardPracticeView({
  problems,
  stepKey,
  marks,
  passThreshold,
  selfStudyEnabled,
  splitProblemTag,
  onMarkProblem,
  onClearMarks,
  onRequestSubmitGrade,
}: FlashcardPracticeViewProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const total = problems.length;
  const safeIdx = Math.min(Math.max(0, currentIdx), Math.max(0, total - 1));

  // ステップ・類題が切り替わったら1問目へリセット
  useEffect(() => {
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowSummary(false);
  }, [stepKey]);

  const markedEntries = Object.entries(marks);
  const markedCount = markedEntries.length;
  const correctTotal = markedEntries.filter(([, m]) => m === 'correct').length;
  const wrongIndices = markedEntries
    .filter(([, m]) => m === 'wrong')
    .map(([i]) => Number(i))
    .sort((a, b) => a - b);
  const allMarked = total > 0 && markedCount >= total;
  const accuracy = total > 0 ? Math.round((correctTotal / total) * 100) : 0;
  const willPass = accuracy >= passThreshold;

  const goToIndex = (nextIdx: number) => {
    const clamped = Math.min(Math.max(0, nextIdx), Math.max(0, total - 1));
    setShowSummary(false);
    setCurrentIdx(clamped);
    setIsFlipped(false);
  };

  const handleMarkAndAdvance = (mark: ProblemMark) => {
    onMarkProblem(safeIdx, mark);

    // 次に未採点の問題を優先して進める（すべて採点済みになったら結果まとめへ）
    const nextMarksCount = marks[safeIdx] ? markedCount : markedCount + 1;
    if (nextMarksCount >= total) {
      setIsFlipped(false);
      setShowSummary(true);
      return;
    }

    // safeIdxより後ろの未採点を探す → なければ先頭から探す
    let nextUnmarked = -1;
    for (let i = safeIdx + 1; i < total; i += 1) {
      if (!marks[i]) {
        nextUnmarked = i;
        break;
      }
    }
    if (nextUnmarked === -1) {
      for (let i = 0; i < safeIdx; i += 1) {
        if (!marks[i]) {
          nextUnmarked = i;
          break;
        }
      }
    }
    if (nextUnmarked !== -1) {
      setCurrentIdx(nextUnmarked);
      setIsFlipped(false);
    } else if (safeIdx + 1 < total) {
      setCurrentIdx(safeIdx + 1);
      setIsFlipped(false);
    }
  };

  // キーボードショートカット（入力欄にフォーカス中は無効）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (showSummary) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (safeIdx > 0) goToIndex(safeIdx - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (safeIdx + 1 < total) goToIndex(safeIdx + 1);
      } else if (isFlipped && (e.key === 'o' || e.key === 'O' || e.key === '1')) {
        e.preventDefault();
        handleMarkAndAdvance('correct');
      } else if (isFlipped && (e.key === 'x' || e.key === 'X' || e.key === '2')) {
        e.preventDefault();
        handleMarkAndAdvance('wrong');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (total === 0) return null;

  const prob = problems[safeIdx];
  const parsed = splitProblemTag(prob.prompt);
  const currentMark = marks[safeIdx];

  return (
    <div className="space-y-4">
      {/* Progress & Question Navigator */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono font-black text-teal-800">
              {showSummary ? '全問丸付け完了' : `第 ${safeIdx + 1} / ${total} 問`}
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
              丸付け {markedCount}/{total}
            </span>
            {markedCount > 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                〇 {correctTotal} ・ × {wrongIndices.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {allMarked && !showSummary && (
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-800"
              >
                結果まとめへ
              </button>
            )}
            {markedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearMarks();
                  setShowSummary(false);
                  setIsFlipped(false);
                }}
                className="text-[11px] font-semibold text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
              >
                丸付けリセット
              </button>
            )}
          </div>
        </div>

        {/* Clickable Question Number Pills */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {problems.map((_, idx) => {
            const m = marks[idx];
            const isActive = !showSummary && idx === safeIdx;
            return (
              <button
                key={`fc-dot-${idx}`}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-bold transition ${
                  m === 'correct'
                    ? 'bg-emerald-600 text-white'
                    : m === 'wrong'
                      ? 'bg-rose-500 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-teal-500'
                } ${isActive ? 'ring-2 ring-teal-700 ring-offset-1' : ''}`}
                title={`第${idx + 1}問${m === 'correct' ? '（〇正解）' : m === 'wrong' ? '（×不正解）' : '（未採点）'}`}
              >
                {m === 'correct' ? `${idx + 1}〇` : m === 'wrong' ? `${idx + 1}×` : idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Flashcard OR Completion Summary */}
      {showSummary ? (
        <div className="rounded-2xl border-2 border-teal-300 bg-gradient-to-br from-teal-50/60 via-white to-emerald-50/50 p-6 text-center shadow-xs">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-1 text-xs font-black text-white">
            <CheckCircle2 className="h-4 w-4" />
            <span>全 {total} 問の丸付けが完了しました</span>
          </div>

          <div className="mt-4 flex items-baseline justify-center gap-2">
            <span className="font-mono text-4xl font-black text-slate-900">
              {correctTotal} / {total}
            </span>
            <span className="text-sm font-bold text-slate-500">問正解</span>
            <span
              className={`ml-1 rounded-xl px-2.5 py-1 font-mono text-lg font-black ${
                willPass ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {accuracy}%
            </span>
          </div>

          <p
            className={`mt-2 text-xs font-bold ${
              willPass ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {willPass
              ? `合格基準（${passThreshold}%以上）クリアです！採点結果を送信して次のステップへ進みましょう。`
              : `合格基準（${passThreshold}%）まであと少し。送信すると同じステップの新しい類題に切り替わります。`}
          </p>

          {wrongIndices.length > 0 && (
            <div className="mx-auto mt-4 max-w-md rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-left">
              <div className="text-[11px] font-bold text-rose-800">
                間違えた問題を見直す（クリックでその問題カードへ）：
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {wrongIndices.map((idx) => (
                  <button
                    key={`review-wrong-${idx}`}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-mono text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                  >
                    第 {idx + 1} 問
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => goToIndex(0)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              問題カードを見直す
            </button>
            {selfStudyEnabled ? (
              <button
                type="button"
                onClick={onRequestSubmitGrade}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-6 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-teal-800"
              >
                <Check className="h-4 w-4" />
                <span>この結果で採点結果を送信する</span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-slate-500">
                ノートを先生に見せて確認してもらいましょう。
              </span>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Single Big 3D Flip Card */}
          <div className="ms-flip-scene mx-auto max-w-2xl">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
              aria-label={isFlipped ? '問題面へ戻す' : 'カードをめくって答えを見る'}
              className={`ms-flip-inner cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
            >
              {/* FRONT: Question */}
              <div
                className={`ms-flip-face flex min-h-[240px] flex-col justify-between rounded-2xl border-2 bg-white p-6 shadow-[0_6px_22px_rgba(15,23,42,0.08)] sm:p-8 ${
                  currentMark === 'correct'
                    ? 'border-emerald-400'
                    : currentMark === 'wrong'
                      ? 'border-rose-400'
                      : 'border-slate-400/90 hover:border-teal-600'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 font-mono text-sm font-black text-white shadow-2xs">
                      {safeIdx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-500">問題</span>
                    {parsed.tag && (
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          parsed.kind === 'prime'
                            ? 'border border-teal-200 bg-teal-50 text-teal-900'
                            : parsed.kind === 'succeed'
                              ? 'border border-indigo-200 bg-indigo-50 text-indigo-900'
                              : 'border border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        {parsed.tag}
                      </span>
                    )}
                  </div>

                  {currentMark && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                        currentMark === 'correct'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {currentMark === 'correct' ? '〇 正解済' : '× 間違い'}
                    </span>
                  )}
                </div>

                <div className="my-6 overflow-x-auto text-center">
                  <div className="math-inline inline-block text-left text-lg font-medium text-slate-950 sm:text-xl">
                    <MarkdownMath content={parsed.body} />
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-teal-700">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>ノートに解いたら、カードをクリック（または Space）で答えを確認</span>
                </div>
              </div>

              {/* BACK: Answer */}
              <div className="ms-flip-face ms-flip-back flex min-h-[240px] flex-col justify-between rounded-2xl border-2 border-teal-600 bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/70 p-6 shadow-[0_8px_26px_rgba(15,118,110,0.16)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 font-mono text-sm font-black text-white">
                      {safeIdx + 1}
                    </span>
                    <span className="rounded-md bg-teal-700 px-2 py-0.5 text-xs font-black text-white">
                      答え
                    </span>
                    {parsed.tag && (
                      <span className="text-[11px] font-bold text-slate-500">
                        {parsed.tag}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800">
                    <RotateCw className="h-3 w-3" />
                    クリックで問題へ戻る
                  </span>
                </div>

                <div className="my-6 overflow-x-auto text-center">
                  <div className="math-inline inline-block text-left text-lg font-bold text-slate-950 sm:text-xl">
                    <MarkdownMath content={prob.answer} />
                  </div>
                </div>

                {/* Subtle Problem Reminder on Answer Side */}
                <div className="rounded-lg border border-slate-200/80 bg-white/80 px-3 py-2 text-xs text-slate-500">
                  <span className="mr-1.5 font-bold text-slate-400">問題:</span>
                  <span className="math-inline inline-block align-middle">
                    <MarkdownMath content={parsed.body} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar Beneath Flashcard */}
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => goToIndex(safeIdx - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>前へ</span>
            </button>

            {!isFlipped ? (
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-black text-white shadow-xs transition hover:bg-teal-800 sm:flex-none sm:min-w-[230px]"
              >
                <RotateCw className="h-4 w-4" />
                <span>答えを見る（めくる）</span>
              </button>
            ) : (
              <div className="flex flex-1 items-center justify-center gap-2.5 sm:flex-none">
                <button
                  type="button"
                  onClick={() => handleMarkAndAdvance('wrong')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-rose-500 bg-rose-50 px-5 py-2.5 text-sm font-black text-rose-700 transition hover:bg-rose-600 hover:text-white sm:flex-none sm:min-w-[140px]"
                >
                  <XCircle className="h-4 w-4" />
                  <span>× 間違えた</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAndAdvance('correct')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-emerald-700 sm:flex-none sm:min-w-[140px]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>〇 正解した</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={safeIdx + 1 >= total}
              onClick={() => goToIndex(safeIdx + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <span>次へ</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p className="text-center text-[10px] text-slate-400">
            ショートカット：Space でめくる ／ ← → で移動 ／ 裏面で 1(O)=正解・2(X)=間違い
          </p>
        </>
      )}
    </div>
  );
}

interface FlipGridPracticeViewProps {
  problems: VariantProblemItem[];
  stepKey: string;
  useCompactGrid: boolean;
  marks: Record<number, ProblemMark>;
  passThreshold: number;
  selfStudyEnabled: boolean;
  splitProblemTag: (prompt: string) => ParsedProblemTag;
  onMarkProblem: (index: number, mark: ProblemMark) => void;
  onClearMarks: () => void;
  onRequestSubmitGrade: () => void;
}

/**
 * 一覧のまま、問題カードをクリックすると3Dで裏返って答えが表示されるモード
 */
export function FlipGridPracticeView({
  problems,
  stepKey,
  useCompactGrid,
  marks,
  passThreshold,
  selfStudyEnabled,
  splitProblemTag,
  onMarkProblem,
  onClearMarks,
  onRequestSubmitGrade,
}: FlipGridPracticeViewProps) {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setFlippedMap({});
  }, [stepKey]);

  const total = problems.length;
  const flippedCount = Object.values(flippedMap).filter(Boolean).length;
  const markedEntries = Object.entries(marks);
  const markedCount = markedEntries.length;
  const correctTotal = markedEntries.filter(([, m]) => m === 'correct').length;
  const wrongTotal = markedEntries.filter(([, m]) => m === 'wrong').length;
  const allMarked = total > 0 && markedCount >= total;
  const accuracy = total > 0 ? Math.round((correctTotal / total) * 100) : 0;

  const toggleCard = (idx: number) => {
    setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const flipAll = (toBack: boolean) => {
    if (!toBack) {
      setFlippedMap({});
      return;
    }
    const next: Record<number, boolean> = {};
    for (let i = 0; i < total; i += 1) next[i] = true;
    setFlippedMap(next);
  };

  return (
    <div className="space-y-3">
      {/* Compact Helper Strip for Flip-Grid Mode */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/80 bg-teal-50/60 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-teal-950">
          <RotateCw className="h-3.5 w-3.5 text-teal-700" />
          <span className="font-bold">
            問題カードをクリックすると裏返って答えが出ます
          </span>
          {markedCount > 0 && (
            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 ring-1 ring-teal-200">
              丸付け {markedCount}/{total}（〇{correctTotal}・×{wrongTotal}）
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {flippedCount > 0 ? (
            <button
              type="button"
              onClick={() => flipAll(false)}
              className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-50"
            >
              すべて表に戻す
            </button>
          ) : (
            <button
              type="button"
              onClick={() => flipAll(true)}
              className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-50"
            >
              すべて裏返す
            </button>
          )}
          {markedCount > 0 && (
            <button
              type="button"
              onClick={onClearMarks}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-white hover:text-slate-800"
            >
              〇×リセット
            </button>
          )}
        </div>
      </div>

      {/* Flip-Card Grid */}
      <div
        className={
          useCompactGrid
            ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4'
            : 'grid grid-cols-1 gap-3 sm:grid-cols-2'
        }
      >
        {problems.map((prob, idx) => {
          const parsed = splitProblemTag(prob.prompt);
          const isFlipped = Boolean(flippedMap[idx]);
          const mark = marks[idx];

          return (
            <div key={`${stepKey}-flip-${idx}`} className="ms-flip-scene">
              <div
                role="button"
                tabIndex={0}
                onClick={() => toggleCard(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleCard(idx);
                  }
                }}
                aria-label={`第${idx + 1}問 ${isFlipped ? '問題に戻す' : '裏返して答えを見る'}`}
                className={`ms-flip-inner h-full cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
              >
                {/* FRONT: Problem */}
                <div
                  className={`ms-flip-face flex flex-col justify-between rounded-xl border-[1.5px] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.07)] transition hover:border-teal-700 ${
                    mark === 'correct'
                      ? 'border-emerald-500 bg-emerald-50/20'
                      : mark === 'wrong'
                        ? 'border-rose-400 bg-rose-50/20'
                        : 'border-slate-400/90'
                  } ${useCompactGrid ? 'px-3 py-2.5' : 'px-4 py-3'}`}
                >
                  <div className={`flex items-start ${useCompactGrid ? 'gap-2' : 'gap-3'}`}>
                    <span
                      className={`mt-0.5 flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-2xs ${
                        mark === 'correct'
                          ? 'bg-emerald-600'
                          : mark === 'wrong'
                            ? 'bg-rose-500'
                            : 'bg-teal-700'
                      } ${useCompactGrid ? 'h-5 w-5 text-[11px]' : 'h-6 w-6 text-xs'}`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 overflow-x-auto">
                      {parsed.tag && (
                        <div className="mb-1">
                          <span
                            className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              parsed.kind === 'prime'
                                ? 'border border-teal-200 bg-teal-50 text-teal-900'
                                : parsed.kind === 'succeed'
                                  ? 'border border-indigo-200 bg-indigo-50 text-indigo-900'
                                  : 'border border-amber-200 bg-amber-50 text-amber-900'
                            }`}
                          >
                            {parsed.tag}
                          </span>
                        </div>
                      )}
                      <div
                        className={`math-inline font-medium text-slate-950 ${
                          useCompactGrid ? 'text-sm' : 'text-[15px]'
                        }`}
                      >
                        <MarkdownMath content={parsed.body} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[10px] font-semibold text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <RotateCw className="h-2.5 w-2.5" />
                      タップで答え
                    </span>
                    {mark === 'correct' && (
                      <span className="font-black text-emerald-700">〇 正解</span>
                    )}
                    {mark === 'wrong' && (
                      <span className="font-black text-rose-600">× 間違い</span>
                    )}
                  </div>
                </div>

                {/* BACK: Answer + Inline 〇/× Marking */}
                <div
                  className={`ms-flip-face ms-flip-back flex flex-col justify-between rounded-xl border-2 border-teal-600 bg-gradient-to-br from-teal-50 via-white to-emerald-50/70 shadow-sm ${
                    useCompactGrid ? 'px-3 py-2.5' : 'px-4 py-3'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 rounded bg-teal-700 px-1.5 py-0.5 font-mono text-[10px] font-black text-white">
                      ({idx + 1}) 答
                    </span>
                    <div className="min-w-0 flex-1 overflow-x-auto">
                      <div
                        className={`math-inline font-bold text-slate-950 ${
                          useCompactGrid ? 'text-sm' : 'text-[15px]'
                        }`}
                      >
                        <MarkdownMath content={prob.answer} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-teal-200/70 pt-2">
                    <span className="text-[10px] font-semibold text-teal-800/80">
                      タップで問題へ
                    </span>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onMarkProblem(idx, 'correct')}
                        className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-[10px] font-black transition ${
                          mark === 'correct'
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50'
                        }`}
                        title="正解としてマーク"
                      >
                        <Check className="h-3 w-3" />
                        <span>〇</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkProblem(idx, 'wrong')}
                        className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-[10px] font-black transition ${
                          mark === 'wrong'
                            ? 'bg-rose-500 text-white shadow-2xs'
                            : 'border border-rose-300 bg-white text-rose-700 hover:bg-rose-50'
                        }`}
                        title="間違いとしてマーク"
                      >
                        <X className="h-3 w-3" />
                        <span>×</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Convenient Submit Strip once all cards are marked in Flip-Grid mode */}
      {allMarked && selfStudyEnabled && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-teal-300 bg-teal-50/70 px-4 py-3">
          <div className="text-xs font-bold text-teal-950">
            全 {total} 問の丸付け完了：
            <span className="ml-1 font-mono text-sm font-black">
              {correctTotal}/{total}問（{accuracy}%）
            </span>
            <span className="ml-1.5 text-[11px] font-semibold text-teal-800">
              {accuracy >= passThreshold ? '合格基準クリア！' : `合格基準 ${passThreshold}%`}
            </span>
          </div>
          <button
            type="button"
            onClick={onRequestSubmitGrade}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
          >
            <Check className="h-4 w-4" />
            <span>この結果で採点送信</span>
          </button>
        </div>
      )}
    </div>
  );
}
