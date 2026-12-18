import { ALL_MICRO_STEPS } from './contentLoader';
import type { StudentProgress } from '../types/curriculum';

export interface RankTierSpec {
  rank: number; // 1..20
  minPct: number; // 0..100 (% of ALL_MICRO_STEPS completed)
  nameJa: string;
  codeEn: string;
  subtitle: string;
  /** Visual complexity tier: 1=Metal, 2=Gem, 3=High-Elo Dark, 4=Apex/Mythic, 5=God */
  vfxLevel: 1 | 2 | 3 | 4 | 5;
  isDarkTheme: boolean;
  /** Palette hex colors for SVG emblem */
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  bgDark: string;
  /** Tailwind classes for hero card & badges */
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

export const RANK_TIERS: RankTierSpec[] = [
  {
    rank: 1,
    minPct: 0,
    nameJa: 'アイアン',
    codeEn: 'IRON',
    subtitle: '鉄の芽吹き・はじまりの盾',
    vfxLevel: 1,
    isDarkTheme: false,
    primary: '#94A3B8',
    secondary: '#475569',
    accent: '#CBD5E1',
    glow: 'rgba(100,116,139,0.35)',
    bgDark: '#1E293B',
    cardClass: 'border-slate-300 bg-gradient-to-br from-slate-50 via-zinc-50 to-slate-100 shadow-sm',
    auraClass: 'bg-slate-400/35',
    badgeClass: 'bg-gradient-to-r from-slate-600 to-zinc-600 text-white',
    rankPillClass: 'bg-slate-800 text-slate-100 ring-2 ring-slate-300',
    barClass: 'bg-gradient-to-r from-slate-500 to-slate-400',
    statBoxClass: 'bg-white/90 border-slate-200 text-slate-700',
    weekChipClass: 'bg-slate-700 text-white',
    totalChipClass: 'bg-slate-900 text-white',
    accentNumClass: 'text-slate-800',
  },
  {
    rank: 2,
    minPct: 1,
    nameJa: 'ブロンズ',
    codeEn: 'BRONZE',
    subtitle: '青銅の挑戦者',
    vfxLevel: 1,
    isDarkTheme: false,
    primary: '#D97706',
    secondary: '#92400E',
    accent: '#FDE68A',
    glow: 'rgba(217,119,6,0.4)',
    bgDark: '#451A03',
    cardClass: 'border-amber-300/90 bg-gradient-to-br from-orange-50 via-amber-50 to-stone-100 shadow-[0_6px_20px_rgba(217,119,6,0.14)]',
    auraClass: 'bg-amber-400/40',
    badgeClass: 'bg-gradient-to-r from-amber-700 to-orange-600 text-white',
    rankPillClass: 'bg-amber-950 text-amber-200 ring-2 ring-amber-400',
    barClass: 'bg-gradient-to-r from-amber-600 to-orange-400',
    statBoxClass: 'bg-white/92 border-amber-200 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-amber-600 to-orange-500 text-white',
    totalChipClass: 'bg-amber-950 text-amber-100',
    accentNumClass: 'text-amber-800',
  },
  {
    rank: 3,
    minPct: 3,
    nameJa: 'シルバー',
    codeEn: 'SILVER',
    subtitle: '白銀の騎士',
    vfxLevel: 1,
    isDarkTheme: false,
    primary: '#E2E8F0',
    secondary: '#64748B',
    accent: '#FFFFFF',
    glow: 'rgba(148,163,184,0.5)',
    bgDark: '#1E293B',
    cardClass: 'border-sky-200 bg-gradient-to-br from-slate-50 via-sky-50/70 to-indigo-50/70 shadow-[0_6px_22px_rgba(100,116,139,0.16)]',
    auraClass: 'bg-sky-300/40',
    badgeClass: 'bg-gradient-to-r from-slate-500 via-sky-600 to-slate-600 text-white',
    rankPillClass: 'bg-slate-900 text-sky-100 ring-2 ring-sky-200',
    barClass: 'bg-gradient-to-r from-slate-400 via-sky-400 to-indigo-400',
    statBoxClass: 'bg-white/92 border-sky-200 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-sky-600 to-slate-600 text-white',
    totalChipClass: 'bg-slate-800 text-sky-100',
    accentNumClass: 'text-sky-800',
  },
  {
    rank: 4,
    minPct: 6,
    nameJa: 'ゴールド',
    codeEn: 'GOLD',
    subtitle: '黄金の闘士',
    vfxLevel: 1,
    isDarkTheme: false,
    primary: '#FACC15',
    secondary: '#B45309',
    accent: '#FEF9C3',
    glow: 'rgba(245,158,11,0.5)',
    bgDark: '#422006',
    cardClass: 'border-yellow-400/90 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-100/80 shadow-[0_8px_26px_rgba(245,158,11,0.2)]',
    auraClass: 'bg-yellow-400/45',
    badgeClass: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 text-slate-950',
    rankPillClass: 'bg-amber-950 text-yellow-200 ring-2 ring-yellow-400',
    barClass: 'bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-400',
    statBoxClass: 'bg-white/92 border-amber-300/80 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
    totalChipClass: 'bg-amber-950 text-yellow-200',
    accentNumClass: 'text-amber-700',
  },
  {
    rank: 5,
    minPct: 10,
    nameJa: 'プラチナ',
    codeEn: 'PLATINUM',
    subtitle: '白金の先駆者',
    vfxLevel: 2,
    isDarkTheme: false,
    primary: '#2DD4BF',
    secondary: '#0F766E',
    accent: '#CCFBF1',
    glow: 'rgba(20,184,166,0.52)',
    bgDark: '#042F2E',
    cardClass: 'border-teal-400/90 bg-gradient-to-br from-teal-50 via-cyan-50 to-emerald-100/70 shadow-[0_8px_28px_rgba(20,184,166,0.22)]',
    auraClass: 'bg-teal-400/45',
    badgeClass: 'bg-gradient-to-r from-teal-600 via-cyan-500 to-emerald-500 text-white',
    rankPillClass: 'bg-teal-950 text-teal-200 ring-2 ring-teal-300',
    barClass: 'bg-gradient-to-r from-teal-500 via-cyan-400 to-emerald-400',
    statBoxClass: 'bg-white/92 border-teal-300/80 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-teal-600 to-cyan-500 text-white',
    totalChipClass: 'bg-teal-950 text-teal-100',
    accentNumClass: 'text-teal-700',
  },
  {
    rank: 6,
    minPct: 15,
    nameJa: 'エメラルド',
    codeEn: 'EMERALD',
    subtitle: '翠玉の賢者',
    vfxLevel: 2,
    isDarkTheme: false,
    primary: '#10B981',
    secondary: '#065F46',
    accent: '#A7F3D0',
    glow: 'rgba(16,185,129,0.55)',
    bgDark: '#022C22',
    cardClass: 'border-emerald-400 bg-gradient-to-br from-emerald-50 via-green-50 to-teal-100/80 shadow-[0_8px_30px_rgba(16,185,129,0.24)]',
    auraClass: 'bg-emerald-400/50',
    badgeClass: 'bg-gradient-to-r from-emerald-600 via-green-500 to-teal-500 text-white',
    rankPillClass: 'bg-emerald-950 text-emerald-200 ring-2 ring-emerald-300',
    barClass: 'bg-gradient-to-r from-emerald-500 via-green-400 to-lime-400',
    statBoxClass: 'bg-white/92 border-emerald-300 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-emerald-600 to-green-500 text-white',
    totalChipClass: 'bg-emerald-950 text-emerald-100',
    accentNumClass: 'text-emerald-700',
  },
  {
    rank: 7,
    minPct: 20,
    nameJa: 'サファイア',
    codeEn: 'SAPPHIRE',
    subtitle: '蒼玉の守護者',
    vfxLevel: 2,
    isDarkTheme: false,
    primary: '#3B82F6',
    secondary: '#1D4ED8',
    accent: '#BFDBFE',
    glow: 'rgba(59,130,246,0.55)',
    bgDark: '#172554',
    cardClass: 'border-blue-400 bg-gradient-to-br from-blue-50 via-sky-50 to-indigo-100/85 shadow-[0_8px_30px_rgba(59,130,246,0.24)]',
    auraClass: 'bg-blue-400/50',
    badgeClass: 'bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-500 text-white',
    rankPillClass: 'bg-blue-950 text-sky-200 ring-2 ring-sky-300',
    barClass: 'bg-gradient-to-r from-blue-500 via-sky-400 to-indigo-400',
    statBoxClass: 'bg-white/92 border-blue-300 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-blue-600 to-sky-500 text-white',
    totalChipClass: 'bg-blue-950 text-sky-100',
    accentNumClass: 'text-blue-700',
  },
  {
    rank: 8,
    minPct: 25,
    nameJa: 'ルビー',
    codeEn: 'RUBY',
    subtitle: '紅玉の覇者',
    vfxLevel: 2,
    isDarkTheme: false,
    primary: '#F43F5E',
    secondary: '#9F1239',
    accent: '#FECDD3',
    glow: 'rgba(244,63,94,0.55)',
    bgDark: '#4C0519',
    cardClass: 'border-rose-400 bg-gradient-to-br from-rose-50 via-red-50 to-orange-100/80 shadow-[0_8px_30px_rgba(244,63,94,0.24)]',
    auraClass: 'bg-rose-400/50',
    badgeClass: 'bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 text-white',
    rankPillClass: 'bg-rose-950 text-rose-200 ring-2 ring-rose-300',
    barClass: 'bg-gradient-to-r from-rose-500 via-red-500 to-orange-400',
    statBoxClass: 'bg-white/92 border-rose-300 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-rose-600 to-red-500 text-white',
    totalChipClass: 'bg-rose-950 text-rose-100',
    accentNumClass: 'text-rose-700',
  },
  {
    rank: 9,
    minPct: 30,
    nameJa: 'アメジスト',
    codeEn: 'AMETHYST',
    subtitle: '紫晶の魔導師',
    vfxLevel: 2,
    isDarkTheme: false,
    primary: '#A855F7',
    secondary: '#6B21A8',
    accent: '#E9D5FF',
    glow: 'rgba(168,85,247,0.58)',
    bgDark: '#2E1065',
    cardClass: 'border-purple-400 bg-gradient-to-br from-purple-50 via-fuchsia-50 to-violet-100/85 shadow-[0_10px_32px_rgba(168,85,247,0.26)]',
    auraClass: 'bg-purple-400/50',
    badgeClass: 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-violet-500 text-white',
    rankPillClass: 'bg-purple-950 text-fuchsia-200 ring-2 ring-purple-300',
    barClass: 'bg-gradient-to-r from-purple-500 via-fuchsia-400 to-pink-400',
    statBoxClass: 'bg-white/92 border-purple-300 text-slate-700',
    weekChipClass: 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white',
    totalChipClass: 'bg-purple-950 text-purple-100',
    accentNumClass: 'text-purple-700',
  },
  {
    rank: 10,
    minPct: 35,
    nameJa: 'ダイヤモンド',
    codeEn: 'DIAMOND',
    subtitle: '金剛の星芒・覚醒域',
    vfxLevel: 3,
    isDarkTheme: true,
    primary: '#38BDF8',
    secondary: '#1D4ED8',
    accent: '#E0F2FE',
    glow: 'rgba(56,189,248,0.75)',
    bgDark: '#0C1A3A',
    cardClass: 'border-sky-400/85 bg-gradient-to-br from-slate-950 via-sky-950 to-indigo-950 text-white shadow-[0_12px_38px_rgba(56,189,248,0.34)]',
    auraClass: 'bg-sky-400/55',
    badgeClass: 'bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-500 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.65)]',
    rankPillClass: 'bg-sky-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400',
    statBoxClass: 'bg-slate-900/75 border-sky-400/40 text-sky-100',
    weekChipClass: 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950',
    totalChipClass: 'bg-sky-500/25 text-sky-100 border border-sky-300/40',
    accentNumClass: 'text-sky-300',
  },
  {
    rank: 11,
    minPct: 40,
    nameJa: 'アセンダント',
    codeEn: 'ASCENDANT',
    subtitle: '翠雷の覚醒者',
    vfxLevel: 3,
    isDarkTheme: true,
    primary: '#34D399',
    secondary: '#047857',
    accent: '#D1FAE5',
    glow: 'rgba(52,211,153,0.75)',
    bgDark: '#022C22',
    cardClass: 'border-emerald-400/85 bg-gradient-to-br from-[#021913] via-[#06382B] to-[#082F49] text-white shadow-[0_12px_38px_rgba(16,185,129,0.36)]',
    auraClass: 'bg-emerald-400/55',
    badgeClass: 'bg-gradient-to-r from-emerald-400 via-teal-300 to-lime-300 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.65)]',
    rankPillClass: 'bg-emerald-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-emerald-400 via-teal-300 to-lime-300',
    statBoxClass: 'bg-black/35 border-emerald-400/40 text-emerald-50',
    weekChipClass: 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950',
    totalChipClass: 'bg-emerald-500/25 text-emerald-100 border border-emerald-300/40',
    accentNumClass: 'text-emerald-300',
  },
  {
    rank: 12,
    minPct: 46,
    nameJa: 'マスター',
    codeEn: 'MASTER',
    subtitle: '紫電の達人・上位陣突入',
    vfxLevel: 3,
    isDarkTheme: true,
    primary: '#C084FC',
    secondary: '#7E22CE',
    accent: '#F5D0FE',
    glow: 'rgba(192,132,252,0.8)',
    bgDark: '#1E0836',
    cardClass: 'border-fuchsia-400/85 bg-gradient-to-br from-[#140726] via-[#2B0E4E] to-[#1B0B36] text-white shadow-[0_12px_40px_rgba(192,38,211,0.38)]',
    auraClass: 'bg-fuchsia-500/55',
    badgeClass: 'bg-gradient-to-r from-fuchsia-400 via-purple-400 to-pink-400 text-slate-950 shadow-[0_0_18px_rgba(217,70,239,0.7)]',
    rankPillClass: 'bg-fuchsia-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-fuchsia-500 via-purple-400 to-pink-300',
    statBoxClass: 'bg-white/10 border-fuchsia-300/40 text-purple-50',
    weekChipClass: 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white',
    totalChipClass: 'bg-fuchsia-400/20 text-fuchsia-200 border border-fuchsia-300/40',
    accentNumClass: 'text-fuchsia-300',
  },
  {
    rank: 13,
    minPct: 52,
    nameJa: 'グランドマスター',
    codeEn: 'GRANDMASTER',
    subtitle: '紅蓮の大賢者・業火の翼',
    vfxLevel: 3,
    isDarkTheme: true,
    primary: '#FB7185',
    secondary: '#BE123C',
    accent: '#FDE047',
    glow: 'rgba(244,63,94,0.85)',
    bgDark: '#2A050D',
    cardClass: 'border-rose-400/90 bg-gradient-to-br from-[#1F050B] via-[#450A18] to-[#270E05] text-white shadow-[0_12px_42px_rgba(244,63,94,0.4)]',
    auraClass: 'bg-rose-500/60',
    badgeClass: 'bg-gradient-to-r from-rose-500 via-red-500 to-amber-400 text-white shadow-[0_0_18px_rgba(244,63,94,0.75)]',
    rankPillClass: 'bg-gradient-to-r from-rose-400 to-amber-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-rose-500 via-orange-400 to-yellow-300',
    statBoxClass: 'bg-black/40 border-rose-400/45 text-rose-50',
    weekChipClass: 'bg-gradient-to-r from-rose-500 to-orange-500 text-white',
    totalChipClass: 'bg-rose-500/25 text-amber-200 border border-rose-300/45',
    accentNumClass: 'text-amber-300',
  },
  {
    rank: 14,
    minPct: 58,
    nameJa: 'チャレンジャー',
    codeEn: 'CHALLENGER',
    subtitle: '蒼天の挑戦王・黄金の翼',
    vfxLevel: 3,
    isDarkTheme: true,
    primary: '#38BDF8',
    secondary: '#F59E0B',
    accent: '#FEF08A',
    glow: 'rgba(56,189,248,0.85)',
    bgDark: '#0A192F',
    cardClass: 'border-amber-300/90 bg-gradient-to-br from-[#07152B] via-[#0E2A4D] to-[#291B05] text-white shadow-[0_14px_44px_rgba(56,189,248,0.42)]',
    auraClass: 'bg-cyan-400/60',
    badgeClass: 'bg-gradient-to-r from-cyan-300 via-sky-300 to-amber-300 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.8)]',
    rankPillClass: 'bg-gradient-to-r from-amber-300 to-cyan-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300',
    statBoxClass: 'bg-slate-950/55 border-amber-300/45 text-sky-50',
    weekChipClass: 'bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950',
    totalChipClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/45',
    accentNumClass: 'text-amber-300',
  },
  {
    rank: 15,
    minPct: 65,
    nameJa: 'プレデター',
    codeEn: 'APEX PREDATOR',
    subtitle: '頂点の狩人・真紅プラズマ',
    vfxLevel: 4,
    isDarkTheme: true,
    primary: '#EF4444',
    secondary: '#7F1D1D',
    accent: '#FCA5A5',
    glow: 'rgba(239,68,68,0.92)',
    bgDark: '#170305',
    cardClass: 'border-red-500 bg-gradient-to-br from-[#120204] via-[#3A060B] to-[#110308] text-white shadow-[0_14px_48px_rgba(239,68,68,0.48)] ring-1 ring-red-400/60',
    auraClass: 'bg-red-600/65',
    badgeClass: 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-400 text-white shadow-[0_0_22px_rgba(239,68,68,0.9)]',
    rankPillClass: 'bg-gradient-to-r from-red-500 to-amber-400 text-white ring-2 ring-amber-200',
    barClass: 'bg-gradient-to-r from-red-600 via-orange-500 to-yellow-300',
    statBoxClass: 'bg-black/50 border-red-500/50 text-red-50',
    weekChipClass: 'bg-gradient-to-r from-red-600 to-orange-500 text-white',
    totalChipClass: 'bg-red-500/25 text-red-200 border border-red-400/50',
    accentNumClass: 'text-red-300',
  },
  {
    rank: 16,
    minPct: 72,
    nameJa: 'イモータル',
    codeEn: 'IMMORTAL',
    subtitle: '不滅の覇王・深紅雷帝',
    vfxLevel: 4,
    isDarkTheme: true,
    primary: '#EC4899',
    secondary: '#9D174D',
    accent: '#FDE047',
    glow: 'rgba(236,72,153,0.9)',
    bgDark: '#230519',
    cardClass: 'border-pink-400 bg-gradient-to-br from-[#1A0415] via-[#3D0A2E] to-[#1F0B3B] text-white shadow-[0_14px_48px_rgba(236,72,153,0.46)] ring-1 ring-pink-300/60',
    auraClass: 'bg-pink-500/65',
    badgeClass: 'bg-gradient-to-r from-pink-500 via-rose-400 to-amber-300 text-slate-950 shadow-[0_0_22px_rgba(236,72,153,0.85)]',
    rankPillClass: 'bg-gradient-to-r from-pink-400 to-amber-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-pink-500 via-fuchsia-400 to-amber-300',
    statBoxClass: 'bg-black/45 border-pink-400/45 text-pink-50',
    weekChipClass: 'bg-gradient-to-r from-pink-500 to-amber-400 text-slate-950',
    totalChipClass: 'bg-pink-500/25 text-pink-100 border border-pink-300/45',
    accentNumClass: 'text-pink-300',
  },
  {
    rank: 17,
    minPct: 79,
    nameJa: 'レディアント',
    codeEn: 'RADIANT',
    subtitle: '聖光の支配者・白金閃光',
    vfxLevel: 4,
    isDarkTheme: true,
    primary: '#FEF08A',
    secondary: '#F59E0B',
    accent: '#FFFFFF',
    glow: 'rgba(254,240,138,0.92)',
    bgDark: '#291C05',
    cardClass: 'border-yellow-200 bg-gradient-to-br from-[#1C1404] via-[#3B2A07] to-[#162038] text-white shadow-[0_14px_50px_rgba(250,204,21,0.5)] ring-1 ring-yellow-200/75',
    auraClass: 'bg-yellow-300/65',
    badgeClass: 'bg-gradient-to-r from-yellow-200 via-amber-300 to-white text-slate-950 shadow-[0_0_24px_rgba(254,240,138,0.9)]',
    rankPillClass: 'bg-gradient-to-r from-white via-yellow-200 to-amber-400 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-amber-300 via-yellow-100 to-cyan-200',
    statBoxClass: 'bg-black/45 border-yellow-200/45 text-yellow-50',
    weekChipClass: 'bg-gradient-to-r from-yellow-200 to-amber-400 text-slate-950',
    totalChipClass: 'bg-yellow-300/20 text-yellow-100 border border-yellow-200/50',
    accentNumClass: 'text-yellow-200',
  },
  {
    rank: 18,
    minPct: 86,
    nameJa: 'セレスティアル',
    codeEn: 'CELESTIAL',
    subtitle: '銀河星界皇帝・天体軌道',
    vfxLevel: 4,
    isDarkTheme: true,
    primary: '#818CF8',
    secondary: '#4338CA',
    accent: '#F0ABFC',
    glow: 'rgba(129,140,248,0.95)',
    bgDark: '#0D0726',
    cardClass: 'border-indigo-300 bg-gradient-to-br from-[#08041C] via-[#1B104E] to-[#2E0B4A] text-white shadow-[0_16px_52px_rgba(129,140,248,0.52)] ring-1 ring-fuchsia-300/60',
    auraClass: 'bg-indigo-500/70',
    badgeClass: 'bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-cyan-300 text-slate-950 shadow-[0_0_24px_rgba(167,139,250,0.9)]',
    rankPillClass: 'bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-cyan-300',
    statBoxClass: 'bg-white/10 border-indigo-300/45 text-indigo-50',
    weekChipClass: 'bg-gradient-to-r from-indigo-400 to-fuchsia-400 text-slate-950',
    totalChipClass: 'bg-indigo-400/25 text-indigo-100 border border-indigo-300/50',
    accentNumClass: 'text-cyan-300',
  },
  {
    rank: 19,
    minPct: 93,
    nameJa: 'ゼノ・アルカナ',
    codeEn: 'XENO ARCANA',
    subtitle: '次元の創世主・虹彩曼荼羅',
    vfxLevel: 5,
    isDarkTheme: true,
    primary: '#22D3EE',
    secondary: '#E879F9',
    accent: '#FEF08A',
    glow: 'rgba(34,211,238,0.95)',
    bgDark: '#090924',
    cardClass: 'border-cyan-300 bg-gradient-to-br from-[#070B24] via-[#260D47] to-[#082A3B] text-white shadow-[0_16px_56px_rgba(34,211,238,0.55)] ring-2 ring-fuchsia-300/65',
    auraClass: 'bg-cyan-400/70',
    badgeClass: 'bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-amber-300 text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.95)]',
    rankPillClass: 'bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-yellow-200 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-cyan-400 via-fuchsia-400 via-pink-400 to-yellow-300',
    statBoxClass: 'bg-black/45 border-cyan-300/50 text-cyan-50',
    weekChipClass: 'bg-gradient-to-r from-cyan-300 to-fuchsia-400 text-slate-950',
    totalChipClass: 'bg-fuchsia-400/25 text-cyan-100 border border-cyan-300/50',
    accentNumClass: 'text-cyan-300',
  },
  {
    rank: 20,
    minPct: 100,
    nameJa: '降臨・無限の数学神',
    codeEn: 'OMNIPOTENT MATH GOD',
    subtitle: '全ステップ完全制覇・神域到達',
    vfxLevel: 5,
    isDarkTheme: true,
    primary: '#FDE047',
    secondary: '#F59E0B',
    accent: '#FFFFFF',
    glow: 'rgba(251,191,36,1)',
    bgDark: '#1C0D02',
    cardClass: 'border-amber-300 bg-gradient-to-br from-[#1F1002] via-[#452105] to-[#1D0836] text-white shadow-[0_18px_60px_rgba(251,191,36,0.62)] ring-2 ring-amber-200/80',
    auraClass: 'bg-amber-400/80',
    badgeClass: 'bg-gradient-to-r from-yellow-200 via-amber-300 via-pink-300 to-cyan-200 text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.95)]',
    rankPillClass: 'bg-gradient-to-r from-yellow-100 via-amber-400 to-orange-500 text-slate-950 ring-2 ring-white',
    barClass: 'bg-gradient-to-r from-amber-300 via-yellow-100 via-pink-300 to-cyan-300',
    statBoxClass: 'bg-black/45 border-amber-300/55 text-amber-50',
    weekChipClass: 'bg-gradient-to-r from-yellow-200 to-orange-400 text-slate-950',
    totalChipClass: 'bg-amber-300/25 text-amber-100 border border-amber-200/60',
    accentNumClass: 'text-yellow-200',
  },
];

export interface StudentRankResult {
  rank: number; // 1..20
  tier: RankTierSpec;
  nextTier: RankTierSpec | null;
  clearedSteps: number;
  totalSteps: number;
  /** Exact completion percent 0..100 (rounded to 1 decimal for display) */
  completionPct: number;
  /** Progress within current rank toward next rank (0..100) */
  progressWithinTierPct: number;
  /** How many more cleared steps needed for the next rank */
  stepsToNextRank: number;
}

export function computeStudentRankBySteps(
  clearedSteps: number,
  totalSteps: number = ALL_MICRO_STEPS.length
): StudentRankResult {
  const safeTotal = Math.max(1, totalSteps);
  const clampedCleared = Math.max(0, Math.min(safeTotal, clearedSteps));
  const rawPct = (clampedCleared / safeTotal) * 100;
  const completionPct = Math.round(rawPct * 10) / 10;

  let tierIdx = 0;
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (RANK_TIERS[i].minPct === 100) {
      if (clampedCleared >= safeTotal) {
        tierIdx = i;
        break;
      }
    } else if (rawPct >= RANK_TIERS[i].minPct) {
      tierIdx = i;
      break;
    }
  }

