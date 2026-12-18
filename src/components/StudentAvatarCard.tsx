import { useState } from 'react';
import { Award, Flame, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { ALL_MICRO_STEPS, getStepSummary } from '../lib/contentLoader';
import {
  computeStepPortrait,
  computeStudentRank,
  RANK_TIERS,
  STEP_PORTRAIT_BORDERS,
} from '../lib/rankSystem';
import type { StudentProgress } from '../types/curriculum';
import { RankEmblemSvg } from './RankEmblemSvg';
import { StepPortraitSvg } from './StepPortraitSvg';

export { computeStudentRank, computeStepPortrait, RANK_TIERS, STEP_PORTRAIT_BORDERS };

interface StudentAvatarCardProps {
  studentName: string;
  progress: StudentProgress;
}

function getStartOfThisWeekMs(): number {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

/**
 * 全ステップ達成率20段階ランク（Apex/LoL風）＋解いたステップ数のSTEPポートレート（OW風）＋今週＆全体爆進スタッツ
 */
export function StudentAvatarCard({ studentName, progress }: StudentAvatarCardProps) {
  const [showCatalogModal, setShowCatalogModal] = useState(false);

  const attemptsCount = progress.approvals.length;
  const clearedCount = progress.completedStepIds.length;
  const solvedCount = progress.totalSolvedProblems;
  const totalSteps = ALL_MICRO_STEPS.length;

  // 今週（月曜0:00〜）の解答問題数・進んだステップ数
  const weekStartMs = getStartOfThisWeekMs();
  let weeklySolvedProblems = 0;
  const weeklyPassedSteps = new Set<string>();
  for (const app of progress.approvals) {
    const ts = Date.parse(app.approvedAt);
    if (!Number.isNaN(ts) && ts >= weekStartMs) {
      weeklySolvedProblems += app.totalCount ?? getStepSummary(app.stepId).questionCount;
      if (app.passed) {
        weeklyPassedSteps.add(app.stepId);
      }
    }
  }
  const weeklyClearedCount = weeklyPassedSteps.size;

  const rankInfo = computeStudentRank(progress);
  const portraitInfo = computeStepPortrait(clearedCount);
  const { tier, nextTier, completionPct, progressWithinTierPct, stepsToNextRank } = rankInfo;

  return (
    <>
      <section
        aria-label="ランクエンブレム・STEPポートレート・学習スタッツ"
        className={`relative mb-5 overflow-hidden rounded-2xl border-2 px-4 py-4 transition-all sm:px-5 ${tier.cardClass}`}
      >
        {/* Ambient Aura Orbs (non-interactive) */}
        <div
          className={`pointer-events-none absolute -top-12 -right-10 h-44 w-44 rounded-full blur-3xl ${tier.auraClass} ms-aura`}
        />
        <div
          className={`pointer-events-none absolute -bottom-14 -left-10 h-40 w-40 rounded-full blur-3xl ${tier.auraClass} ms-aura`}
        />

        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center">
          {/* LEFT PAIR: 20-Tier Apex/LoL Rank Emblem + Overwatch-style STEP Portrait */}
          <div className="flex items-center justify-center gap-3 sm:justify-start">
            {/* 1. 20-Tier Rank Emblem (by % of all steps) */}
            <div className="relative flex flex-col items-center">
              <div
                className={`pointer-events-none absolute inset-0 rounded-full blur-xl ${tier.auraClass} ms-aura`}
              />
              <div className="relative">
                <RankEmblemSvg rank={tier.rank} className="h-22 w-22 sm:h-24 sm:w-24" />
                <span
                  className={`absolute -right-1 -bottom-0.5 rounded-full px-2 py-0.5 text-[10px] font-black tracking-wide shadow-md ${tier.rankPillClass}`}
                >
                  RANK {tier.rank}
                </span>
              </div>
              <span
                className={`mt-1 text-[10px] font-extrabold tracking-wider uppercase ${
                  tier.isDarkTheme ? 'text-white/75' : 'text-slate-600'
                }`}
              >
                {tier.codeEn}
              </span>
            </div>

            {/* 2. Overwatch-Style STEP Portrait (by total solved steps) */}
            <div className="relative flex flex-col items-center">
              <div className="relative">
                <StepPortraitSvg
                  solvedSteps={clearedCount}
                  studentName={studentName}
                  className="h-22 w-22 sm:h-24 sm:w-24"
                />
              </div>
              <span
                className={`mt-1 text-[10px] font-extrabold ${
                  tier.isDarkTheme ? 'text-amber-200/90' : 'text-slate-600'
                }`}
              >
                {portraitInfo.border.nameJa}
                {portraitInfo.stars > 0 ? ` ★${portraitInfo.stars}` : ''}
              </span>
            </div>
          </div>

          {/* RIGHT CONTENT: Identity, Percentage Rank Bar, and Big Dopamine Stats */}
          <div className="min-w-0 flex-1">
            {/* Top Header Row: Student Name + Rank Badge + Streak + Rank Catalog Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                  className={`text-base font-black tracking-tight ${
                    tier.isDarkTheme ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {studentName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black tracking-wide ${tier.badgeClass}`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Rank {tier.rank}/20・{tier.nameJa}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-black ${
                    tier.isDarkTheme
                      ? 'bg-white/15 text-amber-200'
                      : 'bg-slate-900/8 text-slate-700'
                  }`}
                >
                  全制覇 {completionPct.toFixed(1)}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {progress.streakCount >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
                    <Flame className="h-3.5 w-3.5" />
                    {progress.streakCount}連続!
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(true)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    tier.isDarkTheme
                      ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                      : 'border border-slate-300/80 bg-white/85 text-slate-700 hover:bg-white'
                  }`}
                  title="全20ランク＆STEPポートレート一覧を見る"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>ランク一覧</span>
                </button>
              </div>
            </div>

            {/* Shimmering Next-Rank Progress Gauge (% based) */}
            <div className="mt-2.5 space-y-1">
              <div className="flex items-center gap-3">
                <div
                  className={`relative h-3.5 flex-1 overflow-hidden rounded-full ring-1 ${
                    tier.isDarkTheme
                      ? 'bg-black/45 ring-white/25'
                      : 'bg-white/90 ring-slate-300/80'
                  }`}
                >
                  <div
                    className={`ms-shimmer relative h-full rounded-full transition-all duration-700 ${tier.barClass}`}
                    style={{ width: `${Math.max(3, progressWithinTierPct)}%` }}
                  />
                </div>
                <span
                  className={`shrink-0 text-xs font-extrabold tabular-nums ${
                    tier.isDarkTheme ? 'text-amber-200' : 'text-slate-700'
                  }`}
                >
                  {nextTier
                    ? `次「${nextTier.nameJa}」まであと ${stepsToNextRank} STEP`
                    : '全ステップ制覇・神域到達!!'}
                </span>
              </div>
              <div
                className={`flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold ${
                  tier.isDarkTheme ? 'text-white/65' : 'text-slate-500'
                }`}
              >
                <span>
                  {tier.subtitle}（全{totalSteps}ステップ中 {clearedCount}ステップ完了）
                </span>
                <span>
                  STEPポートレート：
                  {portraitInfo.stepsToNextMilestone > 0
                    ? `次「${portraitInfo.nextMilestoneLabel}」まであと ${portraitInfo.stepsToNextMilestone} STEP`
                    : '最高神域枠 MAX!!'}
                </span>
              </div>
            </div>

            {/* HIGH-IMPACT STATS: 今週の爆進 vs 全体（累計）レジェンド */}
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {/* 今週の記録 */}
              <div
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 ${tier.statBoxClass}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black tracking-wide shadow-xs ${tier.weekChipClass}`}
                  >
                    <Zap className="h-3 w-3" />
                    今週
                  </span>
                  <div className="leading-tight">
                    <div className="text-[10px] font-bold opacity-75">解いた問題</div>
                    <div className="flex items-baseline gap-0.5">
                      <span
                        className={`text-2xl font-black tabular-nums leading-none ${tier.accentNumClass}`}
                      >
                        {weeklySolvedProblems.toLocaleString()}
                      </span>
                      <span className="text-xs font-bold">問</span>
                    </div>
                  </div>
                </div>

                <div className="border-l border-current/15 pl-3 text-right leading-tight">
                  <div className="text-[10px] font-bold opacity-75">進んだステップ</div>
                  <div className="flex items-baseline justify-end gap-0.5">
                    <span className="text-xl font-black tabular-nums leading-none">
                      +{weeklyClearedCount}
                    </span>
                    <span className="text-[11px] font-bold">STEP</span>
                  </div>
                </div>
              </div>

              {/* 全体（累計）の記録 */}
              <div
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 ${tier.statBoxClass}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black tracking-wide shadow-xs ${tier.totalChipClass}`}
                  >
                    <Trophy className="h-3 w-3" />
                    全体
                  </span>
                  <div className="leading-tight">
                    <div className="text-[10px] font-bold opacity-75">累計解答数</div>
                    <div className="flex items-baseline gap-0.5">
                      <span
                        className={`text-2xl font-black tabular-nums leading-none ${tier.accentNumClass}`}
                      >
                        {solvedCount.toLocaleString()}
                      </span>
                      <span className="text-xs font-bold">問</span>
                    </div>
                  </div>
                </div>

                <div className="border-l border-current/15 pl-3 text-right leading-tight">
                  <div className="text-[10px] font-bold opacity-75">完全クリア</div>
                  <div className="flex items-baseline justify-end gap-0.5">
                    <span className="text-xl font-black tabular-nums leading-none">
                      {clearedCount}
                    </span>
                    <span className="text-[11px] font-bold">STEP</span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-semibold opacity-70">
                    挑戦 {attemptsCount} 回
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 全20ランク＆OW風STEPポートレート図鑑モーダル */}
      {showCatalogModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="全20ランク＆STEPポートレート一覧"
          onClick={() => setShowCatalogModal(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div>
                <h2 className="text-base font-black tracking-tight text-white">
                  全20ランク＆STEPポートレート図鑑
                </h2>
                <p className="text-[11px] text-slate-400">
                  ランクは全{totalSteps}ステップの達成率（%）、ポートレート枠は解いたステップ数で進化します
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalogModal(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="閉じる"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {/* 20 Ranks Grid */}
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
                  RANK EMBLEMS（全20段階・達成率%別）
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {RANK_TIERS.map((rt) => {
                    const isCurrent = rt.rank === tier.rank;
                    const isUnlocked = rt.rank <= tier.rank;
                    return (
                      <div
                        key={rt.rank}
                        className={`relative flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                          isCurrent
                            ? 'border-amber-300 bg-amber-400/15 ring-2 ring-amber-300/60'
                            : isUnlocked
                            ? 'border-slate-700 bg-slate-900/90'
                            : 'border-slate-800/80 bg-slate-900/45 opacity-80'
                        }`}
                      >
                        {isCurrent && (
                          <span className="absolute -top-2 rounded-full bg-amber-300 px-2 py-0.5 text-[9px] font-black text-slate-950">
                            NOW
                          </span>
                        )}
                        <RankEmblemSvg rank={rt.rank} className="h-16 w-16" />
                        <div className="mt-1 text-[10px] font-mono font-bold text-slate-400">
                          Rank {rt.rank}・{rt.minPct}%〜
                        </div>
                        <div className="text-xs font-black text-white">{rt.nameJa}</div>
                        <div className="text-[9px] font-bold tracking-wider text-slate-400">
                          {rt.codeEn}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 7 OW-Style Portrait Borders */}
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
                  STEP PORTRAIT BORDERS（解いたステップ数・★1〜★5昇格）
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                  {STEP_PORTRAIT_BORDERS.map((pb) => {
                    const isCurrentBorder = pb.id === portraitInfo.border.id;
                    const sampleSteps = pb.minSteps === 0 ? 40 : pb.minSteps + pb.starInterval * 3;
                    return (
                      <div
                        key={pb.id}
                        className={`flex flex-col items-center rounded-xl border p-2.5 text-center ${
                          isCurrentBorder
                            ? 'border-cyan-300 bg-cyan-400/15 ring-2 ring-cyan-300/60'
                            : 'border-slate-800 bg-slate-900/80'
                        }`}
                      >
                        <StepPortraitSvg
                          solvedSteps={sampleSteps}
                          studentName={studentName}
                          className="h-16 w-16"
                        />
                        <div className="mt-1 text-xs font-black text-white">{pb.nameJa}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {pb.minSteps}〜
                          {Number.isFinite(pb.maxStepsExclusive)
                            ? `${pb.maxStepsExclusive - 1}`
                            : ''}
                          STEP
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
