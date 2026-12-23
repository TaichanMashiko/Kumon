import type { GroupColorKey } from '../types/curriculum';

export interface GroupColorTheme {
  key: GroupColorKey;
  label: string;
  /** ドット・アイコン等の塗りつぶし */
  dot: string;
  /** バッジ（濃い背景＋白文字） */
  badgeSolid: string;
  /** バッジ（薄い背景＋濃い文字＋枠線） */
  badgeSoft: string;
  /** 選択中タブ・アクティブボタン */
  tabActive: string;
  /** カード枠線・薄い背景 */
  cardBorder: string;
  cardBg: string;
  /** テキスト強調色 */
  text: string;
  /** 進捗バー色 */
  bar: string;
}

export const GROUP_COLOR_THEMES: Record<GroupColorKey, GroupColorTheme> = {
  indigo: {
    key: 'indigo',
    label: '青紫',
    dot: 'bg-indigo-600',
    badgeSolid: 'bg-indigo-600 text-white',
    badgeSoft: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    tabActive: 'border-indigo-600 bg-indigo-600 text-white shadow-xs',
    cardBorder: 'border-indigo-300',
    cardBg: 'bg-indigo-50/50',
    text: 'text-indigo-800',
    bar: 'bg-indigo-600',
  },
  rose: {
    key: 'rose',
    label: 'ピンク赤',
    dot: 'bg-rose-600',
    badgeSolid: 'bg-rose-600 text-white',
    badgeSoft: 'border-rose-200 bg-rose-50 text-rose-800',
    tabActive: 'border-rose-600 bg-rose-600 text-white shadow-xs',
    cardBorder: 'border-rose-300',
    cardBg: 'bg-rose-50/50',
    text: 'text-rose-800',
    bar: 'bg-rose-600',
  },
  emerald: {
    key: 'emerald',
    label: 'みどり',
    dot: 'bg-emerald-600',
    badgeSolid: 'bg-emerald-600 text-white',
    badgeSoft: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    tabActive: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
    cardBorder: 'border-emerald-300',
    cardBg: 'bg-emerald-50/50',
    text: 'text-emerald-800',
    bar: 'bg-emerald-600',
  },
  amber: {
    key: 'amber',
    label: 'やまぶき',
    dot: 'bg-amber-500',
    badgeSolid: 'bg-amber-500 text-white',
    badgeSoft: 'border-amber-200 bg-amber-50 text-amber-900',
    tabActive: 'border-amber-500 bg-amber-500 text-white shadow-xs',
    cardBorder: 'border-amber-300',
    cardBg: 'bg-amber-50/50',
    text: 'text-amber-900',
    bar: 'bg-amber-500',
  },
  sky: {
    key: 'sky',
    label: 'みずいろ',
    dot: 'bg-sky-600',
    badgeSolid: 'bg-sky-600 text-white',
    badgeSoft: 'border-sky-200 bg-sky-50 text-sky-800',
    tabActive: 'border-sky-600 bg-sky-600 text-white shadow-xs',
    cardBorder: 'border-sky-300',
    cardBg: 'bg-sky-50/50',
    text: 'text-sky-800',
    bar: 'bg-sky-600',
  },
  violet: {
    key: 'violet',
    label: 'むらさき',
    dot: 'bg-violet-600',
    badgeSolid: 'bg-violet-600 text-white',
    badgeSoft: 'border-violet-200 bg-violet-50 text-violet-800',
    tabActive: 'border-violet-600 bg-violet-600 text-white shadow-xs',
    cardBorder: 'border-violet-300',
    cardBg: 'bg-violet-50/50',
    text: 'text-violet-800',
    bar: 'bg-violet-600',
  },
  orange: {
    key: 'orange',
    label: 'オレンジ',
    dot: 'bg-orange-500',
    badgeSolid: 'bg-orange-500 text-white',
    badgeSoft: 'border-orange-200 bg-orange-50 text-orange-900',
    tabActive: 'border-orange-500 bg-orange-500 text-white shadow-xs',
    cardBorder: 'border-orange-300',
    cardBg: 'bg-orange-50/50',
    text: 'text-orange-900',
    bar: 'bg-orange-500',
  },
  teal: {
    key: 'teal',
    label: 'あおみどり',
    dot: 'bg-teal-600',
    badgeSolid: 'bg-teal-600 text-white',
    badgeSoft: 'border-teal-200 bg-teal-50 text-teal-800',
    tabActive: 'border-teal-600 bg-teal-600 text-white shadow-xs',
    cardBorder: 'border-teal-300',
    cardBg: 'bg-teal-50/50',
    text: 'text-teal-800',
    bar: 'bg-teal-600',
  },
};

export const GROUP_COLOR_LIST: GroupColorTheme[] = [
  GROUP_COLOR_THEMES.indigo,
  GROUP_COLOR_THEMES.rose,
  GROUP_COLOR_THEMES.sky,
  GROUP_COLOR_THEMES.amber,
  GROUP_COLOR_THEMES.violet,
  GROUP_COLOR_THEMES.emerald,
  GROUP_COLOR_THEMES.orange,
  GROUP_COLOR_THEMES.teal,
];

export function getGroupColorTheme(color?: string): GroupColorTheme {
  if (color && color in GROUP_COLOR_THEMES) {
    return GROUP_COLOR_THEMES[color as GroupColorKey];
  }
  return GROUP_COLOR_THEMES.indigo;
}