  const tier = RANK_TIERS[tierIdx];
  const nextTier = tierIdx < RANK_TIERS.length - 1 ? RANK_TIERS[tierIdx + 1] : null;

  if (!nextTier) {
    return {
      rank: tier.rank,
      tier,
      nextTier: null,
      clearedSteps: clampedCleared,
      totalSteps: safeTotal,
      completionPct,
      progressWithinTierPct: 100,
      stepsToNextRank: 0,
    };
  }

  const minStepsForCurrent = Math.ceil((tier.minPct / 100) * safeTotal);
  const minStepsForNext =
    nextTier.minPct === 100
      ? safeTotal
      : Math.ceil((nextTier.minPct / 100) * safeTotal);
  const span = Math.max(1, minStepsForNext - minStepsForCurrent);
  const into = Math.max(0, clampedCleared - minStepsForCurrent);
  const progressWithinTierPct = Math.min(99, Math.round((into / span) * 100));
  const stepsToNextRank = Math.max(1, minStepsForNext - clampedCleared);

  return {
    rank: tier.rank,
    tier,
    nextTier,
    clearedSteps: clampedCleared,
    totalSteps: safeTotal,
    completionPct,
    progressWithinTierPct,
    stepsToNextRank,
  };
}

export function computeStudentRank(progress: StudentProgress): StudentRankResult {
  return computeStudentRankBySteps(progress.completedStepIds.length, ALL_MICRO_STEPS.length);
}

