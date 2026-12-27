'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  Pin,
  Share2,
  Star,
} from 'lucide-react';
import type { GameDetailPayload, NormalizedAchievement, PinnedAchievementItem, UserPreferences } from '@/lib/domain/types';
import { APP_CONFIG } from '@/lib/config';
import { formatDurationCompact, formatRetroRatio } from '@/lib/domain/rules';
import {
  getGuestPreferences,
  GUEST_DEFAULT_PREFS,
  saveGuestPreferences,
} from '@/lib/client/storage';
import { playTrophyChime } from '@/lib/client/chime';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { LocalTime } from '@/components/ui/LocalTime';
import { GameCoverTile } from '@/components/ui/GameCoverTile';
import { TrophyKindChip } from '@/components/ui/TrophyBadgeIcon';
import { LazyTrophyStage } from '@/components/trophy3d/LazyTrophyStage';

type AchFilter = 'all' | 'earned' | 'locked' | 'missable' | 'progression';

const TIER_DOT: Record<NormalizedAchievement['tier'], string> = {
  gold: 'text-[#DCB65D]',
  silver: 'text-[#BAC3CF]',
  bronze: 'text-[#BE8357]',
};

const emptySubscribe = () => () => {};

export function GameDetailClient({
  detail,
  routeHandle,
}: {
  detail: GameDetailPayload;
  routeHandle: string;
}) {
  const storedSort = useSyncExternalStore(
    emptySubscribe,
    () => getGuestPreferences().achDefaultSort,
    () => GUEST_DEFAULT_PREFS.achDefaultSort,
  );
  const [sortOverride, setSortOverride] = useState<UserPreferences['achDefaultSort'] | null>(null);
  const achSort = sortOverride ?? storedSort;

  const [filter, setFilter] = useState<AchFilter>('all');
  const [showToast, setShowToast] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pinnedAchs, setPinnedAchs] = useState<PinnedAchievementItem[]>([]);
  const [signedInUlid, setSignedInUlid] = useState<string | null>(null);
  const [signedInUsername, setSignedInUsername] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [ownedGameIds, setOwnedGameIds] = useState<Set<number> | null>(null);
  const [chasingIds, setChasingIds] = useState<number[]>([]);
  const [editingNoteAchId, setEditingNoteAchId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    if (document.cookie.split(';').some((c) => c.trim() === 'rc_signed_in=1')) {
      fetch('/api/me', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((me: { ulid?: string; csrfToken?: string; preferences?: UserPreferences } | null) => {
          if (me?.ulid) {
            setSignedInUlid(me.ulid);
            fetch(`/api/profile/${encodeURIComponent(me.ulid)}`)
              .then((pr) => (pr.ok ? pr.json() : null))
              .then((pd: { profile?: { username?: string }; allGames?: Array<{ gameId: number }> } | null) => {
                if (pd?.profile?.username) setSignedInUsername(pd.profile.username);
                if (pd?.allGames) {
                  setOwnedGameIds(new Set(pd.allGames.map((g) => g.gameId)));
                }
              })
              .catch(() => {});
          }
          if (me?.csrfToken) setCsrfToken(me.csrfToken);
          if (me?.preferences?.showcase?.pinnedAchievements) {
            setPinnedAchs(me.preferences.showcase.pinnedAchievements);
          }
          if (me?.preferences?.chasingGameIds) {
            setChasingIds(Array.from(new Set(me.preferences.chasingGameIds)));
          }
        })
        .catch(() => {});
    }
  }, []);

  const isOwnedInMyLibrary = Boolean(ownedGameIds?.has(detail.gameId));
  const isChasing = chasingIds.includes(detail.gameId);
  const isViewingMyOwnRoute =
    Boolean(signedInUlid) &&
    (routeHandle.trim().toUpperCase() === signedInUlid!.toUpperCase() ||
      (signedInUsername !== null && routeHandle.trim().toLowerCase() === signedInUsername.toLowerCase()));

  const toggleChaseGame = () => {
    if (!signedInUlid || !csrfToken || !isOwnedInMyLibrary) return;
    const nextChasing = isChasing
      ? chasingIds.filter((id) => id !== detail.gameId)
      : Array.from(new Set([...chasingIds, detail.gameId]));
    setChasingIds(nextChasing);
    const current = getGuestPreferences();
    const updatedPrefs: UserPreferences = {
      ...current,
      chasingGameIds: nextChasing,
    };
    saveGuestPreferences(updatedPrefs);
    fetch('/api/me/preferences', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({ preferences: updatedPrefs }),
    }).catch(() => {});
  };

  const persistPinnedAchs = (nextList: PinnedAchievementItem[]) => {
    setPinnedAchs(nextList);
    const current = getGuestPreferences();
    const updatedPrefs: UserPreferences = {
      ...current,
      showcase: { ...current.showcase, pinnedAchievements: nextList },
    };
    saveGuestPreferences(updatedPrefs);
    if (csrfToken) {
      fetch('/api/me/preferences', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ preferences: updatedPrefs }),
      }).catch(() => {});
    }
  };

  useEffect(() => {
    const saved = getGuestPreferences();
    if (detail.trophyKind === 'sapphire') {
      const toastKey = `retrocabi:toast:${detail.gameId}`;
      try {
        if (!window.sessionStorage.getItem(toastKey)) {
          window.sessionStorage.setItem(toastKey, '1');
          const showTimer = window.setTimeout(() => {
            setShowToast(true);
            if (saved.chimeEnabled) playTrophyChime('sapphire');
          }, 0);
          const hideTimer = window.setTimeout(() => setShowToast(false), 4500);
          return () => {
            window.clearTimeout(showTimer);
            window.clearTimeout(hideTimer);
          };
        }
      } catch {
        // ignore
      }
    }
    return undefined;
  }, [detail.gameId, detail.trophyKind]);

  const setSort = (next: UserPreferences['achDefaultSort']) => {
    setSortOverride(next);
    const current = getGuestPreferences();
    saveGuestPreferences({ ...current, achDefaultSort: next });
  };

  const filtered = useMemo(() => {
    const list: NormalizedAchievement[] = detail.achievements.filter((a) => {
      if (filter === 'earned') return a.earned;
      if (filter === 'locked') return !a.earned;
      if (filter === 'missable') return a.type === 'missable';
      if (filter === 'progression') return a.type === 'progression' || a.type === 'win_condition';
      return true;
    });
    const sorted = [...list];
    switch (achSort) {
      case 'unearned-first':
        sorted.sort((a, b) => Number(a.earned) - Number(b.earned) || a.displayOrder - b.displayOrder);
        break;
      case 'rarest':
        sorted.sort((a, b) => (a.rarityPct ?? 999) - (b.rarityPct ?? 999));
        break;
      case 'points':
        sorted.sort((a, b) => b.points - a.points || b.retroPoints - a.retroPoints);
        break;
      default:
        sorted.sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
    }
    return sorted;
  }, [achSort, detail.achievements, filter]);

  const accent =
    detail.accentColor && /^#[0-9a-f]{6}$/i.test(detail.accentColor) ? detail.accentColor : '#9FB6DA';
  const playtime = formatDurationCompact(detail.userTotalPlaytimeSec);
  const medianBeat = formatDurationCompact(
    detail.progression?.medianTimeToBeatHardcoreSec ?? detail.progression?.medianTimeToBeatSec,
  );
  const medianMaster = formatDurationCompact(detail.progression?.medianTimeToMasterSec);
  const missableCount = detail.achievements.filter((a) => a.type === 'missable').length;
  const highestEarnedTier: NormalizedAchievement['tier'] | null = useMemo(() => {
    let best: NormalizedAchievement['tier'] | null = null;
    for (const a of detail.achievements) {
      if (!a.earned) continue;
      if (a.tier === 'gold') return 'gold';
      if (a.tier === 'silver') best = 'silver';
      else if (best === null) best = 'bronze';
    }
    return best;
  }, [detail.achievements]);
  const detailMode =
    detail.highestAwardKind === 'mastered' || detail.highestAwardKind === 'beaten-hardcore'
      ? 'hardcore'
      : detail.highestAwardKind === 'completed' || detail.highestAwardKind === 'beaten-softcore'
        ? 'casual'
        : null;
  const heroKind = detail.trophyKind ?? highestEarnedTier;
  const heroLabel =
    detail.trophyKind
      ? (detail.trophyLabel ?? detail.trophyKind)
      : highestEarnedTier
        ? `Highest earned · ${highestEarnedTier[0]!.toUpperCase()}${highestEarnedTier.slice(1)}`
        : '';

  const onShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${detail.title} · retrocabi.net`, url });
        return;
      } catch {
        // fallback copy
      }
    }
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#111214]">
      {/* Subtle monochrome-toned top wash from game art */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px]"
        style={{
          background: `radial-gradient(ellipse 75% 80% at 50% -15%, color-mix(in srgb, ${accent} 16%, transparent), transparent 72%)`,
        }}
      />

      {/* Opaque bottom-docked toast with dismiss */}
      {showToast && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-5 z-50 flex items-center justify-between gap-3 rounded-lg border border-white/14 bg-[#17191D] px-4 py-3 pb-safe shadow-[0_16px_40px_rgba(0,0,0,0.72)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:min-w-[280px]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <img src="/trophies/sapphire.webp" alt="" className="h-10 w-10 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#5499F0]">Sapphire · Hardcore</p>
              <p className="truncate text-sm font-medium text-[#F2F3F5]">{detail.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowToast(false)}
            aria-label="Dismiss toast"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/8 hover:text-[#F2F3F5]"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}

      <header className="overlay-glass sticky top-0 z-30 border-b border-white/[0.08] px-safe pt-safe">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link
              href={`/u/${encodeURIComponent(routeHandle)}`}
              className="inline-flex min-h-9 items-center gap-1.5 text-sm text-[#A4AAB4] transition hover:text-[#F2F3F5]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Shelf
            </Link>
            <div className="hidden h-4 w-px bg-white/10 sm:block" aria-hidden="true" />
            <div className="hidden sm:block">
              <Wordmark compact />
            </div>
          </div>
          <div className="flex items-center gap-3">
            {signedInUlid && (
              <button
                type="button"
                disabled={!isOwnedInMyLibrary}
                onClick={toggleChaseGame}
                title={
                  !isOwnedInMyLibrary
                    ? 'Not in your RetroAchievements library'
                    : isChasing
                      ? 'Remove from Chasing'
                      : 'Add to Chasing'
                }
                aria-label={
                  !isOwnedInMyLibrary
                    ? 'Chase unavailable (not in your library)'
                    : isChasing
                      ? 'Remove from Chasing'
                      : 'Add to Chasing'
                }
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                  !isOwnedInMyLibrary
                    ? 'cursor-not-allowed border-white/[0.06] text-[#838A96]/45'
                    : isChasing
                      ? 'cursor-pointer border-[#DCB65D]/45 text-[#DCB65D]'
                      : 'cursor-pointer border-white/[0.1] text-[#A4AAB4] hover:text-[#F2F3F5]'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isChasing && isOwnedInMyLibrary ? 'fill-current' : ''}`} aria-hidden="true" />
                <span className="hidden sm:inline">{isChasing && isOwnedInMyLibrary ? 'Chasing' : 'Chase'}</span>
              </button>
            )}
            <a
              href={detail.raGameUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 text-xs text-[#A4AAB4] transition hover:text-[#F2F3F5]"
            >
              View on RA
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onShare}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[#F2F3F5] px-3 text-xs font-semibold text-[#111214] transition hover:bg-white"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-safe py-8 sm:py-10">
        {/* Open editorial header — zero box-soup */}
        <section className="grid gap-8 border-b border-white/[0.08] pb-8 md:grid-cols-[1fr_240px] md:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#A4AAB4]">
              <span>{detail.consoleName}</span>
              {detail.trophyKind && (
                <>
                  <span className="text-white/20" aria-hidden="true">·</span>
                  <TrophyKindChip kind={detail.trophyKind} mode={detailMode} compact />
                </>
              )}
              {detail.setUpdated && (
                <>
                  <span className="text-white/20" aria-hidden="true">·</span>
                  <span className="text-[#DCB65D]">Set updated</span>
                </>
              )}
              {detail.chips.map((c) => (
                <span key={c.raw} className="text-[#838A96]">
                  · {c.label}
                </span>
              ))}
            </div>

            <div className="flex items-start gap-4 sm:gap-5">
              <GameCoverTile
                title={detail.title}
                consoleName={detail.consoleName}
                boxArtUrl={detail.boxArtUrl}
                iconUrl={detail.imageIcon}
                accentColor={accent}
                className="h-28 w-[84px] shrink-0 shadow-[0_12px_24px_rgba(0,0,0,0.5)] sm:h-32 sm:w-[96px]"
              />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#F2F3F5] sm:text-4xl [overflow-wrap:anywhere]">
                  {detail.title}
                </h1>
                {(detail.developer || detail.genre || detail.released) && (
                  <p className="mt-2 text-sm text-[#838A96]">
                    {[detail.developer, detail.genre, detail.released].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>

            {/* Single-axis hairline metrics strip (deduplicated) */}
            <dl className="mt-7 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-white/[0.08] pt-5 sm:grid-cols-3 tabular-nums">
              <div>
                <dt className="text-[11px] text-[#838A96]">
                  {detail.numAwardedToUser > detail.numAwardedToUserHardcore
                    ? 'Hardcore / All'
                    : 'Hardcore'}
                </dt>
                <dd className="mt-1 text-lg font-semibold text-[#F2F3F5]">
                  {detail.numAwardedToUserHardcore}
                  <span className="text-sm font-normal text-[#838A96]">/{detail.numAchievements}</span>
                  {detail.numAwardedToUser > detail.numAwardedToUserHardcore && (
                    <span className="ml-2 text-xs font-normal text-[#A4AAB4]">
                      ({detail.numAwardedToUser} all)
                    </span>
                  )}
                </dd>
              </div>
              {playtime && (
                <div>
                  <dt className="inline-flex items-center gap-1 text-[11px] text-[#838A96]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Playtime
                  </dt>
                  <dd className="mt-1 text-lg font-semibold text-[#F2F3F5]">{playtime}</dd>
                </div>
              )}
              {detail.rarity.hardcoreMasteryPct !== null && (
                <div
                  title={`${detail.rarity.hardcoreMasters ?? 0} hardcore masteries out of ${detail.numDistinctPlayers.toLocaleString()} distinct players`}
                >
                  <dt className="text-[11px] text-[#838A96]">Mastery rate</dt>
                  <dd className="mt-1 text-lg font-semibold text-[#F2F3F5]">
                    {detail.rarity.hardcoreMasteryPct.toFixed(2)}%
                  </dd>
                </div>
              )}
            </dl>

            {(medianBeat || medianMaster || detail.raForumUrl) && (
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A4AAB4]">
                {medianBeat && (
                  <span>
                    Median beat <span className="text-[#F2F3F5] tabular-nums">{medianBeat}</span>
                  </span>
                )}
                {medianMaster && (
                  <span>
                    Median master <span className="text-[#F2F3F5] tabular-nums">{medianMaster}</span>
                    {detail.progression?.sampleMaster ? ` (${detail.progression.sampleMaster})` : ''}
                  </span>
                )}
                {detail.raForumUrl && (
                  <a
                    href={detail.raForumUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#A4AAB4] underline decoration-white/20 underline-offset-4 transition hover:text-[#F2F3F5]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    Guides &amp; comments
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col items-center">
            {heroKind ? (
              <LazyTrophyStage
                kind={heroKind}
                title={detail.title}
                label={heroLabel}
                awardedAt={detail.highestAwardDate}
                compact
              />
            ) : (
              <GameCoverTile
                title={detail.title}
                consoleName={detail.consoleName}
                boxArtUrl={detail.boxArtUrl}
                iconUrl={detail.imageIcon}
                accentColor={accent}
                className="h-52 w-40"
              />
            )}
          </div>
        </section>

        {/* Native-ratio screenshots strip (live RA title/gameplay art) */}
        {(detail.titleImageUrl || detail.ingameImageUrl) && (
          <section className="flex flex-wrap items-end gap-5 border-b border-white/[0.08] py-6">
            {detail.titleImageUrl && (
              <img
                src={detail.titleImageUrl}
                alt={`${detail.title} title screen`}
                referrerPolicy="no-referrer"
                className="pixel-art max-h-36 w-auto rounded-sm ring-1 ring-white/10"
              />
            )}
            {detail.ingameImageUrl && (
              <img
                src={detail.ingameImageUrl}
                alt={`${detail.title} gameplay screenshot`}
                referrerPolicy="no-referrer"
                className="pixel-art max-h-36 w-auto rounded-sm ring-1 ring-white/10"
              />
            )}
          </section>
        )}

        {/* Filter bar + open hairline achievement ledger */}
        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-3">
            <div className="flex flex-wrap items-center gap-5">
              {[
                { id: 'all' as const, label: `All (${detail.achievements.length})` },
                { id: 'earned' as const, label: 'Earned' },
                { id: 'locked' as const, label: 'Locked' },
                { id: 'missable' as const, label: `Missable (${missableCount})` },
                { id: 'progression' as const, label: 'Story' },
              ].map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    aria-pressed={active}
                    className={`relative min-h-9 cursor-pointer text-xs font-medium transition ${
                      active ? 'text-[#F2F3F5]' : 'text-[#838A96] hover:text-[#A4AAB4]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-[13px] h-px bg-[#F2F3F5]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="ach-sort" className="text-xs text-[#838A96]">
                Sort
              </label>
              <select
                id="ach-sort"
                value={achSort}
                onChange={(e) => setSort(e.target.value as UserPreferences['achDefaultSort'])}
                className="h-9 rounded-md border border-white/12 bg-[#17191D] px-2.5 text-[16px] text-[#F2F3F5] sm:text-xs"
              >
                <option value="default">Default order</option>
                <option value="unearned-first">Unearned first</option>
                <option value="rarest">Rarest first</option>
                <option value="points">Highest points</option>
              </select>
            </div>
          </div>

          <ul className="divide-y divide-white/[0.06]">
            {filtered.map((ach) => {
              const badgeSrc = ach.earned ? ach.badgeUrl : ach.lockedBadgeUrl;
              const showingRealBadge = Boolean(badgeSrc && detail.isDemo === false);
              const ratioLabel = formatRetroRatio(ach.retroRatio);
              return (
                <li
                  key={ach.id}
                  className={`ach-row flex items-start gap-4 py-4 transition sm:items-center ${
                    ach.earned ? '' : 'opacity-75'
                  }`}
                >
                  {/* Pixel-art 64x64 RA badge (live), or 3D tier trophy when earned (demo/fallback), or Lock when locked */}
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sm bg-[#17191D] ring-1 ring-white/[0.08] sm:h-16 sm:w-16">
                    {showingRealBadge ? (
                      <img
                        src={badgeSrc!}
                        alt=""
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="pixel-art h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-1">
                        {ach.earned ? (
                          <img
                            src={`/trophies/${ach.tier}.webp`}
                            alt={`${ach.tier} trophy earned`}
                            width={52}
                            height={52}
                            loading="lazy"
                            decoding="async"
                            className="h-12 w-12 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                          />
                        ) : (
                          <Lock className="h-5 w-5 text-[#838A96]/70" aria-hidden="true" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="text-sm font-medium text-[#F2F3F5] sm:text-[15px] [overflow-wrap:anywhere]">
                        {ach.title}
                      </h2>
                      <span className={`inline-flex items-center gap-1 text-[11px] font-medium capitalize ${TIER_DOT[ach.tier]}`}>
                        {ach.earned && showingRealBadge && (
                          <img
                            src={`/trophies/${ach.tier}.webp`}
                            alt=""
                            width={15}
                            height={15}
                            loading="lazy"
                            decoding="async"
                            className="h-[15px] w-[15px] object-contain"
                          />
                        )}
                        {ach.tier}
                      </span>
                      {ach.type === 'missable' && (
                        <span className="text-[11px] font-medium text-[#E58A8A]">Missable</span>
                      )}
                      {ach.type === 'progression' && (
                        <span className="text-[11px] text-[#838A96]">Story</span>
                      )}
                      {ach.type === 'win_condition' && (
                        <span
                          title="Win condition — completes the game's main ending on RetroAchievements"
                          className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[#7FD1A6] ring-1 ring-[#7FD1A6]/30"
                        >
                          Win condition
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#A4AAB4] [overflow-wrap:anywhere]">
                      {ach.description}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#838A96] tabular-nums">
                      <span>
                        <span className="text-[#F2F3F5]">{ach.points}</span> pts · {ach.retroPoints} RetroPts
                        {ratioLabel ? ` · ${ratioLabel}` : ''}
                      </span>
                      {ach.rarityPct !== null && (
                        <span>
                          {ach.rarityPct.toFixed(1)}% · {ach.rarityLabel}
                        </span>
                      )}
                      {ach.earned && ach.earnedAt && (
                        <span className="text-[#A4AAB4]">
                          {ach.earnedHardcore ? 'Hardcore' : 'Casual'} · <LocalTime iso={ach.earnedAt} includeTime />
                        </span>
                      )}
                      <a
                        href={ach.raUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#A4AAB4] transition hover:text-[#F2F3F5]"
                      >
                        RA
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      {ach.earned && isViewingMyOwnRoute && (
                        (() => {
                          const isPinned = pinnedAchs.some((p) => p.achievementId === ach.id && p.gameId === detail.gameId);
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                if (isPinned) {
                                  persistPinnedAchs(pinnedAchs.filter((p) => !(p.achievementId === ach.id && p.gameId === detail.gameId)));
                                  setEditingNoteAchId(null);
                                } else {
                                  const existingNote = '';
                                  setNoteDraft(existingNote);
                                  setEditingNoteAchId(ach.id);
                                }
                              }}
                              className={`inline-flex cursor-pointer items-center gap-1 transition ${
                                isPinned ? 'text-[#9FB6DA]' : 'text-[#838A96] hover:text-[#F2F3F5]'
                              }`}
                            >
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              {isPinned ? 'Highlighted' : 'Highlight'}
                            </button>
                          );
                        })()
                      )}
                    </div>
                    {ach.earned && editingNoteAchId === ach.id && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const nextItem: PinnedAchievementItem = {
                            gameId: detail.gameId,
                            achievementId: ach.id,
                            title: ach.title,
                            gameTitle: detail.title,
                            badgeUrl: detail.isDemo ? null : ach.badgeUrl,
                            note: noteDraft.trim().slice(0, APP_CONFIG.maxShowcaseNoteLen) || undefined,
                          };
                          const deduped = pinnedAchs.filter(
                            (p) => !(p.achievementId === ach.id && p.gameId === detail.gameId),
                          );
                          persistPinnedAchs([...deduped, nextItem].slice(0, APP_CONFIG.maxSharePins));
                          setEditingNoteAchId(null);
                          setNoteDraft('');
                        }}
                        className="mt-2.5 flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          maxLength={APP_CONFIG.maxShowcaseNoteLen}
                          placeholder='Optional caption (e.g. "First no-damage clear")'
                          aria-label="Showcase caption note"
                          className="h-8 min-w-[210px] flex-1 rounded-md border border-white/14 bg-[#111214] px-2.5 text-xs text-[#F2F3F5] placeholder:text-[#838A96]"
                        />
                        <button
                          type="submit"
                          className="h-8 cursor-pointer rounded-md bg-[#F2F3F5] px-3 text-xs font-semibold text-[#111214]"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteAchId(null)}
                          className="h-8 cursor-pointer px-2 text-xs text-[#838A96] hover:text-[#F2F3F5]"
                        >
                          Cancel
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  );
}
