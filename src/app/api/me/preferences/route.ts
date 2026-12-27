import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { APP_CONFIG } from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import {
  constantTimeEqual,
  privateNoStoreHeaders,
  resolveActiveSession,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

/**
 * Only durable owner account preferences are persisted to the database.
 * Filter/sort/group state stays strictly client-side and is never stored server-side.
 * Highlighted achievements have been removed.
 */
const AccountPreferencesSchema = z.object({
  chimeEnabled: z.boolean(),
  showMasteryNumbers: z.boolean(),
  chasingGameIds: z.array(z.number().int().positive()).max(100),
  showcase: z.object({
    pinnedGameIds: z.array(z.number().int().positive()).max(APP_CONFIG.maxSharePins),
    theme: z.enum(['vault', 'obsidian', 'brass', 'frost']),
  }),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const session = await resolveActiveSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  const csrfHeader = req.headers.get('x-csrf-token') ?? '';
  if (!constantTimeEqual(csrfHeader, session.csrfToken)) {
    return NextResponse.json({ error: 'Invalid CSRF token.' }, { status: 403, headers: privateNoStoreHeaders() });
  }
  const body = (await req.json().catch(() => null)) as { preferences?: unknown; lastSeenAwardedAt?: string | null } | null;
  const parsed = AccountPreferencesSchema.safeParse(body?.preferences);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid preferences payload.' }, { status: 400, headers: privateNoStoreHeaders() });
  }
  const account = await db.getAccount(session.ulid);
  if (!account) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404, headers: privateNoStoreHeaders() });
  }
  const cleaned = {
    chimeEnabled: parsed.data.chimeEnabled,
    showMasteryNumbers: parsed.data.showMasteryNumbers,
    chasingGameIds: Array.from(new Set(parsed.data.chasingGameIds)),
    showcase: {
      pinnedGameIds: Array.from(new Set(parsed.data.showcase.pinnedGameIds)).slice(0, APP_CONFIG.maxSharePins),
      theme: parsed.data.showcase.theme,
    },
  };
  const nowIso = new Date().toISOString();
  await db.upsertAccount({
    ...account,
    preferences: cleaned,
    lastSeenAwardedAt:
      typeof body?.lastSeenAwardedAt === 'string' && !Number.isNaN(Date.parse(body.lastSeenAwardedAt))
        ? body.lastSeenAwardedAt
        : account.lastSeenAwardedAt,
    updatedAt: nowIso,
  });
  return NextResponse.json({ ok: true, preferences: cleaned }, { headers: privateNoStoreHeaders() });
}
