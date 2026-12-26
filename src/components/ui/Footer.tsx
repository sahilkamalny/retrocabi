import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/8 bg-[#060A15]/70 px-safe py-8 text-xs text-[#8797B2]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-[#B2BFD4]">
            <span className="font-display font-medium text-[#F0F4FA]">{APP_CONFIG.name}</span> — unofficial fan project, not affiliated with RetroAchievements or Sony Interactive Entertainment.
          </p>
          <p>
            Public game and trophy data powered by{' '}
            <a
              href={APP_CONFIG.raBaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B2BFD4] underline decoration-white/25 underline-offset-4 transition hover:text-[#F0F4FA]"
            >
              RetroAchievements.org
            </a>
            . No ads, no trackers, no passwords or API keys ever requested.
          </p>
        </div>
        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4">
          <Link href="/privacy" className="min-h-11 inline-flex items-center hover:text-[#F0F4FA] transition">
            Privacy
          </Link>
          <Link href="/terms" className="min-h-11 inline-flex items-center hover:text-[#F0F4FA] transition">
            Terms
          </Link>
          <Link href={`/u/${APP_CONFIG.demoUsername}`} className="min-h-11 inline-flex items-center hover:text-[#F0F4FA] transition">
            Demo shelf
          </Link>
        </nav>
      </div>
    </footer>
  );
}
