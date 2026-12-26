'use client';

import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

interface LocalTimeProps {
  iso: string | null | undefined;
  includeTime?: boolean;
  className?: string;
}

/**
 * SSR-safe timestamp formatter using useSyncExternalStore: renders deterministic
 * UTC ISO date on SSR and initial hydration, then local timezone on client with zero mismatch.
 */
export function LocalTime({ iso, includeTime = false, className }: LocalTimeProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const ssrFallback = iso.slice(0, 10);
  const formatted = isClient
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
      title={isClient ? `${formatted} (local time)` : `${ssrFallback} UTC`}
      className={className}
      suppressHydrationWarning
    >
      {formatted}
    </time>
  );
}
