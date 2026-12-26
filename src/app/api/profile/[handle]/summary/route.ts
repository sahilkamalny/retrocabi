import { NextRequest, NextResponse } from 'next/server';
import { isValidHandle } from '@/lib/config';
import { checkVisitorRateLimit, getPlayerRankSummary } from '@/lib/ra/client';
import { hashVisitorIpDaily } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) {
    return NextResponse.json({ rank: null, totalRanked: null }, { status: 400 });
  }
  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'summary', 45);
  if (!allowed) {
    return NextResponse.json({ error: 'Rate limit reached.' }, { status: 429 });
  }
  try {
    const summary = await getPlayerRankSummary(decoded);
    return NextResponse.json(summary, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch {
    return NextResponse.json({ rank: null, totalRanked: null }, { status: 200 });
  }
}
