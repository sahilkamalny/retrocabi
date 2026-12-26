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
      <main className="flex min-h-dvh flex-col items-center justify-center bg-[#111214] px-6 text-center">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#F2F3F5]">
          Couldn&apos;t load {decoded}
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#A4AAB4]">{message}</p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-md bg-[#F2F3F5] px-4 text-sm font-semibold text-[#111214]"
          >
            Search
          </Link>
          <Link
            href={`/u/${APP_CONFIG.demoUsername}`}
            className="inline-flex min-h-10 items-center rounded-md border border-white/14 px-4 text-sm text-[#F2F3F5]"
          >
            Try demo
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
