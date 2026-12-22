import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Flame,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { ALL_MICRO_STEPS } from '../lib/contentLoader';
import { toHalfWidthKatakana } from '../lib/kanaUtils';
import { computeStudentRankBySteps } from '../lib/rankSystem';
import {
  buildFriendNiceId,
  type AnonymousStandingEntry,
  type FriendNiceReaction,
} from '../lib/standings';
import { StepPortraitSvg } from './StepPortraitSvg';

interface FriendSidebarProps {
  currentUserId: string;
  currentClassGroup: string;
  entries: AnonymousStandingEntry[];
  favoriteIds: string[];
  nices?: FriendNiceReaction[];
  onToggleFavorite: (friendId: string) => void;
  onToggleNice?: (friend: AnonymousStandingEntry) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** ひらがな・全角カタカナ・半角カタカナ・空白・大文字小文字を吸収して検索キー化 */
function normalizeSearchText(raw: string): string {
  return toHalfWidthKatakana(raw || '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function getActivityMeta(updatedAt: string, nowMs: number): {
  dotClass: string;
  label: string;
  isRecent: boolean;
} {
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) {
    return { dotClass: 'bg-slate-500', label: '記録あり', isRecent: false };
  }
  const diffHours = (nowMs - ts) / (1000 * 60 * 60);
  if (diffHours <= 24) {
    return {
      dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]',
      label: '今日アクティブ',
      isRecent: true,
    };
  }
  if (diffHours <= 24 * 7) {
    return {
      dotClass: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.65)]',
      label: '今週アクティブ',
      isRecent: false,
    };
  }
  return { dotClass: 'bg-slate-500', label: 'オフライン', isRecent: false };
}

