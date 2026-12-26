import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db/database';
import { buildSnapshotFromShelf, computeProgressDelta } from '@/lib/domain/rules';
import { checkVisitorRateLimit, getProfileShelf, RaError } from '@/lib/ra/client';
import {
  constantTimeEqual,
  hashVisitorIpDaily,
  privateNoStoreHeaders,
  resolveActiveSession,
  verifySameOriginMutation,
} from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await resolveActiveSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  if (await db.isOptedOut(session.ulid)) {
    return NextResponse.json({ error: 'Account removed.' }, { status: 404, headers: privateNoStoreHeaders() });
  }
  const snapshots = await db.getProgressSnapshots(session.ulid, 90);
  const { latest, baseline, delta } = computeProgressDelta(snapshots, 30);
  return NextResponse.json(
    { latest, baseline, delta30d: delta, snapshots: snapshots.slice(0, 30) },
    { headers: privateNoStoreHeaders() },
  );
}

/**
 * Captures today's server-verified snapshot for the signed-in owner.
 * Metrics are always read from RA server-side (never trusted from request body).
 */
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
  const allowed = await checkVisitorRateLimit(hashVisitorIpDaily(req), 'snapshot', 15);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many snapshot requests.' }, { status: 429, headers: privateNoStoreHeaders() });
  }
  const db = getDatabase();
  if (await db.isOptedOut(session.ulid)) {
    return NextResponse.json({ error: 'Account removed.' }, { status: 404, headers: privateNoStoreHeaders() });
  }
  try {
    const shelf = await getProfileShelf(session.ulid);
    const snap = buildSnapshotFromShelf(shelf);
    await db.upsertProgressSnapshot(session.ulid, snap);
    const snapshots = await db.getProgressSnapshots(session.ulid, 90);
    const { latest, baseline, delta } = computeProgressDelta(snapshots, 30);
    return NextResponse.json(
      { ok: true, latest, baseline, delta30d: delta, snapshots: snapshots.slice(0, 30) },
      { headers: privateNoStoreHeaders() },
    );
  } catch (err) {
    const msg = err instanceof RaError ? err.message : 'Could not record snapshot right now.';
    const status = err instanceof RaError ? err.status : 502;
    return NextResponse.json({ error: msg }, { status, headers: privateNoStoreHeaders() });
  }
}
