import { NextRequest, NextResponse } from 'next/server';
import { isValidHandle } from '@/lib/config';
import { checkVisitorRateLimit, getProfileShelf, RaError } from '@/lib/ra/client';
import { hashVisitorIpDaily } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) {
    return NextResponse.json(
      { error: 'Enter a valid RetroAchievements username or ULID.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'profile', 45);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': '15' } },
    );
  }

  try {
    const payload = await getProfileShelf(decoded);
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': payload.profile.isDemo
          ? 'public, max-age=60'
          : 'public, s-maxage=120, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    if (err instanceof RaError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Could not load profile right now.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
