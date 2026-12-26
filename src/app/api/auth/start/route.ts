import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import { checkVisitorRateLimit, fetchProfileFreshForAuth, RaError } from '@/lib/ra/client';
import {
  CHALLENGE_ID_COOKIE_NAME,
  CHALLENGE_NONCE_COOKIE_NAME,
  generateMottoCode,
  generateRandomToken,
  hashVisitorIpDaily,
  hmacHash,
  isSecureCookie,
  privateNoStoreHeaders,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

const StartSchema = z.object({
  username: z.string().trim().min(2).max(32),
});

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403, headers: privateNoStoreHeaders() });
  }

  const ipHash = hashVisitorIpDaily(req);
  if (!(await checkVisitorRateLimit(ipHash, 'auth_start', 10))) {
    return NextResponse.json({ error: 'Too many sign-in attempts. Please wait a minute.' }, { status: 429, headers: privateNoStoreHeaders() });
  }

  const body = await req.json().catch(() => null);
  const parsed = StartSchema.safeParse(body);
  if (!parsed.success || !isValidHandle(parsed.data.username)) {
    return NextResponse.json({ error: 'Enter a valid RetroAchievements username.' }, { status: 400, headers: privateNoStoreHeaders() });
  }

  try {
    const profile = await fetchProfileFreshForAuth(parsed.data.username);
    const db = getDatabase();
    if (await db.isOptedOut(profile.ulid)) {
      return NextResponse.json({ error: 'This profile has opted out of retrocabi.net.' }, { status: 403, headers: privateNoStoreHeaders() });
    }

    if (!(await checkVisitorRateLimit(hmacHash(profile.ulid).slice(0, 16), 'auth_ulid', 8))) {
      return NextResponse.json({ error: 'Too many verification attempts for this profile.' }, { status: 429, headers: privateNoStoreHeaders() });
    }

    const challengeId = generateRandomToken(18);
    const nonce = generateRandomToken(24);
    const code = generateMottoCode(APP_CONFIG.mottoCodePrefix);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + APP_CONFIG.mottoChallengeTtlMs);

    await db.createChallenge({
      id: challengeId,
      ulid: profile.ulid,
      username: profile.username,
      codeHash: hmacHash(code),
      browserNonceHash: hmacHash(nonce),
      previousMotto: profile.motto,
      expiresAt: expiresAt.toISOString(),
      consumedAt: null,
      createdAt: now.toISOString(),
    });

    const secure = isSecureCookie(req);
    const res = NextResponse.json(
      {
        username: profile.username,
        ulid: profile.ulid,
        code,
        previousMotto: profile.motto,
        expiresAt: expiresAt.toISOString(),
        settingsUrl: APP_CONFIG.raSettingsUrl,
      },
      { headers: privateNoStoreHeaders() },
    );

    const cookieOpts = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure,
      path: '/api/auth',
      maxAge: Math.floor(APP_CONFIG.mottoChallengeTtlMs / 1000),
    };
    res.cookies.set(CHALLENGE_ID_COOKIE_NAME, challengeId, cookieOpts);
    res.cookies.set(CHALLENGE_NONCE_COOKIE_NAME, nonce, cookieOpts);
    return res;
  } catch (err) {
    const status = err instanceof RaError ? err.status : 502;
    const msg = err instanceof RaError ? err.message : 'Could not reach RetroAchievements.';
    return NextResponse.json({ error: msg }, { status, headers: privateNoStoreHeaders() });
  }
}
