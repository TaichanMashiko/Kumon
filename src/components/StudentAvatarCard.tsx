import { Flame, Sparkles, Trophy, Zap } from 'lucide-react';
import { getStepSummary } from '../lib/contentLoader';
import type { StudentProgress } from '../types/curriculum';

interface StudentAvatarCardProps {
  studentName: string;
  progress: StudentProgress;
}

export interface CharacterTier {
  minLevel: number;
  maxLabel: string;
  title: string;
  subtitle: string;
  stageKey: 'egg' | 'chick' | 'owl' | 'scholar' | 'star' | 'sage';
  isDarkTheme: boolean;
  cardClass: string;
  auraClass: string;
  badgeClass: string;
  rankPillClass: string;
  barClass: string;
  statBoxClass: string;
  weekChipClass: string;
  totalChipClass: string;
  accentNumClass: string;
}

export const CHARACTER_TIERS: CharacterTier[] = [
  {
    minLevel: 1,
    maxLabel: 'Rank 1〜2',
    title: 'めばえのタマゴ',
    subtitle: 'はじまりの輝き',
    stageKey: 'egg',
    isDarkTheme: false,
    cardClass:
      'border-emerald-300/90 bg-gradient-to-br from-emerald-50 via-teal-50 to-lime-50 shadow-[0_6px_24px_rgba(16,185,129,0.16)]',
    auraClass: 'bg-emerald-300/45',
    badgeClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm',
    rankPillClass: 'bg-emerald-900 text-emerald-100 ring-2 ring-emerald-300',
    barClass: 'bg-gradient-to-r from-emerald-500 via-teal-400 to-lime-400',
    statBoxClass: 'bg-white/90 border-emerald-200/80 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white',
    totalChipClass: 'bg-slate-800 text-white',
    accentNumClass: 'text-emerald-700',
  },
  {
    minLevel: 3,
    maxLabel: 'Rank 3〜5',
    title: '爆炎ひよこチャレンジャー',
    subtitle: '燃え上がる挑戦魂',
    stageKey: 'chick',
    isDarkTheme: false,
    cardClass:
      'border-amber-400/90 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-100/80 shadow-[0_6px_28px_rgba(245,158,11,0.22)]',
    auraClass: 'bg-amber-400/50',
    badgeClass: 'bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-white shadow-sm',
    rankPillClass: 'bg-orange-950 text-amber-200 ring-2 ring-amber-400',
    barClass: 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-400',
    statBoxClass: 'bg-white/92 border-amber-300/80 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-orange-600 to-amber-500 text-white',
    totalChipClass: 'bg-amber-950 text-amber-100',
    accentNumClass: 'text-orange-600',
  },
  {
    minLevel: 6,
    maxLabel: 'Rank 6〜9',
    title: '疾風のふくろうナイト',
    subtitle: '覚醒する翼と眼光',
    stageKey: 'owl',
    isDarkTheme: false,
    cardClass:
      'border-cyan-400/90 bg-gradient-to-br from-teal-50 via-cyan-50 to-sky-100 shadow-[0_8px_30px_rgba(6,182,212,0.24)]',
    auraClass: 'bg-cyan-400/50',
    badgeClass: 'bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-500 text-white shadow-sm',
    rankPillClass: 'bg-cyan-950 text-cyan-200 ring-2 ring-cyan-300',
    barClass: 'bg-gradient-to-r from-teal-500 via-cyan-400 to-sky-400',
    statBoxClass: 'bg-white/92 border-cyan-300/80 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-teal-600 to-cyan-500 text-white',
    totalChipClass: 'bg-slate-900 text-cyan-100',
    accentNumClass: 'text-teal-700',
  },
  {
    minLevel: 10,
    maxLabel: 'Rank 10〜14',
    title: '雷鳴の賢者ドクター',
    subtitle: '稲妻を操る知の覇者',
    stageKey: 'scholar',
    isDarkTheme: true,
    cardClass:
      'border-sky-400/80 bg-gradient-to-br from-slate-900 via-indigo-950 to-sky-950 text-white shadow-[0_10px_36px_rgba(56,189,248,0.3)]',
    auraClass: 'bg-sky-400/55',
    badgeClass: 'bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 text-white shadow-[0_0_14px_rgba(56,189,248,0.6)]',
    rankPillClass: 'bg-sky-400 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400',
    statBoxClass: 'bg-slate-900/75 border-sky-400/40 text-sky-100',
    weekChipClass: 'bg-gradient-to-r from-sky-400 to-cyan-400 text-slate-950',
    totalChipClass: 'bg-indigo-500/40 text-sky-100 border border-indigo-300/40',
    accentNumClass: 'text-sky-300',
  },
  {
    minLevel: 15,
    maxLabel: 'Rank 15〜20',
    title: '銀河の星詠みエンペラー',
    subtitle: '宇宙の真理を統べる皇帝',
    stageKey: 'star',
    isDarkTheme: true,
    cardClass:
      'border-fuchsia-400/80 bg-gradient-to-br from-[#140a2e] via-[#271158] to-[#1a0b3b] text-white shadow-[0_12px_40px_rgba(192,38,211,0.34)]',
    auraClass: 'bg-fuchsia-500/55',
    badgeClass:
      'bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-400 text-white shadow-[0_0_18px_rgba(217,70,239,0.65)]',
    rankPillClass: 'bg-gradient-to-r from-amber-300 to-fuchsia-400 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-fuchsia-500 via-purple-400 to-amber-300',
    statBoxClass: 'bg-white/10 border-fuchsia-300/35 text-purple-100 backdrop-blur-xs',
    weekChipClass: 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white',
    totalChipClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/40',
    accentNumClass: 'text-amber-300',
  },
  {
    minLevel: 21,
    maxLabel: 'Rank 21〜',
    title: '降臨・無限の数学神',
    subtitle: 'GOD OF MATHEMATICS',
    stageKey: 'sage',
    isDarkTheme: true,
    cardClass:
      'border-amber-300 bg-gradient-to-br from-[#1f1202] via-[#3b1d04] to-[#170924] text-white shadow-[0_12px_44px_rgba(251,191,36,0.42)] ring-1 ring-amber-300/60',
    auraClass: 'bg-amber-400/65',
    badgeClass:
      'bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.8)]',
    rankPillClass: 'bg-gradient-to-r from-yellow-200 via-amber-400 to-orange-500 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-amber-400 via-yellow-200 via-pink-400 to-cyan-300',
    statBoxClass: 'bg-black/40 border-amber-300/45 text-amber-50 backdrop-blur-xs',
    weekChipClass: 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950',
    totalChipClass: 'bg-amber-300/20 text-amber-200 border border-amber-300/50',
    accentNumClass: 'text-yellow-300',
  },
];

