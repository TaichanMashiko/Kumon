import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  X,
  XCircle,
} from 'lucide-react';
import type { VariantProblemItem } from '../types/curriculum';
import { MarkdownMath } from './MarkdownMath';
import { ProblemMathView } from './ProblemMathView';

export type ProblemMark = 'correct' | 'wrong';

export interface ParsedProblemTag {
  tag: string | null;
  kind: 'prime' | 'succeed' | 'ai' | null;
  body: string;
}

interface FlashcardPracticeViewProps {
  problems: VariantProblemItem[];
  stepKey: string;
  stepLabel?: string;
  verticalHissan?: boolean;
  marks: Record<number, ProblemMark>;
  passThreshold: number;
  selfStudyEnabled: boolean;
  splitProblemTag: (prompt: string) => ParsedProblemTag;
  getFirstMoveHintForPrompt: (prompt: string) => string;
  onMarkProblem: (index: number, mark: ProblemMark) => void;
  onClearMarks: () => void;
  onRequestSubmitGrade: () => void;
}

/**
 * 1問ずつ表示して解き、カードをめくって丸付け（〇/×）するフラッシュカードモード
 * ・「最初の一手」ヒント（答えを見ずに方針だけ確認）
 * ・「×を付けた問題だけ」集中リトライモード搭載
 * ・キーボード操作（Space / M / X / ← → / F）＆全画面表示対応
 */
