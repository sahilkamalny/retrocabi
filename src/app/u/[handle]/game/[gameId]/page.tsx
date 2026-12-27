import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { APP_CONFIG, isValidGameId, isValidHandle } from '@/lib/config';
import { getGameDetail, RaError } from '@/lib/ra/client';
import { GameDetailClient } from '@/components/game/GameDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string; gameId: string }>;
}): Promise<Metadata> {
  const { handle, gameId } = await params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded) || !isValidGameId(gameId)) {
    return { robots: { index: false, follow: false } };
  }
  return {
    title: `${decoded} · Game #${gameId}`,
    description: `Full achievement list and trophy details on ${APP_CONFIG.name}.`,
    robots: { index: false, follow: false },
    openGraph: {
      images: [
        {
          url: `/api/og/trophy/${encodeURIComponent(decoded)}/${gameId}`,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      images: [`/api/og/trophy/${encodeURIComponent(decoded)}/${gameId}`],
    },
  };
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ handle: string; gameId: string }>;
}) {
  const { handle, gameId } = await params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded) || !isValidGameId(gameId)) {
    notFound();
  }

  let detail;
  try {
    detail = await getGameDetail(decoded, Number(gameId));
  } catch (err) {
    if (err instanceof RaError && (err.code === 'NOT_FOUND' || err.code === 'OPTED_OUT')) {
      notFound();
    }
    throw err;
  }
  return <GameDetailClient detail={detail} routeHandle={decoded} />;
}
