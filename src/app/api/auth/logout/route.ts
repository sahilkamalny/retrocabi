import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db/database';
import {
  hmacHash,
  privateNoStoreHeaders,
  SESSION_COOKIE_NAME,
  SESSION_HINT_COOKIE_NAME,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const db = getDatabase();
    const tokenHash = hmacHash(token);
    const body = (await req.json().catch(() => ({}))) as { everywhere?: boolean };
    const session = await db.getSession(tokenHash);
    if (session) {
      const nowIso = new Date().toISOString();
      if (body.everywhere) {
        await db.revokeAllSessionsForUser(session.ulid, nowIso);
      } else {
        await db.revokeSession(tokenHash, nowIso);
      }
    }
  }
  const res = NextResponse.json({ ok: true }, { headers: privateNoStoreHeaders() });
  res.cookies.delete({ name: SESSION_COOKIE_NAME, path: '/' });
  res.cookies.delete({ name: SESSION_HINT_COOKIE_NAME, path: '/' });
  return res;
}
