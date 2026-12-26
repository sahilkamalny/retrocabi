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
      className="group inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-md focus-visible:outline-[#9FB6DA]"
      aria-label={`${APP_CONFIG.name} home`}
    >
      <svg viewBox="0 0 20 20" className="h-4.5 w-4.5 shrink-0 text-[#F2F3F5]" fill="none" aria-hidden="true">
        <ellipse cx="10" cy="6.2" rx="5.2" ry="1.5" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" transform="rotate(-12 10 6.2)" />
        <path d="M7 4.6H13L12.1 9.6C11.9 11 11.1 11.7 10.9 12.7H9.1C8.9 11.7 8.1 11 7.9 9.6L7 4.6Z" fill="currentColor" />
        <rect x="6.5" y="13.4" width="7" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.75" />
        <line x1="2.5" y1="16.5" x2="17.5" y2="16.5" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
      </svg>
      <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#F2F3F5]">
        {compact ? APP_CONFIG.shortName : (
          <>
            {APP_CONFIG.shortName}
            <span className="font-normal text-[#838A96]">.net</span>
          </>
        )}
      </span>
    </Link>
  );
}
