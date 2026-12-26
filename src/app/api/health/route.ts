import { NextResponse } from 'next/server';
import { APP_CONFIG, hasLiveRaKey, isDemoModeForced } from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import { getSharedStore } from '@/lib/store/shared-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDatabase();
  const store = getSharedStore();
  const [dbOk, storeOk] = await Promise.all([
    db.ping().catch(() => false),
    store.ping().catch(() => false),
  ]);
  const status = dbOk && storeOk ? 200 : 503;
  return NextResponse.json(
    {
      ok: dbOk && storeOk,
      service: APP_CONFIG.name,
      mode: isDemoModeForced() || !hasLiveRaKey() ? 'demo' : 'live',
      checks: { database: dbOk, store: storeOk },
      metrics: store.getMetrics(),
      ts: new Date().toISOString(),
    },
    {
      status,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
