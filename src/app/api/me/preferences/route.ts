import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { APP_CONFIG } from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import {
  constantTimeEqual,
  hmacHash,
  privateNoStoreHeaders,
  SESSION_COOKIE_NAME,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

const PreferencesSchema = z.object({
  defaultSort: z.enum(['recent', 'display-order', 'rarest', 'title', 'console']),
  defaultView: z.enum(['grid', 'list']),
  defaultGroup: z.enum(['none', 'console', 'year']),
  defaultMode: z.enum(['all', 'hardcore', 'casual']),
  achDefaultSort: z.enum(['default', 'unearned-first', 'rarest', 'points']),
  chimeEnabled: z.boolean(),
  showMasteryNumbers: z.boolean(),
  chasingGameIds: z.array(z.number().int().positive()).max(100),
  showcase: z.object({
    pinnedGameIds: z.array(z.number().int().positive()).max(APP_CONFIG.maxSharePins),
    pinnedAchievements: z
      .array(
        z.object({
          gameId: z.number().int().positive(),
          achievementId: z.number().int().positive(),
          title: z.string().max(120).optional(),
          badgeUrl: z.string().max(240).nullable().optional(),
        }),
      )
      .max(APP_CONFIG.maxSharePins),
    equippedTitle: z
      .object({
        gameId: z.number().int().positive(),
        achievementId: z.number().int().positive(),
        label: z.string().min(1).max(120),
      })
      .nullable(),
    theme: z.enum(['vault', 'obsidian', 'brass', 'frost']),
  }),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  const session = await db.getSession(hmacHash(token));
  if (!session || session.revokedAt || Date.parse(session.expiresAt) < Date.now()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const csrfHeader = req.headers.get('x-csrf-token') ?? '';
  if (!constantTimeEqual(csrfHeader, session.csrfToken)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const body = (await req.json().catch(() => null)) as { preferences?: unknown; lastSeenAwardedAt?: string | null } | null;
  const parsed = PreferencesSchema.safeParse(body?.preferences);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid preferences payload.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  const account = await db.getAccount(session.ulid);
  if (!account) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404, headers: privateNoStoreHeaders() });
  }
  const nowIso = new Date().toISOString();
  await db.upsertAccount({
    ...account,
    preferences: parsed.data,
    lastSeenAwardedAt:
      typeof body?.lastSeenAwardedAt === 'string' && !Number.isNaN(Date.parse(body.lastSeenAwardedAt))
        ? body.lastSeenAwardedAt
        : account.lastSeenAwardedAt,
    updatedAt: nowIso,
  });
  return NextResponse.json({ ok: true, preferences: parsed.data }, { headers: privateNoStoreHeaders() });
}
