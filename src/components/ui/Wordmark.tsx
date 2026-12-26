import Link from 'next/link';
import { APP_CONFIG } from '@/lib/config';

export function Wordmark({
  compact = false,
  href = '/',
}: {
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-lg focus-visible:outline-[#4C8DFF]"
      aria-label={`${APP_CONFIG.name} home`}
    >
      <span
        aria-hidden="true"
        className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#DDE7F3]/25 bg-gradient-to-b from-[#1A284A] to-[#0A0F1F] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition group-hover:border-[#4C8DFF]/60"
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
          <ellipse cx="12" cy="8.5" rx="6" ry="1.8" stroke="#85B4FF" strokeWidth="1.2" transform="rotate(-12 12 8.5)" />
          <path d="M8.5 6.2H15.5L14.5 12.2C14.2 14 13.1 14.8 12.9 16H11.1C10.9 14.8 9.8 14 9.5 12.2L8.5 6.2Z" fill="#DDE7F3" />
          <rect x="8.5" y="16.5" width="7" height="1.8" rx="0.9" fill="#B2BFD4" />
          <line x1="4.5" y1="19.5" x2="19.5" y2="19.5" stroke="#4C8DFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        </svg>
      </span>
      <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#F0F4FA] sm:text-[18px]">
        {compact ? APP_CONFIG.shortName : (
          <>
            {APP_CONFIG.shortName}
            <span className="text-[#8797B2] font-medium">.net</span>
          </>
        )}
      </span>
    </Link>
  );
}
