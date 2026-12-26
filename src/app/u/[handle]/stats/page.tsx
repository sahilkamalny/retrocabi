import { notFound } from 'next/navigation';
import { isValidHandle } from '@/lib/config';
import { getProfileShelf, getStatsForProfile, RaError } from '@/lib/ra/client';
import { StatsClient } from '@/components/stats/StatsClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Stats Room & Trophy Log',
  robots: { index: false, follow: false },
};

export default async function StatsPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) notFound();

  let shelf;
  let stats;
  try {
    [shelf, stats] = await Promise.all([
      getProfileShelf(decoded),
      getStatsForProfile(decoded, 365),
    ]);
  } catch (err) {
    if (err instanceof RaError && (err.code === 'NOT_FOUND' || err.code === 'OPTED_OUT')) {
      notFound();
    }
    throw err;
  }

  return <StatsClient shelf={shelf} stats={stats} routeHandle={decoded} />;
}
