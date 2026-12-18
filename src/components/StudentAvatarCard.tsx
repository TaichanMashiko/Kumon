import { useEffect, useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Flame,
  Globe,
  Lock,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { getStepSummary } from '../lib/contentLoader';
import {
  computeStepPortrait,
  computeStudentRank,
  RANK_TIERS,
  STEP_PORTRAIT_BORDERS,
} from '../lib/rankSystem';
import type { StudentStandingsSummary } from '../lib/standings';
import type { StudentProgress } from '../types/curriculum';
import { RankEmblemSvg } from './RankEmblemSvg';
import { StepPortraitSvg } from './StepPortraitSvg';

export { computeStudentRank, computeStepPortrait, RANK_TIERS, STEP_PORTRAIT_BORDERS };

const STATUS_COLLAPSED_STORAGE_KEY = 'mathstep_student_status_collapsed_v1';

interface StudentAvatarCardProps {
  studentName: string;
  progress: StudentProgress;
  standings?: StudentStandingsSummary | null;
}

function getStartOfThisWeekMs(): number {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

function loadCollapsedPreference(): boolean {
  try {
    return localStorage.getItem(STATUS_COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * 格納・表示トグル付き（状態永続化）の生徒ステータスヒーローカード
 * 情報量を極限まで絞り、ランク・達成率%・次ランクまでの残ステップ・今週＆全体スタッツのみを明快に表示
 */
export function StudentAvatarCard({
  studentName,
  progress,
  standings,
}: StudentAvatarCardProps) {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => loadCollapsedPreference());
  const [showCollectionModal, setShowCollectionModal] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STATUS_COLLAPSED_STORAGE_KEY, String(isCollapsed));
    } catch {
      // Ignore storage errors
    }
  }, [isCollapsed]);

  const attemptsCount = progress.approvals.length;
  const clearedCount = progress.completedStepIds.length;
  const solvedCount = progress.totalSolvedProblems;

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
  const currentBorderIdx = STEP_PORTRAIT_BORDERS.findIndex(
    (b) => b.id === portraitInfo.border.id
  );

  return (
    <>
      {isCollapsed ? (
        /* 格納時：1行の超スリムバー（次画面へ進んでもこの状態を維持） */
        <section
          aria-label="ステータスバー（格納中）"
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 transition-all ${tier.cardClass}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${tier.badgeClass}`}
            >
              <Sparkles className="h-3 w-3" />
              Rank {tier.rank}・{tier.nameJa}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                tier.isDarkTheme ? 'bg-white/15 text-amber-200' : 'bg-slate-900/8 text-slate-700'
              }`}
            >
              全制覇 {completionPct.toFixed(1)}%
            </span>
            <span
              className={`hidden font-mono text-[11px] font-bold sm:inline ${
                tier.isDarkTheme ? 'text-white/80' : 'text-slate-600'
              }`}
            >
              今週 {weeklySolvedProblems}問（+{weeklyClearedCount}S）
            </span>
            {standings && (
              <span
                className={`hidden rounded-full px-2 py-0.5 font-mono text-[10px] font-black md:inline ${
                  tier.isDarkTheme
                    ? 'bg-indigo-400/25 text-indigo-100'
                    : 'bg-indigo-100 text-indigo-900'
                }`}
              >
                クラス {standings.classRank}/{standings.classTotal}位 ・ 全体{' '}
                {standings.schoolRank}/{standings.schoolTotal}位
              </span>
            )}
            {progress.streakCount >= 2 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2 py-0.5 text-[10px] font-black text-white">
                <Flame className="h-3 w-3" />
                {progress.streakCount}連続
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              tier.isDarkTheme
                ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                : 'border border-slate-300/80 bg-white/90 text-slate-700 hover:bg-white'
            }`}
            aria-expanded={false}
          >
            <span>ステータス表示</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </section>
      ) : (
        /* 展開時：整理されたスッキリ高視認性ステータスカード */
        <section
          aria-label="ランク・ステータス"
          className={`relative mb-5 overflow-hidden rounded-2xl border-2 px-4 py-4 transition-all sm:px-5 ${tier.cardClass}`}
        >
          {/* Ambient Aura Orbs */}
          <div
            className={`pointer-events-none absolute -top-12 -right-10 h-44 w-44 rounded-full blur-3xl ${tier.auraClass} ms-aura`}
          />
          <div
            className={`pointer-events-none absolute -bottom-14 -left-10 h-40 w-40 rounded-full blur-3xl ${tier.auraClass} ms-aura`}
          />

          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* LEFT: Unified Overwatch-Style STEP Portrait Framing the 20-Tier Rank Icon */}
            <div className="flex flex-col items-center justify-center sm:shrink-0">
              <div className="relative">
                <div
                  className={`pointer-events-none absolute inset-2 rounded-full blur-xl ${tier.auraClass} ms-aura`}
                />
                <StepPortraitSvg
                  rank={tier.rank}
                  solvedSteps={clearedCount}
                  className="h-26 w-26 sm:h-28 sm:w-28"
                />
              </div>
              <span
                className={`mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide ${tier.rankPillClass}`}
              >
                RANK {tier.rank}
              </span>
            </div>

            {/* RIGHT: Clean Identity, Next-Rank Bar Only, and Big Dopamine Stats */}
            <div className="min-w-0 flex-1">
              {/* Top Header Row */}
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
                    {tier.nameJa}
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
                    onClick={() => setShowCollectionModal(true)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                      tier.isDarkTheme
                        ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                        : 'border border-slate-300/80 bg-white/85 text-slate-700 hover:bg-white'
                    }`}
                    title="獲得済みのランク履歴を見る"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>獲得履歴</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCollapsed(true)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                      tier.isDarkTheme
                        ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                        : 'border border-slate-300/80 bg-white/85 text-slate-700 hover:bg-white'
                    }`}
                    title="ステータスを格納して問題を広く表示"
                    aria-expanded={true}
                  >
                    <span>格納</span>
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Next-Rank Progress Gauge Only (No cluttered subtitle or portrait-next text!) */}
              <div className="mt-2.5 flex items-center gap-3">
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
                    ? `次のランク（Rank ${nextTier.rank}）まであと ${stepsToNextRank} STEP`
                    : '全ステップ制覇・最高ランク到達!!'}
                </span>
              </div>

              {/* HIGH-IMPACT STATS: 今週 vs 全体（累計） */}
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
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

              {/* 匿名立ち位置パネル（クラス内 / 学校全体・名前非表示） */}
              {standings && (
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {/* クラス内の立ち位置 */}
                  <div
                    className={`rounded-xl border px-3.5 py-2 ${tier.statBoxClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-black">
                        <Users className="h-3.5 w-3.5 opacity-80" />
                        <span>{standings.classGroup} の立ち位置</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-black ${
                          tier.isDarkTheme
                            ? 'bg-amber-300/25 text-amber-200'
                            : 'bg-teal-100 text-teal-900'
                        }`}
                      >
                        上位 {standings.classTopPercent}%
                      </span>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1">
                        <span
                          className={`text-xl font-black tabular-nums leading-none ${tier.accentNumClass}`}
                        >
                          {standings.classRank}
                        </span>
                        <span className="text-[11px] font-bold opacity-80">
                          位 / {standings.classTotal}人
                        </span>
                      </div>
                      <span className="font-mono text-[10px] font-semibold opacity-75">
                        平均 {standings.classAvgSteps}S ・ 最高 {standings.classMaxSteps}S
                      </span>
                    </div>

                    {/* クラス内進捗ポジションバー（平均位置マーカー付き） */}
                    {(() => {
                      const denom = Math.max(1, standings.classMaxSteps, standings.myCompletedCount);
                      const myPct = Math.min(100, Math.max(4, Math.round((standings.myCompletedCount / denom) * 100)));
                      const avgPct = Math.min(100, Math.max(2, Math.round((standings.classAvgSteps / denom) * 100)));
                      return (
                        <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-current/12">
                          <div
                            className={`h-full rounded-full ${tier.barClass}`}
                            style={{ width: `${myPct}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-amber-500"
                            style={{ left: `${avgPct}%` }}
                            title={`クラス平均：${standings.classAvgSteps} STEP`}
                          />
                        </div>
                      );
                    })()}

                    <div className="mt-1 flex items-center justify-between text-[10px] font-semibold opacity-75">
                      <span>
                        {standings.stepsToNextClassRank !== null
                          ? `あと ${standings.stepsToNextClassRank} STEP でクラス順位UP！`
                          : standings.classTotal > 1
                          ? '👑 現在クラス1位！'
                          : '匿名集計中'}
                      </span>
                      <span>今週クラス計 {standings.classWeeklySolved.toLocaleString()}問</span>
                    </div>
                  </div>

                  {/* 学校全体の立ち位置 */}
                  <div
                    className={`rounded-xl border px-3.5 py-2 ${tier.statBoxClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-black">
                        <Globe className="h-3.5 w-3.5 opacity-80" />
                        <span>学校全体での立ち位置</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-black ${
                          tier.isDarkTheme
                            ? 'bg-sky-300/25 text-sky-200'
                            : 'bg-indigo-100 text-indigo-900'
                        }`}
                      >
                        上位 {standings.schoolTopPercent}%
                      </span>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1">
                        <span
                          className={`text-xl font-black tabular-nums leading-none ${tier.accentNumClass}`}
                        >
                          {standings.schoolRank}
                        </span>
                        <span className="text-[11px] font-bold opacity-80">
                          位 / {standings.schoolTotal}人
                        </span>
                      </div>
                      <span className="font-mono text-[10px] font-semibold opacity-75">
                        全体平均 {standings.schoolAvgSteps}S ・ 最高 {standings.schoolMaxSteps}S
                      </span>
                    </div>

                    {(() => {
                      const denom = Math.max(1, standings.schoolMaxSteps, standings.myCompletedCount);
                      const myPct = Math.min(100, Math.max(4, Math.round((standings.myCompletedCount / denom) * 100)));
                      const avgPct = Math.min(100, Math.max(2, Math.round((standings.schoolAvgSteps / denom) * 100)));
                      return (
                        <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-current/12">
                          <div
                            className={`h-full rounded-full ${tier.barClass}`}
                            style={{ width: `${myPct}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-amber-500"
                            style={{ left: `${avgPct}%` }}
                            title={`学校全体平均：${standings.schoolAvgSteps} STEP`}
                          />
                        </div>
                      );
                    })()}

                    <div className="mt-1 flex items-center justify-between text-[10px] font-semibold opacity-75">
                      <span>※ 個人名非表示（完全匿名）</span>
                      <span>今週全体 {standings.schoolWeeklySolved.toLocaleString()}問</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ネタバレ厳禁！獲得済みのみ表示し、未解放は「🔒 ???」で秘密にするコレクションモーダル */}
      {showCollectionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="獲得済みランク＆ポートレート履歴"
          onClick={() => setShowCollectionModal(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div>
                <h2 className="text-base font-black tracking-tight text-white">
                  獲得済みコレクション
                </h2>
                <p className="text-[11px] text-slate-400">
                  解放済み：{tier.rank} / {RANK_TIERS.length} ランク ・ 未解放のアイコンは到達してからのお楽しみ！
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCollectionModal(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="閉じる"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
                  RANK EMBLEMS（解放済み {tier.rank} / 20）
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {RANK_TIERS.map((rt) => {
                    const isUnlocked = rt.rank <= tier.rank;
                    const isCurrent = rt.rank === tier.rank;
                    if (!isUnlocked) {
                      return (
                        <div
                          key={rt.rank}
                          className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-center"
                        >
                          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-slate-700 bg-slate-950/80 text-slate-600">
                            <Lock className="h-5 w-5" />
                          </div>
                          <div className="mt-1.5 font-mono text-[10px] font-bold text-slate-500">
                            Rank {rt.rank}・{rt.minPct}%〜
                          </div>
                          <div className="text-xs font-black text-slate-600">???</div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={rt.rank}
                        className={`relative flex flex-col items-center rounded-xl border p-2.5 text-center ${
                          isCurrent
                            ? 'border-amber-300 bg-amber-400/15 ring-2 ring-amber-300/60'
                            : 'border-slate-700 bg-slate-900/90'
                        }`}
                      >
                        {isCurrent && (
                          <span className="absolute -top-2 rounded-full bg-amber-300 px-2 py-0.5 text-[9px] font-black text-slate-950">
                            NOW
                          </span>
                        )}
                        <RankEmblemSvg rank={rt.rank} className="h-14 w-14" />
                        <div className="mt-1 font-mono text-[10px] font-bold text-slate-400">
                          Rank {rt.rank}・{rt.minPct}%〜
                        </div>
                        <div className="text-xs font-black text-white">{rt.nameJa}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
                  STEP PORTRAIT FRAMES（解放済み {currentBorderIdx + 1} / {STEP_PORTRAIT_BORDERS.length}）
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {STEP_PORTRAIT_BORDERS.map((pb, idx) => {
                    const isUnlocked = idx <= currentBorderIdx;
                    const isCurrent = idx === currentBorderIdx;
                    if (!isUnlocked) {
                      return (
                        <div
                          key={pb.id}
                          className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-center"
                        >
                          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-slate-700 bg-slate-950/80 text-slate-600">
                            <Lock className="h-5 w-5" />
                          </div>
                          <div className="mt-1.5 text-xs font-black text-slate-600">???</div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {pb.minSteps} STEP〜
                          </div>
                        </div>
                      );
                    }
                    const previewSteps = isCurrent ? clearedCount : pb.maxStepsExclusive - 1;
                    return (
                      <div
                        key={pb.id}
                        className={`relative flex flex-col items-center rounded-xl border p-2.5 text-center ${
                          isCurrent
                            ? 'border-cyan-300 bg-cyan-400/15 ring-2 ring-cyan-300/60'
                            : 'border-slate-700 bg-slate-900/90'
                        }`}
                      >
                        {isCurrent && (
                          <span className="absolute -top-2 rounded-full bg-cyan-300 px-2 py-0.5 text-[9px] font-black text-slate-950">
                            NOW
                          </span>
                        )}
                        <StepPortraitSvg
                          rank={tier.rank}
                          solvedSteps={previewSteps}
                          className="h-18 w-18"
                        />
                        <div className="mt-1 font-mono text-[10px] font-bold text-slate-300">
                          {pb.minSteps} STEP〜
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
