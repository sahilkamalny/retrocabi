import { NextRequest, NextResponse } from 'next/server';
import { APP_CONFIG, safeRelativeRedirect } from '@/lib/config';
import { DEFAULT_USER_PREFERENCES, getDatabase } from '@/lib/db/database';
import { checkVisitorRateLimit, fetchProfileFreshForAuth, RaError } from '@/lib/ra/client';
import {
  CHALLENGE_ID_COOKIE_NAME,
  CHALLENGE_NONCE_COOKIE_NAME,
  constantTimeEqual,
  generateRandomToken,
  hashVisitorIpDaily,
  hmacHash,
  isSecureCookie,
  privateNoStoreHeaders,
  SESSION_COOKIE_NAME,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403, headers: privateNoStoreHeaders() });
  }

  const ipHash = hashVisitorIpDaily(req);
  if (!(await checkVisitorRateLimit(ipHash, 'auth_verify', 15))) {
    return NextResponse.json({ error: 'Too many verification attempts. Wait a minute.' }, { status: 429, headers: privateNoStoreHeaders() });
  }

  const challengeId = req.cookies.get(CHALLENGE_ID_COOKIE_NAME)?.value;
  const nonce = req.cookies.get(CHALLENGE_NONCE_COOKIE_NAME)?.value;
  if (!challengeId || !nonce) {
    return NextResponse.json(
      { error: 'No active sign-in challenge found in this browser. Start again.' },
      { status: 400, headers: privateNoStoreHeaders() },
    );
  }

  const db = getDatabase();
  const challenge = await db.getChallengeById(challengeId);
  if (!challenge) {
    return NextResponse.json({ error: 'Challenge not found or expired.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  if (challenge.consumedAt) {
    return NextResponse.json({ error: 'This code was already used. Start a new sign-in.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  if (Date.parse(challenge.expiresAt) < Date.now()) {
    return NextResponse.json({ error: 'This code expired (10 minute limit). Start a new sign-in.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  if (!constantTimeEqual(challenge.browserNonceHash, hmacHash(nonce))) {
    return NextResponse.json({ error: 'This challenge belongs to a different browser session.' }, { status: 403, headers: privateNoStoreHeaders() });
  }

  if (await db.isOptedOut(challenge.ulid)) {
    return NextResponse.json({ error: 'This profile has opted out.' }, { status: 403, headers: privateNoStoreHeaders() });
  }

  try {
    // Always fetch FRESH profile by the resolved ULID (survives mid-flow renames!)
    const fresh = await fetchProfileFreshForAuth(challenge.ulid);
    if (fresh.ulid !== challenge.ulid) {
      return NextResponse.json({ error: 'Profile mismatch.' }, { status: 403, headers: privateNoStoreHeaders() });
    }

    const candidateMotto = fresh.motto.trim();
    if (!candidateMotto || !constantTimeEqual(hmacHash(candidateMotto), challenge.codeHash)) {
      return NextResponse.json(
        {
          error:
            'Code not detected in your RA motto yet. Save your motto in RetroAchievements settings and click Check again (brief cache delays can occur).',
        },
        { status: 401, headers: privateNoStoreHeaders() },
      );
    }

    // Consume single-use challenge atomically
    const nowIso = new Date().toISOString();
    const consumed = await db.consumeChallenge(challenge.id, nowIso);
    if (!consumed) {
      return NextResponse.json({ error: 'This code was already used.' }, { status: 409, headers: privateNoStoreHeaders() });
    }

    // Upsert account keyed strictly by ULID
    const existingAccount = await db.getAccount(challenge.ulid);
    if (!existingAccount) {
      await db.upsertAccount({
        ulid: challenge.ulid,
        pinnedHomeUlid: challenge.ulid,
        preferences: DEFAULT_USER_PREFERENCES,
        lastSeenAwardedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    const sessionToken = generateRandomToken(32);
    const csrfToken = generateRandomToken(24);
    const idleExpiry = new Date(Date.now() + APP_CONFIG.sessionIdleTtlMs).toISOString();
    const absoluteExpiry = new Date(Date.now() + APP_CONFIG.sessionAbsoluteTtlMs).toISOString();

    await db.createSession({
      tokenHash: hmacHash(sessionToken),
      ulid: challenge.ulid,
      csrfToken,
      lastActiveAt: nowIso,
      expiresAt: idleExpiry,
      absoluteExpiresAt: absoluteExpiry,
      revokedAt: null,
      createdAt: nowIso,
    });

    await db.cleanupExpired(nowIso);

    const body = (await req.json().catch(() => ({}))) as { next?: string };
    const nextPath = safeRelativeRedirect(body?.next, `/u/${encodeURIComponent(fresh.username)}`);
    const secure = isSecureCookie(req);

    const res = NextResponse.json(
      { ok: true, ulid: challenge.ulid, username: fresh.username, csrfToken, next: nextPath },
      { headers: privateNoStoreHeaders() },
    );

    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: Math.floor(APP_CONFIG.sessionIdleTtlMs / 1000),
    });
    res.cookies.delete({ name: CHALLENGE_ID_COOKIE_NAME, path: '/api/auth' });
    res.cookies.delete({ name: CHALLENGE_NONCE_COOKIE_NAME, path: '/api/auth' });
    return res;
  } catch (err) {
    const status = err instanceof RaError ? err.status : 502;
    const msg = err instanceof RaError ? err.message : 'Could not verify with RetroAchievements right now.';
    return NextResponse.json({ error: msg }, { status, headers: privateNoStoreHeaders() });
  }
}
