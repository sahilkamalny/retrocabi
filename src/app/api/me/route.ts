import { NextRequest, NextResponse } from 'next/server';
import { APP_CONFIG } from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import {
  constantTimeEqual,
  isSecureCookie,
  privateNoStoreHeaders,
  resolveActiveSession,
  SESSION_COOKIE_NAME,
  SESSION_HINT_COOKIE_NAME,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await resolveActiveSession(req);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  const account = await db.getAccount(session.ulid);
  if (!account) {
    return NextResponse.json({ authenticated: false }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const res = NextResponse.json(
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
  res.cookies.set(SESSION_HINT_COOKIE_NAME, '1', {
    httpOnly: false,
    sameSite: 'lax',
    secure: isSecureCookie(req),
    path: '/',
    maxAge: Math.floor(APP_CONFIG.sessionIdleTtlMs / 1000),
  });
  return res;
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
  const db = getDatabase();
  await db.deleteAccount(session.ulid);
  const res = NextResponse.json({ ok: true, deleted: true }, { headers: privateNoStoreHeaders() });
  res.cookies.delete({ name: SESSION_COOKIE_NAME, path: '/' });
  res.cookies.delete({ name: SESSION_HINT_COOKIE_NAME, path: '/' });
  return res;
}
