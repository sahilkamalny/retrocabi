import { NextRequest, NextResponse } from 'next/server';
import { isValidGameId, isValidHandle } from '@/lib/config';
import { checkVisitorRateLimit, getBoxArtOnly, getLazyGameEnrichment } from '@/lib/ra/client';
import { hashVisitorIpDaily } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ gameId: string }> },
) {
  const { gameId } = await context.params;
  if (!isValidGameId(gameId)) {
    return NextResponse.json({ error: 'Invalid game ID.' }, { status: 400 });
  }
  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'enrich', 120);
  if (!allowed) {
    return NextResponse.json({ error: 'Rate limit reached.' }, { status: 429 });
  }
  const isLite = req.nextUrl.searchParams.get('lite') === '1';
  const handleParam = req.nextUrl.searchParams.get('handle')?.trim() ?? '';
  const safeHandle = handleParam && isValidHandle(handleParam) ? handleParam : undefined;
  try {
    const data = isLite
      ? await getBoxArtOnly(Number(gameId), safeHandle)
      : await getLazyGameEnrichment(Number(gameId));
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': safeHandle
          ? 'public, s-maxage=3600, stale-while-revalidate=3600'
          : 'public, s-maxage=86400, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json({ gameId: Number(gameId), boxArtUrl: null, accentColor: '#9FB6DA', rarity: null }, { status: 200 });
  }
}
