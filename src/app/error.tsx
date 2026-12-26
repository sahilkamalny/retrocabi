'use client';

import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-mono text-xs tracking-widest text-[#8797B2]">Temporary interruption</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#F0F4FA]">
        Couldn&apos;t open this shelf right now
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#B2BFD4]">
        RetroAchievements may be busy or temporarily unreachable. Please retry in a moment.
      </p>
      <div className="mt-7 flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-11 cursor-pointer rounded-full bg-[#4C8DFF] px-5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Retry
        </button>
        <Link
          href={`/u/${APP_CONFIG.demoUsername}`}
          className="inline-flex min-h-11 items-center rounded-full border border-white/20 bg-white/5 px-5 text-sm font-medium text-[#F0F4FA]"
        >
          Browse demo shelf
        </Link>
      </div>
    </main>
  );
}
