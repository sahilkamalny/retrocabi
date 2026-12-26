'use client';

import { useEffect, useState } from 'react';

interface LocalTimeProps {
  iso: string | null | undefined;
  includeTime?: boolean;
  className?: string;
}

/**
 * SSR-safe timestamp formatter: renders deterministic UTC ISO date on SSR,
 * then updates to the visitor's local timezone after hydration so React never mismatches.
 */
export function LocalTime({ iso, includeTime = false, className }: LocalTimeProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const ssrFallback = iso.slice(0, 10);
  const formatted = mounted
    ? new Intl.DateTimeFormat(
        undefined,
        includeTime
          ? { dateStyle: 'medium', timeStyle: 'short' }
          : { dateStyle: 'medium' },
      ).format(date)
    : ssrFallback;

  return (
    <time
      dateTime={iso}
      title={mounted ? `${formatted} (local time)` : `${ssrFallback} UTC`}
      className={className}
      suppressHydrationWarning
    >
      {formatted}
    </time>
  );
}
