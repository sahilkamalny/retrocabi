import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { APP_CONFIG, getSiteUrl } from '@/lib/config';
import { getDatabase, type SessionRecord } from '@/lib/db/database';

export const SESSION_COOKIE_NAME = 'rc_session';
export const SESSION_HINT_COOKIE_NAME = 'rc_signed_in';
export const CHALLENGE_NONCE_COOKIE_NAME = 'rc_chal_nonce';
export const CHALLENGE_ID_COOKIE_NAME = 'rc_chal_id';

const globalSecret = globalThis as unknown as { __rcDevSecret?: string; __rcWarnedSecret?: boolean };

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.DEMO_MODE !== 'true' &&
    !globalSecret.__rcWarnedSecret
  ) {
    globalSecret.__rcWarnedSecret = true;
    console.error(
      '[SECURITY WARNING] SESSION_SECRET is unset or shorter than 16 chars in production. Sessions and motto challenges will invalidate across restarts/replicas.',
    );
  }
  if (!globalSecret.__rcDevSecret) {
    globalSecret.__rcDevSecret = randomBytes(32).toString('hex');
  }
  return globalSecret.__rcDevSecret;
}

export function hmacHash(value: string): string {
  return createHmac('sha256', getSigningSecret()).update(value).digest('hex');
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function generateRandomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function generateMottoCode(prefix = 'retrocabi-'): string {
  const raw = randomBytes(5).toString('hex').toUpperCase(); // 10 chars
  return `${prefix}${raw.slice(0, 4)}-${raw.slice(4, 8)}`; // 19 chars total — well inside motto caps
}

export function isSecureCookie(req?: NextRequest): boolean {
  if (process.env.NODE_ENV === 'production') {
    if (req) {
      const proto = req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(':', '');
      if (proto === 'http' && (req.nextUrl.hostname === 'localhost' || req.nextUrl.hostname === '127.0.0.1')) {
        return false;
      }
    }
    return true;
  }
  return false;
}

export function getTrustedClientIp(req: NextRequest): string {
  const proxy = (process.env.TRUSTED_PROXY ?? 'none').toLowerCase();
  if (proxy === 'cloudflare') {
    return req.headers.get('cf-connecting-ip')?.trim() || 'unknown';
  }
  if (proxy === 'vercel') {
    return req.headers.get('x-real-ip')?.trim() || 'unknown';
  }
  // Never blindly trust first x-forwarded-for in untrusted environments
  return req.headers.get('x-real-ip')?.trim() || 'local';
}

export function hashVisitorIpDaily(req: NextRequest): string {
  const ip = getTrustedClientIp(req);
  const day = new Date().toISOString().slice(0, 10);
  return hmacHash(`ip:${day}:${ip}`).slice(0, 24);
}

export function verifySameOriginMutation(req: NextRequest): boolean {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site' && fetchSite !== 'none') {
    return false;
  }
  const origin = req.headers.get('origin');
  if (!origin) {
    // Allow missing Origin only for same-origin tests / non-browser clients that pass CSRF token
    return true;
  }
  try {
    const originHost = new URL(origin).origin;
    const reqOrigin = req.nextUrl.origin;
    const siteOrigin = getSiteUrl();
    return originHost === reqOrigin || originHost === siteOrigin;
  } catch {
    return false;
  }
}

export function privateNoStoreHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    'Cache-Control': 'private, no-store',
    Vary: 'Cookie',
    ...extra,
  };
}

export async function resolveActiveSession(req: NextRequest): Promise<SessionRecord | null> {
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