function formatClearAgo(clearedAt: string, nowMs: number): string | null {
  const ts = Date.parse(clearedAt);
  if (Number.isNaN(ts)) return null;
  const diffMs = Math.max(0, nowMs - ts);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'たった今';
  if (mins < 60) return `${mins}分前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}時間前`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}日前`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function getStepTitleByNumber(stepNumber: number): string {
  const idx = Math.max(0, Math.min(ALL_MICRO_STEPS.length - 1, stepNumber - 1));
  return ALL_MICRO_STEPS[idx]?.title || `STEP ${stepNumber}`;
}

export function FriendSidebar({
  currentUserId,
  currentClassGroup,
  entries,
  favoriteIds,
  nices = [],
  onToggleFavorite,
  onToggleNice,
  open,
  onOpenChange,
}: FriendSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [showClassmates, setShowClassmates] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  // 「🔥ナイス！」を押した直後だけ2.2秒ほど完了表示を残してから吹き出しを閉じる
  const [justNicedKeys, setJustNicedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  // 自分以外で名前が登録されている生徒一覧（重複排除）
  const namedPeers = useMemo(() => {
    const byId = new Map<string, AnonymousStandingEntry>();
    for (const e of entries) {
      if (!e?.studentId || e.studentId === currentUserId) continue;
      if (!e.displayName || !e.displayName.trim()) continue;
      byId.set(e.studentId, e);
    }
    return Array.from(byId.values()).sort((a, b) => {
      if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
      return (a.displayName || '').localeCompare(b.displayName || '', 'ja');
    });
  }, [entries, currentUserId]);

  const entryById = useMemo(() => {
    const map = new Map<string, AnonymousStandingEntry>();
    for (const p of namedPeers) map.set(p.studentId, p);
    return map;
  }, [namedPeers]);

  // ナイス集計（targetStudentId + clearedAt ごとにリアクション一覧をまとめる）
  const niceByClearKey = useMemo(() => {
    const map = new Map<string, FriendNiceReaction[]>();
    for (const n of nices) {
      if (!n?.targetStudentId || !n?.clearedAt) continue;
      const key = `${n.targetStudentId}|${n.clearedAt}`;
      const list = map.get(key) ?? [];
      list.push(n);
      map.set(key, list);
    }
    return map;
  }, [nices]);

  const mySentNiceIds = useMemo(() => {
    const set = new Set<string>();
    for (const n of nices) {
      if (n.fromStudentId === currentUserId) set.add(n.id);
    }
    return set;
  }, [nices, currentUserId]);

  // 過去24時間以内に自分へ届いた「🔥ナイス！」通知
  const incomingNices = useMemo(() => {
    return nices
      .filter((n) => {
        if (n.targetStudentId !== currentUserId) return false;
        const ts = Date.parse(n.createdAt);
        return !Number.isNaN(ts) && nowMs - ts <= ONE_DAY_MS;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [nices, currentUserId, nowMs]);

  const hasPendingNiceBubble = (friend: AnonymousStandingEntry): boolean => {
    if (!friend.recentClear) return false;
    if (formatClearAgo(friend.recentClear.clearedAt, nowMs) === null) return false;
    const myNiceId = buildFriendNiceId(
      friend.studentId,
      currentUserId,
      friend.recentClear.clearedAt
    );
    return !mySentNiceIds.has(myNiceId);
  };

  // お気に入りフレンド（まだナイスしていないクリア吹き出しがあるフレンドを最優先で上位表示！）
  const favoriteFriends = useMemo(() => {
    const list: AnonymousStandingEntry[] = [];
    for (const id of favoriteIds) {
      const found = entryById.get(id);
      if (found) list.push(found);
    }
    return list.sort((a, b) => {
      const aBubble = hasPendingNiceBubble(a) ? 1 : 0;
      const bBubble = hasPendingNiceBubble(b) ? 1 : 0;
      if (bBubble !== aBubble) return bBubble - aBubble;
      const aRecent = getActivityMeta(a.updatedAt, nowMs).isRecent ? 1 : 0;
      const bRecent = getActivityMeta(b.updatedAt, nowMs).isRecent ? 1 : 0;
      if (bRecent !== aRecent) return bRecent - aRecent;
      return b.completedCount - a.completedCount;
    });
  }, [favoriteIds, entryById, mySentNiceIds, currentUserId, nowMs]);

  // 同じクラスの仲間（まだお気に入りに入っていない生徒）
  const classmates = useMemo(() => {
    if (!currentClassGroup || currentClassGroup === '未設定') return [];
    return namedPeers.filter(
      (p) => p.classGroup === currentClassGroup && !favoriteSet.has(p.studentId)
    );
  }, [namedPeers, currentClassGroup, favoriteSet]);

  // 名前検索結果（ひらがな・全角カナ・半角カナ・空白すべて吸収）
  const trimmedQuery = searchQuery.trim();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    const normQ = normalizeSearchText(trimmedQuery);
    if (!normQ) return [];
    return namedPeers
      .filter((p) => {
        const normName = normalizeSearchText(p.displayName || '');
        const normClass = normalizeSearchText(p.classGroup || '');
        return normName.includes(normQ) || normClass.includes(normQ);
      })
      .sort((a, b) => {
        const aStarts = normalizeSearchText(a.displayName || '').startsWith(normQ) ? 1 : 0;
        const bStarts = normalizeSearchText(b.displayName || '').startsWith(normQ) ? 1 : 0;
        if (bStarts !== aStarts) return bStarts - aStarts;
        return b.completedCount - a.completedCount;
      })
      .slice(0, 30);
  }, [namedPeers, trimmedQuery]);

  const selectedFriend = selectedFriendId ? entryById.get(selectedFriendId) ?? null : null;
  const activeTodayFavCount = favoriteFriends.filter(
    (f) => getActivityMeta(f.updatedAt, nowMs).isRecent
  ).length;
  const recentBubbleFavCount = favoriteFriends.filter((f) =>
    hasPendingNiceBubble(f)
  ).length;

  const handleClickNice = (friend: AnonymousStandingEntry, clearKey: string, alreadySent: boolean) => {
    if (!onToggleNice) return;
    if (!alreadySent && clearKey) {
      setJustNicedKeys((prev) => ({ ...prev, [clearKey]: true }));
      window.setTimeout(() => {
        setJustNicedKeys((prev) => {
          const next = { ...prev };
          delete next[clearKey];
          return next;
        });
      }, 2200);
    }
    onToggleNice(friend);
  };

  const renderFriendRow = (friend: AnonymousStandingEntry) => {
    const rankInfo = computeStudentRankBySteps(friend.completedCount);
    const activity = getActivityMeta(friend.updatedAt, nowMs);
    const isFav = favoriteSet.has(friend.studentId);
    const isSelected = selectedFriendId === friend.studentId;

    // いいね（🔥ナイス！）を押すまでずっとクリア吹き出しを表示する
    const clearAgo = friend.recentClear
      ? formatClearAgo(friend.recentClear.clearedAt, nowMs)
      : null;
    const clearKey = friend.recentClear
      ? `${friend.studentId}|${friend.recentClear.clearedAt}`
      : '';
    const clearNices = clearKey ? niceByClearKey.get(clearKey) ?? [] : [];
    const myNiceId = friend.recentClear
      ? buildFriendNiceId(friend.studentId, currentUserId, friend.recentClear.clearedAt)
      : '';
    const iSentNice = myNiceId ? mySentNiceIds.has(myNiceId) : false;
    const showBubble = Boolean(
      friend.recentClear && clearAgo && (!iSentNice || justNicedKeys[clearKey])
    );

    return (
      <div
        key={friend.studentId}
        className={`rounded-xl px-2 py-1.5 transition ${
          isSelected
            ? 'bg-amber-400/15 ring-1 ring-amber-300/50'
            : 'hover:bg-white/6'
        }`}
      >
        <div className="group flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              setSelectedFriendId((prev) =>
                prev === friend.studentId ? null : friend.studentId
              )
            }
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <div className="relative shrink-0">
              <StepPortraitSvg
                rank={rankInfo.tier.rank}
                solvedSteps={friend.completedCount}
                className="h-10 w-10"
              />
              <span
                className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#0B1220] ${activity.dotClass}`}
                title={activity.label}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-slate-100">
                {friend.displayName}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px]">
                <span className="font-mono font-black text-amber-300">
                  STEP {friend.currentStepNumber}
                </span>
                <span className="text-slate-500">·</span>
                <span className="truncate font-semibold text-teal-300">
                  {friend.completedCount}S完了
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(friend.studentId)}
            className={`shrink-0 rounded-lg p-1.5 transition ${
              isFav
                ? 'text-amber-300 hover:bg-amber-400/15'
                : 'text-slate-500 hover:bg-white/10 hover:text-amber-200'
            }`}
            title={isFav ? 'お気に入りから外す' : 'お気に入りに追加'}
            aria-label={isFav ? 'お気に入りから外す' : 'お気に入りに追加'}
          >
            <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-300' : ''}`} />
          </button>
        </div>

        {/* いいね（🔥ナイス！）を押すまで常時表示されるステップクリア吹き出し */}
        {friend.recentClear && clearAgo && showBubble && (
          <div className="relative mt-2 ml-3 rounded-xl border border-amber-300/35 bg-gradient-to-r from-amber-400/15 via-teal-500/10 to-slate-900/80 px-2.5 py-2 text-[11px] shadow-xs">
            {/* Speech bubble upward pointer */}
            <span
              aria-hidden="true"
              className="absolute -top-1.5 left-4 h-2.5 w-2.5 rotate-45 border-t border-l border-amber-300/35 bg-[#1B2230]"
            />
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0 leading-snug text-amber-100">
                <span className="font-mono font-black text-amber-300">
                  STEP {friend.recentClear.stepNumber}
                </span>{' '}
                をクリアしました！
                <span className="ml-1 text-[9.5px] text-slate-400">({clearAgo})</span>
              </div>
            </div>
            {onToggleNice && (
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleClickNice(friend, clearKey, iSentNice)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition active:scale-95 ${
                    iSentNice
                      ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 shadow-[0_0_10px_rgba(251,146,60,0.55)]'
                      : 'border border-amber-300/45 bg-amber-400/10 text-amber-200 hover:bg-amber-400/25'
                  }`}
                  title={iSentNice ? 'ナイス！送信済み' : 'このクリアに「ナイス！」を送る'}
                >
                  <Flame className="h-3 w-3" />
                  <span>{iSentNice ? 'ナイス送信済み！' : 'ナイス！'}</span>
                  {clearNices.length > 0 && (
                    <span className="ml-0.5 font-mono">{clearNices.length}</span>
                  )}
                </button>
                {clearNices.length > 0 && (
                  <span className="truncate text-[9.5px] text-slate-400">
                    {clearNices
                      .slice(0, 2)
                      .map((n) => n.fromDisplayName)
                      .join('・')}
                    {clearNices.length > 2 ? ` 他${clearNices.length - 2}人` : ''}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const sidebarBody = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0D1526] via-[#0B1220] to-[#090F1B] text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-300/15 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400/25 to-teal-400/20 ring-1 ring-amber-300/35">
            <Users className="h-3.5 w-3.5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black tracking-wide text-amber-100">
                フレンド
              </span>
              <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-300 ring-1 ring-amber-300/30">
                ★ {favoriteFriends.length}
              </span>
            </div>
            <div className="text-[10px] font-medium text-slate-400">
              {recentBubbleFavCount > 0
                ? `🔥 ${recentBubbleFavCount}人のクリアにナイスを送ろう！`
                : activeTodayFavCount > 0
                  ? `今日 ${activeTodayFavCount}人が学習中`
                  : `登録生徒 ${namedPeers.length}人`}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          title="フレンド欄を折りたたむ"
          aria-label="フレンド欄を折りたたむ"
        >
          <PanelRightClose className="h-4 w-4" />
        </button>
      </div>

      {/* Friend Search Input */}
      <div className="border-b border-white/8 px-3 py-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="友人の名前で検索..."
            className="w-full rounded-lg border border-white/12 bg-slate-900/90 py-1.5 pr-7 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white"
              aria-label="検索をクリア"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Incoming 🔥 Nice Reactions Banner for Current Student (Past 24h) */}
      {incomingNices.length > 0 && (
        <div className="border-b border-orange-400/25 bg-gradient-to-r from-orange-500/20 via-amber-500/15 to-transparent px-3 py-2 text-[11px]">
          <div className="flex items-start gap-1.5">
            <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-400" />
            <div className="min-w-0 leading-snug text-amber-100">
              <strong className="text-amber-300">{incomingNices[0].fromDisplayName}</strong>
              {incomingNices.length > 1
                ? ` 他${incomingNices.length - 1}人`
                : ' さん'}
              から{' '}
              <span className="font-mono font-bold text-white">
                STEP {incomingNices[0].stepNumber}
              </span>{' '}
              に「ナイス！」が届きました！
            </div>
          </div>
        </div>
      )}

      {/* Selected Friend Profile Summary Card */}
      {selectedFriend && (() => {
        const rankInfo = computeStudentRankBySteps(selectedFriend.completedCount);
        const activity = getActivityMeta(selectedFriend.updatedAt, nowMs);
        const isFav = favoriteSet.has(selectedFriend.studentId);
        const stepTitle = getStepTitleByNumber(selectedFriend.currentStepNumber);

        return (
          <div className="border-b border-amber-300/20 bg-gradient-to-br from-slate-800/80 via-slate-900/90 to-[#0B1220] px-3.5 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <StepPortraitSvg
                  rank={rankInfo.tier.rank}
                  solvedSteps={selectedFriend.completedCount}
                  className="h-14 w-14"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-black text-white">
                    {selectedFriend.displayName}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-300/35">
                      <Sparkles className="h-2.5 w-2.5" />
                      Rank {rankInfo.tier.rank}・{rankInfo.tier.nameJa}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${activity.dotClass}`} />
                    <span>{activity.label}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFriendId(null)}
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="概要を閉じる"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 rounded-lg border border-white/10 bg-black/30 px-2.5 py-2">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                <span>現在のステップ</span>
                <span className="font-mono text-amber-300">
                  STEP {selectedFriend.currentStepNumber}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] font-bold text-slate-100">
                {stepTitle}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/8 pt-1.5 text-center">
                <div className="rounded bg-white/5 py-1">
                  <div className="text-[9px] font-semibold text-slate-400">クリア済</div>
                  <div className="font-mono text-xs font-black text-teal-300">
                    {selectedFriend.completedCount} STEP
                  </div>
                </div>
                <div className="rounded bg-white/5 py-1">
                  <div className="text-[9px] font-semibold text-slate-400">今週</div>
                  <div className="font-mono text-xs font-black text-amber-200">
                    +{selectedFriend.weeklyClearedCount}S / {selectedFriend.weeklySolvedCount}問
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleFavorite(selectedFriend.studentId)}
              className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-black transition ${
                isFav
                  ? 'border border-amber-300/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                  : 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow-xs hover:brightness-105'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-300' : ''}`} />
              <span>
                {isFav ? 'お気に入り登録済み（解除）' : 'お気に入りに追加'}
              </span>
            </button>
          </div>
        );
      })()}

      {/* Scrollable Body: Search Results OR LoL-Style Pinned Favorites */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5">
        {trimmedQuery ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between px-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              <span>検索結果</span>
              <span className="font-mono">{searchResults.length}件</span>
            </div>
            {searchResults.length === 0 ? (
              <div className="mx-1 rounded-xl border border-white/8 bg-white/3 px-3 py-4 text-center text-[11px] leading-relaxed text-slate-400">
                「{trimmedQuery}」に一致する生徒は見つかりませんでした。
                <br />
                <span className="text-[10px] text-slate-500">
                  ひらがな・カタカナどちらでも検索できます
                </span>
              </div>
            ) : (
              <div className="space-y-1">
                {searchResults.map((friend) => renderFriendRow(friend))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Pinned Favorites Section */}
            <div>
              <div className="mb-1.5 flex items-center justify-between px-2 text-[10px] font-bold tracking-wider text-amber-200/80 uppercase">
                <span>★ お気に入りフレンド</span>
                <span className="font-mono text-slate-400">
                  {favoriteFriends.length}
                </span>
              </div>
              {favoriteFriends.length === 0 ? (
                <div className="mx-1 rounded-xl border border-dashed border-amber-300/20 bg-white/3 px-3 py-4 text-center text-[11px] leading-relaxed text-slate-400">
                  上の検索欄から友達の名前を探して{' '}
                  <span className="font-bold text-amber-300">★</span>{' '}
                  を押すと、ここにアイコンと進度・クリア吹き出しが常時表示されます。
                </div>
              ) : (
                <div className="space-y-1">
                  {favoriteFriends.map((friend) => renderFriendRow(friend))}
                </div>
              )}
            </div>

            {/* Collapsible Same-Class Quick Discovery */}
            {classmates.length > 0 && (
              <div className="border-t border-white/8 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClassmates((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[10px] font-bold text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
                >
                  <span className="flex items-center gap-1">
                    {showClassmates ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                    同じクラスの仲間（{currentClassGroup}）
                  </span>
                  <span className="font-mono">{classmates.length}</span>
                </button>
                {showClassmates && (
                  <div className="mt-1 space-y-1">
                    {classmates.map((friend) => renderFriendRow(friend))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Subtle Footer Note */}
      <div className="border-t border-white/8 px-3 py-2 text-center text-[10px] text-slate-500">
        氏名・アイコン・ステップ・最新クリアを表示
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Docked Right LoL Friend Sidebar */}
      {open ? (
        <aside
          aria-label="フレンドサイドバー"
          className="fixed top-14 right-0 bottom-0 z-20 hidden w-[268px] border-l border-amber-300/20 shadow-[0_0_28px_rgba(2,6,23,0.45)] lg:block"
        >
          {sidebarBody}
        </aside>
      ) : (
        /* Desktop Collapsed Slim Vertical Rail (Shows mini friend icons + un-niced 🔥 badge!) */
        <aside
          aria-label="フレンドサイドバー（縮小中）"
          className="fixed top-14 right-0 bottom-0 z-20 hidden w-12 flex-col items-center border-l border-amber-300/20 bg-[#0B1220] py-3 text-slate-200 shadow-lg lg:flex"
        >
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            className="flex flex-col items-center gap-1 rounded-xl p-1.5 text-amber-300 transition hover:bg-white/10"
            title="フレンド欄を開く"
            aria-label="フレンド欄を開く"
          >
            <PanelRightOpen className="h-4 w-4" />
            <span className="font-mono text-[9px] font-black">
              ★{favoriteFriends.length}
            </span>
          </button>

          <div className="my-2 h-px w-7 bg-white/10" />

          <div className="flex flex-1 flex-col items-center gap-2 overflow-y-auto py-1">
            {favoriteFriends.slice(0, 10).map((friend) => {
              const rankInfo = computeStudentRankBySteps(friend.completedCount);
              const activity = getActivityMeta(friend.updatedAt, nowMs);
              const pendingBubble = hasPendingNiceBubble(friend);
              const clearAgo = friend.recentClear
                ? formatClearAgo(friend.recentClear.clearedAt, nowMs)
                : null;
              return (
                <button
                  key={friend.studentId}
                  type="button"
                  onClick={() => {
                    setSelectedFriendId(friend.studentId);
                    onOpenChange(true);
                  }}
                  className="relative rounded-full p-0.5 transition hover:scale-105 hover:ring-2 hover:ring-amber-300/60"
                  title={
                    pendingBubble && clearAgo && friend.recentClear
                      ? `${friend.displayName} — STEP ${friend.recentClear.stepNumber} クリア！（${clearAgo}）`
                      : `${friend.displayName} — STEP ${friend.currentStepNumber}（${friend.completedCount}S完了）`
                  }
                >
                  <StepPortraitSvg
                    rank={rankInfo.tier.rank}
                    solvedSteps={friend.completedCount}
                    className="h-9 w-9"
                  />
                  {pendingBubble ? (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-[9px] text-white ring-2 ring-[#0B1220]">
                      🔥
                    </span>
                  ) : (
                    <span
                      className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#0B1220] ${activity.dotClass}`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Mobile / Tablet Edge Button + Slide-Over Drawer */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="fixed top-20 right-0 z-30 flex items-center gap-1.5 rounded-l-xl border border-r-0 border-amber-300/40 bg-[#0D1526] px-2.5 py-2 text-[11px] font-black text-amber-200 shadow-lg transition hover:bg-[#131F36] lg:hidden"
          aria-label="フレンド欄を開く"
        >
          <Users className="h-3.5 w-3.5 text-amber-300" />
          <span>フレンド</span>
          {recentBubbleFavCount > 0 ? (
            <span className="rounded-full bg-orange-500 px-1.5 font-mono text-[10px] text-white">
              🔥{recentBubbleFavCount}
            </span>
          ) : (
            favoriteFriends.length > 0 && (
              <span className="rounded-full bg-amber-400/20 px-1.5 font-mono text-[10px] text-amber-300">
                {favoriteFriends.length}
              </span>
            )
          )}
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => onOpenChange(false)}
        >
          <div
            className="h-full w-[280px] max-w-[85vw] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
