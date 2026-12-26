import { NextRequest, NextResponse } from 'next/server';
import { isValidHandle } from '@/lib/config';
import { checkVisitorRateLimit, getStatsForProfile, RaError } from '@/lib/ra/client';
import { hashVisitorIpDaily } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) {
    return NextResponse.json({ error: 'Invalid username.' }, { status: 400 });
  }
  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'stats', 20);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const daysRaw = Number(req.nextUrl.searchParams.get('days') ?? 365);
  const days = Number.isFinite(daysRaw) ? Math.min(365, Math.max(7, Math.trunc(daysRaw))) : 365;
  try {
    const stats = await getStatsForProfile(decoded, days);
    return NextResponse.json(stats, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' },
    });
  } catch (err) {
    if (err instanceof RaError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: 'Could not load unlock history.' }, { status: 502 });
  }
}
