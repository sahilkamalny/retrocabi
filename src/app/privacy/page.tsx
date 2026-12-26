import Link from 'next/link';
import { APP_CONFIG, getContactEmail } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';

export const metadata = {
  title: 'Privacy Policy',
  description: `Privacy policy for ${APP_CONFIG.name}.`,
};

export default function PrivacyPage() {
  const email = getContactEmail();
  return (
    <div className="flex min-h-dvh flex-col bg-[#111214]">
      <header className="border-b border-white/[0.08] px-safe py-3.5">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Wordmark />
          <Link href="/" className="text-sm text-[#A4AAB4] transition hover:text-[#F2F3F5]">
            Home
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-8 px-safe py-12 text-sm leading-relaxed text-[#A4AAB4]">
        <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#F2F3F5]">Privacy</h1>
        <p>
          <strong className="font-medium text-[#F2F3F5]">{APP_CONFIG.name}</strong> has no ads, no
          third-party analytics, and no tracking cookies. Public profiles require no account.
        </p>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Caching &amp; rate limits</h2>
          <p>
            Our server fetches public RetroAchievements API data and caches player profiles for ~5
            minutes (up to 40 minutes stale fallback during outages) and game metadata for 24+
            hours. Unknown handles are negatively cached for 2 minutes. Rate limiting uses a
            one-way daily-salted IP hash—raw visitor IPs are never stored.
          </p>
        </section>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Browser storage</h2>
          <p>
            When signed out, your saved home shelf, view/sort preferences, chasing list, chime
            toggle, and last-seen timestamp stay strictly in your browser&apos;s local storage.
          </p>
        </section>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Optional sign-in</h2>
          <p>
            When you verify ownership via a temporary RA motto code, we store only your RA ULID,
            HMAC-hashed session tokens, pinned home ULID, showcase (pinned games, highlighted
            achievements, and optional short plain-text captions), theme, title, preferences,
            chasing list, last-seen timestamp, daily progress snapshots (points and trophy counts
            for 30-day deltas), and your saved Friends &amp; Rivals watchlist (up to 10 ULIDs and
            optional short notes). Verification codes expire in 10 minutes; sessions expire after
            30 days idle (90 days max). You can sign out everywhere or permanently delete your
            account at any time—deletion also removes your snapshots and watchlist entries.
          </p>
        </section>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Opt-out &amp; removal</h2>
          <p>
            Email{' '}
            <a
              href={`mailto:${email}`}
              className="text-[#F2F3F5] underline decoration-white/25 underline-offset-4"
            >
              {email}
            </a>{' '}
            with your username or ULID to exclude your profile from lookup, caching, and share
            previews. Our server-side ULID blocklist runs on profile, game, stats, OG, and sign-in
            routes.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