/* ==================== Overwatch-Style STEP Portrait System ==================== */

export interface StepPortraitBorderSpec {
  id: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'crimson' | 'prism';
  nameJa: string;
  codeEn: string;
  minSteps: number;
  maxStepsExclusive: number; // Infinity for top tier
  starInterval: number; // steps per star (1..5 stars)
  framePrimary: string;
  frameSecondary: string;
  frameHighlight: string;
  plateBg: string;
  plateText: string;
  starColor: string;
  glow: string;
}

export const STEP_PORTRAIT_BORDERS: StepPortraitBorderSpec[] = [
  {
    id: 'bronze',
    nameJa: 'ブロンズ枠',
    codeEn: 'BRONZE',
    minSteps: 0,
    maxStepsExclusive: 100,
    starInterval: 20,
    framePrimary: '#B45309',
    frameSecondary: '#78350F',
    frameHighlight: '#FCD34D',
    plateBg: '#451A03',
    plateText: '#FDE68A',
    starColor: '#F59E0B',
    glow: 'rgba(217,119,6,0.45)',
  },
  {
    id: 'silver',
    nameJa: 'シルバー枠',
    codeEn: 'SILVER',
    minSteps: 100,
    maxStepsExclusive: 200,
    starInterval: 20,
    framePrimary: '#CBD5E1',
    frameSecondary: '#475569',
    frameHighlight: '#FFFFFF',
    plateBg: '#1E293B',
    plateText: '#F8FAFC',
    starColor: '#E2E8F0',
    glow: 'rgba(148,163,184,0.6)',
  },
  {
    id: 'gold',
    nameJa: 'ゴールド枠',
    codeEn: 'GOLD',
    minSteps: 200,
    maxStepsExclusive: 300,
    starInterval: 20,
    framePrimary: '#FACC15',
    frameSecondary: '#A16207',
    frameHighlight: '#FEF9C3',
    plateBg: '#422006',
    plateText: '#FEF08A',
    starColor: '#FDE047',
    glow: 'rgba(250,204,21,0.7)',
  },
  {
    id: 'platinum',
    nameJa: 'プラチナ枠',
    codeEn: 'PLATINUM',
    minSteps: 300,
    maxStepsExclusive: 420,
    starInterval: 24,
    framePrimary: '#22D3EE',
    frameSecondary: '#0E7490',
    frameHighlight: '#ECFEFF',
    plateBg: '#083344',
    plateText: '#CFFAFE',
    starColor: '#67E8F9',
    glow: 'rgba(34,211,238,0.75)',
  },
  {
    id: 'diamond',
    nameJa: 'ダイヤモンド枠',
    codeEn: 'DIAMOND',
    minSteps: 420,
    maxStepsExclusive: 560,
    starInterval: 28,
    framePrimary: '#60A5FA',
    frameSecondary: '#1D4ED8',
    frameHighlight: '#F0F9FF',
    plateBg: '#172554',
    plateText: '#DBEAFE',
    starColor: '#93C5FD',
    glow: 'rgba(96,165,250,0.85)',
  },
  {
    id: 'crimson',
    nameJa: 'クリムゾン枠',
    codeEn: 'CRIMSON',
    minSteps: 560,
    maxStepsExclusive: 720,
    starInterval: 32,
    framePrimary: '#F43F5E',
    frameSecondary: '#881337',
    frameHighlight: '#FDE047',
    plateBg: '#4C0519',
    plateText: '#FFE4E6',
    starColor: '#FDA4AF',
    glow: 'rgba(244,63,94,0.9)',
  },
  {
    id: 'prism',
    nameJa: 'プリズム神域枠',
    codeEn: 'PRISMATIC GOD',
    minSteps: 720,
    maxStepsExclusive: Infinity,
    starInterval: 32,
    framePrimary: '#FDE047',
    frameSecondary: '#C026D3',
    frameHighlight: '#FFFFFF',
    plateBg: '#1E1038',
    plateText: '#FEF9C3',
    starColor: '#FEF08A',
    glow: 'rgba(251,191,36,0.95)',
  },
];

