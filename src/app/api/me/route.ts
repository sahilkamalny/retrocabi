import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db/database';
import {
  constantTimeEqual,
  privateNoStoreHeaders,
  resolveActiveSession,
  SESSION_COOKIE_NAME,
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
  return res;
}
