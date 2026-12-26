import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { APP_CONFIG, hasLiveRaKey, isDemoModeForced, isValidHandle } from '@/lib/config';
import { getProfileShelf, RaError } from '@/lib/ra/client';
import { ShelfClient } from '@/components/shelf/ShelfClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) {
    return {
      title: 'Invalid profile',
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${decoded}'s Trophy Cabinet`,
    description: `Explore ${decoded}'s RetroAchievements trophy cabinet on ${APP_CONFIG.name}.`,
    robots: { index: false, follow: false },
    openGraph: {
      title: `${decoded} · ${APP_CONFIG.name}`,
      description: `RetroAchievements trophy cabinet on ${APP_CONFIG.name}.`,
      images: [{ url: `/api/og/shelf/${encodeURIComponent(decoded)}`, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      images: [`/api/og/shelf/${encodeURIComponent(decoded)}`],
    },
  };
}

export default async function ProfileShelfPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ pins?: string }>;
}) {
  const { handle } = await params;
  const sp = await searchParams;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) {
    notFound();
  }

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch (err) {
    if (err instanceof RaError && (err.code === 'NOT_FOUND' || err.code === 'OPTED_OUT')) {
      notFound();
    }
    const message =
      err instanceof RaError
        ? err.message
        : 'RetroAchievements is temporarily unavailable. Please try again in a moment.';
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0A0F1F] px-6 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F0F4FA]">
          Couldn&apos;t load {decoded}
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#B2BFD4]">{message}</p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F]"
          >
            Back to search
          </Link>
          <Link
            href={`/u/${APP_CONFIG.demoUsername}`}
            className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-5 text-sm text-[#F0F4FA]"
          >
            Explore demo shelf
          </Link>
        </div>
      </main>
    );
  }

  // Validate share-link pins strictly against earned trophies only (cannot fake a brag!)
  const earnedIds = new Set(data.trophies.map((t) => t.gameId));
  const previewPinGameIds = (sp.pins ?? '')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((id) => Number.isInteger(id) && earnedIds.has(id))
    .slice(0, APP_CONFIG.maxSharePins);

  const signInEnabled = !(isDemoModeForced() || !hasLiveRaKey());

  return (
    <ShelfClient
      initialData={data}
      routeHandle={decoded}
      previewPinGameIds={[...new Set(previewPinGameIds)]}
      signInEnabled={signInEnabled}
    />
  );
}
