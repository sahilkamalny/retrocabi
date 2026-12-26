'use client';

import { useSyncExternalStore, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Info, KeyRound, Search, ShieldCheck, X } from 'lucide-react';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { getSavedHomeProfile, type HomeProfileRef } from '@/lib/client/storage';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { TrophyKindChip } from '@/components/ui/TrophyBadgeIcon';

const SHOWCASE_PIECES = [
  { kind: 'platinum' as const, name: 'Mastered', sub: '100% Hardcore' },
  { kind: 'completed' as const, name: 'Completed', sub: '100% Casual' },
  { kind: 'gold' as const, name: 'Beaten HC', sub: 'Credits in Hardcore' },
  { kind: 'silver' as const, name: 'Beaten Casual', sub: 'Credits in Casual' },
];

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
  const homeProfile = useSyncExternalStore(emptySubscribe, getHomeSnapshot, () => null);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      setError('Enter a RetroAchievements username or ULID.');
      return;
    }
    if (!isValidHandle(cleaned)) {
      setError('Use letters, numbers, underscores, dots, or hyphens (2–32 characters), or a 26-character ULID.');
      return;
    }
    setError(null);
    router.push(`/u/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#0A0F1F]">
      {/* Architectural vault overhead lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(76,141,255,0.22),transparent_68%),radial-gradient(ellipse_60%_50%_at_80%_40%,rgba(227,181,82,0.08),transparent_62%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DDE7F3]/25 to-transparent"
      />

      <header className="relative z-20 px-safe pt-safe">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3">
          <Wordmark />
          <nav aria-label="Primary" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-[#B2BFD4] transition hover:bg-white/6 hover:text-[#F0F4FA]"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">About</span>
            </button>
            {signInEnabled && (
              <Link
                href="/signin"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 text-sm font-medium text-[#F0F4FA] transition hover:bg-white/10"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-safe py-5 sm:py-10 lg:py-12">
        <div className="grid items-center gap-7 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          {/* Left column: clear console headline + username search */}
          <div className="max-w-xl">
            {isDemoEnv && (
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E3B552]/35 bg-[#E3B552]/10 px-3 py-1 text-xs font-medium text-[#F6DFA2]">
                Demo mode active · no live API key needed to explore
              </p>
            )}

            <h1 className="font-display text-[clamp(2rem,5vw,3.9rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-[#F0F4FA]">
              Your retro trophies,
              <br />
              <span className="bg-gradient-to-r from-[#F0F4FA] via-[#DDE7F3] to-[#98BDFF] bg-clip-text text-transparent">
                lit like a console vault.
              </span>
            </h1>

            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#B2BFD4] sm:text-base">
              Enter any RetroAchievements username to turn finished games into gleaming shelf trophies—complete with rarity, milestones, Trophy Log, and full achievement lists.
            </p>

            <form onSubmit={onSubmit} className="mt-7" noValidate>
              <label htmlFor="ra-username-search" className="sr-only">
                RetroAchievements username or ULID
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8797B2]"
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
                    placeholder="Enter RetroAchievements username…"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="h-12 w-full rounded-full border border-white/18 bg-[#0E162B]/90 pl-11 pr-4 text-[16px] text-[#F0F4FA] placeholder:text-[#8797B2] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition focus:border-[#4C8DFF] focus:outline-none focus:ring-2 focus:ring-[#4C8DFF]/30"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F0F4FA] px-6 text-sm font-semibold text-[#0A0F1F] transition hover:bg-white active:scale-[0.98]"
                >
                  Open cabinet
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {error && (
                <p role="alert" className="mt-2.5 text-sm text-[#FF9B9B]">
                  {error}
                </p>
              )}
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`/u/${APP_CONFIG.demoUsername}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-sm font-medium text-[#DDE7F3] transition hover:border-[#4C8DFF]/50 hover:bg-white/10"
              >
                Explore demo shelf
                <ArrowRight className="h-3.5 w-3.5 text-[#8797B2]" aria-hidden="true" />
              </Link>
              {homeProfile && (
                <Link
                  href={`/u/${encodeURIComponent(homeProfile.username)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#4C8DFF]/40 bg-[#4C8DFF]/12 px-4 text-sm font-medium text-[#DCEBFF] transition hover:bg-[#4C8DFF]/20"
                >
                  Your shelf: {homeProfile.username}
                </Link>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#8797B2]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#4C8DFF]" aria-hidden="true" />
                Browsing needs no account
              </span>
              <span>Public RA data only</span>
              <span>Never asks for passwords or keys</span>
            </div>
          </div>

          {/* Right column: physical trophy vault stage */}
          <div className="relative">
            <div className="relative flex flex-col items-center px-2 pt-1 pb-4 sm:px-6">
              {/* Overhead soft spotlight bar */}
              <div
                aria-hidden="true"
                className="mb-4 h-1 w-48 rounded-full bg-gradient-to-r from-transparent via-[#DDE7F3]/75 to-transparent shadow-[0_0_24px_rgba(76,141,255,0.65)]"
              />

              {/* Hero trio standing on a single lit glass shelf ledge */}
              <div className="relative flex w-full max-w-lg items-end justify-center gap-1 sm:gap-3">
                <div className="flex w-[31%] flex-col items-center translate-y-2">
                  <img
                    src="/trophies/gold.webp"
                    alt="Gold trophy for Beaten Hardcore"
                    width={180}
                    height={180}
                    className="h-auto w-full max-w-[148px] object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.8)]"
                  />
                </div>
                <div className="z-10 flex w-[40%] flex-col items-center">
                  <img
                    src="/trophies/platinum.webp"
                    alt="Platinum trophy for Mastered"
                    width={220}
                    height={220}
                    className="h-auto w-full max-w-[205px] object-contain drop-shadow-[0_28px_36px_rgba(0,0,0,0.88)]"
                  />
                </div>
                <div className="flex w-[31%] flex-col items-center translate-y-2">
                  <img
                    src="/trophies/completed.webp"
                    alt="Frosted Platinum trophy for Completed Casual"
                    width={180}
                    height={180}
                    className="h-auto w-full max-w-[148px] object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.8)]"
                  />
                </div>
              </div>

              <div className="shelf-ledge -mt-2 w-full max-w-lg" aria-hidden="true" />

              {/* Unmistakable shape + label legend */}
              <div className="mt-7 grid w-full max-w-lg grid-cols-2 gap-2.5 sm:grid-cols-4">
                {SHOWCASE_PIECES.map((piece) => (
                  <div
                    key={piece.kind}
                    className="flex flex-col items-center rounded-xl border border-white/8 bg-[#0E162B]/60 px-2.5 py-2.5 text-center"
                  >
                    <TrophyKindChip kind={piece.kind} compact />
                    <span className="mt-1.5 text-[11px] text-[#8797B2]">{piece.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {aboutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-vault-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAboutOpen(false);
          }}
        >
          <div className="vault-glass-strong w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="about-vault-title" className="font-display text-xl font-semibold text-[#F0F4FA]">
                  About {APP_CONFIG.name}
                </h2>
                <p className="mt-1 text-xs text-[#8797B2]">Privacy-first, unofficial fan showcase</p>
              </div>
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                aria-label="Close about dialog"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#B2BFD4] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#B2BFD4]">
              <li>• <strong className="text-[#F0F4FA]">Browsing needs no account.</strong> Enter any username or open a shared link directly.</li>
              <li>• <strong className="text-[#F0F4FA]">Sign-in is optional</strong> and proves profile ownership by temporarily placing a one-time code in your RA motto.</li>
              <li>• <strong className="text-[#F0F4FA]">We never ask for passwords or API keys.</strong> Only public RetroAchievements data is displayed.</li>
              <li>• <strong className="text-[#F0F4FA]">Share links survive renames:</strong> profiles are keyed by their stable RA ULID and accept `/u/&lt;ULID&gt;`.</li>
            </ul>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                className="min-h-11 cursor-pointer rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
