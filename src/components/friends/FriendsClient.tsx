'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Plus, Trash2, Users } from 'lucide-react';
import type { WatchlistFeedItem } from '@/lib/domain/types';
import { APP_CONFIG } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { LocalTime } from '@/components/ui/LocalTime';
import { shortConsoleName } from '@/components/ui/GameCoverTile';
import { GoldStarIcon } from '@/components/ui/TrophyBadgeIcon';

interface ActiveMe {
  authenticated: true;
  ulid: string;
  csrfToken: string;
}

export function FriendsClient({ signInEnabled }: { signInEnabled: boolean }) {
  const [me, setMe] = useState<ActiveMe | null>(null);
  const [checkedAuth, setCheckedAuth] = useState(!signInEnabled);
  const [feed, setFeed] = useState<WatchlistFeedItem[]>([]);
  const [handle, setHandle] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    const res = await fetch('/api/me/watchlist?feed=1', { credentials: 'same-origin' });
    if (res.ok) {
      const data = (await res.json()) as { feed?: WatchlistFeedItem[] };
      setFeed(data.feed ?? []);
    }
  }, []);

  useEffect(() => {
    if (!signInEnabled) return;
    if (!document.cookie.split(';').some((c) => c.trim() === 'rc_signed_in=1')) {
      const t = window.setTimeout(() => setCheckedAuth(true), 0);
      return () => window.clearTimeout(t);
    }
    fetch('/api/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (data: ActiveMe | null) => {
        if (data?.authenticated) {
          setMe(data);
          await loadFeed();
        }
      })
      .finally(() => setCheckedAuth(true));
  }, [loadFeed, signInEnabled]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !handle.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/me/watchlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': me.csrfToken,
        },
        body: JSON.stringify({ handle: handle.trim(), note: note.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not add profile.');
      } else {
        setHandle('');
        setNote('');
        await loadFeed();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (friendUlid: string) => {
    if (!me) return;
    setLoading(true);
    try {
      await fetch('/api/me/watchlist', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': me.csrfToken,
        },
        body: JSON.stringify({ friendUlid }),
      });
      await loadFeed();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#111214]">
      <header className="overlay-glass sticky top-0 z-30 border-b border-white/[0.08] px-safe pt-safe">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4">
          <Wordmark compact />
          <nav className="flex items-center gap-5 text-xs text-[#A4AAB4]">
            <Link href="/compare" className="hover:text-[#F2F3F5]">Compare</Link>
            <Link href="/" className="hover:text-[#F2F3F5]">Search</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-safe py-8 sm:py-12">
        <section>
          <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-[-0.025em] text-[#F2F3F5] sm:text-3xl">
            <Users className="h-6 w-6 text-[#A4AAB4]" aria-hidden="true" />
            Friends &amp; Rivals
          </h1>
          <p className="mt-1.5 text-sm text-[#838A96]">
            Save up to {APP_CONFIG.maxWatchlistFriends} profiles for recent masteries and one-click comparisons.
          </p>
        </section>

        {!checkedAuth ? (
          <p className="text-sm text-[#838A96]">Loading…</p>
        ) : !me ? (
          <div className="panel rounded-xl p-6 sm:p-8">
            <p className="text-sm text-[#F2F3F5]">
              Sign in with your RetroAchievements motto to keep a synced watchlist across devices.
            </p>
            <p className="mt-2 text-xs text-[#838A96]">
              No sign-in needed to compare any two public profiles directly.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {signInEnabled && (
                <Link
                  href="/signin?next=%2Ffriends"
                  className="inline-flex min-h-10 items-center rounded-lg bg-[#F2F3F5] px-4 text-xs font-semibold text-[#111214]"
                >
                  Sign in
                </Link>
              )}
              <Link
                href={`/compare?a=${APP_CONFIG.demoUsername}&b=StarRunner`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/[0.14] px-4 text-xs font-medium text-[#F2F3F5]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                Compare demo players
              </Link>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleAdd} className="panel grid gap-3 rounded-xl p-5 sm:grid-cols-[1fr_1fr_auto]">
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="RA username or ULID"
                aria-label="Friend username or ULID"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-10 rounded-lg border border-white/[0.12] bg-[#111214] px-3 text-[16px] text-[#F2F3F5] placeholder:text-[#838A96] sm:text-xs"
              />
              <input
                type="text"
                maxLength={APP_CONFIG.maxFriendNoteLen}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (e.g. SNES rival)"
                aria-label="Optional note"
                className="h-10 rounded-lg border border-white/[0.12] bg-[#111214] px-3 text-[16px] text-[#F2F3F5] placeholder:text-[#838A96] sm:text-xs"
              />
              <button
                type="submit"
                disabled={loading || feed.length >= APP_CONFIG.maxWatchlistFriends}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#F2F3F5] px-4 text-xs font-semibold text-[#111214] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
              {error && (
                <p role="alert" className="text-xs text-[#F2C2C2] sm:col-span-3">
                  {error}
                </p>
              )}
            </form>

            {feed.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#838A96]">
                No saved profiles yet. Add a friend above to track their latest trophies.
              </p>
            ) : (
              <div className="space-y-6">
                {feed.map((f) => (
                  <article key={f.friendUlid} className="border-b border-white/[0.08] pb-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <Link
                          href={`/u/${encodeURIComponent(f.friendUlid)}`}
                          className="text-lg font-semibold text-[#F2F3F5] hover:underline"
                        >
                          {f.friendUsername}
                        </Link>
                        {f.note && <p className="mt-0.5 text-xs text-[#9FB6DA]">{f.note}</p>}
                        {!f.unavailable && (
                          <p className="mt-1 text-xs text-[#838A96] tabular-nums">
                            Lv {f.shelfLevel} · {f.hardcorePoints.toLocaleString()} pts ·{' '}
                            <span className="text-[#5499F0]">{f.trophyCounts.sapphire}S</span>{' '}
                            <span className="text-[#E8F1FF]">{f.trophyCounts.platinum}P</span>{' '}
                            <span className="text-[#DCB65D]">{f.trophyCounts.beaten}★</span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/compare?a=${encodeURIComponent(me.ulid)}&b=${encodeURIComponent(f.friendUlid)}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/[0.12] px-3 text-xs text-[#F2F3F5] hover:bg-white/[0.05]"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                          Compare
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemove(f.friendUlid)}
                          aria-label={`Remove ${f.friendUsername}`}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#838A96] hover:bg-white/[0.05] hover:text-[#E58A8A]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {f.unavailable ? (
                      <p className="mt-3 text-xs text-[#838A96]">Temporarily unavailable.</p>
                    ) : f.recentTrophies.length > 0 ? (
                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        {f.recentTrophies.map((t) => (
                          <Link
                            key={`${f.friendUlid}-${t.gameId}`}
                            href={`/u/${encodeURIComponent(f.friendUlid)}/game/${t.gameId}`}
                            className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-[#17191D] p-2.5 transition hover:border-white/[0.16]"
                          >
                            {t.trophyKind === 'beaten' ? (
                              <GoldStarIcon className="h-8 w-8 shrink-0" />
                            ) : t.trophyKind ? (
                              <img src={`/trophies/${t.trophyKind}.webp`} alt="" className="h-9 w-9 shrink-0 object-contain" />
                            ) : null}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[#F2F3F5]">{t.title}</p>
                              <p className="text-[11px] text-[#838A96]">
                                {shortConsoleName(t.consoleName)}
                                {t.awardedAt && <> · <LocalTime iso={t.awardedAt} /></>}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-[#838A96]">No trophies yet.</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
