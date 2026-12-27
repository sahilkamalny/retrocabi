import { notFound } from 'next/navigation';
import { isValidHandle } from '@/lib/config';
import { getProfileShelf, getStatsForProfile, RaError } from '@/lib/ra/client';
import { StatsClient } from '@/components/stats/StatsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  const ogImg = isValidHandle(decoded) ? `/api/og/mosaic/${encodeURIComponent(decoded)}` : undefined;
  return {
    title: isValidHandle(decoded) ? `${decoded} · Stats` : 'Stats Room & Trophy Log',
    robots: { index: false, follow: false },
    openGraph: ogImg
      ? {
          images: [{ url: ogImg, width: 1200, height: 900 }],
        }
      : undefined,
    twitter: ogImg
      ? {
          card: 'summary_large_image' as const,
          images: [ogImg],
        }
      : undefined,
  };
}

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
