'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, KeyRound, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { APP_CONFIG, safeRelativeRedirect } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';

interface ChallengeData {
  username: string;
  ulid: string;
  code: string;
  previousMotto: string;
  expiresAt: string;
  settingsUrl: string;
}

interface ActiveAccount {
  authenticated: true;
  ulid: string;
  csrfToken: string;
  pinnedHomeUlid: string | null;
}

export function SignInClient({ nextParam }: { nextParam?: string }) {
  const [username, setUsername] = useState('');
  const [challenge, setChallenge] = useState<ChallengeData | null>(null);
  const [account, setAccount] = useState<ActiveAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedMotto, setCopiedMotto] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    fetch('/api/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ActiveAccount | null) => {
        if (d?.authenticated) setAccount(d);
      })
      .catch(() => {});
  }, []);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/auth/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not start verification.');
      } else {
        setChallenge(data as ChallengeData);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ next: safeRelativeRedirect(nextParam, '/') }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Verification failed.');
      } else {
        setStatusMsg('Verified! You can now restore your original RA motto. Redirecting…');
        setAccount({ authenticated: true, ulid: data.ulid, csrfToken: data.csrfToken, pinnedHomeUlid: data.ulid });
        window.setTimeout(() => {
          window.location.assign(safeRelativeRedirect(data.next, `/u/${encodeURIComponent(data.username)}`));
        }, 1100);
      }
    } catch {
      setError('Network error while checking motto.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async (everywhere: boolean) => {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ everywhere }),
      });
      setAccount(null);
      setStatusMsg(everywhere ? 'Signed out from every device.' : 'Signed out.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!account) return;
    setLoading(true);
    try {
      const res = await fetch('/api/me', {
        method: 'DELETE',
        headers: { 'x-csrf-token': account.csrfToken },
      });
      if (res.ok) {
        setAccount(null);
        setConfirmDelete(false);
        setStatusMsg('Your retrocabi.net account and saved preferences have been permanently deleted.');
      } else {
        setError('Could not delete account right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#0A0F1F]">
      <header className="border-b border-white/8 px-safe py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Wordmark />
          <Link href="/" className="text-sm text-[#B2BFD4] hover:text-white">
            Back
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-safe py-10">
        <div className="vault-glass rounded-3xl p-6 sm:p-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#4C8DFF]/35 bg-[#4C8DFF]/15 text-[#9CC2FF]">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#F0F4FA]">
            {account ? 'Your account' : 'Optional sign-in'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#B2BFD4]">
            Browsing never requires an account. Verify you own your RetroAchievements profile to sync your showcase, title, preferences, Chasing list, and &ldquo;New since last visit&rdquo; state across devices and installed apps.
          </p>

          {statusMsg && (
            <div role="status" className="mt-4 rounded-xl border border-[#39C49B]/40 bg-[#39C49B]/12 p-3 text-xs text-[#A8F2DA]">
              {statusMsg}
            </div>
          )}
          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-[#FF7A7A]/40 bg-[#FF7A7A]/12 p-3 text-xs text-[#FFC1C1]">
              {error}
            </div>
          )}

          {account ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-xs">
                <p className="text-[#8797B2]">Signed in (ULID key)</p>
                <p className="mt-1 font-mono text-[#F0F4FA] break-all">{account.ulid}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href={`/u/${encodeURIComponent(account.ulid)}`}
                  className="inline-flex min-h-11 items-center rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F]"
                >
                  Open my shelf
                </Link>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLogout(false)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm text-[#DDE7F3]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLogout(true)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm text-[#B2BFD4]"
                >
                  Sign out everywhere
                </button>
              </div>

              <div className="border-t border-white/10 pt-4">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-xs font-medium text-[#FF9B9B] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete my account
                  </button>
                ) : (
                  <div className="space-y-3 rounded-xl border border-[#FF7A7A]/35 bg-[#FF7A7A]/10 p-3.5 text-xs text-[#FFD1D1]">
                    <p>This permanently deletes your saved showcase, sessions, preferences, and Chasing list from {APP_CONFIG.name}. Your RetroAchievements account is untouched.</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleDelete}
                        className="min-h-9 cursor-pointer rounded-full bg-[#D94A4A] px-4 font-semibold text-white"
                      >
                        Permanently delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-9 cursor-pointer rounded-full border border-white/20 px-4 text-[#DDE7F3]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : !challenge ? (
            <form onSubmit={handleStart} className="mt-6 space-y-4">
              <div>
                <label htmlFor="signin-username" className="mb-1.5 block text-xs font-medium text-[#B2BFD4]">
                  RetroAchievements username
                </label>
                <input
                  id="signin-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your RA username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-12 w-full rounded-xl border border-white/15 bg-[#0A0F1F] px-4 text-[16px] text-[#F0F4FA] placeholder:text-[#8797B2] focus:border-[#4C8DFF] focus:outline-none"
                />
              </div>
              <p className="flex items-start gap-2 text-xs text-[#8797B2]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4C8DFF]" aria-hidden="true" />
                We never ask for your password or Web API key. Verification uses a temporary motto code checked fresh from the public API.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="min-h-12 w-full cursor-pointer rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F] disabled:opacity-60"
              >
                {loading ? 'Preparing code…' : 'Create verification code'}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-4 text-sm">
              <div className="rounded-xl border border-[#E3B552]/35 bg-[#E3B552]/10 p-3 text-xs text-[#F6DFA2]">
                Only paste a code you created here yourself. Expires in 10 minutes and works only in this browser.
              </div>

              <div className="rounded-xl border border-white/12 bg-black/30 p-4">
                <p className="text-xs text-[#8797B2]">1. Copy this one-time code into your RA motto:</p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 rounded-lg bg-[#0A0F1F] px-3 py-2 font-mono text-sm font-semibold text-[#F0F4FA]">
                    {challenge.code}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(challenge.code).catch(() => {});
                      setCopiedCode(true);
                      window.setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-3 text-xs text-[#DDE7F3]"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {challenge.previousMotto && (
                  <div className="mt-3 border-t border-white/8 pt-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8797B2]">
                      <span>Save your current motto to restore afterward:</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(challenge.previousMotto).catch(() => {});
                          setCopiedMotto(true);
                          window.setTimeout(() => setCopiedMotto(false), 1800);
                        }}
                        className="cursor-pointer text-[#9CC2FF] hover:underline"
                      >
                        {copiedMotto ? 'Copied!' : 'Copy original'}
                      </button>
                    </div>
                    <p className="mt-1 rounded bg-black/30 px-2.5 py-1.5 text-xs text-[#B2BFD4] [overflow-wrap:anywhere]">
                      {challenge.previousMotto}
                    </p>
                  </div>
                )}
              </div>

              <a
                href={challenge.settingsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/18 bg-white/6 px-5 text-sm font-medium text-[#F0F4FA] hover:bg-white/10"
              >
                2. Open RetroAchievements settings
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                disabled={loading}
                onClick={handleVerify}
                className="min-h-12 w-full cursor-pointer rounded-full bg-[#4C8DFF] px-5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? 'Checking RA profile…' : '3. Verify motto (Check again)'}
              </button>

              <p className="text-center text-xs text-[#8797B2]">
                Once verified, remember to remove the temporary code from your RA motto.
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
