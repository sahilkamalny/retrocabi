'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LogOut, Search, X } from 'lucide-react';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { getSavedHomeProfile, type HomeProfileRef } from '@/lib/client/storage';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { ShelfLedge } from '@/components/ui/ShelfLedge';

const emptySubscribe = () => () => {};
let cachedHomeRaw: string | null | undefined;
let cachedHomeObj: HomeProfileRef | null = null;
function getHomeSnapshot(): HomeProfileRef | null {
  try {
    const raw = window.localStorage.getItem('retrocabi:home-profile');
    if (raw === cachedHomeRaw) return cachedHomeObj;
    cachedHomeRaw = raw;
    cachedHomeObj = getSavedHomeProfile();
    return cachedHomeObj;
  } catch {
    return null;
  }
}

const LINEUP = [
  { kind: 'bronze' as const, label: 'Bronze', sub: '0–5 pts', color: 'text-[#BE8357]' },
  { kind: 'silver' as const, label: 'Silver', sub: '6–24 pts', color: 'text-[#BAC3CF]' },
  { kind: 'gold' as const, label: 'Gold', sub: '25+ pts', color: 'text-[#DCB65D]' },
  { kind: 'platinum' as const, label: 'Platinum', sub: '100% Casual', color: 'text-[#E8F1FF]' },
  { kind: 'sapphire' as const, label: 'Sapphire', sub: '100% Hardcore', color: 'text-[#5499F0]' },
];

