'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, Download, ExternalLink } from 'lucide-react';
import type { ProfileShelfPayload, StatsPayload } from '@/lib/domain/types';
import { APP_CONFIG } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { LocalTime } from '@/components/ui/LocalTime';
import { GoldStarIcon } from '@/components/ui/TrophyBadgeIcon';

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
  const [mosaicMode, setMosaicMode] = useState<'trophies' | 'boxart'>('trophies');
  const [badgeCompact, setBadgeCompact] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState(false);
  const [mosaicPreviewLoaded, setMosaicPreviewLoaded] = useState(false);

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

  const mosaicUrl = `/api/og/mosaic/${encodeURIComponent(routeHandle)}?nums=${mosaicNumbers ? 1 : 0}&wm=${mosaicWatermark ? 1 : 0}&mode=${mosaicMode}`;
  const storyUrl = `/api/og/story/${encodeURIComponent(routeHandle)}`;
  const shelfCardUrl = `/api/og/shelf/${encodeURIComponent(routeHandle)}`;
  const badgePath = `/api/badge/${encodeURIComponent(routeHandle)}${badgeCompact ? '?style=compact' : ''}`;

  return (
    <div className="flex min-h-dvh flex-col bg-[#111214]">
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
          <p className="text-sm font-medium text-[#F2F3F5]">{shelf.profile.username}</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-safe py-8 sm:py-10">
        {/* Heading + coverage */}
        <section className="border-b border-white/[0.08] pb-8">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#F2F3F5] sm:text-3xl">
            Stats
          </h1>
          <p className="mt-1.5 text-xs text-[#838A96] tabular-nums">
            <LocalTime iso={stats.periodStart} /> – <LocalTime iso={stats.periodEnd} /> ·{' '}
            {stats.totalUnlocksInPeriod.toLocaleString()} unlocks
            {stats.isDemo ? ' · Demo data' : ''}
          </p>

          <dl className="mt-7 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4 tabular-nums">
            <div>
              <dt className="text-[11px] text-[#838A96]">Hardcore share</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#F2F3F5]">{stats.hardcoreSharePct}%</dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#838A96]">Current streak</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#F2F3F5]">{stats.currentStreakDays}d</dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#838A96]">Longest streak</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#F2F3F5]">{stats.longestStreakDays}d</dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#838A96]">Total trophies</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#F2F3F5]">
                {shelf.profile.trophyCounts.total}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#838A96]">RetroPts</dt>
              <dd className="mt-1 text-lg font-medium text-[#F2F3F5]">
                {shelf.profile.retroPoints.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#838A96]">Casual pts</dt>
              <dd className="mt-1 text-lg font-medium text-[#A4AAB4]">
                {shelf.profile.casualPoints.toLocaleString()}
              </dd>
            </div>
            {shelf.profile.completionPctHardcore !== null && (
              <div>
                <dt className="text-[11px] text-[#838A96]">Completion (HC)</dt>
                <dd className="mt-1 text-lg font-medium text-[#F2F3F5]">
                  {shelf.profile.completionPctHardcore}%
                </dd>
              </div>
            )}
            <div title={shelf.profile.shelfLevel.formulaLabel}>
              <dt className="text-[11px] text-[#838A96]">Shelf level</dt>
              <dd className="mt-1 text-lg font-medium text-[#F2F3F5]">
                Lv {shelf.profile.shelfLevel.level}
                <span className="ml-1.5 text-xs font-normal text-[#838A96]">
                  ({shelf.profile.shelfLevel.progressPct}%)
                </span>
              </dd>
            </div>
          </dl>
        </section>

        {/* Share PNG exports */}
        <section className="border-b border-white/[0.08] pb-10">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#F2F3F5]">Exports</h2>
              <p className="mt-1 text-xs text-[#838A96]">Shareable PNG snapshots.</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#A4AAB4]">
              <div className="inline-flex rounded-md border border-white/[0.1] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    if (mosaicMode !== 'trophies') {
                      setMosaicPreviewLoaded(false);
                      setMosaicMode('trophies');
                    }
                  }}
                  className={`cursor-pointer rounded px-2 py-1 transition ${
                    mosaicMode === 'trophies' ? 'bg-white/[0.1] text-[#F2F3F5]' : 'text-[#838A96]'
                  }`}
                >
                  3D trophies
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mosaicMode !== 'boxart') {
                      setMosaicPreviewLoaded(false);
                      setMosaicMode('boxart');
                    }
                  }}
                  className={`cursor-pointer rounded px-2 py-1 transition ${
                    mosaicMode === 'boxart' ? 'bg-white/[0.1] text-[#F2F3F5]' : 'text-[#838A96]'
                  }`}
                >
                  Box art
                </button>
              </div>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={mosaicNumbers}
                  onChange={(e) => setMosaicNumbers(e.target.checked)}
                  className="accent-[#E3E9F2]"
                />
                Numbering
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={mosaicWatermark}
                  onChange={(e) => setMosaicWatermark(e.target.checked)}
                  className="accent-[#E3E9F2]"
                />
                Domain mark
              </label>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <a
              href={shelfCardUrl}
              download={`${shelf.profile.username}-shelf.png`}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#F2F3F5] px-4 text-xs font-semibold text-[#111214] transition hover:bg-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Shelf PNG
            </a>
            <a
              href={mosaicUrl}
              download={`${shelf.profile.username}-mosaic-${mosaicMode}.png`}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-white/14 px-4 text-xs font-medium text-[#F2F3F5] transition hover:bg-white/[0.05]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Mosaic PNG
            </a>
            <a
              href={storyUrl}
              download={`${shelf.profile.username}-story.png`}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-white/14 px-4 text-xs font-medium text-[#F2F3F5] transition hover:bg-white/[0.05]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Story PNG
            </a>
          </div>

          {/* Live inline Mosaic preview so toggling 3D trophies / Box art visibly updates */}
          <div className="mt-6 overflow-hidden rounded-lg border border-white/[0.08] bg-[#0E0F12]">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2 text-[11px] text-[#838A96]">
              <span>Live mosaic preview ({mosaicMode === 'boxart' ? 'Box art' : '3D trophies'})</span>
              {!mosaicPreviewLoaded && <span className="font-mono">Rendering…</span>}
            </div>
            <img
              key={mosaicUrl}
              src={mosaicUrl}
              alt={`${shelf.profile.username} ${mosaicMode === 'boxart' ? 'box art' : '3D trophy'} mosaic preview`}
              width={1200}
              height={900}
              onLoad={() => setMosaicPreviewLoaded(true)}
              className={`h-auto w-full max-w-[720px] transition duration-300 ${mosaicPreviewLoaded ? 'opacity-100' : 'opacity-50'}`}
            />
          </div>

          {/* Embeddable pure-SVG badge */}
          <div className="mt-8 border-t border-white/[0.06] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium text-[#F2F3F5]">Embeddable SVG badge</h3>
                <p className="mt-0.5 text-xs text-[#838A96]">
                  Drop into a GitHub README or forum signature via <code className="font-mono text-[#A4AAB4]">&lt;img&gt;</code>.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#A4AAB4]">
                  <input
                    type="checkbox"
                    checked={badgeCompact}
                    onChange={(e) => setBadgeCompact(e.target.checked)}
                    className="accent-[#E3E9F2]"
                  />
                  Compact
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    const md = `[![${shelf.profile.username} on ${APP_CONFIG.name}](${APP_CONFIG.defaultSiteUrl}${badgePath})](${APP_CONFIG.defaultSiteUrl}/u/${encodeURIComponent(routeHandle)})`;
                    await navigator.clipboard.writeText(md).catch(() => {});
                    setCopiedBadge(true);
                    window.setTimeout(() => setCopiedBadge(false), 1800);
                  }}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-white/14 px-3 text-xs text-[#F2F3F5] hover:bg-white/[0.05]"
                >
                  {copiedBadge ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedBadge ? 'Copied' : 'Copy Markdown'}
                </button>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <img
                src={badgePath}
                alt={`${shelf.profile.username} embeddable trophy badge`}
                className="max-w-full"
              />
            </div>
          </div>
        </section>

        {/* Milestones */}
        {shelf.milestones.length > 0 && (
          <section className="border-b border-white/[0.08] pb-10">
            <h2 className="text-base font-semibold text-[#F2F3F5]">Milestones</h2>
            <div className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {shelf.milestones.map((m) => (
                <Link
                  key={m.id}
                  href={`/u/${encodeURIComponent(routeHandle)}/game/${m.gameId}`}
                  className="group flex items-center gap-3.5 border-b border-white/[0.06] pb-3.5 transition hover:border-white/25"
                >
                  {m.trophyKind === 'beaten' ? (
                    <GoldStarIcon className="h-10 w-10 shrink-0" />
                  ) : (
                    <img
                      src={`/trophies/${m.trophyKind}.webp`}
                      alt=""
                      className="h-12 w-12 shrink-0 object-contain"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#DCB65D]">{m.label}</p>
                    <p className="truncate text-sm font-medium text-[#F2F3F5] group-hover:underline">
                      {m.gameTitle}
                    </p>
                    {m.awardedAt && (
                      <p className="text-[11px] text-[#838A96]">
                        <LocalTime iso={m.awardedAt} />
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* By Console & By Year — calm monochrome bars */}
        <div className="grid gap-12 border-b border-white/[0.08] pb-10 lg:grid-cols-2">
          <section>
            <h2 className="text-base font-semibold text-[#F2F3F5]">By console</h2>
            <div className="mt-5 space-y-3.5">
              {stats.byConsole.map((c) => (
                <div key={c.consoleName} className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#A4AAB4] tabular-nums">
                    <span className="text-[#F2F3F5]">{c.consoleName}</span>
                    <span>{c.count}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-[#E3E9F2]"
                      style={{ width: `${Math.max(3, (c.count / maxConsoleCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#F2F3F5]">By year</h2>
            <div className="mt-5 flex h-44 items-end gap-4 px-1">
              {stats.byYear.map((y) => (
                <div key={y.year} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[11px] text-[#A4AAB4] tabular-nums">{y.count}</span>
                  <div
                    className="w-full max-w-10 rounded-t-[2px] bg-[#E3E9F2]/85"
                    style={{ height: `${Math.max(8, (y.count / maxYearCount) * 120)}px` }}
                  />
                  <span className="font-mono text-[11px] text-[#838A96]">{y.year}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Activity heatmap */}
        {stats.activityDays.length > 0 && (
          <section className="border-b border-white/[0.08] pb-10">
            <h2 className="text-base font-semibold text-[#F2F3F5]">Activity</h2>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {stats.activityDays.slice(-90).map((d) => {
                const intensity = d.count / maxActivity;
                const bg =
                  intensity > 0.75
                    ? 'bg-[#F2F3F5]'
                    : intensity > 0.45
                      ? 'bg-[#A4AAB4]'
                      : intensity > 0.2
                        ? 'bg-[#5E6572]'
                        : 'bg-[#2C3038]';
                return (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.count} unlocks`}
                    className={`h-3.5 w-3.5 rounded-[2px] ${bg}`}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Hardest unlocks */}
        {stats.hardestUnlocks.length > 0 && (
          <section className="border-b border-white/[0.08] pb-10">
            <h2 className="text-base font-semibold text-[#F2F3F5]">Rarest unlocks</h2>
            <div className="mt-4 divide-y divide-white/[0.06]">
              {stats.hardestUnlocks.map((u) => (
                <a
                  key={`hard-${u.achievementId}-${u.unlockedAt}`}
                  href={u.raUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 py-3.5 transition hover:text-white"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F2F3F5]">{u.title}</p>
                    <p className="mt-0.5 text-xs text-[#838A96]">
                      {u.gameTitle} · {u.consoleName}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-[#A4AAB4] tabular-nums">
                    <span>
                      {u.points} pts · {u.retroPoints} RetroPts
                      {u.retroRatio ? ` (${u.retroRatio.toFixed(2)}×)` : ''}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#838A96]" aria-hidden="true" />
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Trophy Log */}
        <section>
          <h2 className="text-base font-semibold text-[#F2F3F5]">Trophy Log</h2>
          <div className="mt-5 space-y-6">
            {groupedLog.map(([day, entries]) => (
              <div key={day}>
                <h3 className="mb-1 border-b border-white/[0.08] pb-1.5 font-mono text-[11px] text-[#838A96]">
                  <LocalTime iso={`${day}T12:00:00Z`} /> · {entries.length}
                </h3>
                <ul className="divide-y divide-white/[0.05]">
                  {entries.map((entry) => (
                    <li
                      key={`${entry.achievementId}-${entry.unlockedAt}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-medium text-[#F2F3F5]">{entry.title}</span>
                        <span className="text-[#838A96]"> — {entry.gameTitle}</span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            entry.mode === 'hardcore'
                              ? 'text-[#5499F0] ring-1 ring-[#5499F0]/30'
                              : 'text-[#A4AAB4] ring-1 ring-white/12'
                          }`}
                        >
                          {entry.mode === 'hardcore' ? 'Hardcore' : 'Casual'}
                        </span>
                        <span className="text-[#838A96]">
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