export interface StepPortraitResult {
  solvedSteps: number;
  border: StepPortraitBorderSpec;
  nextBorder: StepPortraitBorderSpec | null;
  /** 0..5 stars displayed under the portrait plate (Overwatch style) */
  stars: number;
  /** 0..3 sub-ornament richness within current star band */
  ornamentTier: number;
  /** Steps remaining until next star or next border promotion */
  stepsToNextMilestone: number;
  nextMilestoneLabel: string;
}

export function computeStepPortrait(solvedSteps: number): StepPortraitResult {
  const safeSteps = Math.max(0, Math.floor(solvedSteps));
  let idx = 0;
  for (let i = STEP_PORTRAIT_BORDERS.length - 1; i >= 0; i--) {
    if (safeSteps >= STEP_PORTRAIT_BORDERS[i].minSteps) {
      idx = i;
      break;
    }
  }
  const border = STEP_PORTRAIT_BORDERS[idx];
  const nextBorder = idx < STEP_PORTRAIT_BORDERS.length - 1 ? STEP_PORTRAIT_BORDERS[idx + 1] : null;
  const intoBorder = safeSteps - border.minSteps;
  const stars = Math.min(5, Math.floor(intoBorder / border.starInterval));
  const intoStar = intoBorder % border.starInterval;
  const ornamentTier = Math.min(3, Math.floor((intoStar / border.starInterval) * 4));

  if (!nextBorder) {
    if (stars < 5) {
      const nextStarAt = border.minSteps + (stars + 1) * border.starInterval;
      return {
        solvedSteps: safeSteps,
        border,
        nextBorder: null,
        stars,
        ornamentTier,
        stepsToNextMilestone: Math.max(1, nextStarAt - safeSteps),
        nextMilestoneLabel: `★${stars + 1}`,
      };
    }
    return {
      solvedSteps: safeSteps,
      border,
      nextBorder: null,
      stars: 5,
      ornamentTier: 3,
      stepsToNextMilestone: 0,
      nextMilestoneLabel: 'MAX',
    };
  }

  const nextStarAt = border.minSteps + (stars + 1) * border.starInterval;
  if (nextStarAt < nextBorder.minSteps && stars < 5) {
    return {
      solvedSteps: safeSteps,
      border,
      nextBorder,
      stars,
      ornamentTier,
      stepsToNextMilestone: Math.max(1, nextStarAt - safeSteps),
      nextMilestoneLabel: `★${stars + 1}`,
    };
  }

  return {
    solvedSteps: safeSteps,
    border,
    nextBorder,
    stars,
    ornamentTier,
    stepsToNextMilestone: Math.max(1, nextBorder.minSteps - safeSteps),
    nextMilestoneLabel: nextBorder.nameJa,
  };
}
