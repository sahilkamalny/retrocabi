import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <img
        src="/trophies/completed.webp"
        alt=""
        className="mb-6 h-36 w-36 object-contain opacity-45"
      />
      <p className="font-mono text-xs tracking-widest text-[#8797B2]">404 · empty pedestal</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#F0F4FA]">
        That shelf doesn&apos;t exist
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#B2BFD4]">
        We couldn&apos;t find that player or game in {APP_CONFIG.name}. Double-check the spelling or search for another RetroAchievements profile.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F] transition hover:bg-white"
        >
          Back to {APP_CONFIG.shortName}
        </Link>
        <Link
          href={`/u/${APP_CONFIG.demoUsername}`}
          className="inline-flex min-h-11 items-center rounded-full border border-white/20 bg-white/5 px-5 text-sm font-medium text-[#F0F4FA] transition hover:bg-white/10"
        >
          Open demo shelf
        </Link>
      </div>
    </main>
  );
}
