import { describe, expect, it } from 'vitest';
import { createInMemoryTestDatabase, DEFAULT_USER_PREFERENCES } from './database';

describe('database v4 schema: snapshots, watchlist, and account-only preferences', () => {
  it('stores daily progress snapshots idempotently and cascades deletion on opt-out', async () => {
    const db = createInMemoryTestDatabase();
    const owner = '01JTEST0000000000000OWNER1';
    const friend = '01JTEST000000000000FRIEND1';
    const now = new Date().toISOString();

    await db.upsertAccount({
      ulid: owner,
      pinnedHomeUlid: null,
      preferences: DEFAULT_USER_PREFERENCES,
      lastSeenAwardedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.upsertProgressSnapshot(owner, {
      snapshotDate: '2026-11-26',
      hardcorePoints: 1000,
      casualPoints: 100,
      retroPoints: 2500,
      sapphire: 2,
      platinum: 1,
      beatenHardcore: 3,
      beatenCasual: 1,
      earnedHc: 50,
      earnedAll: 60,
      capturedAt: '2026-11-26T12:00:00.000Z',
    });

    // Upsert same date overwrites cleanly without duplicate row
    await db.upsertProgressSnapshot(owner, {
      snapshotDate: '2026-11-26',
      hardcorePoints: 1200,
      casualPoints: 100,
      retroPoints: 2800,
      sapphire: 3,
      platinum: 1,
      beatenHardcore: 4,
      beatenCasual: 2,
      earnedHc: 60,
      earnedAll: 70,
      capturedAt: '2026-11-26T18:00:00.000Z',
    });

    const snaps = await db.getProgressSnapshots(owner);
    expect(snaps).toHaveLength(1);
    expect(snaps[0]?.hardcorePoints).toBe(1200);
    expect(snaps[0]?.sapphire).toBe(3);
    expect(snaps[0]?.beatenHardcore).toBe(4);
    expect(snaps[0]?.beatenCasual).toBe(2);

    await db.upsertWatchlistEntry(owner, {
      friendUlid: friend,
      friendUsername: 'StarRunner',
      note: 'SNES rival',
      createdAt: now,
    });
    expect(await db.getWatchlist(owner)).toHaveLength(1);
    expect((await db.getWatchlist(owner))[0]?.note).toBe('SNES rival');

    // Opting out a friend wipes them from other users' watchlists too
    await db.addOptOut(friend, 'user-request');
    expect(await db.getWatchlist(owner)).toHaveLength(0);

    // Deleting owner wipes snapshots too
    await db.deleteAccount(owner);
    expect(await db.getProgressSnapshots(owner)).toHaveLength(0);
  });
});
