import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#111214] px-6 py-16 text-center">
      <img
        src="/trophies/sapphire.webp?v=9"
        alt=""
        className="mb-6 h-32 w-32 object-contain opacity-45"
      />
      <p className="font-mono text-xs text-[#838A96]">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F2F3F5]">Not found</h1>
      <p className="mt-2 max-w-sm text-sm text-[#A4AAB4]">
        That player or game isn&apos;t on {APP_CONFIG.name}.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-md bg-[#F2F3F5] px-4 text-sm font-semibold text-[#111214] transition hover:bg-white"
        >
          Search
        </Link>
        <Link
          href={`/u/${APP_CONFIG.demoUsername}`}
          className="inline-flex min-h-10 items-center rounded-md border border-white/14 px-4 text-sm text-[#F2F3F5] transition hover:bg-white/[0.05]"
        >
          Try demo
        </Link>
      </div>
    </main>
  );
}