export function LandingClient({
  isDemoEnv,
  signInEnabled,
}: {
  isDemoEnv: boolean;
  signInEnabled: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [signedInUlid, setSignedInUlid] = useState<string | null>(null);
  const homeProfile = useSyncExternalStore(emptySubscribe, getHomeSnapshot, () => null);

  useEffect(() => {
    if (!signInEnabled) return;
    if (!document.cookie.split(';').some((c) => c.trim() === 'rc_signed_in=1')) return;
    fetch('/api/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { authenticated?: boolean; ulid?: string } | null) => {
        if (d?.authenticated && d.ulid) setSignedInUlid(d.ulid);
      })
      .catch(() => {});
  }, [signInEnabled]);

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ everywhere: false }),
    }).catch(() => {});
    setSignedInUlid(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      setError('Enter a username or ULID.');
      return;
    }
    if (!isValidHandle(cleaned)) {
      setError('Use letters, numbers, _, ., or - (2–32 chars), or a 26-char ULID.');
      return;
    }
    setError(null);
    router.push(`/u/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#111214]">
      <header className="px-safe pt-safe">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <Wordmark />
          <nav aria-label="Primary" className="flex items-center gap-6 text-sm text-[#A4AAB4]">
            <Link href="/compare" className="inline-flex min-h-11 items-center transition hover:text-[#F2F3F5]">
              Compare
            </Link>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="min-h-11 cursor-pointer transition hover:text-[#F2F3F5]"
            >
              About
            </button>
            {signInEnabled && (
              signedInUlid ? (
                <>
                  <Link
                    href={`/u/${encodeURIComponent(signedInUlid)}`}
                    className="inline-flex min-h-11 items-center text-[#F2F3F5] transition hover:text-white"
                  >
                    My shelf
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1 transition hover:text-[#F2F3F5]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </>
              ) : (
                <Link href="/signin" className="inline-flex min-h-11 items-center transition hover:text-[#F2F3F5]">
                  Sign in
                </Link>
              )
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-safe py-6 sm:py-8 lg:py-10">
        <div className="max-w-2xl">
          {isDemoEnv && (
            <p className="mb-5 font-mono text-xs text-[#A4AAB4]">
              Demo mode
            </p>
          )}

          <h1 className="text-[clamp(2.1rem,4.6vw,3.6rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#F2F3F5]">
            RetroAchievements, displayed.
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#A4AAB4] sm:text-[17px]">
            Enter a username to view trophies, progress, and full game lists.
          </p>

          <form onSubmit={onSubmit} className="mt-8 max-w-lg" noValidate>
            <label htmlFor="ra-username-search" className="sr-only">
              RetroAchievements username or ULID
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#838A96]"
                  aria-hidden="true"
                />
                <input
                  id="ra-username-search"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Username"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-12 w-full rounded-lg border border-white/[0.12] bg-[#17191D] pl-10 pr-4 text-[16px] text-[#F2F3F5] placeholder:text-[#838A96] transition focus:border-[#9FB6DA] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#F2F3F5] px-6 text-sm font-semibold text-[#111214] transition hover:bg-white active:scale-[0.99]"
              >
                Open
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-2.5 text-sm text-[#E09191]">
                {error}
              </p>
            )}
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link
              href={`/u/${APP_CONFIG.demoUsername}`}
              className="inline-flex min-h-10 items-center gap-1.5 text-[#F2F3F5] underline decoration-white/25 underline-offset-4 transition hover:decoration-white"
            >
              Try demo
              <ArrowRight className="h-3.5 w-3.5 text-[#838A96]" aria-hidden="true" />
            </Link>
            {homeProfile && (
              <Link
                href={`/u/${encodeURIComponent(homeProfile.username)}`}
                className="inline-flex min-h-10 items-center text-[#A4AAB4] transition hover:text-[#F2F3F5]"
              >
                Open {homeProfile.username}
              </Link>
            )}
            <span className="text-xs text-[#838A96]">
              No account needed. Public data only.
            </span>
          </div>
        </div>

        {/* All 5 unified round-base trophies standing on one floating gallery shelf */}
        <section aria-label="Trophy tiers" className="mt-10 sm:mt-12">
          <div className="relative z-10 -mb-[14px] grid grid-cols-5 items-end gap-1 px-4 sm:-mb-[16px] sm:gap-4 sm:px-8">
            {LINEUP.map((piece) => (
              <div key={piece.kind} className="relative flex flex-col items-center">
                <div className="trophy-contact-shadow h-[9px] w-[58%] sm:h-[12px]" aria-hidden="true" />
                <img
                  src={`/trophies/${piece.kind}.webp`}
                  alt={`${piece.label} trophy`}
                  width={220}
                  height={220}
                  fetchPriority={piece.kind === 'sapphire' ? 'high' : undefined}
                  decoding={piece.kind === 'sapphire' ? 'sync' : 'async'}
                  className="relative z-10 aspect-square w-full max-w-[180px] object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)]"
                />
              </div>
            ))}
          </div>
          <ShelfLedge size="hero" />
          <div className="-mt-1 grid grid-cols-5 gap-1 px-4 text-center text-[11px] sm:gap-4 sm:px-8 sm:text-xs">
            {LINEUP.map((piece) => (
              <div key={`lbl-${piece.kind}`} className="min-w-0">
                <span className={`block truncate font-medium ${piece.color}`}>
                  {piece.label}
                </span>
                <span className="mt-0.5 hidden truncate text-[10px] text-[#838A96] sm:block">
                  {piece.sub}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-[11px] text-[#838A96]">
            Bronze, Silver &amp; Gold mark individual achievements · Gold star marks beaten games · Platinum &amp; Sapphire mark 100% mastery.
          </p>
        </section>
      </main>

      <Footer />

      {aboutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAboutOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#17191D] p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 id="about-title" className="text-lg font-semibold text-[#F2F3F5]">
                About
              </h2>
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/6 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#A4AAB4]">
              <p>Public RetroAchievements data only. Browsing needs no account.</p>
              <p>Sign-in is optional and uses a temporary motto code—never passwords or API keys.</p>
              <p>Profiles resolve by ULID so shared links survive username changes.</p>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                className="min-h-10 cursor-pointer rounded-lg bg-[#F2F3F5] px-4 text-sm font-medium text-[#111214]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
