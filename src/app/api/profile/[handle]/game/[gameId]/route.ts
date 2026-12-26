import { NextRequest, NextResponse } from 'next/server';
import { isValidGameId, isValidHandle } from '@/lib/config';
import { checkVisitorRateLimit, getGameDetail, RaError } from '@/lib/ra/client';
import { hashVisitorIpDaily } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string; gameId: string }> },
) {
  const { handle, gameId } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded) || !isValidGameId(gameId)) {
    return NextResponse.json({ error: 'Invalid player or game ID.' }, { status: 400 });
  }

  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'game', 60);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  try {
    const detail = await getGameDetail(decoded, Number(gameId));
    return NextResponse.json(detail, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' },
    });
  } catch (err) {
    if (err instanceof RaError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: 'Could not load game details right now.' }, { status: 502 });
  }
}
