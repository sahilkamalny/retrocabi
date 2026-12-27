'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import type { ComparePayload, TrophyKind } from '@/lib/domain/types';
import { APP_CONFIG } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { shortConsoleName } from '@/components/ui/GameCoverTile';

const KIND_COLOR: Record<TrophyKind, string> = {
  sapphire: 'text-[#5499F0]',
  platinum: 'text-[#E8F1FF]',
  'beaten-hardcore': 'text-[#DCB65D]',
  'beaten-casual': 'text-[#BAC3CF]',
};

function StatRow({
  label,
  aVal,
  bVal,
  suffix = '',
  highlightHigher = true,
  accentClass,
}: {
  label: string;
  aVal: number;
  bVal: number;
  suffix?: string;
  highlightHigher?: boolean;
  accentClass?: string;
}) {
  const max = Math.max(1, aVal, bVal);
  const aWins = highlightHigher && aVal > bVal;
  const bWins = highlightHigher && bVal > aVal;
  const fmt = (n: number) => (suffix === '%' ? n.toFixed(1) : n.toLocaleString());
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] items-center gap-3 py-3 text-xs sm:grid-cols-[minmax(0,1fr)_130px_minmax(0,1fr)] sm:gap-5 tabular-nums">
      <div className="flex flex-col items-end gap-1.5">
        <span className={`font-semibold ${aWins ? (accentClass ?? 'text-[#F2F3F5]') : 'text-[#A4AAB4]'}`}>
          {fmt(aVal)}{suffix}
        </span>
        <div className="flex h-1.5 w-full justify-end overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.max(aVal > 0 ? 4 : 0, (aVal / max) * 100)}%`,
              background: aWins ? '#E3E9F2' : '#555C68',
            }}
          />
        </div>
      </div>

      <span className="text-center text-[11px] font-medium text-[#838A96]">{label}</span>

      <div className="flex flex-col items-start gap-1.5">
        <span className={`font-semibold ${bWins ? (accentClass ?? 'text-[#F2F3F5]') : 'text-[#A4AAB4]'}`}>
          {fmt(bVal)}{suffix}
        </span>
        <div className="flex h-1.5 w-full justify-start overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.max(bVal > 0 ? 4 : 0, (bVal / max) * 100)}%`,
              background: bWins ? '#5499F0' : '#555C68',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function CompareClient({
  initialA,
  initialB,
  comparison,
  error,
}: {
  initialA: string;
  initialB: string;
  comparison: ComparePayload | null;
  error: string | null;
}) {
  const router = useRouter();
  const [playerA, setPlayerA] = useState(initialA);
  const [playerB, setPlayerB] = useState(initialB);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const a = playerA.trim();
    const b = playerB.trim();
    if (!a || !b) return;
    router.push(`/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`);
  };

  const onSwap = () => {
    const nextA = playerB;
    const nextB = playerA;
    setPlayerA(nextA);
    setPlayerB(nextB);
    if (nextA.trim() && nextB.trim()) {
      router.push(`/compare?a=${encodeURIComponent(nextA.trim())}&b=${encodeURIComponent(nextB.trim())}`);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#111214]">
      <header className="overlay-glass sticky top-0 z-30 border-b border-white/[0.08] px-safe pt-safe">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4">
          <Wordmark compact />
          <nav className="flex items-center gap-5 text-xs text-[#A4AAB4]">
            <Link href="/friends" className="hover:text-[#F2F3F5]">Watchlist</Link>
            <Link href="/" className="hover:text-[#F2F3F5]">Search</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-safe py-8 sm:py-12">
        <section>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#F2F3F5] sm:text-3xl">
            Compare players
          </h1>
          <p className="mt-1.5 text-sm text-[#838A96]">
            Side-by-side trophy counts, shared games, and unique Sapphires.
          </p>

          <form onSubmit={onSubmit} className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
            <input
              type="text"
              value={playerA}
              onChange={(e) => setPlayerA(e.target.value)}
              placeholder="Player 1 username"
              aria-label="Player 1 username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="h-11 rounded-lg border border-white/[0.12] bg-[#17191D] px-3.5 text-[16px] text-[#F2F3F5] placeholder:text-[#838A96] focus:border-[#9FB6DA] focus:outline-none sm:text-sm"
            />
            <button
              type="button"
              onClick={onSwap}
              aria-label="Swap players"
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] text-[#A4AAB4] transition hover:bg-white/[0.05] hover:text-[#F2F3F5] sm:w-11"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="text"
              value={playerB}
              onChange={(e) => setPlayerB(e.target.value)}
              placeholder="Player 2 username"
              aria-label="Player 2 username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="h-11 rounded-lg border border-white/[0.12] bg-[#17191D] px-3.5 text-[16px] text-[#F2F3F5] placeholder:text-[#838A96] focus:border-[#9FB6DA] focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#F2F3F5] px-5 text-sm font-semibold text-[#111214] transition hover:bg-white"
            >
              Compare
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {!comparison && (
            <div className="mt-4">
              <Link
                href={`/compare?a=${APP_CONFIG.demoUsername}&b=StarRunner`}
                className="text-xs text-[#A4AAB4] underline decoration-white/25 underline-offset-4 hover:text-[#F2F3F5]"
              >
                Try demo comparison ({APP_CONFIG.demoUsername} vs StarRunner)
              </Link>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-5 rounded-md border border-[#E58A8A]/35 bg-[#E58A8A]/10 p-3 text-xs text-[#F2C2C2]">
              {error}
            </p>
          )}
        </section>

        {comparison && (
          <>
            <section className="border-y border-white/[0.08] py-6">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 pb-5">
                <Link
                  href={`/u/${encodeURIComponent(comparison.a.username)}`}
                  className="text-right group"
                >
                  <p className="truncate text-lg font-semibold text-[#F2F3F5] group-hover:underline sm:text-xl">
                    {comparison.a.username}
                  </p>
                  <p className="font-mono text-xs text-[#838A96]">
                    Lv {comparison.a.shelfLevel.level}
                    {comparison.a.isDemo ? ' · Demo' : ''}
                  </p>
                </Link>
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#838A96]">vs</span>
                <Link
                  href={`/u/${encodeURIComponent(comparison.b.username)}`}
                  className="text-left group"
                >
                  <p className="truncate text-lg font-semibold text-[#F2F3F5] group-hover:underline sm:text-xl">
                    {comparison.b.username}
                  </p>
                  <p className="font-mono text-xs text-[#838A96]">
                    Lv {comparison.b.shelfLevel.level}
                    {comparison.b.isDemo ? ' · Demo' : ''}
                  </p>
                </Link>
              </div>

              <div className="divide-y divide-white/[0.05]">
                <StatRow label="Casual" aVal={comparison.a.trophyCounts.beatenCasual} bVal={comparison.b.trophyCounts.beatenCasual} accentClass="text-[#BAC3CF]" />
                <StatRow label="Hardcore" aVal={comparison.a.trophyCounts.beatenHardcore} bVal={comparison.b.trophyCounts.beatenHardcore} accentClass="text-[#DCB65D]" />
                <StatRow label="Platinum" aVal={comparison.a.trophyCounts.platinum} bVal={comparison.b.trophyCounts.platinum} accentClass="text-[#E8F1FF]" />
                <StatRow label="Sapphire" aVal={comparison.a.trophyCounts.sapphire} bVal={comparison.b.trophyCounts.sapphire} accentClass="text-[#5499F0]" />
                <StatRow label="HC pts" aVal={comparison.a.hardcorePoints} bVal={comparison.b.hardcorePoints} />
                <StatRow label="RetroPts" aVal={comparison.a.retroPoints} bVal={comparison.b.retroPoints} />
                {comparison.a.completionPctHardcore !== null && comparison.b.completionPctHardcore !== null && (
                  <StatRow
                    label="Completion (HC)"
                    aVal={comparison.a.completionPctHardcore}
                    bVal={comparison.b.completionPctHardcore}
                    suffix="%"
                  />
                )}
              </div>

              <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-white/[0.06] pt-4 text-xs text-[#A4AAB4] tabular-nums">
                <span><strong className="text-[#F2F3F5]">{comparison.sharedCount}</strong> shared</span>
                <span><strong className="text-[#5499F0]">{comparison.bothMasteredCount}</strong> both Sapphire</span>
                <span><strong className="text-[#E8F1FF]">{comparison.a.username}</strong> leads {comparison.aLeadsCount}</span>
                <span><strong className="text-[#5499F0]">{comparison.b.username}</strong> leads {comparison.bLeadsCount}</span>
              </div>
            </section>

            {/* Shared games head-to-head */}
            <section>
              <h2 className="text-base font-semibold text-[#F2F3F5]">Shared games</h2>
              {comparison.sharedGames.length === 0 ? (
                <p className="mt-3 text-sm text-[#838A96]">No overlapping games found.</p>
              ) : (
                <div className="mt-4 divide-y divide-white/[0.06]">
                  {comparison.sharedGames.map((g) => (
                    <div
                      key={g.gameId}
                      className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 py-3 text-xs sm:grid-cols-[minmax(0,1fr)_120px_120px_70px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F2F3F5]">{g.title}</p>
                        <p className="text-[11px] text-[#838A96]">{shortConsoleName(g.consoleName)}</p>
                      </div>
                      <span className={`font-mono tabular-nums ${g.aKind ? KIND_COLOR[g.aKind] : 'text-[#838A96]'}`}>
                        {g.aKind ? g.aKind.replace('sapphire', 'saph').replace('platinum', 'plat').replace('beaten-hardcore', 'gold★').replace('beaten-casual', 'silv★') : `${g.aHardcore}/${g.maxPossible}`}
                      </span>
                      <span className={`font-mono tabular-nums ${g.bKind ? KIND_COLOR[g.bKind] : 'text-[#838A96]'}`}>
                        {g.bKind ? g.bKind.replace('sapphire', 'saph').replace('platinum', 'plat').replace('beaten-hardcore', 'gold★').replace('beaten-casual', 'silv★') : `${g.bHardcore}/${g.maxPossible}`}
                      </span>
                      <span className="hidden text-right font-mono text-[11px] text-[#838A96] sm:block">
                        {g.leader === 'tie' ? 'Tie' : g.leader === 'a' ? comparison.a.username.slice(0, 6) : comparison.b.username.slice(0, 6)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Unique Sapphires */}
            <section className="grid gap-10 border-t border-white/[0.08] pt-8 md:grid-cols-2">
              <div>
                <h2 className="text-sm font-semibold text-[#F2F3F5]">
                  Sapphires unique to {comparison.a.username}
                </h2>
                {comparison.aUniqueMasteries.length === 0 ? (
                  <p className="mt-3 text-xs text-[#838A96]">None.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-white/[0.05]">
                    {comparison.aUniqueMasteries.map((t) => (
                      <li key={t.gameId} className="flex items-center gap-3 py-2.5 text-xs">
                        <img src="/trophies/icons/sapphire.webp?v=9" alt="" className="h-6 w-6 shrink-0 object-contain" />
                        <div className="min-w-0">
                          <Link
                            href={`/u/${encodeURIComponent(comparison.a.username)}/game/${t.gameId}`}
                            className="block truncate font-medium text-[#F2F3F5] hover:underline"
                          >
                            {t.title}
                          </Link>
                          <p className="text-[11px] text-[#838A96]">{shortConsoleName(t.consoleName)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-sm font-semibold text-[#F2F3F5]">
                  Sapphires unique to {comparison.b.username}
                </h2>
                {comparison.bUniqueMasteries.length === 0 ? (
                  <p className="mt-3 text-xs text-[#838A96]">None.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-white/[0.05]">
                    {comparison.bUniqueMasteries.map((t) => (
                      <li key={t.gameId} className="flex items-center gap-3 py-2.5 text-xs">
                        <img src="/trophies/icons/sapphire.webp?v=9" alt="" className="h-6 w-6 shrink-0 object-contain" />
                        <div className="min-w-0">
                          <Link
                            href={`/u/${encodeURIComponent(comparison.b.username)}/game/${t.gameId}`}
                            className="block truncate font-medium text-[#F2F3F5] hover:underline"
                          >
                            {t.title}
                          </Link>
                          <p className="text-[11px] text-[#838A96]">{shortConsoleName(t.consoleName)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
