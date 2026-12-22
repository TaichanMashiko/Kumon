import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getWorksheetData,
  MICRO_STEPS_BY_ID,
} from '../lib/contentLoader';
import { expandStepRangesToStepIds } from '../lib/testScopeUtils';
import type { StudentProgress } from '../types/curriculum';
import { MarkdownMath } from './MarkdownMath';

interface TestMockExamModalProps {
  progress: StudentProgress;
  onJumpToStep?: (stepId: string) => void;
  onClose: () => void;
}

type ExamScopeKind = 'test_scope' | 'study_goal' | 'prime_math1' | 'prime_mathA' | 'prime_all';
type SourceMode = 'all' | 'prime_only';

interface ExamQuestion {
  id: string;
  stepId: string;
  stepNumber: number;
  stepTitle: string;
  stepStage: string;
  primeTag: string | null;
  promptBody: string;
  answer: string;
  isPrimeOriginal: boolean;
}

function parseTagAndBody(rawPrompt: string): {
  tag: string | null;
  isPrimeOriginal: boolean;
  body: string;
} {
  const m = rawPrompt.match(/^\*\*【([^】]+)】\*\*\s*([\s\S]*)$/);
  if (!m) return { tag: null, isPrimeOriginal: false, body: rawPrompt };
  const tag = m[1].trim();
  const isPrimeOriginal = tag.startsWith('PRIME ') || tag.startsWith('PRIME　');
  return { tag, isPrimeOriginal, body: m[2] };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TestMockExamModal({
  progress,
  onJumpToStep,
  onClose,
}: TestMockExamModalProps) {
  const hasTestScope = Boolean(progress.testScope && progress.testScope.ranges.length > 0);
  const hasGoalRanges = Boolean(progress.studyGoal?.ranges && progress.studyGoal.ranges.length > 0);

  const [scopeKind, setScopeKind] = useState<ExamScopeKind>(
    hasTestScope ? 'test_scope' : hasGoalRanges ? 'study_goal' : 'prime_all'
  );
  const [sourceMode, setSourceMode] = useState<SourceMode>('all');
  const [targetCount, setTargetCount] = useState<number>(10);
  const [timerMinutes, setTimerMinutes] = useState<number>(15);

  const [phase, setPhase] = useState<'setup' | 'exam' | 'grading'>('setup');
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [marks, setMarks] = useState<Record<number, 'correct' | 'wrong'>>({});
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);

  // 選択されたスコープのステップID一覧を算出
  const targetStepIds = useMemo(() => {
    if (scopeKind === 'test_scope' && progress.testScope?.ranges?.length) {
      return expandStepRangesToStepIds(progress.testScope.ranges);
    }
    if (scopeKind === 'study_goal' && progress.studyGoal?.ranges?.length) {
      return expandStepRangesToStepIds(progress.studyGoal.ranges);
    }
    if (scopeKind === 'prime_math1') {
      return ALL_MICRO_STEPS.filter(
        (s) => s.template === 'prime_workbook' && s.stage === '高校 数学Ⅰ'
      ).map((s) => s.id);
    }
    if (scopeKind === 'prime_mathA') {
      return ALL_MICRO_STEPS.filter(
        (s) => s.template === 'prime_workbook' && s.stage === '高校 数学A'
      ).map((s) => s.id);
    }
    return ALL_MICRO_STEPS.filter((s) => s.template === 'prime_workbook').map((s) => s.id);
  }, [scopeKind, progress.testScope, progress.studyGoal]);

  // 対象スコープ内の全問題プール（通常＋PRIME／PRIMEのみ）を高速集計
  const poolStats = useMemo(() => {
    const allPool: ExamQuestion[] = [];
    const primePool: ExamQuestion[] = [];

    for (const stepId of targetStepIds) {
      const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === stepId);
      const spec = MICRO_STEPS_BY_ID[stepId];
      if (idx < 0 || !spec) continue;
      const ws = getWorksheetData(stepId, 0);
      ws.problems.forEach((p, pIdx) => {
        const parsed = parseTagAndBody(p.prompt);
        const q: ExamQuestion = {
          id: `${stepId}-${pIdx}`,
          stepId,
          stepNumber: idx + 1,
          stepTitle: spec.title,
          stepStage: spec.stage,
          primeTag: parsed.tag,
          promptBody: parsed.body,
          answer: p.answer,
          isPrimeOriginal: parsed.isPrimeOriginal,
        };
        allPool.push(q);
        if (parsed.isPrimeOriginal) {
          primePool.push(q);
        }
      });
    }
    return { allPool, primePool };
  }, [targetStepIds]);

  const activePool = sourceMode === 'prime_only' ? poolStats.primePool : poolStats.allPool;

  // タイマー（試験中のみカウント）
  useEffect(() => {
    if (phase !== 'exam' || timerPaused) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (timerMinutes > 0) {
        setRemainingSec((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerPaused, timerMinutes]);

  const startExam = (customQuestions?: ExamQuestion[]) => {
    const chosen =
      customQuestions ??
      (() => {
        // できるだけ複数の単元からバランスよく抽出してからシャッフル
        const byStep = new Map<string, ExamQuestion[]>();
        for (const q of activePool) {
          const arr = byStep.get(q.stepId) ?? [];
          arr.push(q);
          byStep.set(q.stepId, arr);
        }
        const stepLists = shuffleArray(Array.from(byStep.values())).map((list) =>
          shuffleArray(list)
        );
        const picked: ExamQuestion[] = [];
        const limit = Math.min(targetCount, activePool.length);
        let round = 0;
        while (picked.length < limit) {
          let addedThisRound = false;
          for (const list of stepLists) {
            if (round < list.length && picked.length < limit) {
              picked.push(list[round]);
              addedThisRound = true;
            }
          }
          if (!addedThisRound) break;
          round += 1;
        }
        return shuffleArray(picked);
      })();

    if (chosen.length === 0) return;
    setQuestions(chosen);
    setMarks({});
    setElapsedSec(0);
    setRemainingSec(timerMinutes > 0 ? timerMinutes * 60 : 0);
    setTimerPaused(false);
    setPhase('exam');
  };

  const markedCount = Object.keys(marks).length;
  const correctCount = Object.values(marks).filter((m) => m === 'correct').length;
  const wrongQuestions = questions.filter((_, i) => marks[i] === 'wrong');
  const accuracy =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  // 単元別弱点集計（採点画面用）
  const stepBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { stepId: string; stepNumber: number; stepTitle: string; total: number; correct: number; wrong: number }
    >();
    questions.forEach((q, idx) => {
      const cur = map.get(q.stepId) ?? {
        stepId: q.stepId,
        stepNumber: q.stepNumber,
        stepTitle: q.stepTitle,
        total: 0,
        correct: 0,
        wrong: 0,
      };
      cur.total += 1;
      if (marks[idx] === 'correct') cur.correct += 1;
      if (marks[idx] === 'wrong') cur.wrong += 1;
      map.set(q.stepId, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.wrong - a.wrong || a.stepNumber - b.stepNumber);
  }, [questions, marks]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="TEST範囲ランダム模試モード"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-gradient-to-r from-indigo-950 via-indigo-900 to-teal-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
              <Shuffle className="h-4 w-4 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black tracking-wide sm:text-base">
                  TEST範囲ランダム模試
                </h2>
                {sourceMode === 'prime_only' && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                    PRIMEのみ
                  </span>
                )}
              </div>
              <p className="text-[11px] text-indigo-200">
                単元を混ぜてランダム出題・どの公式を使うか見抜く本番形式トレーニング
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {phase === 'exam' && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-black ${
                  timerMinutes > 0 && remainingSec <= 120
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/15 text-amber-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {timerMinutes > 0
                    ? `残り ${formatClock(remainingSec)}`
                    : `経過 ${formatClock(elapsedSec)}`}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerPaused((p) => !p)}
                  className="ml-1 rounded bg-white/15 p-0.5 hover:bg-white/25"
                  title={timerPaused ? '再開' : '一時停止'}
                >
                  {timerPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white"
              aria-label="閉じる"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {phase === 'setup' && (
            <div className="mx-auto max-w-2xl space-y-5">
              {/* 1. 出題範囲 */}
              <div>
                <label className="text-xs font-black text-slate-700">
                  1. 出題範囲を選ぶ
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {hasTestScope && progress.testScope && (
                    <button
                      type="button"
                      onClick={() => setScopeKind('test_scope')}
                      className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition ${
                        scopeKind === 'test_scope'
                          ? 'border-indigo-600 bg-indigo-50/70'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900">
                          TEST範囲：{progress.testScope.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          先生が指定したテスト範囲からシャッフル出題
                        </div>
                      </div>
                    </button>
                  )}

                  {hasGoalRanges && (
                    <button
                      type="button"
                      onClick={() => setScopeKind('study_goal')}
                      className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition ${
                        scopeKind === 'study_goal'
                          ? 'border-teal-600 bg-teal-50/70'
                          : 'border-slate-200 bg-white hover:border-teal-300'
                      }`}
                    >
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900">
                          自分の学習目標範囲
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          設定した目標ステップ区間からランダム出題
                        </div>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setScopeKind('prime_math1')}
                    className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition ${
                      scopeKind === 'prime_math1'
                        ? 'border-teal-600 bg-teal-50/70'
                        : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    <div>
                      <div className="text-xs font-black text-slate-900">
                        高校 数学Ⅰ（PRIME範囲）
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        数ⅠのPRIME収録ステップ全体から出題
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScopeKind('prime_mathA')}
                    className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition ${
                      scopeKind === 'prime_mathA'
                        ? 'border-teal-600 bg-teal-50/70'
                        : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    <div>
                      <div className="text-xs font-black text-slate-900">
                        高校 数学A（PRIME範囲）
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        数AのPRIME収録ステップ全体から出題
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScopeKind('prime_all')}
                    className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition sm:col-span-2 ${
                      scopeKind === 'prime_all'
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-slate-200 bg-white hover:border-amber-300'
                    }`}
                  >
                    <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <div className="text-xs font-black text-slate-900">
                        高校 数学Ⅰ＋A（PRIME全範囲ミックス）
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        数学Ⅰ・AのPRIME A問題ステップから横断ランダム出題
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. 出題ソースフィルタ（PRIMEのみオプション！） */}
              <div>
                <label className="text-xs font-black text-slate-700">
                  2. 出題する問題の種類
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSourceMode('all')}
                    className={`rounded-xl border-2 px-4 py-3 text-left transition ${
                      sourceMode === 'all'
                        ? 'border-teal-700 bg-teal-50 text-teal-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                    }`}
                  >
                    <div className="text-xs font-black">すべて（通常＋PRIME）</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      出題候補：{poolStats.allPool.length} 問
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSourceMode('prime_only')}
                    className={`rounded-xl border-2 px-4 py-3 text-left transition ${
                      sourceMode === 'prime_only'
                        ? 'border-amber-500 bg-amber-50 text-amber-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-black">
                      <span>PRIMEのみから出題</span>
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                        厳選
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      PRIME原題候補：{poolStats.primePool.length} 問
                    </div>
                  </button>
                </div>

                {sourceMode === 'prime_only' && poolStats.primePool.length === 0 && (
                  <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                    選択中の範囲にはPRIME原題が含まれていません。
                    <button
                      type="button"
                      onClick={() => setScopeKind('prime_all')}
                      className="ml-2 font-black text-teal-800 underline"
                    >
                      PRIME全範囲へ切り替える
                    </button>
                  </div>
                )}
              </div>

              {/* 3. 問題数 & 制限時間 */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-black text-slate-700">3. 出題数</label>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {[5, 10, 15, 20].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setTargetCount(cnt)}
                        className={`rounded-xl border py-2 text-xs font-black transition ${
                          targetCount === cnt
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {cnt}問
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black text-slate-700">4. 制限時間タイマー</label>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {[
                      { label: 'なし', val: 0 },
                      { label: '10分', val: 10 },
                      { label: '15分', val: 15 },
                      { label: '30分', val: 30 },
                    ].map((t) => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => setTimerMinutes(t.val)}
                        className={`rounded-xl border py-2 text-xs font-black transition ${
                          timerMinutes === t.val
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Start Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={activePool.length === 0}
                  onClick={() => startExam()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-700 to-teal-700 px-6 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-105 disabled:opacity-40"
                >
                  <Shuffle className="h-4 w-4" />
                  <span>
                    ランダム模試をスタート（全 {Math.min(targetCount, activePool.length)} 問）
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {phase === 'exam' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-950">
                <span className="font-bold">
                  本番形式のため単元名は隠しています。手元のノートに全 {questions.length} 問を解いたら「終了して答え合わせへ」を押してください。
                </span>
                <button
                  type="button"
                  onClick={() => setPhase('grading')}
                  className="shrink-0 rounded-xl bg-teal-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
                >
                  終了して答え合わせへ
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-start gap-3 rounded-xl border-[1.5px] border-slate-400/90 bg-white px-4 py-3.5 shadow-2xs"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-700 font-mono text-xs font-black text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 overflow-x-auto">
                      <div className="math-inline text-[15px] font-medium text-slate-950">
                        <MarkdownMath content={q.promptBody} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setPhase('grading')}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-black text-white shadow-sm transition hover:bg-teal-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>解き終わった！答え合わせをする</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'grading' && (
            <div className="space-y-5">
              {/* Score Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-teal-300 bg-gradient-to-r from-teal-50 via-white to-indigo-50 p-4">
                <div>
                  <div className="text-xs font-bold text-slate-500">
                    模試 自己採点（経過時間 {formatClock(elapsedSec)}）
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-black text-slate-900">
                      {correctCount} / {questions.length}
                    </span>
                    <span className="text-xs font-bold text-slate-500">問正解</span>
                    <span
                      className={`rounded-lg px-2 py-0.5 font-mono text-base font-black ${
                        accuracy >= 80
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {accuracy}%
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      （丸付け済 {markedCount}/{questions.length}）
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {wrongQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => startExam(wrongQuestions)}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-black text-white hover:bg-rose-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>×の{wrongQuestions.length}問だけ解き直す</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startExam()}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-50"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>別の問題で再挑戦</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('setup')}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    条件変更
                  </button>
                </div>
              </div>

              {/* Per-Question Answer & 〇/× Marking */}
              <div className="space-y-2.5">
                {questions.map((q, idx) => {
                  const mark = marks[idx];
                  return (
                    <div
                      key={`grade-${q.id}`}
                      className={`rounded-xl border-[1.5px] p-3.5 transition ${
                        mark === 'correct'
                          ? 'border-emerald-400 bg-emerald-50/40'
                          : mark === 'wrong'
                            ? 'border-rose-400 bg-rose-50/40'
                            : 'border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-700 font-mono text-xs font-black text-white">
                            {idx + 1}
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            STEP {q.stepNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-700">{q.stepTitle}</span>
                          {q.primeTag && (
                            <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-900">
                              {q.primeTag}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMarks((p) => ({ ...p, [idx]: 'correct' }))}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
                              mark === 'correct'
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>〇 正解</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMarks((p) => ({ ...p, [idx]: 'wrong' }))}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
                              mark === 'wrong'
                                ? 'bg-rose-600 text-white'
                                : 'border border-rose-300 bg-white text-rose-700 hover:bg-rose-50'
                            }`}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>× 間違い</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                          <div className="mb-0.5 text-[10px] font-bold text-slate-400">問題</div>
                          <div className="math-inline overflow-x-auto">
                            <MarkdownMath content={q.promptBody} />
                          </div>
                        </div>
                        <div className="rounded-lg border border-teal-200 bg-[#F0FDFA] px-3 py-2 text-xs font-bold text-slate-950">
                          <div className="mb-0.5 text-[10px] font-black text-teal-700">答え</div>
                          <div className="math-inline overflow-x-auto">
                            <MarkdownMath content={q.answer} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Weak-Unit Summary with Jump Links */}
              {stepBreakdown.some((s) => s.wrong > 0) && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                  <div className="text-xs font-black text-amber-950">
                    間違えた単元の復習リスト（優先してやり直そう）
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {stepBreakdown
                      .filter((s) => s.wrong > 0)
                      .map((s) => (
                        <div
                          key={s.stepId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="mr-2 font-mono font-black text-teal-800">
                              STEP {s.stepNumber}
                            </span>
                            <span className="font-bold text-slate-800">{s.stepTitle}</span>
                            <span className="ml-2 font-mono text-[11px] font-bold text-rose-700">
                              × {s.wrong}問
                            </span>
                          </div>
                          {onJumpToStep && (
                            <button
                              type="button"
                              onClick={() => {
                                onJumpToStep(s.stepId);
                                onClose();
                              }}
                              className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-800"
                            >
                              このSTEPを開く
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
