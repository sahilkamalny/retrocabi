import type { Metadata } from 'next';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { buildComparePayload } from '@/lib/domain/rules';
import { getProfileShelf, RaError } from '@/lib/ra/client';
import { CompareClient } from '@/components/compare/CompareClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Compare Players',
  description: `Compare two RetroAchievements profiles side-by-side on ${APP_CONFIG.name}.`,
  robots: { index: false, follow: false },
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const sp = await searchParams;
  const rawA = (sp.a ?? '').trim();
  const rawB = (sp.b ?? '').trim();

  if (!rawA || !rawB) {
    return <CompareClient initialA={rawA} initialB={rawB} comparison={null} error={null} />;
  }

  if (!isValidHandle(rawA) || !isValidHandle(rawB)) {
    return (
      <CompareClient
        initialA={rawA}
        initialB={rawB}
        comparison={null}
        error="Enter two valid RetroAchievements usernames or ULIDs."
      />
    );
  }

  let comparison = null;
  let error: string | null = null;
  let initialA = rawA;
  let initialB = rawB;

  try {
    const [shelfA, shelfB] = await Promise.all([
      getProfileShelf(rawA),
      getProfileShelf(rawB),
    ]);
    comparison = buildComparePayload(shelfA, shelfB);
    initialA = shelfA.profile.username;
    initialB = shelfB.profile.username;
  } catch (err) {
    error =
      err instanceof RaError
        ? err.message
        : 'Could not load one or both profiles right now.';
  }

  return (
    <CompareClient
      initialA={initialA}
      initialB={initialB}
      comparison={comparison}
      error={error}
    />
  );
}
