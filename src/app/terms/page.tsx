import Link from 'next/link';
import { APP_CONFIG, getContactEmail } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';

export const metadata = {
  title: 'Terms of Use',
  description: `Terms of use for ${APP_CONFIG.name}.`,
};

export default function TermsPage() {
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
        <h1 className="font-display text-3xl font-semibold text-[#F0F4FA]">Terms of use</h1>
        <p>
          {APP_CONFIG.name} is an unofficial, non-commercial fan showcase. It is not affiliated with, endorsed by, or sponsored by RetroAchievements or Sony Interactive Entertainment.
        </p>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Acceptable use</h2>
          <p>
            Please do not scrape, hammer, or attempt to bypass rate limits or security controls. Shared links and verification codes may not be used to impersonate other players.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">No warranty &amp; third-party data</h2>
          <p>
            The service is provided &ldquo;as is&rdquo; without warranty of uptime or accuracy. Game titles, artwork, and achievement metadata come from RetroAchievements and their respective rights holders.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F0F4FA]">Contact &amp; takedown requests</h2>
          <p>
            For rights, removal, or security inquiries, contact{' '}
            <a href={`mailto:${email}`} className="text-[#9CC2FF] underline">
              {email}
            </a>
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
