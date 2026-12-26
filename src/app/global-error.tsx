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
      <body className="flex min-h-dvh flex-col items-center justify-center bg-[#111214] px-6 py-16 text-center text-[#F2F3F5]">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Something went wrong</h1>
        <p className="mt-2 max-w-sm text-sm text-[#A4AAB4]">
          No account data was affected.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-10 rounded-md bg-[#F2F3F5] px-4 text-sm font-semibold text-[#111214]"
          >
            Retry
          </button>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-md border border-white/14 px-4 text-sm text-[#F2F3F5]"
          >
            {APP_CONFIG.shortName}
          </Link>
        </div>
      </body>
    </html>
  );
}