function getStartOfThisWeekMs(): number {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

export function computeStudentRank(progress: StudentProgress): {
  charRank: number;
  progressPercent: number;
  tier: CharacterTier;
  totalXp: number;
} {
  const attemptsCount = progress.approvals.length;
  const clearedCount = progress.completedStepIds.length;
  const solvedCount = progress.totalSolvedProblems;
  const notesCount = progress.confusionNotes.length;

  const totalXp =
    clearedCount * 100 +
    attemptsCount * 40 +
    solvedCount * 2 +
    notesCount * 25 +
    progress.streakCount * 15;

  const xpPerRank = 150;
  const charRank = Math.floor(totalXp / xpPerRank) + 1;
  const xpInCurrentRank = totalXp % xpPerRank;
  const progressPercent = Math.min(100, Math.round((xpInCurrentRank / xpPerRank) * 100));
  const tier =
    [...CHARACTER_TIERS].reverse().find((t) => charRank >= t.minLevel) ??
    CHARACTER_TIERS[0];

  return { charRank, progressPercent, tier, totalXp };
}

function CharacterAvatarSvg({ stageKey }: { stageKey: CharacterTier['stageKey'] }) {
  if (stageKey === 'egg') {
    return (
      <svg viewBox="0 0 88 88" className="h-20 w-20 drop-shadow-md" aria-hidden="true">
        <defs>
          <radialGradient id="eggGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.1" />
          </radialGradient>
          <linearGradient id="eggShell" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <circle cx="44" cy="44" r="40" fill="url(#eggGlow)" stroke="#34D399" strokeWidth="2.2" />
        <g className="ms-float">
          <ellipse cx="44" cy="49" rx="19" ry="23" fill="url(#eggShell)" stroke="#D97706" strokeWidth="2.4" />
          <path d="M29 45 L37 39 L44 46 L51 38 L59 45" fill="none" stroke="#10B981" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="37" cy="54" r="2.6" fill="#0F172A" />
          <circle cx="51" cy="54" r="2.6" fill="#0F172A" />
          <circle cx="38" cy="53" r="0.9" fill="#FFFFFF" />
          <circle cx="52" cy="53" r="0.9" fill="#FFFFFF" />
          <path d="M40 59 Q44 63 48 59" fill="none" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
        </g>
        <path d="M18 22 L20 16 L22 22 L28 24 L22 26 L20 32 L18 26 L12 24 Z" fill="#FBBF24" className="ms-twinkle" />
        <path d="M68 18 L69.5 14 L71 18 L75 19.5 L71 21 L69.5 25 L68 21 L64 19.5 Z" fill="#34D399" className="ms-twinkle" />
      </svg>
    );
  }

  if (stageKey === 'chick') {
    return (
      <svg viewBox="0 0 88 88" className="h-20 w-20 drop-shadow-md" aria-hidden="true">
        <defs>
          <radialGradient id="chickAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#FB923C" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#EA580C" stopOpacity="0.1" />
          </radialGradient>
        </defs>
        <circle cx="44" cy="44" r="41" fill="url(#chickAura)" stroke="#F59E0B" strokeWidth="2.4" />
        {/* Flame aura spikes */}
        <path d="M22 62 Q12 42 25 28 Q22 14 38 18 Q44 6 50 18 Q66 14 63 28 Q76 42 66 62 Z" fill="#FB923C" opacity="0.45" />
        <g className="ms-float">
          {/* Blazing crest */}
          <path d="M38 25 Q42 10 47 22 Q52 13 51 27 Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
          {/* Body */}
          <circle cx="44" cy="49" r="21" fill="#FDE047" stroke="#D97706" strokeWidth="2.4" />
          {/* Wings */}
          <path d="M23 48 Q13 42 18 56 Q22 60 27 56" fill="#FACC15" stroke="#D97706" strokeWidth="2" />
          <path d="M65 48 Q75 42 70 56 Q66 60 61 56" fill="#FACC15" stroke="#D97706" strokeWidth="2" />
          {/* Determined eyes */}
          <circle cx="36" cy="46" r="3.2" fill="#0F172A" />
          <circle cx="52" cy="46" r="3.2" fill="#0F172A" />
          <circle cx="37" cy="44.8" r="1.1" fill="#FFFFFF" />
          <circle cx="53" cy="44.8" r="1.1" fill="#FFFFFF" />
          <line x1="31" y1="41" x2="40" y2="43" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="57" y1="41" x2="48" y2="43" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
          {/* Beak & blush */}
          <polygon points="44,49 39,55 49,55" fill="#EA580C" />
          <circle cx="30" cy="52" r="3.2" fill="#F87171" opacity="0.7" />
          <circle cx="58" cy="52" r="3.2" fill="#F87171" opacity="0.7" />
        </g>
        <path d="M16 18 L18 12 L20 18 L26 20 L20 22 L18 28 L16 22 L10 20 Z" fill="#FEF08A" className="ms-twinkle" />
      </svg>
    );
  }

  if (stageKey === 'owl') {
    return (
      <svg viewBox="0 0 88 88" className="h-20 w-20 drop-shadow-md" aria-hidden="true">
        <defs>
          <radialGradient id="owlAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0E7490" stopOpacity="0.15" />
          </radialGradient>
        </defs>
        <circle cx="44" cy="44" r="41" fill="url(#owlAura)" stroke="#06B6D4" strokeWidth="2.4" />
        {/* Wind vortex rings */}
        <circle cx="44" cy="44" r="35" fill="none" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="10 6" className="ms-spin-slow" />
        <g className="ms-float">
          {/* Spread Knight Wings */}
          <path d="M24 44 L8 32 L13 48 L7 58 L25 58 Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.8" />
          <path d="M64 44 L80 32 L75 48 L81 58 L63 58 Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.8" />
          {/* Body */}
          <ellipse cx="44" cy="50" rx="20" ry="22" fill="#0F766E" stroke="#134E4A" strokeWidth="2" />
          {/* Knight Horns / Ear Tufts */}
          <polygon points="27,34 29,16 39,29" fill="#0F766E" stroke="#22D3EE" strokeWidth="1.5" />
          <polygon points="61,34 59,16 49,29" fill="#0F766E" stroke="#22D3EE" strokeWidth="1.5" />
          {/* Chest crest */}
          <ellipse cx="44" cy="58" rx="12" ry="12" fill="#CCFBF1" />
          <polygon points="44,51 48,57 44,63 40,57" fill="#06B6D4" />
          {/* Glowing Eyes */}
          <circle cx="36" cy="41" r="6.5" fill="#ECFEFF" stroke="#06B6D4" strokeWidth="1.8" />
          <circle cx="52" cy="41" r="6.5" fill="#ECFEFF" stroke="#06B6D4" strokeWidth="1.8" />
          <circle cx="36" cy="41" r="3" fill="#0F172A" />
          <circle cx="52" cy="41" r="3" fill="#0F172A" />
          <circle cx="37.2" cy="39.5" r="1.2" fill="#67E8F9" />
          <circle cx="53.2" cy="39.5" r="1.2" fill="#67E8F9" />
          <polygon points="44,44 40,50 48,50" fill="#F59E0B" />
        </g>
      </svg>
    );
  }

  if (stageKey === 'scholar') {
    return (
      <svg viewBox="0 0 88 88" className="h-20 w-20 drop-shadow-[0_0_14px_rgba(56,189,248,0.65)]" aria-hidden="true">
        <defs>
          <radialGradient id="thunderBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#1E3A8A" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0F172A" />
          </radialGradient>
        </defs>
        <circle cx="44" cy="44" r="42" fill="url(#thunderBg)" stroke="#38BDF8" strokeWidth="2.5" />
        {/* Rotating arcane geometry ring */}
        <g className="ms-spin-slow">
          <circle cx="44" cy="44" r="37" fill="none" stroke="#7DD3FC" strokeWidth="1.3" strokeDasharray="5 5" />
          <polygon points="44,8 75,62 13,62" fill="none" stroke="#38BDF8" strokeWidth="1" opacity="0.55" />
          <polygon points="44,80 75,26 13,26" fill="none" stroke="#818CF8" strokeWidth="1" opacity="0.55" />
        </g>
        {/* Crackling lightning bolts */}
        <polyline points="14,24 22,34 16,38 25,50" fill="none" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="74,24 66,34 72,38 63,50" fill="none" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <g className="ms-float">
          <ellipse cx="44" cy="53" rx="19" ry="19" fill="#0F766E" stroke="#38BDF8" strokeWidth="2" />
          <ellipse cx="44" cy="60" rx="11" ry="9" fill="#E0F2FE" />
          {/* Grand Scholar Hat */}
          <polygon points="20,30 44,18 68,30 44,38" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
          <line x1="64" y1="31" x2="64" y2="43" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="64" cy="44" r="2.5" fill="#FACC15" />
          {/* Glowing Neon Spectacles */}
          <circle cx="36" cy="46" r="6.2" fill="#E0F2FE" stroke="#FACC15" strokeWidth="2.2" />
          <circle cx="52" cy="46" r="6.2" fill="#E0F2FE" stroke="#FACC15" strokeWidth="2.2" />
          <line x1="42.2" y1="46" x2="45.8" y2="46" stroke="#FACC15" strokeWidth="2.2" />
          <circle cx="36" cy="46" r="2.6" fill="#0284C7" />
          <circle cx="52" cy="46" r="2.6" fill="#0284C7" />
          <polygon points="44,49 40.5,55 47.5,55" fill="#F59E0B" />
        </g>
      </svg>
    );
  }

  if (stageKey === 'star') {
    return (
      <svg viewBox="0 0 88 88" className="h-20 w-20 drop-shadow-[0_0_18px_rgba(217,70,239,0.75)]" aria-hidden="true">
        <defs>
          <radialGradient id="galaxyBg" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#E879F9" />
            <stop offset="45%" stopColor="#581C87" />
            <stop offset="100%" stopColor="#0F0524" />
          </radialGradient>
        </defs>
        <circle cx="44" cy="44" r="42" fill="url(#galaxyBg)" stroke="#E879F9" strokeWidth="2.6" />
        {/* Orbiting planetary rings */}
        <g className="ms-spin-slow">
          <ellipse cx="44" cy="44" rx="38" ry="15" fill="none" stroke="#FDE047" strokeWidth="1.6" opacity="0.8" transform="rotate(-24 44 44)" />
          <circle cx="14" cy="30" r="3.5" fill="#FDE047" />
          <circle cx="74" cy="58" r="3" fill="#38BDF8" />
        </g>
        <g className="ms-spin-rev">
          <ellipse cx="44" cy="44" rx="36" ry="14" fill="none" stroke="#F0ABFC" strokeWidth="1.4" opacity="0.7" transform="rotate(24 44 44)" />
        </g>
        <g className="ms-float">
          {/* Cosmic Wings */}
          <path d="M24 48 Q6 36 12 62 Q18 68 29 60 Z" fill="#7E22CE" stroke="#F0ABFC" strokeWidth="1.6" />
          <path d="M64 48 Q82 36 76 62 Q70 68 59 60 Z" fill="#7E22CE" stroke="#F0ABFC" strokeWidth="1.6" />
          {/* Emperor Body */}
          <ellipse cx="44" cy="53" rx="19" ry="18" fill="#312E81" stroke="#E879F9" strokeWidth="2" />
          {/* Astral Wizard Hat */}
          <polygon points="22,36 44,10 66,36" fill="#1E1B4B" stroke="#FDE047" strokeWidth="2" />
          <path d="M44 17 L46 23 L52 25 L46 27 L44 33 L42 27 L36 25 L42 23 Z" fill="#FDE047" />
          {/* Glowing Star Eyes */}
          <circle cx="36" cy="47" r="6" fill="#FFFFFF" stroke="#FDE047" strokeWidth="1.6" />
          <circle cx="52" cy="47" r="6" fill="#FFFFFF" stroke="#FDE047" strokeWidth="1.6" />
          <circle cx="36" cy="47" r="3" fill="#A21CAF" />
          <circle cx="52" cy="47" r="3" fill="#A21CAF" />
          <circle cx="37" cy="45.5" r="1.2" fill="#FEF08A" />
          <circle cx="53" cy="45.5" r="1.2" fill="#FEF08A" />
          <polygon points="44,50 40.5,56 47.5,56" fill="#FBBF24" />
        </g>
      </svg>
    );
  }

  // Tier 6 (Rank 21+): 降臨・無限の数学神 (GOD OF MATHEMATICS)
  return (
    <svg viewBox="0 0 96 96" className="h-22 w-22 drop-shadow-[0_0_22px_rgba(251,191,36,0.9)]" aria-hidden="true">
      <defs>
        <radialGradient id="godBg" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.92" />
          <stop offset="78%" stopColor="#7C2D12" />
          <stop offset="100%" stopColor="#1E1038" />
        </radialGradient>
        <linearGradient id="godWing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <linearGradient id="godCrown" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Outer Divine Sunburst Sphere */}
      <circle cx="48" cy="48" r="45" fill="url(#godBg)" stroke="#FEF08A" strokeWidth="2.8" />

      {/* Spinning Sacred Sun-Halo Mandala */}
      <g className="ms-spin-slow">
        <circle cx="48" cy="48" r="40" fill="none" stroke="#FEF08A" strokeWidth="1.6" strokeDasharray="4 4" />
        <polygon points="48,4 54,18 42,18" fill="#FEF08A" opacity="0.9" />
        <polygon points="48,92 54,78 42,78" fill="#FEF08A" opacity="0.9" />
        <polygon points="4,48 18,42 18,54" fill="#FEF08A" opacity="0.9" />
        <polygon points="92,48 78,42 78,54" fill="#FEF08A" opacity="0.9" />
        <polygon points="16,16 28,22 22,28" fill="#FDE047" opacity="0.85" />
        <polygon points="80,16 68,22 74,28" fill="#FDE047" opacity="0.85" />
        <polygon points="16,80 28,74 22,68" fill="#FDE047" opacity="0.85" />
        <polygon points="80,80 68,74 74,68" fill="#FDE047" opacity="0.85" />
      </g>

      {/* Counter-spinning Inner Sacred Halo Ring */}
      <circle cx="48" cy="48" r="32" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="12 6" opacity="0.8" className="ms-spin-rev" />

      <g className="ms-float">
        {/* Twin Radiant Seraphim Wings */}
        <path d="M28 50 L6 30 L12 48 L5 56 L16 64 L29 62 Z" fill="url(#godWing)" stroke="#FFFBEB" strokeWidth="1.6" />
        <path d="M68 50 L90 30 L84 48 L91 56 L80 64 L67 62 Z" fill="url(#godWing)" stroke="#FFFBEB" strokeWidth="1.6" />

        {/* Celestial Floating Halo Above Crown */}
        <ellipse cx="48" cy="14" rx="18" ry="4.5" fill="none" stroke="#FEF9C3" strokeWidth="2.8" />

        {/* Divine Golden Body */}
        <ellipse cx="48" cy="56" rx="20" ry="20" fill="#0F766E" stroke="#FEF08A" strokeWidth="2.6" />
        <ellipse cx="48" cy="64" rx="12" ry="10" fill="#FEF9C3" opacity="0.92" />
        {/* Sacred Infinity Emblem on Chest */}
        <text x="48" y="68" textAnchor="middle" fontSize="14" fontWeight="900" fill="#B45309">∞</text>

        {/* Five-Pointed Deity Crown */}
        <polygon
          points="26,38 30,22 39,31 48,18 57,31 66,22 70,38"
          fill="url(#godCrown)"
          stroke="#B45309"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="29" r="3" fill="#EC4899" stroke="#FFFFFF" strokeWidth="1" />
        <circle cx="36" cy="34" r="2.2" fill="#38BDF8" />
        <circle cx="60" cy="34" r="2.2" fill="#38BDF8" />

        {/* Radiant Divine Eyes */}
        <circle cx="40" cy="48" r="6.2" fill="#FFFFFF" stroke="#FDE047" strokeWidth="2" />
        <circle cx="56" cy="48" r="6.2" fill="#FFFFFF" stroke="#FDE047" strokeWidth="2" />
        <circle cx="40" cy="48" r="3" fill="#EA580C" />
        <circle cx="56" cy="48" r="3" fill="#EA580C" />
        <circle cx="41.2" cy="46.5" r="1.4" fill="#FEF9C3" />
        <circle cx="57.2" cy="46.5" r="1.4" fill="#FEF9C3" />
        <polygon points="48,51 44,57 52,57" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
      </g>

      {/* Twinkling Divine Orbs */}
      <path d="M12 18 L14 12 L16 18 L22 20 L16 22 L14 28 L12 22 L6 20 Z" fill="#FFFFFF" className="ms-twinkle" />
      <path d="M82 14 L83.5 9 L85 14 L90 15.5 L85 17 L83.5 22 L82 17 L77 15.5 Z" fill="#FEF08A" className="ms-twinkle" />
    </svg>
  );
}

/**
 * ドパミン全開＆高視認性の「がんばりアバター＆成長ランク」ヒーローカード
 * 今週の爆進スタッツ・全体の累計レジェンドスタッツ・進化する神レベルアバターを一目で魅せる
 */
export function StudentAvatarCard({ studentName, progress }: StudentAvatarCardProps) {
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

  const { charRank, progressPercent, tier } = computeStudentRank(progress);
  const remainPercent = 100 - progressPercent;

  return (
    <section
      aria-label="がんばりアバターと成長ランク"
      className={`relative mb-5 overflow-hidden rounded-2xl border-2 px-5 py-4 transition-all ${tier.cardClass}`}
    >
      {/* Decorative Ambient Glow Orbs (pointer-events-none so never blocks interaction) */}
      <div
        className={`pointer-events-none absolute -top-12 -right-10 h-40 w-40 rounded-full blur-3xl ${tier.auraClass} ms-aura`}
      />
      <div
        className={`pointer-events-none absolute -bottom-14 -left-10 h-36 w-36 rounded-full blur-3xl ${tier.auraClass}`}
      />

      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Epic Animated Avatar + Rank Emblem */}
        <div className="flex items-center gap-4 sm:block">
          <div className="relative inline-block shrink-0">
            <div
              className={`pointer-events-none absolute inset-0 rounded-full blur-lg ${tier.auraClass} ms-aura`}
            />
            <div className="relative">
              <CharacterAvatarSvg stageKey={tier.stageKey} />
            </div>
            <span
              className={`absolute -right-1.5 -bottom-1 rounded-full px-2.5 py-0.5 text-[11px] font-black tracking-wide shadow-md ${tier.rankPillClass}`}
            >
              Rank {charRank}
            </span>
          </div>

          {/* Mobile Name + Title */}
          <div className="min-w-0 flex-1 sm:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-base font-black ${tier.isDarkTheme ? 'text-white' : 'text-slate-900'}`}
              >
                {studentName}
              </span>
              {progress.streakCount >= 2 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                  <Flame className="h-3 w-3" />
                  {progress.streakCount}連続!
                </span>
              )}
            </div>
            <div className="mt-1">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${tier.badgeClass}`}
              >
                <Sparkles className="h-3 w-3" />
                {tier.title}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content: Rank Title, Shimmering Bar, and Big Dopamine Stats */}
        <div className="min-w-0 flex-1">
          {/* Desktop Name + Epic Title + Streak */}
          <div className="hidden flex-wrap items-center justify-between gap-2 sm:flex">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-base font-black tracking-tight ${
                  tier.isDarkTheme ? 'text-white' : 'text-slate-900'
                }`}
              >
                {studentName}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-black tracking-wide ${tier.badgeClass}`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Rank {charRank}・{tier.title}
              </span>
              <span
                className={`text-[11px] font-bold ${
                  tier.isDarkTheme ? 'text-white/70' : 'text-slate-500'
                }`}
              >
                {tier.subtitle}
              </span>
            </div>

            {progress.streakCount >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
                <Flame className="h-3.5 w-3.5" />
                {progress.streakCount} 連続合格中！
              </span>
            )}
          </div>

          {/* Shimmering Level-Up Gauge */}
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
                style={{ width: `${Math.max(4, progressPercent)}%` }}
              />
            </div>
            <span
              className={`shrink-0 text-xs font-extrabold tabular-nums ${
                tier.isDarkTheme ? 'text-amber-200' : 'text-slate-700'
              }`}
            >
              あと {remainPercent}% でランクUP!
            </span>
          </div>

          {/* HIGH-IMPACT STATS: 今週の爆進 vs 全体（累計）レジェンド */}
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {/* 今週の記録 */}
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${tier.statBoxClass}`}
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
                    <span className={`text-2xl font-black tabular-nums leading-none ${tier.accentNumClass}`}>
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
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${tier.statBoxClass}`}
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
                    <span className={`text-2xl font-black tabular-nums leading-none ${tier.accentNumClass}`}>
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
  );
}
