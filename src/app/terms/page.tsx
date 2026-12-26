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
        <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#F2F3F5]">Terms</h1>
        <p>
          {APP_CONFIG.name} is an unofficial, non-commercial fan project. It is not affiliated with
          RetroAchievements or Sony Interactive Entertainment.
        </p>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Acceptable use</h2>
          <p>
            Do not scrape, overload, or bypass rate limits and security controls. Do not use shared
            links or verification codes to impersonate other players.
          </p>
        </section>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Third-party data</h2>
          <p>
            Provided as is without warranty. Game titles, artwork, and achievement metadata belong
            to RetroAchievements and their respective rights holders.
          </p>
        </section>
        <section className="space-y-2 border-t border-white/[0.08] pt-6">
          <h2 className="text-base font-semibold text-[#F2F3F5]">Contact</h2>
          <p>
            For rights, removal, or security requests, email{' '}
            <a
              href={`mailto:${email}`}
              className="text-[#F2F3F5] underline decoration-white/25 underline-offset-4"
            >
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
