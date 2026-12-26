import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db/database';
import {
  constantTimeEqual,
  hmacHash,
  privateNoStoreHeaders,
  SESSION_COOKIE_NAME,
  verifySameOriginMutation,
} from '@/lib/security/auth';
import { APP_CONFIG } from '@/lib/config';

export const dynamic = 'force-dynamic';

async function resolveSession(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const db = getDatabase();
  const tokenHash = hmacHash(token);
  const session = await db.getSession(tokenHash);
  if (!session || session.revokedAt) return null;
  const now = Date.now();
  if (Date.parse(session.expiresAt) < now || Date.parse(session.absoluteExpiresAt) < now) {
    return null;
  }
  const idleExpiry = new Date(
    Math.min(now + APP_CONFIG.sessionIdleTtlMs, Date.parse(session.absoluteExpiresAt)),
  ).toISOString();
  await db.touchSession(tokenHash, new Date(now).toISOString(), idleExpiry);
  return session;
}

export async function GET(req: NextRequest) {
  const session = await resolveSession(req);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  const account = await db.getAccount(session.ulid);
  if (!account) {
    return NextResponse.json({ authenticated: false }, { status: 401, headers: privateNoStoreHeaders() });
  }
  return NextResponse.json(
    {
      authenticated: true,
      ulid: account.ulid,
      pinnedHomeUlid: account.pinnedHomeUlid,
      preferences: account.preferences,
      lastSeenAwardedAt: account.lastSeenAwardedAt,
      csrfToken: session.csrfToken,
    },
    { headers: privateNoStoreHeaders() },
  );
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const session = await resolveSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const csrfHeader = req.headers.get('x-csrf-token') ?? '';
  if (!constantTimeEqual(csrfHeader, session.csrfToken)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  await db.deleteAccount(session.ulid);
  const res = NextResponse.json({ ok: true, deleted: true }, { headers: privateNoStoreHeaders() });
  res.cookies.delete({ name: SESSION_COOKIE_NAME, path: '/' });
  return res;
}