export function FlashcardPracticeView({
  problems,
  stepKey,
  stepLabel,
  verticalHissan = false,
  marks,
  passThreshold,
  selfStudyEnabled,
  splitProblemTag,
  getFirstMoveHintForPrompt,
  onMarkProblem,
  onClearMarks,
  onRequestSubmitGrade,
}: FlashcardPracticeViewProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ×問題だけの集中リトライ状態（元の本番スコアを改ざんせず安全に解き直せる）
  const [retryQueue, setRetryQueue] = useState<number[] | null>(null);
  const [retryPos, setRetryPos] = useState(0);
  const [retryMarks, setRetryMarks] = useState<Record<number, ProblemMark>>({});

  const total = problems.length;
  const isRetryMode = retryQueue !== null && retryQueue.length > 0;
  const activeListIndices = isRetryMode
    ? retryQueue
    : problems.map((_, i) => i);
  const activePos = isRetryMode
    ? Math.min(Math.max(0, retryPos), activeListIndices.length - 1)
    : Math.min(Math.max(0, currentIdx), Math.max(0, total - 1));
  const activeProblemIdx = activeListIndices[activePos] ?? 0;

  // ステップ・類題が切り替わったら1問目へリセット
  useEffect(() => {
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowHint(false);
    setShowSummary(false);
    setRetryQueue(null);
    setRetryPos(0);
    setRetryMarks({});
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

  const retryClearedCount = isRetryMode
    ? retryQueue.filter((idx) => retryMarks[idx] === 'correct').length
    : 0;
  const retryAllDone =
    isRetryMode && retryQueue.every((idx) => Boolean(retryMarks[idx]));

  const startWrongOnlyRetry = () => {
    if (wrongIndices.length === 0) return;
    setRetryQueue([...wrongIndices]);
    setRetryPos(0);
    setRetryMarks({});
    setIsFlipped(false);
    setShowHint(false);
    setShowSummary(false);
  };

  const exitWrongOnlyRetry = () => {
    setRetryQueue(null);
    setRetryPos(0);
    setRetryMarks({});
    setIsFlipped(false);
    setShowHint(false);
    if (allMarked) {
      setShowSummary(true);
    }
  };

  const goToPosition = (nextPos: number) => {
    const clamped = Math.min(Math.max(0, nextPos), Math.max(0, activeListIndices.length - 1));
    setShowSummary(false);
    if (isRetryMode) {
      setRetryPos(clamped);
    } else {
      setCurrentIdx(clamped);
    }
    setIsFlipped(false);
    setShowHint(false);
  };

  const handleMarkAndAdvance = (mark: ProblemMark) => {
    if (isRetryMode) {
      const nextRetryMarks = { ...retryMarks, [activeProblemIdx]: mark };
      setRetryMarks(nextRetryMarks);
      const doneCount = retryQueue.filter((idx) => Boolean(nextRetryMarks[idx])).length;
      if (doneCount >= retryQueue.length) {
        setIsFlipped(false);
        setShowHint(false);
        setShowSummary(true);
        return;
      }
      // 次の未採点リトライ問題へ
      for (let offset = 1; offset <= retryQueue.length; offset += 1) {
        const candPos = (activePos + offset) % retryQueue.length;
        if (!nextRetryMarks[retryQueue[candPos]]) {
          setRetryPos(candPos);
          setIsFlipped(false);
          setShowHint(false);
          return;
        }
      }
      return;
    }

    onMarkProblem(activeProblemIdx, mark);

    const nextMarksCount = marks[activeProblemIdx] ? markedCount : markedCount + 1;
    if (nextMarksCount >= total) {
      setIsFlipped(false);
      setShowHint(false);
      setShowSummary(true);
      return;
    }

    let nextUnmarked = -1;
    for (let i = activeProblemIdx + 1; i < total; i += 1) {
      if (!marks[i]) {
        nextUnmarked = i;
        break;
      }
    }
    if (nextUnmarked === -1) {
      for (let i = 0; i < activeProblemIdx; i += 1) {
        if (!marks[i]) {
          nextUnmarked = i;
          break;
        }
      }
    }
    if (nextUnmarked !== -1) {
      setCurrentIdx(nextUnmarked);
      setIsFlipped(false);
      setShowHint(false);
    } else if (activeProblemIdx + 1 < total) {
      setCurrentIdx(activeProblemIdx + 1);
      setIsFlipped(false);
      setShowHint(false);
    }
  };

  const enterFullscreen = () => {
    setIsFullscreen(true);
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // fallback to full-viewport CSS overlay
    }
  };

  const exitFullscreen = () => {
    setIsFullscreen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const toggleFullscreen = () => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  };

  // ブラウザ側の Esc 全画面解除と同期（CSS全画面オーバーレイも同時に解除）
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // アンマウント時にネイティブ全画面をクリーンに解除
  useEffect(() => {
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // キーボードショートカット（入力欄にフォーカス中は無効・日本語IME中でも e.code で反応）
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

      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        exitFullscreen();
        return;
      }

      if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (showSummary) return;

      const isMKey =
        (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey;
      const isXKey =
        (e.code === 'KeyX' || e.key === 'x' || e.key === 'X') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (isMKey) {
        e.preventDefault();
        if (!isFlipped) {
          // 表面で M：まずカードをめくる
          setIsFlipped(true);
        } else {
          // 裏面で M：〇として処理して次へ進む
          handleMarkAndAdvance('correct');
        }
      } else if (isXKey) {
        e.preventDefault();
        if (!isFlipped) {
          // 表面で X：まずカードをめくる
          setIsFlipped(true);
        } else {
          // 裏面で X：×として処理して次へ進む
          handleMarkAndAdvance('wrong');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activePos > 0) goToPosition(activePos - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (activePos + 1 < activeListIndices.length) goToPosition(activePos + 1);
      } else if (isFlipped && (e.key === 'o' || e.key === 'O' || e.key === '1')) {
        e.preventDefault();
        handleMarkAndAdvance('correct');
      } else if (isFlipped && e.key === '2') {
        e.preventDefault();
        handleMarkAndAdvance('wrong');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (total === 0) return null;

  const prob = problems[activeProblemIdx];
  const parsed = splitProblemTag(prob.prompt);
  const currentMark = isRetryMode ? retryMarks[activeProblemIdx] : marks[activeProblemIdx];
  const firstMoveHint = getFirstMoveHintForPrompt(parsed.body);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F4F6F4] p-4 sm:p-8'
          : 'space-y-4'
      }
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? 'フラッシュカード全画面モード' : undefined}
    >
      <div
        className={
          isFullscreen
            ? 'mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5'
            : 'space-y-4'
        }
      >
        {/* Fullscreen Header Strip */}
        {isFullscreen && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
            <div className="min-w-0 truncate text-sm font-black text-slate-900">
              {stepLabel || 'フラッシュカード全画面モード'}
            </div>
            <button
              type="button"
              onClick={exitFullscreen}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-900 hover:text-white"
              title="全画面表示を終了する（Esc または F）"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>全画面を終了（Esc）</span>
            </button>
          </div>
        )}

      {/* Progress & Question Navigator */}
      <div
        className={`rounded-xl border p-3 ${
          isRetryMode
            ? 'border-rose-300 bg-rose-50/70'
            : 'border-slate-200 bg-slate-50/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {isRetryMode ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                  <RotateCcw className="h-3 w-3" />
                  ×問題 集中リトライ（{activePos + 1}/{retryQueue.length}問）
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-rose-800 ring-1 ring-rose-200">
                  リトライ正解 {retryClearedCount}/{retryQueue.length}
                </span>
              </>
            ) : (
              <>
                <span className="font-mono font-black text-teal-800">
                  {showSummary ? '全問丸付け完了' : `第 ${activeProblemIdx + 1} / ${total} 問`}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
                  丸付け {markedCount}/{total}
                </span>
                {markedCount > 0 && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                    〇 {correctTotal} ・ × {wrongIndices.length}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isRetryMode ? (
              <button
                type="button"
                onClick={exitWrongOnlyRetry}
                className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-50"
              >
                全問に戻る
              </button>
            ) : (
              <>
                {wrongIndices.length > 0 && (
                  <button
                    type="button"
                    onClick={startWrongOnlyRetry}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:bg-rose-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>×の{wrongIndices.length}問だけ解き直す</span>
                  </button>
                )}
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
                      setShowHint(false);
                    }}
                    className="text-[11px] font-semibold text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
                  >
                    丸付けリセット
                  </button>
                )}
              </>
            )}
            {!isFullscreen && (
              <button
                type="button"
                onClick={enterFullscreen}
                className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 shadow-2xs transition hover:bg-teal-700 hover:text-white"
                title="フラッシュカードを全画面表示にする（Fキー）"
              >
                <Maximize2 className="h-3 w-3" />
                <span>全画面表示</span>
              </button>
            )}
          </div>
        </div>

        {/* Clickable Question Number Pills */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {activeListIndices.map((probIdx, pos) => {
            const m = isRetryMode ? retryMarks[probIdx] : marks[probIdx];
            const isActive = !showSummary && pos === activePos;
            return (
              <button
                key={`fc-dot-${probIdx}`}
                type="button"
                onClick={() => goToPosition(pos)}
                className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-bold transition ${
                  m === 'correct'
                    ? 'bg-emerald-600 text-white'
                    : m === 'wrong'
                      ? 'bg-rose-500 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-teal-500'
                } ${isActive ? 'ring-2 ring-teal-700 ring-offset-1' : ''}`}
                title={`第${probIdx + 1}問${m === 'correct' ? '（〇正解）' : m === 'wrong' ? '（×不正解）' : '（未採点）'}`}
              >
                {m === 'correct' ? `${probIdx + 1}〇` : m === 'wrong' ? `${probIdx + 1}×` : probIdx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Flashcard OR Completion Summary */}
      {showSummary ? (
        isRetryMode && retryAllDone ? (
          <div className="rounded-2xl border-2 border-rose-300 bg-gradient-to-br from-rose-50/60 via-white to-amber-50/50 p-6 text-center shadow-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-black text-white">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>×問題の集中リトライ完了！</span>
            </div>
            <div className="mt-3 text-lg font-black text-slate-900">
              {retryQueue.length}問中 <span className="text-emerald-700">{retryClearedCount}問</span> 解き直せました！
            </div>
            <p className="mt-1 text-xs text-slate-600">
              ※本番の成績は初回の丸付け結果（{correctTotal}/{total}問・{accuracy}%）が保持されています。
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {retryQueue.some((idx) => retryMarks[idx] === 'wrong') && (
                <button
                  type="button"
                  onClick={() => {
                    const stillWrong = retryQueue.filter((idx) => retryMarks[idx] === 'wrong');
                    setRetryQueue(stillWrong);
                    setRetryPos(0);
                    setRetryMarks({});
                    setShowSummary(false);
                    setIsFlipped(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>まだ×の{retryQueue.filter((idx) => retryMarks[idx] === 'wrong').length}問をもう1回</span>
                </button>
              )}
              <button
                type="button"
                onClick={exitWrongOnlyRetry}
                className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-black text-white hover:bg-teal-800"
              >
                全問の結果画面へ戻る
              </button>
            </div>
          </div>
        ) : (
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
                : `合格基準（${passThreshold}%）まであと少し。先に×の問題だけ解き直すか、送信して新しい類題に挑戦しよう！`}
            </p>

            {wrongIndices.length > 0 && (
              <div className="mx-auto mt-4 max-w-md rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-rose-800">
                    間違えた問題（{wrongIndices.length}問）
                  </span>
                  <button
                    type="button"
                    onClick={startWrongOnlyRetry}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>×の{wrongIndices.length}問だけ集中リトライ</span>
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {wrongIndices.map((idx) => (
                    <button
                      key={`review-wrong-${idx}`}
                      type="button"
                      onClick={() => goToPosition(idx)}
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
                onClick={() => goToPosition(0)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                問題カードを見直す
              </button>
              {selfStudyEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    exitFullscreen();
                    onRequestSubmitGrade();
                  }}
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
        )
      ) : (
        <>
          {/* Single Big 3D Flip Card */}
          <div
            className={`ms-flip-scene mx-auto w-full ${
              isFullscreen ? 'max-w-3xl' : 'max-w-2xl'
            }`}
          >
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
                className={`ms-flip-face ms-flip-front flex flex-col justify-between rounded-2xl border-2 bg-white p-6 shadow-[0_6px_22px_rgba(15,23,42,0.08)] sm:p-8 ${
                  isFullscreen ? 'min-h-[320px] sm:min-h-[380px]' : 'min-h-[240px]'
                } ${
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
                      {activeProblemIdx + 1}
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

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((prev) => !prev);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        showHint
                          ? 'border-amber-400 bg-amber-100 text-amber-950'
                          : 'border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100'
                      }`}
                      title="答えを見ずに、最初の方針（最初の一手）だけ確認します"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                      <span>{showHint ? 'ヒントを隠す' : '最初の一手'}</span>
                    </button>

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
                </div>

                <div className="my-5 overflow-x-auto text-center">
                  <div className="math-inline inline-block text-left text-lg font-medium text-slate-950 sm:text-xl">
                    <ProblemMathView
                      content={parsed.body}
                      verticalHissan={verticalHissan}
                      size="lg"
                    />
                  </div>
                </div>

                {showHint && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-left text-xs leading-relaxed text-amber-950"
                  >
                    <div className="mb-0.5 flex items-center gap-1 text-[10px] font-black text-amber-800">
                      <Lightbulb className="h-3 w-3" />
                      <span>最初の一手ヒント</span>
                    </div>
                    <div className="math-inline font-medium">
                      <MarkdownMath content={firstMoveHint} />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-teal-700">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>ノートに解いたら、クリック または 【Space】/【M】/【X】 で答えを確認</span>
                </div>
              </div>

              {/* BACK: Answer (Opaque!) */}
              <div
                className={`ms-flip-face ms-flip-back flex flex-col justify-between rounded-2xl border-2 border-teal-600 bg-[#F0FDFA] p-6 shadow-[0_8px_26px_rgba(15,118,110,0.16)] sm:p-8 ${
                  isFullscreen ? 'min-h-[320px] sm:min-h-[380px]' : 'min-h-[240px]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 font-mono text-sm font-black text-white">
                      {activeProblemIdx + 1}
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

                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
                  <span className="mr-1.5 font-bold text-slate-400">問題:</span>
                  <span className="math-inline inline-block align-middle">
                    <MarkdownMath content={parsed.body} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar Beneath Flashcard */}
          <div
            className={`mx-auto flex w-full flex-wrap items-center justify-between gap-2.5 ${
              isFullscreen ? 'max-w-3xl' : 'max-w-2xl'
            }`}
          >
            <button
              type="button"
              disabled={activePos === 0}
              onClick={() => goToPosition(activePos - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>前へ</span>
            </button>

            {!isFlipped ? (
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-black text-white shadow-xs transition hover:bg-teal-800 sm:flex-none sm:min-w-[260px]"
              >
                <RotateCw className="h-4 w-4" />
                <span>答えを見る（めくる）【Space / M / X】</span>
              </button>
            ) : (
              <div className="flex flex-1 items-center justify-center gap-2.5 sm:flex-none">
                <button
                  type="button"
                  onClick={() => handleMarkAndAdvance('wrong')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-rose-500 bg-rose-50 px-5 py-2.5 text-sm font-black text-rose-700 transition hover:bg-rose-600 hover:text-white sm:flex-none sm:min-w-[160px]"
                >
                  <XCircle className="h-4 w-4" />
                  <span>× 間違えた【X】</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAndAdvance('correct')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-emerald-700 sm:flex-none sm:min-w-[160px]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>〇 正解した【M】</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={activePos + 1 >= activeListIndices.length}
              onClick={() => goToPosition(activePos + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <span>次へ</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p className="text-center text-[11px] font-medium text-slate-500">
            ショートカット：【Space】めくる ／ 【M】めくる→〇正解で次へ ／ 【X】めくる→×間違いで次へ ／ 【←】【→】移動 ／ 【F】全画面
          </p>
        </>
      )}
      </div>
    </div>
  );
}

interface FlipGridPracticeViewProps {
  problems: VariantProblemItem[];
  stepKey: string;
  useCompactGrid: boolean;
  verticalList?: boolean;
  verticalHissan?: boolean;
  marks: Record<number, ProblemMark>;
  passThreshold: number;
  selfStudyEnabled: boolean;
  splitProblemTag: (prompt: string) => ParsedProblemTag;
  getFirstMoveHintForPrompt: (prompt: string) => string;
  onMarkProblem: (index: number, mark: ProblemMark) => void;
  onClearMarks: () => void;
  onRequestSubmitGrade: () => void;
}

/**
 * 一覧のまま、問題カードをクリックすると3Dで裏返って答えが表示されるモード
 * ・各カードに「💡一手」ヒント
 * ・「×の〇問だけ解き直す」フィルタリトライ搭載
 */
export function FlipGridPracticeView({
  problems,
  stepKey,
  useCompactGrid,
  verticalList = false,
  verticalHissan = false,
  marks,
  passThreshold,
  selfStudyEnabled,
  splitProblemTag,
  getFirstMoveHintForPrompt,
  onMarkProblem,
  onClearMarks,
  onRequestSubmitGrade,
}: FlipGridPracticeViewProps) {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [hintOpenMap, setHintOpenMap] = useState<Record<number, boolean>>({});
  const [wrongOnlyIndices, setWrongOnlyIndices] = useState<number[] | null>(null);
  const [retryMarks, setRetryMarks] = useState<Record<number, ProblemMark>>({});

  useEffect(() => {
    setFlippedMap({});
    setHintOpenMap({});
    setWrongOnlyIndices(null);
    setRetryMarks({});
  }, [stepKey]);

  const total = problems.length;
  const isRetryMode = wrongOnlyIndices !== null && wrongOnlyIndices.length > 0;
  const visibleIndices = isRetryMode
    ? wrongOnlyIndices
    : problems.map((_, i) => i);

  const flippedCount = visibleIndices.filter((idx) => Boolean(flippedMap[idx])).length;
  const markedEntries = Object.entries(marks);
  const markedCount = markedEntries.length;
  const correctTotal = markedEntries.filter(([, m]) => m === 'correct').length;
  const wrongIndices = markedEntries
    .filter(([, m]) => m === 'wrong')
    .map(([i]) => Number(i))
    .sort((a, b) => a - b);
  const allMarked = total > 0 && markedCount >= total;
  const accuracy = total > 0 ? Math.round((correctTotal / total) * 100) : 0;

  const toggleCard = (idx: number) => {
    setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const flipAllVisible = (toBack: boolean) => {
    if (!toBack) {
      setFlippedMap({});
      return;
    }
    const next: Record<number, boolean> = {};
    for (const idx of visibleIndices) next[idx] = true;
    setFlippedMap(next);
  };

  const startWrongRetry = () => {
    if (wrongIndices.length === 0) return;
    setWrongOnlyIndices([...wrongIndices]);
    setRetryMarks({});
    setFlippedMap({});
    setHintOpenMap({});
  };

  const exitWrongRetry = () => {
    setWrongOnlyIndices(null);
    setRetryMarks({});
    setFlippedMap({});
  };

  return (
    <div className="space-y-3">
      {/* Compact Helper Strip for Flip-Grid Mode */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
          isRetryMode
            ? 'border-rose-300 bg-rose-50/80'
            : 'border-teal-200/80 bg-teal-50/60'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 text-teal-950">
          {isRetryMode ? (
            <>
              <RotateCcw className="h-3.5 w-3.5 text-rose-600" />
              <span className="font-black text-rose-900">
                ×を付けた {wrongOnlyIndices.length}問だけ表示中（集中リトライ）
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-rose-800 ring-1 ring-rose-200">
                解き直し〇 {wrongOnlyIndices.filter((i) => retryMarks[i] === 'correct').length}/
                {wrongOnlyIndices.length}
              </span>
            </>
          ) : (
            <>
              <RotateCw className="h-3.5 w-3.5 text-teal-700" />
              <span className="font-bold">
                問題カードをクリックすると裏返って答えが出ます
              </span>
              {markedCount > 0 && (
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 ring-1 ring-teal-200">
                  丸付け {markedCount}/{total}（〇{correctTotal}・×{wrongIndices.length}）
                </span>
              )}
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {isRetryMode ? (
            <button
              type="button"
              onClick={exitWrongRetry}
              className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-50"
            >
              全問表示に戻る
            </button>
          ) : (
            wrongIndices.length > 0 && (
              <button
                type="button"
                onClick={startWrongRetry}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:bg-rose-700"
              >
                <RotateCcw className="h-3 w-3" />
                <span>×の{wrongIndices.length}問だけ解き直す</span>
              </button>
            )
          )}
          {flippedCount > 0 ? (
            <button
              type="button"
              onClick={() => flipAllVisible(false)}
              className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-50"
            >
              すべて表に戻す
            </button>
          ) : (
            <button
              type="button"
              onClick={() => flipAllVisible(true)}
              className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-50"
            >
              すべて裏返す
            </button>
          )}
          {!isRetryMode && markedCount > 0 && (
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
          verticalList
            ? 'grid grid-cols-1 gap-2.5'
            : useCompactGrid
              ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-2'
        }
      >
        {visibleIndices.map((idx) => {
          const prob = problems[idx];
          if (!prob) return null;
          const parsed = splitProblemTag(prob.prompt);
          const isFlipped = Boolean(flippedMap[idx]);
          const isHintOpen = Boolean(hintOpenMap[idx]);
          const mark = isRetryMode ? retryMarks[idx] : marks[idx];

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
                {/* FRONT: Problem (Opaque!) */}
                <div
                  className={`ms-flip-face ms-flip-front flex flex-col justify-between rounded-xl border-[1.5px] shadow-[0_1px_3px_rgba(15,23,42,0.07)] transition hover:border-teal-700 ${
                    mark === 'correct'
                      ? 'border-emerald-500 bg-[#F4FDF9]'
                      : mark === 'wrong'
                        ? 'border-rose-400 bg-[#FFF7F8]'
                        : 'border-slate-400/90 bg-white'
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
                        <ProblemMathView
                          content={parsed.body}
                          verticalHissan={verticalHissan}
                          size={useCompactGrid ? 'sm' : 'md'}
                        />
                      </div>
                    </div>
                  </div>

                  {isHintOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-950"
                    >
                      <span className="mr-1 font-black text-amber-800">一手:</span>
                      <span className="math-inline inline-block align-middle">
                        <MarkdownMath content={getFirstMoveHintForPrompt(parsed.body)} />
                      </span>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-between gap-1 border-t border-slate-100 pt-1.5 text-[10px] font-semibold text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <RotateCw className="h-2.5 w-2.5" />
                        タップで答え
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setHintOpenMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
                        }}
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                          isHintOpen
                            ? 'bg-amber-200 text-amber-950'
                            : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                        }`}
                        title="最初の一手ヒントを表示"
                      >
                        <Lightbulb className="h-2.5 w-2.5" />
                        <span>一手</span>
                      </button>
                    </div>
                    {mark === 'correct' && (
                      <span className="font-black text-emerald-700">〇 正解</span>
                    )}
                    {mark === 'wrong' && (
                      <span className="font-black text-rose-600">× 間違い</span>
                    )}
                  </div>
                </div>

                {/* BACK: Answer + Inline 〇/× Marking (Opaque!) */}
                <div
                  className={`ms-flip-face ms-flip-back flex flex-col justify-between rounded-xl border-2 border-teal-600 bg-[#F0FDFA] shadow-sm ${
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
                        onClick={() => {
                          if (isRetryMode) {
                            setRetryMarks((prev) => ({ ...prev, [idx]: 'correct' }));
                          } else {
                            onMarkProblem(idx, 'correct');
                          }
                        }}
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
                        onClick={() => {
                          if (isRetryMode) {
                            setRetryMarks((prev) => ({ ...prev, [idx]: 'wrong' }));
                          } else {
                            onMarkProblem(idx, 'wrong');
                          }
                        }}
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
      {!isRetryMode && allMarked && selfStudyEnabled && (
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
          <div className="flex flex-wrap items-center gap-2">
            {wrongIndices.length > 0 && (
              <button
                type="button"
                onClick={startWrongRetry}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>×の{wrongIndices.length}問だけ解き直す</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRequestSubmitGrade}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
            >
              <Check className="h-4 w-4" />
              <span>この結果で採点送信</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
