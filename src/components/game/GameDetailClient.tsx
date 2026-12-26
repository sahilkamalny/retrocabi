'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  Share2,
  Sparkles,
  Check,
} from 'lucide-react';
import type { GameDetailPayload, NormalizedAchievement, UserPreferences } from '@/lib/domain/types';
import {
  formatDurationCompact,
  formatRetroRatio,
} from '@/lib/domain/rules';
import {
  getGuestPreferences,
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

const TIER_STYLE = {
  gold: 'border-[#E3B552]/40 bg-[#E3B552]/12 text-[#F6DFA2]',
  silver: 'border-[#B4BECA]/35 bg-[#B4BECA]/10 text-[#DCE4EE]',
  bronze: 'border-[#B9784A]/40 bg-[#B9784A]/14 text-[#F0BE98]',
};

export function GameDetailClient({
  detail,
  routeHandle,
}: {
  detail: GameDetailPayload;
  routeHandle: string;
}) {
  const [prefs, setPrefs] = useState<UserPreferences>(() => getGuestPreferences());
  const [filter, setFilter] = useState<AchFilter>('all');
  const [showToast, setShowToast] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const saved = getGuestPreferences();
    if (detail.trophyKind === 'platinum') {
      const toastKey = `retrocabi:toast:${detail.gameId}`;
      try {
        if (!window.sessionStorage.getItem(toastKey)) {
          window.sessionStorage.setItem(toastKey, '1');
          const showTimer = window.setTimeout(() => {
            setShowToast(true);
            if (saved.chimeEnabled) playTrophyChime('platinum');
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
    setPrefs((prev) => {
      const updated = { ...prev, achDefaultSort: next };
      saveGuestPreferences(updated);
      return updated;
    });
  };

  const filtered = useMemo(() => {
    let list: NormalizedAchievement[] = detail.achievements.filter((a) => {
      if (filter === 'earned') return a.earned;
      if (filter === 'locked') return !a.earned;
      if (filter === 'missable') return a.type === 'missable';
      if (filter === 'progression') return a.type === 'progression' || a.type === 'win_condition';
      return true;
    });
    list = [...list];
    switch (prefs.achDefaultSort) {
      case 'unearned-first':
        list.sort((a, b) => Number(a.earned) - Number(b.earned) || a.displayOrder - b.displayOrder);
        break;
      case 'rarest':
        list.sort((a, b) => (a.rarityPct ?? 999) - (b.rarityPct ?? 999));
        break;
      case 'points':
        list.sort((a, b) => b.points - a.points || b.retroPoints - a.retroPoints);
        break;
      default:
        list.sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
    }
    return list;
  }, [detail.achievements, filter, prefs.achDefaultSort]);

  const accent = detail.accentColor && /^#[0-9a-f]{6}$/i.test(detail.accentColor) ? detail.accentColor : '#4C8DFF';
  const playtime = formatDurationCompact(detail.userTotalPlaytimeSec);
  const medianBeat = formatDurationCompact(detail.progression?.medianTimeToBeatHardcoreSec ?? detail.progression?.medianTimeToBeatSec);
  const medianMaster = formatDurationCompact(detail.progression?.medianTimeToMasterSec);
  const missableCount = detail.achievements.filter((a) => a.type === 'missable').length;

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
    <div className="relative flex min-h-dvh flex-col bg-[#0A0F1F]">
      {/* Blurred art accent wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 45% at 50% -5%, color-mix(in srgb, ${accent} 28%, transparent), transparent 65%)`,
        }}
      />

      {/* Original Mastered Trophy Toast — opaque bottom-docked panel with dismiss button */}
      {showToast && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-5 z-50 flex items-center justify-between gap-3 rounded-2xl border border-[#DDE7F3]/35 bg-[#101A32] px-4 py-3 pb-safe shadow-[0_18px_48px_rgba(0,0,0,0.85)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:min-w-[290px]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <img src="/trophies/platinum.webp" alt="" className="h-11 w-11 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F6DFA2]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Platinum · Mastered
              </p>
              <p className="truncate text-sm font-medium text-[#F0F4FA]">{detail.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowToast(false)}
            aria-label="Dismiss toast"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#B2BFD4] hover:bg-white/10 hover:text-white"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0A0F1F]/80 px-safe pt-safe backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href={`/u/${encodeURIComponent(routeHandle)}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 text-sm font-medium text-[#DDE7F3] hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Shelf
            </Link>
            <div className="hidden sm:block">
              <Wordmark compact />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={detail.raGameUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 text-xs font-medium text-[#DDE7F3] hover:bg-white/10"
            >
              RA page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onShare}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#F0F4FA] px-3.5 text-xs font-semibold text-[#0A0F1F]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-safe py-6">
        {/* Hero */}
        <section className="vault-glass rounded-2xl p-5 sm:p-7">
          <div className="grid gap-6 md:grid-cols-[1fr_240px] md:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/12 bg-white/6 px-2.5 py-0.5 text-xs text-[#DDE7F3]">
                  {detail.consoleName}
                </span>
                {detail.trophyKind && <TrophyKindChip kind={detail.trophyKind} />}
                {detail.setUpdated && (
                  <span className="rounded-full border border-[#E3B552]/40 bg-[#E3B552]/12 px-2.5 py-0.5 text-xs font-medium text-[#F6DFA2]">
                    Set updated since award
                  </span>
                )}
                {detail.chips.map((c) => (
                  <span
                    key={c.raw}
                    className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 text-xs text-[#B2BFD4]"
                  >
                    {c.label}
                  </span>
                ))}
              </div>

              <h1 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-[#F0F4FA] sm:text-4xl [overflow-wrap:anywhere]">
                {detail.title}
              </h1>

              {(detail.developer || detail.publisher || detail.genre || detail.released) && (
                <p className="mt-2 text-xs text-[#8797B2]">
                  {[detail.developer, detail.genre, detail.released].filter(Boolean).join(' · ')}
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs tabular-nums">
                <div className="rounded-xl border border-white/8 bg-black/25 p-3">
                  <span className="text-[#8797B2]">Hardcore</span>
                  <p className="mt-0.5 text-base font-semibold text-[#F0F4FA]">
                    {detail.numAwardedToUserHardcore}/{detail.numAchievements}
                  </p>
                </div>
                <div className="rounded-xl border border-white/8 bg-black/25 p-3">
                  <span className="text-[#8797B2]">All unlocks</span>
                  <p className="mt-0.5 text-base font-semibold text-[#F0F4FA]">
                    {detail.numAwardedToUser}/{detail.numAchievements}
                  </p>
                </div>
                {playtime && (
                  <div className="rounded-xl border border-white/8 bg-black/25 p-3">
                    <span className="inline-flex items-center gap-1 text-[#8797B2]">
                      <Clock className="h-3 w-3" aria-hidden="true" /> Playtime
                    </span>
                    <p className="mt-0.5 text-base font-semibold text-[#F0F4FA]">{playtime}</p>
                  </div>
                )}
                {detail.rarity.hardcoreMasteryPct !== null && (
                  <div
                    className="rounded-xl border border-white/8 bg-black/25 p-3"
                    title={`${detail.rarity.hardcoreMasters ?? 0} hardcore masteries out of ${detail.numDistinctPlayers.toLocaleString()} distinct players`}
                  >
                    <span className="text-[#8797B2]">Mastery rate</span>
                    <p className="mt-0.5 text-base font-semibold text-[#F0F4FA]">
                      {detail.rarity.hardcoreMasteryPct.toFixed(2)}%
                    </p>
                  </div>
                )}
              </div>

              {(medianBeat || medianMaster || detail.raForumUrl) && (
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#B2BFD4]">
                  {medianBeat && (
                    <span>
                      Median beat: <strong className="text-[#F0F4FA]">{medianBeat}</strong>
                    </span>
                  )}
                  {medianMaster && (
                    <span>
                      Median master: <strong className="text-[#F0F4FA]">{medianMaster}</strong>
                      {detail.progression?.sampleMaster ? ` (${detail.progression.sampleMaster} players)` : ''}
                    </span>
                  )}
                  {detail.raForumUrl && (
                    <a
                      href={detail.raForumUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#9CC2FF] hover:underline"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Guides &amp; comments on RA
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col items-center">
              {detail.trophyKind ? (
                <LazyTrophyStage
                  kind={detail.trophyKind}
                  title={detail.title}
                  label={detail.trophyLabel ?? detail.trophyKind}
                  accentColor={accent}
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
                  className="h-52 w-40 shadow-2xl"
                />
              )}
            </div>
          </div>

          {/* Native-ratio screenshots & box art row (only shown when RA returns real art) */}
          {(detail.boxArtUrl || detail.titleImageUrl || detail.ingameImageUrl) && (
            <div className="mt-6 flex flex-wrap items-end gap-4 border-t border-white/8 pt-5">
              {detail.boxArtUrl && (
                <figure>
                  <img
                    src={detail.boxArtUrl}
                    alt={`${detail.title} box art`}
                    referrerPolicy="no-referrer"
                    className="max-h-40 w-auto rounded-lg ring-1 ring-white/15"
                  />
                </figure>
              )}
              {detail.titleImageUrl && (
                <figure>
                  <img
                    src={detail.titleImageUrl}
                    alt={`${detail.title} title screen`}
                    referrerPolicy="no-referrer"
                    className="pixel-art max-h-40 w-auto rounded-lg ring-1 ring-white/15"
                  />
                </figure>
              )}
              {detail.ingameImageUrl && (
                <figure>
                  <img
                    src={detail.ingameImageUrl}
                    alt={`${detail.title} gameplay screenshot`}
                    referrerPolicy="no-referrer"
                    className="pixel-art max-h-40 w-auto rounded-lg ring-1 ring-white/15"
                  />
                </figure>
              )}
            </div>
          )}
        </section>

        {/* Controls */}
        <section className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as const, label: `All (${detail.achievements.length})` },
                { id: 'earned' as const, label: 'Earned' },
                { id: 'locked' as const, label: 'Locked' },
                { id: 'missable' as const, label: `Missable (${missableCount})` },
                { id: 'progression' as const, label: 'Story' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-medium transition ${
                    filter === item.id
                      ? 'border-[#F0F4FA] bg-[#F0F4FA] text-[#0A0F1F]'
                      : 'border-white/12 bg-white/5 text-[#B2BFD4] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="ach-sort" className="text-xs text-[#8797B2]">
                Sort
              </label>
              <select
                id="ach-sort"
                value={prefs.achDefaultSort}
                onChange={(e) => setSort(e.target.value as UserPreferences['achDefaultSort'])}
                className="h-9 rounded-full border border-white/15 bg-[#0E162B] px-3 text-[16px] sm:text-xs text-[#F0F4FA]"
              >
                <option value="unearned-first">Unearned first</option>
                <option value="default">RA default order</option>
                <option value="rarest">Rarest first</option>
                <option value="points">Highest points</option>
              </select>
            </div>
          </div>

          {/* Scannable Vertical Trophy Ledger */}
          <ul className="space-y-2.5">
            {filtered.map((ach) => {
              const badgeSrc = ach.earned ? ach.badgeUrl : ach.lockedBadgeUrl;
              const ratioLabel = formatRetroRatio(ach.retroRatio);
              return (
                <li
                  key={ach.id}
                  className={`flex items-start gap-3.5 rounded-2xl border p-3.5 transition sm:items-center sm:p-4 ${
                    ach.earned
                      ? 'border-white/12 bg-[#111B33]/85'
                      : 'border-white/8 bg-[#0B1224]/65 opacity-90'
                  }`}
                >
                  {/* Pixel-art 64×64 badge (unoptimized) */}
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#060A15] ring-1 ring-white/12">
                    {badgeSrc && detail.isDemo === false ? (
                      <img
                        src={badgeSrc}
                        alt=""
                        width={64}
                        height={64}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="pixel-art h-16 w-16 object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        {ach.earned ? (
                          <CheckCircle2 className="h-7 w-7 text-[#4C8DFF]" aria-hidden="true" />
                        ) : (
                          <Lock className="h-6 w-6 text-[#8797B2]/60" aria-hidden="true" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-display text-sm font-semibold text-[#F0F4FA] sm:text-[15px] [overflow-wrap:anywhere]">
                        {ach.title}
                      </h2>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${TIER_STYLE[ach.tier]}`}>
                        {ach.tier}
                      </span>
                      {ach.type === 'missable' && (
                        <span className="rounded-full border border-[#FF7A7A]/45 bg-[#FF7A7A]/14 px-2 py-0.5 text-[10px] font-semibold text-[#FFB5B5]">
                          Missable
                        </span>
                      )}
                      {ach.type === 'progression' && (
                        <span className="rounded-full border border-[#4C8DFF]/35 bg-[#4C8DFF]/12 px-2 py-0.5 text-[10px] text-[#B8D4FF]">
                          Progression
                        </span>
                      )}
                      {ach.type === 'win_condition' && (
                        <span className="rounded-full border border-[#E3B552]/40 bg-[#E3B552]/12 px-2 py-0.5 text-[10px] text-[#F6DFA2]">
                          Win condition
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#B2BFD4] [overflow-wrap:anywhere]">
                      {ach.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[#8797B2] tabular-nums">
                      <span>
                        <strong className="text-[#DDE7F3]">{ach.points}</strong> pts ({ach.retroPoints} RetroPts{ratioLabel ? ` · ${ratioLabel}` : ''})
                      </span>
                      {ach.rarityPct !== null && (
                        <span>
                          {ach.rarityPct.toFixed(1)}% · {ach.rarityLabel}
                        </span>
                      )}
                      {ach.earned && ach.earnedAt && (
                        <span className="text-[#B2BFD4]">
                          {ach.earnedHardcore ? 'Hardcore' : 'Casual'} · <LocalTime iso={ach.earnedAt} includeTime />
                        </span>
                      )}
                      <a
                        href={ach.raUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#9CC2FF] hover:underline"
                      >
                        RA
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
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
