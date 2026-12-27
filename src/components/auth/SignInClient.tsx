'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, KeyRound, LogOut, Trash2 } from 'lucide-react';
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
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    try {
      const requestedNext = nextParam && nextParam !== '/' ? safeRelativeRedirect(nextParam, '') : '';
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ next: requestedNext || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Verification failed.');
      } else {
        setStatusMsg('Verified. Redirecting to your shelf…');
        setAccount({
          authenticated: true,
          ulid: data.ulid,
          csrfToken: data.csrfToken,
          pinnedHomeUlid: data.ulid,
        });
        const dest = safeRelativeRedirect(
          data.next && data.next !== '/' ? data.next : undefined,
          `/u/${encodeURIComponent(data.username)}`,
        );
        window.setTimeout(() => {
          window.location.assign(dest);
        }, 700);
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
      setStatusMsg(everywhere ? 'Signed out on all devices.' : 'Signed out.');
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
        setStatusMsg(`Account deleted from ${APP_CONFIG.name}.`);
      } else {
        setError('Could not delete account right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#111214]">
      <header className="border-b border-white/[0.08] px-safe py-3.5">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <Wordmark />
          <Link href="/" className="text-sm text-[#A4AAB4] transition hover:text-[#F2F3F5]">
            Back
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-safe py-12">
        <div className="panel rounded-xl p-7 sm:p-8">
          <KeyRound className="h-5 w-5 text-[#A4AAB4]" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-[#F2F3F5]">
            {account ? 'Account' : 'Sign in'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#A4AAB4]">
            Optional. Verify ownership via a temporary RetroAchievements motto to sync preferences,
            pinned trophies, and chasing list.
          </p>

          {statusMsg && (
            <div
              role="status"
              className="mt-5 rounded-md border border-white/14 bg-white/[0.04] p-3 text-xs text-[#E3E9F2]"
            >
              {statusMsg}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-[#E58A8A]/35 bg-[#E58A8A]/10 p-3 text-xs text-[#F2C2C2]"
            >
              {error}
            </div>
          )}

          {account ? (
            <div className="mt-6 space-y-5">
              <div className="border-y border-white/[0.08] py-3.5 text-xs">
                <p className="text-[#838A96]">Profile ULID</p>
                <p className="mt-1 break-all font-mono text-[#F2F3F5]">{account.ulid}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href={`/u/${encodeURIComponent(account.ulid)}`}
                  className="inline-flex min-h-10 items-center rounded-md bg-[#F2F3F5] px-4 text-sm font-semibold text-[#111214]"
                >
                  Open shelf
                </Link>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLogout(false)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-white/14 px-4 text-sm text-[#F2F3F5]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLogout(true)}
                  className="inline-flex min-h-10 cursor-pointer items-center rounded-md border border-white/10 px-4 text-sm text-[#A4AAB4]"
                >
                  Sign out everywhere
                </button>
              </div>

              <div className="border-t border-white/[0.08] pt-4">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-xs text-[#E58A8A] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete account
                  </button>
                ) : (
                  <div className="space-y-3 rounded-md border border-[#E58A8A]/30 bg-[#E58A8A]/[0.06] p-3.5 text-xs text-[#F2C2C2]">
                    <p>
                      Deletes your saved showcase, preferences, sessions, and chasing list from{' '}
                      {APP_CONFIG.name}. Your RetroAchievements account is untouched.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleDelete}
                        className="min-h-9 cursor-pointer rounded-md bg-[#C84A4A] px-3.5 font-semibold text-white"
                      >
                        Delete permanently
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-9 cursor-pointer rounded-md border border-white/15 px-3.5 text-[#F2F3F5]"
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
                <label
                  htmlFor="signin-username"
                  className="mb-1.5 block text-xs font-medium text-[#A4AAB4]"
                >
                  Username
                </label>
                <input
                  id="signin-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="RetroAchievements username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-11 w-full rounded-md border border-white/14 bg-[#111214] px-3.5 text-[16px] text-[#F2F3F5] placeholder:text-[#838A96] focus:border-[#9FB6DA] focus:outline-none sm:text-sm"
                />
              </div>
              <p className="text-xs leading-relaxed text-[#838A96]">
                No password or personal API key requested. RetroAchievements Web API v1 keys
                aren&apos;t tied to a single user, so a single-use 10-minute motto code proves
                ownership safely. Once signed in, sessions stay active for 30–90 days.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="min-h-11 w-full cursor-pointer rounded-md bg-[#F2F3F5] px-4 text-sm font-semibold text-[#111214] transition hover:bg-white disabled:opacity-60"
              >
                {loading ? 'Generating…' : 'Get code'}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-4 text-sm">
              <p className="rounded-md border border-[#DCB65D]/30 bg-[#DCB65D]/[0.08] p-3 text-xs text-[#EED596]">
                Only paste a code you created here yourself. Expires in 10 minutes.
              </p>

              <div className="space-y-3 border-y border-white/[0.08] py-4">
                <p className="text-xs text-[#A4AAB4]">1. Set your RA motto to:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-md bg-[#111214] px-3 py-2 font-mono text-sm text-[#F2F3F5]">
                    {challenge.code}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(challenge.code).catch(() => {});
                      setCopiedCode(true);
                      window.setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-white/14 px-3 text-xs text-[#F2F3F5]"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {challenge.previousMotto &&
                  !/^retrocabi-[0-9A-F]{4}-[0-9A-F]{4}$/i.test(challenge.previousMotto.trim()) ? (
                    <div className="pt-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#838A96]">
                        <span>Previous motto (save to restore after verifying):</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(challenge.previousMotto).catch(() => {});
                            setCopiedMotto(true);
                            window.setTimeout(() => setCopiedMotto(false), 1800);
                          }}
                          className="cursor-pointer text-[#F2F3F5] hover:underline"
                        >
                          {copiedMotto ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <p className="mt-1 rounded bg-[#111214] px-2.5 py-1.5 text-xs text-[#A4AAB4] [overflow-wrap:anywhere]">
                        {challenge.previousMotto}
                      </p>
                    </div>
                  ) : /^retrocabi-[0-9A-F]{4}-[0-9A-F]{4}$/i.test(challenge.previousMotto.trim()) ? (
                    <p className="pt-1 text-xs text-[#838A96]">
                      Replace your previous expired verification code in RA settings with the new
                      code above.
                    </p>
                  ) : null}
              </div>

              <a
                href={challenge.settingsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-white/14 px-4 text-sm text-[#F2F3F5] transition hover:bg-white/[0.05]"
              >
                2. Open RA settings
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                disabled={loading}
                onClick={handleVerify}
                className="min-h-11 w-full cursor-pointer rounded-md bg-[#F2F3F5] px-4 text-sm font-semibold text-[#111214] disabled:opacity-60"
              >
                {loading ? 'Checking…' : '3. Verify motto'}
              </button>

              <p className="text-center text-xs text-[#838A96]">
                Remove the code from your motto after verifying.
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
