import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { APP_CONFIG, isUlid, isValidHandle } from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import type { WatchlistFeedItem } from '@/lib/domain/types';
import { checkVisitorRateLimit, getProfileShelf, RaError } from '@/lib/ra/client';
import {
  constantTimeEqual,
  hashVisitorIpDaily,
  privateNoStoreHeaders,
  resolveActiveSession,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

const AddFriendSchema = z.object({
  handle: z.string().trim().min(2).max(32),
  note: z.string().trim().max(APP_CONFIG.maxFriendNoteLen).optional(),
});

const RemoveFriendSchema = z.object({
  friendUlid: z.string().trim().min(10).max(32),
});

export async function GET(req: NextRequest) {
  const session = await resolveActiveSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  const entries = await db.getWatchlist(session.ulid);

  if (req.nextUrl.searchParams.get('feed') !== '1') {
    return NextResponse.json({ entries }, { headers: privateNoStoreHeaders() });
  }

  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'watchlist-feed', 20);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429, headers: privateNoStoreHeaders() });
  }

  const feed: WatchlistFeedItem[] = [];
  for (const entry of entries) {
    if (await db.isOptedOut(entry.friendUlid)) continue;
    try {
      const shelf = await getProfileShelf(entry.friendUlid);
      feed.push({
        ...entry,
        friendUsername: shelf.profile.username,
        avatarUrl: shelf.profile.avatarUrl,
        hardcorePoints: shelf.profile.hardcorePoints,
        shelfLevel: shelf.profile.shelfLevel.level,
        trophyCounts: shelf.profile.trophyCounts,
        recentTrophies: shelf.trophies.slice(0, 3).map((t) => ({
          gameId: t.gameId,
          title: t.title,
          consoleName: t.consoleName,
          trophyKind: t.trophyKind,
          awardedAt: t.awardedAt,
        })),
      });
    } catch {
      feed.push({
        ...entry,
        avatarUrl: null,
        hardcorePoints: 0,
        shelfLevel: 1,
        trophyCounts: { sapphire: 0, platinum: 0, beatenHardcore: 0, beatenCasual: 0, total: 0 },
        recentTrophies: [],
        unavailable: true,
      });
    }
  }

  return NextResponse.json({ entries, feed }, { headers: privateNoStoreHeaders() });
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const session = await resolveActiveSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const csrfHeader = req.headers.get('x-csrf-token') ?? '';
  if (!constantTimeEqual(csrfHeader, session.csrfToken)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'watchlist-mutate', 20);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429, headers: privateNoStoreHeaders() });
  }

  const body = await req.json().catch(() => null);
  const parsed = AddFriendSchema.safeParse(body);
  if (!parsed.success || !isValidHandle(parsed.data.handle)) {
    return NextResponse.json({ error: 'Enter a valid RetroAchievements username or ULID.' }, { status: 400, headers: privateNoStoreHeaders() });
  }

  const db = getDatabase();
  const existing = await db.getWatchlist(session.ulid);

  let friendShelf;
  try {
    friendShelf = await getProfileShelf(parsed.data.handle);
  } catch (err) {
    const status = err instanceof RaError ? err.status : 404;
    const message = err instanceof RaError ? err.message : 'Profile not found.';
    return NextResponse.json({ error: message }, { status, headers: privateNoStoreHeaders() });
  }

  const friendUlid = friendShelf.profile.ulid.toUpperCase();
  if (friendUlid === session.ulid.toUpperCase()) {
    return NextResponse.json({ error: 'You cannot add your own profile.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  if (await db.isOptedOut(friendUlid)) {
    return NextResponse.json({ error: 'This profile has opted out.' }, { status: 404, headers: privateNoStoreHeaders() });
  }

  const alreadySaved = existing.some((e) => e.friendUlid.toUpperCase() === friendUlid);
  if (!alreadySaved && existing.length >= APP_CONFIG.maxWatchlistFriends) {
    return NextResponse.json(
      { error: `Watchlist is limited to ${APP_CONFIG.maxWatchlistFriends} profiles.` },
      { status: 400, headers: privateNoStoreHeaders() },
    );
  }

  const entry = {
    friendUlid,
    friendUsername: friendShelf.profile.username,
    note: (parsed.data.note ?? '').trim(),
    createdAt: new Date().toISOString(),
  };
  await db.upsertWatchlistEntry(session.ulid, entry);
  const entries = await db.getWatchlist(session.ulid);
  return NextResponse.json({ ok: true, entry, entries }, { headers: privateNoStoreHeaders() });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const session = await resolveActiveSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const csrfHeader = req.headers.get('x-csrf-token') ?? '';
  if (!constantTimeEqual(csrfHeader, session.csrfToken)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403, headers: privateNoStoreHeaders() });
  }

  const body = await req.json().catch(() => null);
  const parsed = RemoveFriendSchema.safeParse(body);
  if (!parsed.success || !isUlid(parsed.data.friendUlid)) {
    return NextResponse.json({ error: 'Invalid friend ULID.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  await db.removeWatchlistEntry(session.ulid, parsed.data.friendUlid);
  const entries = await db.getWatchlist(session.ulid);
  return NextResponse.json({ ok: true, entries }, { headers: privateNoStoreHeaders() });
}
