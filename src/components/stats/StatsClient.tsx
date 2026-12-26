'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, ExternalLink, Flame, Trophy } from 'lucide-react';
import type { ProfileShelfPayload, StatsPayload } from '@/lib/domain/types';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { LocalTime } from '@/components/ui/LocalTime';
import { TrophyKindChip } from '@/components/ui/TrophyBadgeIcon';

export function StatsClient({
  shelf,
  stats,
  routeHandle,
}: {
  shelf: ProfileShelfPayload;
  stats: StatsPayload;
  routeHandle: string;
}) {
  const [mosaicNumbers, setMosaicNumbers] = useState(true);
  const [mosaicWatermark, setMosaicWatermark] = useState(true);

  const groupedLog = useMemo(() => {
    const map = new Map<string, StatsPayload['trophyLog']>();
    for (const item of stats.trophyLog) {
      const day = item.unlockedAt.slice(0, 10);
      const list = map.get(day) ?? [];
      list.push(item);
      map.set(day, list);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [stats.trophyLog]);

  const maxConsoleCount = Math.max(1, ...stats.byConsole.map((c) => c.count));
  const maxYearCount = Math.max(1, ...stats.byYear.map((y) => y.count));
  const maxActivity = Math.max(1, ...stats.activityDays.map((d) => d.count));

  const mosaicUrl = `/api/og/mosaic/${encodeURIComponent(routeHandle)}?nums=${mosaicNumbers ? 1 : 0}&wm=${mosaicWatermark ? 1 : 0}`;
  const storyUrl = `/api/og/story/${encodeURIComponent(routeHandle)}`;
  const shelfCardUrl = `/api/og/shelf/${encodeURIComponent(routeHandle)}`;

  return (
    <div className="flex min-h-dvh flex-col bg-[#0A0F1F]">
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
          <p className="font-display text-sm font-semibold text-[#F0F4FA]">
            {shelf.profile.username} · Stats room
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-safe py-6">
        {/* Coverage notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8797B2]">
          <span>
            Unlock history covered:{' '}
            <strong className="text-[#DDE7F3]">
              <LocalTime iso={stats.periodStart} /> – <LocalTime iso={stats.periodEnd} />
            </strong>
            {stats.isDemo && ' (demo data)'}
          </span>
          <span className="tabular-nums">{stats.totalUnlocksInPeriod.toLocaleString()} unlocks in period</span>
        </div>

        {/* Summary row */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
          <div className="vault-glass rounded-2xl p-4">
            <span className="text-xs text-[#8797B2]">Hardcore share</span>
            <p className="mt-1 font-display text-2xl font-semibold text-[#F0F4FA]">{stats.hardcoreSharePct}%</p>
          </div>
          <div className="vault-glass rounded-2xl p-4">
            <span className="inline-flex items-center gap-1 text-xs text-[#8797B2]">
              <Flame className="h-3.5 w-3.5 text-[#E3B552]" aria-hidden="true" /> Current streak
            </span>
            <p className="mt-1 font-display text-2xl font-semibold text-[#F0F4FA]">{stats.currentStreakDays}d</p>
          </div>
          <div className="vault-glass rounded-2xl p-4">
            <span className="text-xs text-[#8797B2]">Longest streak</span>
            <p className="mt-1 font-display text-2xl font-semibold text-[#F0F4FA]">{stats.longestStreakDays}d</p>
          </div>
          <div className="vault-glass rounded-2xl p-4">
            <span className="inline-flex items-center gap-1 text-xs text-[#8797B2]">
              <Trophy className="h-3.5 w-3.5 text-[#DDE7F3]" aria-hidden="true" /> Total trophies
            </span>
            <p className="mt-1 font-display text-2xl font-semibold text-[#F0F4FA]">{shelf.profile.trophyCounts.total}</p>
          </div>
        </section>

        {/* Share Cards & Mastery Mosaic Export */}
        <section className="vault-glass rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Share cards &amp; Mastery Mosaic</h2>
              <p className="text-xs text-[#8797B2]">Download high-res PNGs ready for Discord, Reddit, or stories.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#DDE7F3]">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={mosaicNumbers} onChange={(e) => setMosaicNumbers(e.target.checked)} className="accent-[#4C8DFF]" />
                #N numbering
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={mosaicWatermark} onChange={(e) => setMosaicWatermark(e.target.checked)} className="accent-[#4C8DFF]" />
                retrocabi.net watermark
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={shelfCardUrl}
              download={`${shelf.profile.username}-shelf.png`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#F0F4FA] px-4 text-xs font-semibold text-[#0A0F1F]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Shelf card (1200×630)
            </a>
            <a
              href={mosaicUrl}
              download={`${shelf.profile.username}-mosaic.png`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/18 bg-white/8 px-4 text-xs font-semibold text-[#F0F4FA]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Mastery mosaic (1200×900)
            </a>
            <a
              href={storyUrl}
              download={`${shelf.profile.username}-story.png`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/18 bg-white/8 px-4 text-xs font-semibold text-[#F0F4FA]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Story card (1080×1920)
            </a>
          </div>
        </section>

        {/* Milestones */}
        {shelf.milestones.length > 0 && (
          <section className="vault-glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Milestones</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shelf.milestones.map((m) => (
                <Link
                  key={m.id}
                  href={`/u/${encodeURIComponent(routeHandle)}/game/${m.gameId}`}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3 transition hover:border-[#4C8DFF]/50"
                >
                  <img src={`/trophies/${m.trophyKind}.webp`} alt="" className="h-12 w-12 object-contain" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#E3B552]">{m.label}</p>
                    <p className="truncate text-sm font-medium text-[#F0F4FA]">{m.gameTitle}</p>
                    {m.awardedAt && (
                      <p className="text-[11px] text-[#8797B2]">
                        <LocalTime iso={m.awardedAt} />
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* By Console & By Year */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="vault-glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Trophies by console</h2>
            <div className="mt-4 space-y-3">
              {stats.byConsole.map((c) => (
                <div key={c.consoleName} className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#DDE7F3] tabular-nums">
                    <span>{c.consoleName}</span>
                    <span>{c.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#4C8DFF] to-[#DDE7F3]"
                      style={{ width: `${Math.max(4, (c.count / maxConsoleCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="vault-glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Mastery timeline (by year)</h2>
            <div className="mt-4 flex h-44 items-end gap-3 px-1">
              {stats.byYear.map((y) => (
                <div key={y.year} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-xs text-[#DDE7F3] tabular-nums">{y.count}</span>
                  <div
                    className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-[#1D3566] via-[#4C8DFF] to-[#DDE7F3]"
                    style={{ height: `${Math.max(10, (y.count / maxYearCount) * 120)}px` }}
                  />
                  <span className="font-mono text-[11px] text-[#8797B2]">{y.year}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Activity calendar */}
        {stats.activityDays.length > 0 && (
          <section className="vault-glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Recent activity</h2>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {stats.activityDays.slice(-90).map((d) => {
                const intensity = d.count / maxActivity;
                const bg =
                  intensity > 0.75
                    ? 'bg-[#DDE7F3]'
                    : intensity > 0.45
                      ? 'bg-[#4C8DFF]'
                      : intensity > 0.2
                        ? 'bg-[#2C58A8]'
                        : 'bg-[#1B2C52]';
                return (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.count} unlocks`}
                    className={`h-4 w-4 rounded-xs ${bg}`}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Hardest-won unlocks */}
        {stats.hardestUnlocks.length > 0 && (
          <section className="vault-glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Hardest-won unlocks</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {stats.hardestUnlocks.map((u) => (
                <a
                  key={`hard-${u.achievementId}-${u.unlockedAt}`}
                  href={u.raUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-3.5 transition hover:border-[#E3B552]/50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F0F4FA]">{u.title}</p>
                    <p className="mt-0.5 text-xs text-[#8797B2]">{u.gameTitle} · {u.consoleName}</p>
                    <p className="mt-1 text-xs text-[#F6DFA2] tabular-nums">
                      {u.points} pts · {u.retroPoints} RetroPts{u.retroRatio ? ` (${u.retroRatio.toFixed(2)}×)` : ''}
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#8797B2]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Chronological Trophy Log */}
        <section className="vault-glass rounded-2xl p-5">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Trophy Log</h2>
          <p className="mt-1 text-xs text-[#8797B2]">Chronological unlock ledger grouped by day.</p>
          <div className="mt-4 space-y-5">
            {groupedLog.map(([day, entries]) => (
              <div key={day}>
                <h3 className="mb-2 border-b border-white/8 pb-1 font-mono text-xs text-[#8797B2]">
                  <LocalTime iso={`${day}T12:00:00Z`} /> · {entries.length}
                </h3>
                <ul className="space-y-2">
                  {entries.map((entry) => (
                    <li key={`${entry.achievementId}-${entry.unlockedAt}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-[#F0F4FA]">{entry.title}</span>
                        <span className="text-[#8797B2]"> — {entry.gameTitle}</span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <TrophyKindChip kind={entry.mode === 'hardcore' ? (entry.tier === 'gold' ? 'gold' : 'platinum') : 'silver'} compact />
                        <span className="text-[#8797B2]">
                          <LocalTime iso={entry.unlockedAt} includeTime />
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
