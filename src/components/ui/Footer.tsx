import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.08] px-safe py-8 text-xs text-[#838A96]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-relaxed">
          <span className="font-medium text-[#A4AAB4]">{APP_CONFIG.name}</span> — unofficial fan project using public{' '}
          <a
            href={APP_CONFIG.raBaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#A4AAB4] underline decoration-white/20 underline-offset-4 transition hover:text-[#F2F3F5]"
          >
            RetroAchievements
          </a>{' '}
          data. Not affiliated with RetroAchievements or Sony.
        </p>
        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-5">
          <Link href="/compare" className="hover:text-[#F2F3F5] transition">
            Compare
          </Link>
          <Link href="/friends" className="hover:text-[#F2F3F5] transition">
            Watchlist
          </Link>
          <Link href="/privacy" className="hover:text-[#F2F3F5] transition">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[#F2F3F5] transition">
            Terms
          </Link>
          <Link href={`/u/${APP_CONFIG.demoUsername}`} className="hover:text-[#F2F3F5] transition">
            Demo
          </Link>
        </nav>
      </div>
    </footer>
  );
}
