'use client';

import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-dvh flex-col items-center justify-center bg-[#0A0F1F] px-6 py-16 text-center text-[#F0F4FA]">
        <h1 className="font-display text-2xl font-semibold">The vault lights flickered</h1>
        <p className="mt-3 max-w-md text-sm text-[#B2BFD4]">
          Something went wrong while rendering this view. No account data was lost.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-11 rounded-full bg-[#4C8DFF] px-5 text-sm font-semibold text-white"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-sm font-medium text-[#F0F4FA]"
          >
            {APP_CONFIG.shortName} home
          </Link>
        </div>
      </body>
    </html>
  );
}
