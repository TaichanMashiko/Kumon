import { Calendar, CheckCircle2, Flag, Pencil, Target, Trophy, AlertCircle } from 'lucide-react';
import { computeGoalPace, formatGoalDateJa } from '../lib/goalCalculator';
import type { StudentProgress } from '../types/curriculum';

interface StudentGoalCardProps {
  progress: StudentProgress;
  onOpenGoalModal: () => void;
}

/**
 * 「いつまでにどこまで」の目標から、
 * 「今日は STEP ○○ まで進めると目標達成！」が一目でわかる生徒用ゴールナビカード
 */
export function StudentGoalCard({ progress, onOpenGoalModal }: StudentGoalCardProps) {
  const pace = computeGoalPace(progress);

  // 未設定時：シンプル＆目立つ1行の目標設定バー
  if (!pace) {
    return (
      <section
        aria-label="学習目標の設定"
        className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-teal-300 bg-white/90 px-4 py-3 shadow-2xs"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Target className="h-4.5 w-4.5" />
          </span>
          <div>
            <div className="text-xs font-black text-slate-900">
              「いつまでに・どこまで」の目標を設定しよう！
            </div>
            <p className="text-[11px] text-slate-500">
              目標を決めると「今日はどこまで進めれば達成できるか」が毎日自動で表示されます
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenGoalModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
        >
          <Target className="h-3.5 w-3.5" />
          <span>目標を設定する</span>
        </button>
      </section>
    );
  }

  // 状態に応じたカラーテーマ（目標達成 / 今日のノルマ達成 / 期限超過 / 通常進行中）
  const tone = pace.isGoalAchieved
    ? {
        box: 'border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50',
        pill: 'bg-amber-500 text-white',
        bar: 'bg-gradient-to-r from-amber-400 to-orange-500',
        headlineColor: 'text-amber-950',
      }
    : pace.isTodayGoalMet
    ? {
        box: 'border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-white',
        pill: 'bg-emerald-600 text-white',
        bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
        headlineColor: 'text-emerald-950',
      }
    : pace.isOverdue
    ? {
        box: 'border-rose-300 bg-gradient-to-r from-rose-50 via-orange-50/70 to-white',
        pill: 'bg-rose-600 text-white',
        bar: 'bg-gradient-to-r from-rose-500 to-amber-500',
        headlineColor: 'text-rose-950',
      }
    : {
        box: 'border-teal-300/90 bg-gradient-to-r from-teal-50/90 via-white to-sky-50/60',
        pill: 'bg-teal-700 text-white',
        bar: 'bg-gradient-to-r from-teal-600 via-emerald-500 to-cyan-500',
        headlineColor: 'text-slate-950',
      };

  return (
    <section
      aria-label="今日の学習ゴールナビ"
      className={`mb-5 rounded-2xl border-2 px-4 py-3.5 shadow-xs transition ${tone.box}`}
    >
      {/* Top Row: 一目でわかる「今日のゴール」ヘッドライン */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide ${tone.pill}`}
            >
              {pace.isGoalAchieved ? (
                <>
                  <Trophy className="h-3 w-3" />
                  目標達成!!
                </>
              ) : pace.isTodayGoalMet ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  今日の目標クリア!!
                </>
              ) : pace.isOverdue ? (
                <>
                  <AlertCircle className="h-3 w-3" />
                  期限から {pace.overdueDays}日超過
                </>
              ) : (
                <>
                  <Target className="h-3 w-3" />
                  今日のゴール
                </>
              )}
            </span>

            {pace.goal.label && (
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200">
                {pace.goal.label}
              </span>
            )}

            {!pace.isGoalAchieved && (
              <span className="font-mono text-[11px] font-extrabold text-teal-800">
                1日 {pace.dailyQuota} STEPペース
              </span>
            )}
          </div>

          {/* 最も伝えたいメッセージ：「今日は ○○ まで進めると目標達成！」 */}
          <div className={`mt-1.5 text-sm font-black leading-snug sm:text-base ${tone.headlineColor}`}>
            {pace.isGoalAchieved ? (
              <span>
                目標の <span className="font-mono">STEP {pace.targetStepNumber}</span>「
                {pace.targetTitle}」まで完全クリア！次の目標を設定しよう！
              </span>
            ) : pace.isTodayGoalMet ? (
              <span>
                今日のノルマ（
                <span className="font-mono">STEP {pace.todayTargetStepNumber}</span>
                まで・今日 {pace.todayClearedCount} STEP 合格）を達成！このまま貯金を作ろう！
              </span>
            ) : (
              <span>
                今日は{' '}
                <span className="inline-block rounded-lg bg-teal-700 px-2 py-0.5 font-mono text-white shadow-2xs">
                  STEP {pace.todayTargetStepNumber}
                </span>{' '}
                「{pace.todayTargetTitle}」まで進めると目標達成！
                <span className="ml-1.5 inline-block rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-black text-amber-900">
                  今日あと {pace.todayRemainingSteps} STEP
                </span>
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGoalModal}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-teal-600 hover:text-teal-800"
          title="目標日・目標ステップを変更する"
        >
          <Pencil className="h-3 w-3" />
          <span>{pace.isGoalAchieved ? '次の目標を設定' : '目標変更'}</span>
        </button>
      </div>

      {/* Bottom Row: 最終目標の進捗バー＆期限情報 */}
      <div className="mt-3 space-y-1.5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-slate-200/80">
          <div
            className={`ms-shimmer relative h-full rounded-full transition-all duration-500 ${tone.bar}`}
            style={{ width: `${Math.max(3, pace.goalProgressPercent)}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-slate-400" />
              目標日：
              <strong className="font-mono text-slate-800">
                {formatGoalDateJa(pace.goal.targetDate)}
              </strong>
              {!pace.isGoalAchieved && !pace.isOverdue && (
                <span className="text-teal-800">（今日含めあと {pace.daysRemaining}日）</span>
              )}
            </span>
            <span className="hidden text-slate-300 sm:inline">|</span>
            <span className="inline-flex items-center gap-1">
              <Flag className="h-3 w-3 text-slate-400" />
              最終目標：
              {pace.isMultiRange ? (
                <strong className="text-slate-800">
                  {pace.rangeBreakdown
                    .map((r) => `${r.label}(S${r.startStepNumber}〜${r.endStepNumber})`)
                    .join(' ＋ ')}
                </strong>
              ) : (
                <>
                  <strong className="font-mono text-slate-800">
                    STEP {pace.targetStepNumber}
                  </strong>
                  （{pace.targetStage}・{pace.targetTitle}）
                </>
              )}
            </span>
          </div>
          <span className="font-mono font-bold text-slate-700">
            {pace.isGoalAchieved
              ? '達成率 100%'
              : `残り ${pace.remainingSteps} STEP（現在 STEP ${pace.currentStepNumber}）`}
          </span>
        </div>
      </div>
    </section>
  );
}
