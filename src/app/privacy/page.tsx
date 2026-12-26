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
    <div className="flex min-h-dvh flex-col bg-[#0A0F1F]">
      <header className="border-b border-white/8 px-safe py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Wordmark />
          <Link href="/" className="text-sm text-[#B2BFD4] hover:text-white">
            Home
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-safe py-10 text-sm leading-relaxed text-[#B2BFD4]">
        <h1 className="font-display text-3xl font-semibold text-[#F0F4FA]">Privacy policy</h1>
        <p>
          <strong className="text-[#F0F4FA]">{APP_CONFIG.name}</strong> has no ads, no third-party analytics, and no tracking cookies. Browsing any public profile requires no account.
        </p>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">What we look up and cache</h2>
          <p>
            When you visit a profile or game, our server requests public data from the RetroAchievements Web API. Player responses are cached for about 5 minutes (up to 40 minutes stale fallback during outages); game metadata is cached for 24+ hours. Unknown username lookups are negatively cached for 2 minutes to prevent abuse.
          </p>
          <p>
            Rate-limiting uses a one-way daily-salted hash of the visitor IP address—raw visitor IPs are not stored in our database or logs.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">What stays in your browser</h2>
          <p>
            When signed out, your &ldquo;This is me&rdquo; home shelf, sort/filter/view preferences, Chasing list, pinned preview items, chime toggle, and last-seen trophy timestamp stay exclusively in your browser&apos;s local storage.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Optional sign-in &amp; account deletion</h2>
          <p>
            If you verify profile ownership using the temporary RA motto code, we store only your stable RA ULID, HMAC-hashed session tokens, pinned home ULID, showcase, equipped title, UI preferences, Chasing list, and last-seen award timestamp. One-time verification codes expire in 10 minutes and are purged automatically; sessions expire after 30 days idle (90 days maximum). You can sign out, sign out everywhere, or permanently delete your account at any time from the account menu.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Profile removal / opt-out requests</h2>
          <p>
            If you would like your RetroAchievements profile excluded from lookup, caching, and share previews on {APP_CONFIG.name}, email{' '}
            <a href={`mailto:${email}`} className="text-[#9CC2FF] underline">
              {email}
            </a>{' '}
            with your username or ULID. We maintain a server-side ULID blocklist checked on profile, game, stats, OG, and sign-in routes.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
