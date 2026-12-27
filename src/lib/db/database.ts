import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { AccountPreferences, ProgressSnapshot, WatchlistEntry } from '@/lib/domain/types';

export interface AccountRecord {
  ulid: string;
  pinnedHomeUlid: string | null;
  preferences: AccountPreferences;
  lastSeenAwardedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChallengeRecord {
  id: string;
  ulid: string;
  username: string;
  codeHash: string;
  browserNonceHash: string;
  previousMotto: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

export interface SessionRecord {
  tokenHash: string;
  ulid: string;
  csrfToken: string;
  lastActiveAt: string;
  expiresAt: string;
  absoluteExpiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export const DEFAULT_USER_PREFERENCES: AccountPreferences = {
  chimeEnabled: false,
  showMasteryNumbers: true,
  chasingGameIds: [],
  showcase: {
    pinnedGameIds: [],
    theme: 'vault',
  },
};

function sanitizeAccountPreferences(raw: unknown): AccountPreferences {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const sc = obj.showcase && typeof obj.showcase === 'object' ? (obj.showcase as Record<string, unknown>) : {};
  const rawTheme = sc.theme;
  const theme =
    rawTheme === 'vault' || rawTheme === 'obsidian' || rawTheme === 'brass' || rawTheme === 'frost'
      ? rawTheme
      : 'vault';
  const pinnedGameIds = Array.isArray(sc.pinnedGameIds)
    ? Array.from(new Set(sc.pinnedGameIds.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0)))
    : [];
  const chasingGameIds = Array.isArray(obj.chasingGameIds)
    ? Array.from(new Set(obj.chasingGameIds.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0)))
    : [];
  return {
    chimeEnabled: Boolean(obj.chimeEnabled),
    showMasteryNumbers: obj.showMasteryNumbers !== false,
    chasingGameIds,
    showcase: { pinnedGameIds, theme },
  };
}

export interface DurableDatabase {
  getAccount(ulid: string): Promise<AccountRecord | null>;
  upsertAccount(record: AccountRecord): Promise<void>;
  deleteAccount(ulid: string): Promise<void>;
  createChallenge(record: ChallengeRecord): Promise<void>;
  getChallengeById(id: string): Promise<ChallengeRecord | null>;
  consumeChallenge(id: string, consumedAt: string): Promise<boolean>;
  createSession(record: SessionRecord): Promise<void>;
  getSession(tokenHash: string): Promise<SessionRecord | null>;
  touchSession(tokenHash: string, lastActiveAt: string, expiresAt: string): Promise<void>;
  revokeSession(tokenHash: string, revokedAt: string): Promise<void>;
  revokeAllSessionsForUser(ulid: string, revokedAt: string): Promise<void>;
  isOptedOut(ulid: string): Promise<boolean>;
  addOptOut(ulid: string, reason?: string): Promise<void>;
  upsertProgressSnapshot(ulid: string, snapshot: ProgressSnapshot): Promise<void>;
  getProgressSnapshots(ulid: string, limit?: number): Promise<ProgressSnapshot[]>;
  getWatchlist(ownerUlid: string): Promise<WatchlistEntry[]>;
  upsertWatchlistEntry(ownerUlid: string, entry: WatchlistEntry): Promise<void>;
  removeWatchlistEntry(ownerUlid: string, friendUlid: string): Promise<void>;
  cleanupExpired(nowIso: string): Promise<void>;
  ping(): Promise<boolean>;
}

interface SqliteDbLike {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): { changes: number };
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Array<Record<string, unknown>>;
  };
}

class SqliteDatabase implements DurableDatabase {
  private db: SqliteDbLike;

  constructor(filePath: string) {
    if (filePath !== ':memory:') {
      mkdirSync(dirname(filePath), { recursive: true });
    }
    // Load Node's built-in node:sqlite dynamically so bundlers don't choke on it.
    const sqlite = process.getBuiltinModule('node:sqlite') as {
      DatabaseSync: new (path: string) => SqliteDbLike;
    };
    this.db = new sqlite.DatabaseSync(filePath);
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `);
    const existing = this.db
      .prepare('SELECT version FROM schema_migrations WHERE version = 1')
      .get();
    if (!existing) {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS accounts (
          ulid TEXT PRIMARY KEY,
          pinned_home_ulid TEXT,
          preferences_json TEXT NOT NULL,
          last_seen_awarded_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS challenges (
          id TEXT PRIMARY KEY,
          ulid TEXT NOT NULL,
          username TEXT NOT NULL,
          code_hash TEXT NOT NULL,
          browser_nonce_hash TEXT NOT NULL,
          previous_motto TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          consumed_at TEXT,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          ulid TEXT NOT NULL,
          csrf_token TEXT NOT NULL,
          last_active_at TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          absolute_expires_at TEXT NOT NULL,
          revoked_at TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (ulid) REFERENCES accounts(ulid) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_ulid ON sessions(ulid);
        CREATE TABLE IF NOT EXISTS opt_outs (
          ulid TEXT PRIMARY KEY,
          reason TEXT,
          created_at TEXT NOT NULL
        );
        INSERT INTO schema_migrations (version, applied_at) VALUES (1, '${new Date().toISOString()}');
      `);
    }
    const v2 = this.db
      .prepare('SELECT version FROM schema_migrations WHERE version = 2')
      .get();
    if (!v2) {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS progress_snapshots (
          ulid TEXT NOT NULL,
          snapshot_date TEXT NOT NULL,
          hardcore_points INTEGER NOT NULL,
          casual_points INTEGER NOT NULL,
          retro_points INTEGER NOT NULL,
          platinum INTEGER NOT NULL,
          completed INTEGER NOT NULL,
          gold INTEGER NOT NULL,
          silver INTEGER NOT NULL,
          earned_hc INTEGER NOT NULL,
          earned_all INTEGER NOT NULL,
          captured_at TEXT NOT NULL,
          PRIMARY KEY (ulid, snapshot_date),
          FOREIGN KEY (ulid) REFERENCES accounts(ulid) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_snapshots_ulid_date ON progress_snapshots(ulid, snapshot_date DESC);
        CREATE TABLE IF NOT EXISTS friends_watchlist (
          owner_ulid TEXT NOT NULL,
          friend_ulid TEXT NOT NULL,
          friend_username TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          PRIMARY KEY (owner_ulid, friend_ulid),
          FOREIGN KEY (owner_ulid) REFERENCES accounts(ulid) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_watchlist_owner ON friends_watchlist(owner_ulid, created_at ASC);
        INSERT INTO schema_migrations (version, applied_at) VALUES (2, '${new Date().toISOString()}');
      `);
    }
    const v3 = this.db
      .prepare('SELECT version FROM schema_migrations WHERE version = 3')
      .get();
    if (!v3) {
      this.db.exec(`
        ALTER TABLE progress_snapshots ADD COLUMN sapphire INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE progress_snapshots ADD COLUMN beaten INTEGER NOT NULL DEFAULT 0;
        UPDATE progress_snapshots SET sapphire = platinum, platinum = completed, beaten = gold + silver WHERE sapphire = 0 AND beaten = 0;
        INSERT INTO schema_migrations (version, applied_at) VALUES (3, '${new Date().toISOString()}');
      `);
    }
    const v4 = this.db
      .prepare('SELECT version FROM schema_migrations WHERE version = 4')
      .get();
    if (!v4) {
      this.db.exec(`
        ALTER TABLE progress_snapshots ADD COLUMN beaten_hardcore INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE progress_snapshots ADD COLUMN beaten_casual INTEGER NOT NULL DEFAULT 0;
        UPDATE progress_snapshots SET beaten_hardcore = beaten WHERE beaten_hardcore = 0 AND beaten_casual = 0;
        INSERT INTO schema_migrations (version, applied_at) VALUES (4, '${new Date().toISOString()}');
      `);
    }
  }

  async getAccount(ulid: string): Promise<AccountRecord | null> {
    const row = this.db
      .prepare('SELECT * FROM accounts WHERE ulid = ?')
      .get(ulid.toUpperCase());
    if (!row) return null;
    return {
      ulid: String(row.ulid),
      pinnedHomeUlid: row.pinned_home_ulid ? String(row.pinned_home_ulid) : null,
      preferences: sanitizeAccountPreferences(JSON.parse(String(row.preferences_json))),
      lastSeenAwardedAt: row.last_seen_awarded_at ? String(row.last_seen_awarded_at) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  async upsertAccount(record: AccountRecord): Promise<void> {
    this.db
      .prepare(`
        INSERT INTO accounts (ulid, pinned_home_ulid, preferences_json, last_seen_awarded_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(ulid) DO UPDATE SET
          pinned_home_ulid = excluded.pinned_home_ulid,
          preferences_json = excluded.preferences_json,
          last_seen_awarded_at = excluded.last_seen_awarded_at,
          updated_at = excluded.updated_at
      `)
      .run(
        record.ulid.toUpperCase(),
        record.pinnedHomeUlid,
        JSON.stringify(record.preferences),
        record.lastSeenAwardedAt,
        record.createdAt,
        record.updatedAt,
      );
  }

  async deleteAccount(ulid: string): Promise<void> {
    const key = ulid.toUpperCase();
    this.db.prepare('DELETE FROM friends_watchlist WHERE owner_ulid = ? OR friend_ulid = ?').run(key, key);
    this.db.prepare('DELETE FROM progress_snapshots WHERE ulid = ?').run(key);
    this.db.prepare('DELETE FROM sessions WHERE ulid = ?').run(key);
    this.db.prepare('DELETE FROM challenges WHERE ulid = ?').run(key);
    this.db.prepare('DELETE FROM accounts WHERE ulid = ?').run(key);
  }

  async createChallenge(record: ChallengeRecord): Promise<void> {
    this.db
      .prepare(`
        INSERT INTO challenges (id, ulid, username, code_hash, browser_nonce_hash, previous_motto, expires_at, consumed_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        record.id,
        record.ulid.toUpperCase(),
        record.username,
        record.codeHash,
        record.browserNonceHash,
        record.previousMotto,
        record.expiresAt,
        record.consumedAt,
        record.createdAt,
      );
  }

  async getChallengeById(id: string): Promise<ChallengeRecord | null> {
    const row = this.db.prepare('SELECT * FROM challenges WHERE id = ?').get(id);
    if (!row) return null;
    return {
      id: String(row.id),
      ulid: String(row.ulid),
      username: String(row.username),
      codeHash: String(row.code_hash),
      browserNonceHash: String(row.browser_nonce_hash),
      previousMotto: String(row.previous_motto),
      expiresAt: String(row.expires_at),
      consumedAt: row.consumed_at ? String(row.consumed_at) : null,
      createdAt: String(row.created_at),
    };
  }

  async consumeChallenge(id: string, consumedAt: string): Promise<boolean> {
    const res = this.db
      .prepare('UPDATE challenges SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL')
      .run(consumedAt, id);
    return res.changes === 1;
  }

  async createSession(record: SessionRecord): Promise<void> {
    this.db
      .prepare(`
        INSERT INTO sessions (token_hash, ulid, csrf_token, last_active_at, expires_at, absolute_expires_at, revoked_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        record.tokenHash,
        record.ulid.toUpperCase(),
        record.csrfToken,
        record.lastActiveAt,
        record.expiresAt,
        record.absoluteExpiresAt,
        record.revokedAt,
        record.createdAt,
      );
  }

  async getSession(tokenHash: string): Promise<SessionRecord | null> {
    const row = this.db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(tokenHash);
    if (!row) return null;
    return {
      tokenHash: String(row.token_hash),
      ulid: String(row.ulid),
      csrfToken: String(row.csrf_token),
      lastActiveAt: String(row.last_active_at),
      expiresAt: String(row.expires_at),
      absoluteExpiresAt: String(row.absolute_expires_at),
      revokedAt: row.revoked_at ? String(row.revoked_at) : null,
      createdAt: String(row.created_at),
    };
  }

  async touchSession(tokenHash: string, lastActiveAt: string, expiresAt: string): Promise<void> {
    this.db
      .prepare('UPDATE sessions SET last_active_at = ?, expires_at = ? WHERE token_hash = ?')
      .run(lastActiveAt, expiresAt, tokenHash);
  }

  async revokeSession(tokenHash: string, revokedAt: string): Promise<void> {
    this.db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ?')
      .run(revokedAt, tokenHash);
  }

  async revokeAllSessionsForUser(ulid: string, revokedAt: string): Promise<void> {
    this.db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE ulid = ? AND revoked_at IS NULL')
      .run(revokedAt, ulid.toUpperCase());
  }

  async isOptedOut(ulid: string): Promise<boolean> {
    const row = this.db
      .prepare('SELECT ulid FROM opt_outs WHERE ulid = ?')
      .get(ulid.toUpperCase());
    return Boolean(row);
  }

  async addOptOut(ulid: string, reason = 'user-request'): Promise<void> {
    const key = ulid.toUpperCase();
    this.db
      .prepare('INSERT OR REPLACE INTO opt_outs (ulid, reason, created_at) VALUES (?, ?, ?)')
      .run(key, reason, new Date().toISOString());
    await this.deleteAccount(key);
  }

  async upsertProgressSnapshot(ulid: string, snapshot: ProgressSnapshot): Promise<void> {
    this.db
      .prepare(`
        INSERT INTO progress_snapshots (
          ulid, snapshot_date, hardcore_points, casual_points, retro_points,
          platinum, completed, gold, silver, sapphire, beaten, beaten_hardcore, beaten_casual,
          earned_hc, earned_all, captured_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(ulid, snapshot_date) DO UPDATE SET
          hardcore_points = excluded.hardcore_points,
          casual_points = excluded.casual_points,
          retro_points = excluded.retro_points,
          platinum = excluded.platinum,
          sapphire = excluded.sapphire,
          beaten = excluded.beaten,
          beaten_hardcore = excluded.beaten_hardcore,
          beaten_casual = excluded.beaten_casual,
          earned_hc = excluded.earned_hc,
          earned_all = excluded.earned_all,
          captured_at = excluded.captured_at
      `)
      .run(
        ulid.toUpperCase(),
        snapshot.snapshotDate,
        snapshot.hardcorePoints,
        snapshot.casualPoints,
        snapshot.retroPoints,
        snapshot.platinum,
        0,
        0,
        0,
        snapshot.sapphire,
        snapshot.beatenHardcore + snapshot.beatenCasual,
        snapshot.beatenHardcore,
        snapshot.beatenCasual,
        snapshot.earnedHc,
        snapshot.earnedAll,
        snapshot.capturedAt,
      );
  }

  async getProgressSnapshots(ulid: string, limit = 60): Promise<ProgressSnapshot[]> {
    const rows = this.db
      .prepare('SELECT * FROM progress_snapshots WHERE ulid = ? ORDER BY snapshot_date DESC LIMIT ?')
      .all(ulid.toUpperCase(), Math.max(1, Math.min(365, Math.trunc(limit))));
    return rows.map((r) => ({
      snapshotDate: String(r.snapshot_date),
      hardcorePoints: Number(r.hardcore_points),
      casualPoints: Number(r.casual_points),
      retroPoints: Number(r.retro_points),
      sapphire: Number(r.sapphire ?? 0),
      platinum: Number(r.platinum ?? 0),
      beatenHardcore: Number(r.beaten_hardcore ?? r.beaten ?? 0),
      beatenCasual: Number(r.beaten_casual ?? 0),
      earnedHc: Number(r.earned_hc),
      earnedAll: Number(r.earned_all),
      capturedAt: String(r.captured_at),
    }));
  }

  async getWatchlist(ownerUlid: string): Promise<WatchlistEntry[]> {
    const rows = this.db
      .prepare('SELECT * FROM friends_watchlist WHERE owner_ulid = ? ORDER BY created_at ASC')
      .all(ownerUlid.toUpperCase());
    return rows.map((r) => ({
      friendUlid: String(r.friend_ulid),
      friendUsername: String(r.friend_username),
      note: String(r.note ?? ''),
      createdAt: String(r.created_at),
    }));
  }

  async upsertWatchlistEntry(ownerUlid: string, entry: WatchlistEntry): Promise<void> {
    this.db
      .prepare(`
        INSERT INTO friends_watchlist (owner_ulid, friend_ulid, friend_username, note, created_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(owner_ulid, friend_ulid) DO UPDATE SET
          friend_username = excluded.friend_username,
          note = excluded.note
      `)
      .run(
        ownerUlid.toUpperCase(),
        entry.friendUlid.toUpperCase(),
        entry.friendUsername,
        entry.note,
        entry.createdAt,
      );
  }

  async removeWatchlistEntry(ownerUlid: string, friendUlid: string): Promise<void> {
    this.db
      .prepare('DELETE FROM friends_watchlist WHERE owner_ulid = ? AND friend_ulid = ?')
      .run(ownerUlid.toUpperCase(), friendUlid.toUpperCase());
  }

  async cleanupExpired(nowIso: string): Promise<void> {
    this.db
      .prepare('DELETE FROM challenges WHERE expires_at < ? OR consumed_at IS NOT NULL')
      .run(nowIso);
    this.db
      .prepare('DELETE FROM sessions WHERE expires_at < ? OR absolute_expires_at < ? OR revoked_at IS NOT NULL')
      .run(nowIso, nowIso);
  }

  async ping(): Promise<boolean> {
    const row = this.db.prepare('SELECT 1 AS ok').get();
    return Number(row?.ok) === 1;
  }
}

class PostgresDatabase implements DurableDatabase {
  private poolPromise: Promise<import('pg').Pool>;
  private migrated = false;

  constructor(connectionString: string) {
    this.poolPromise = import('pg').then(({ Pool }) => new Pool({ connectionString, max: 5 }));
  }

  private async ensureMigrated(): Promise<import('pg').Pool> {
    const pool = await this.poolPromise;
    if (this.migrated) return pool;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL
      );
    `);
    const { rows } = await pool.query('SELECT version FROM schema_migrations WHERE version = 1');
    if (rows.length === 0) {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS accounts (
          ulid TEXT PRIMARY KEY,
          pinned_home_ulid TEXT,
          preferences_json JSONB NOT NULL,
          last_seen_awarded_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL
        );
        CREATE TABLE IF NOT EXISTS challenges (
          id TEXT PRIMARY KEY,
          ulid TEXT NOT NULL,
          username TEXT NOT NULL,
          code_hash TEXT NOT NULL,
          browser_nonce_hash TEXT NOT NULL,
          previous_motto TEXT NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          consumed_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          ulid TEXT NOT NULL REFERENCES accounts(ulid) ON DELETE CASCADE,
          csrf_token TEXT NOT NULL,
          last_active_at TIMESTAMPTZ NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          absolute_expires_at TIMESTAMPTZ NOT NULL,
          revoked_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_ulid ON sessions(ulid);
        CREATE TABLE IF NOT EXISTS opt_outs (
          ulid TEXT PRIMARY KEY,
          reason TEXT,
          created_at TIMESTAMPTZ NOT NULL
        );
        INSERT INTO schema_migrations (version, applied_at) VALUES (1, NOW()) ON CONFLICT DO NOTHING;
      `);
    }
    const v2 = await pool.query('SELECT version FROM schema_migrations WHERE version = 2');
    if (v2.rows.length === 0) {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS progress_snapshots (
          ulid TEXT NOT NULL REFERENCES accounts(ulid) ON DELETE CASCADE,
          snapshot_date TEXT NOT NULL,
          hardcore_points INTEGER NOT NULL,
          casual_points INTEGER NOT NULL,
          retro_points INTEGER NOT NULL,
          platinum INTEGER NOT NULL,
          completed INTEGER NOT NULL,
          gold INTEGER NOT NULL,
          silver INTEGER NOT NULL,
          earned_hc INTEGER NOT NULL,
          earned_all INTEGER NOT NULL,
          captured_at TIMESTAMPTZ NOT NULL,
          PRIMARY KEY (ulid, snapshot_date)
        );
        CREATE INDEX IF NOT EXISTS idx_snapshots_ulid_date ON progress_snapshots(ulid, snapshot_date DESC);
        CREATE TABLE IF NOT EXISTS friends_watchlist (
          owner_ulid TEXT NOT NULL REFERENCES accounts(ulid) ON DELETE CASCADE,
          friend_ulid TEXT NOT NULL,
          friend_username TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL,
          PRIMARY KEY (owner_ulid, friend_ulid)
        );
        CREATE INDEX IF NOT EXISTS idx_watchlist_owner ON friends_watchlist(owner_ulid, created_at ASC);
        INSERT INTO schema_migrations (version, applied_at) VALUES (2, NOW()) ON CONFLICT DO NOTHING;
      `);
    }
    const v3 = await pool.query('SELECT version FROM schema_migrations WHERE version = 3');
    if (v3.rows.length === 0) {
      await pool.query(`
        ALTER TABLE progress_snapshots ADD COLUMN IF NOT EXISTS sapphire INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE progress_snapshots ADD COLUMN IF NOT EXISTS beaten INTEGER NOT NULL DEFAULT 0;
        UPDATE progress_snapshots SET sapphire = platinum, platinum = completed, beaten = gold + silver WHERE sapphire = 0 AND beaten = 0;
        INSERT INTO schema_migrations (version, applied_at) VALUES (3, NOW()) ON CONFLICT DO NOTHING;
      `);
    }
    const v4 = await pool.query('SELECT version FROM schema_migrations WHERE version = 4');
    if (v4.rows.length === 0) {
      await pool.query(`
        ALTER TABLE progress_snapshots ADD COLUMN IF NOT EXISTS beaten_hardcore INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE progress_snapshots ADD COLUMN IF NOT EXISTS beaten_casual INTEGER NOT NULL DEFAULT 0;
        UPDATE progress_snapshots SET beaten_hardcore = beaten WHERE beaten_hardcore = 0 AND beaten_casual = 0;
        INSERT INTO schema_migrations (version, applied_at) VALUES (4, NOW()) ON CONFLICT DO NOTHING;
      `);
    }
    this.migrated = true;
    return pool;
  }

  async getAccount(ulid: string): Promise<AccountRecord | null> {
    const pool = await this.ensureMigrated();
    const { rows } = await pool.query('SELECT * FROM accounts WHERE ulid = $1', [ulid.toUpperCase()]);
    const r = rows[0];
    if (!r) return null;
    return {
      ulid: r.ulid,
      pinnedHomeUlid: r.pinned_home_ulid,
      preferences: sanitizeAccountPreferences(r.preferences_json),
      lastSeenAwardedAt: r.last_seen_awarded_at ? new Date(r.last_seen_awarded_at).toISOString() : null,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async upsertAccount(record: AccountRecord): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      `INSERT INTO accounts (ulid, pinned_home_ulid, preferences_json, last_seen_awarded_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (ulid) DO UPDATE SET
         pinned_home_ulid = EXCLUDED.pinned_home_ulid,
         preferences_json = EXCLUDED.preferences_json,
         last_seen_awarded_at = EXCLUDED.last_seen_awarded_at,
         updated_at = EXCLUDED.updated_at`,
      [record.ulid.toUpperCase(), record.pinnedHomeUlid, record.preferences, record.lastSeenAwardedAt, record.createdAt, record.updatedAt],
    );
  }

  async deleteAccount(ulid: string): Promise<void> {
    const pool = await this.ensureMigrated();
    const key = ulid.toUpperCase();
    await pool.query('DELETE FROM friends_watchlist WHERE owner_ulid = $1 OR friend_ulid = $1', [key]);
    await pool.query('DELETE FROM progress_snapshots WHERE ulid = $1', [key]);
    await pool.query('DELETE FROM sessions WHERE ulid = $1', [key]);
    await pool.query('DELETE FROM challenges WHERE ulid = $1', [key]);
    await pool.query('DELETE FROM accounts WHERE ulid = $1', [key]);
  }

  async createChallenge(record: ChallengeRecord): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      `INSERT INTO challenges (id, ulid, username, code_hash, browser_nonce_hash, previous_motto, expires_at, consumed_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [record.id, record.ulid.toUpperCase(), record.username, record.codeHash, record.browserNonceHash, record.previousMotto, record.expiresAt, record.consumedAt, record.createdAt],
    );
  }

  async getChallengeById(id: string): Promise<ChallengeRecord | null> {
    const pool = await this.ensureMigrated();
    const { rows } = await pool.query('SELECT * FROM challenges WHERE id = $1', [id]);
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      ulid: r.ulid,
      username: r.username,
      codeHash: r.code_hash,
      browserNonceHash: r.browser_nonce_hash,
      previousMotto: r.previous_motto,
      expiresAt: new Date(r.expires_at).toISOString(),
      consumedAt: r.consumed_at ? new Date(r.consumed_at).toISOString() : null,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async consumeChallenge(id: string, consumedAt: string): Promise<boolean> {
    const pool = await this.ensureMigrated();
    const res = await pool.query(
      'UPDATE challenges SET consumed_at = $1 WHERE id = $2 AND consumed_at IS NULL',
      [consumedAt, id],
    );
    return (res.rowCount ?? 0) === 1;
  }

  async createSession(record: SessionRecord): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      `INSERT INTO sessions (token_hash, ulid, csrf_token, last_active_at, expires_at, absolute_expires_at, revoked_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [record.tokenHash, record.ulid.toUpperCase(), record.csrfToken, record.lastActiveAt, record.expiresAt, record.absoluteExpiresAt, record.revokedAt, record.createdAt],
    );
  }

  async getSession(tokenHash: string): Promise<SessionRecord | null> {
    const pool = await this.ensureMigrated();
    const { rows } = await pool.query('SELECT * FROM sessions WHERE token_hash = $1', [tokenHash]);
    const r = rows[0];
    if (!r) return null;
    return {
      tokenHash: r.token_hash,
      ulid: r.ulid,
      csrfToken: r.csrf_token,
      lastActiveAt: new Date(r.last_active_at).toISOString(),
      expiresAt: new Date(r.expires_at).toISOString(),
      absoluteExpiresAt: new Date(r.absolute_expires_at).toISOString(),
      revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  async touchSession(tokenHash: string, lastActiveAt: string, expiresAt: string): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      'UPDATE sessions SET last_active_at = $1, expires_at = $2 WHERE token_hash = $3',
      [lastActiveAt, expiresAt, tokenHash],
    );
  }

  async revokeSession(tokenHash: string, revokedAt: string): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query('UPDATE sessions SET revoked_at = $1 WHERE token_hash = $2', [revokedAt, tokenHash]);
  }

  async revokeAllSessionsForUser(ulid: string, revokedAt: string): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      'UPDATE sessions SET revoked_at = $1 WHERE ulid = $2 AND revoked_at IS NULL',
      [revokedAt, ulid.toUpperCase()],
    );
  }

  async isOptedOut(ulid: string): Promise<boolean> {
    const pool = await this.ensureMigrated();
    const { rows } = await pool.query('SELECT ulid FROM opt_outs WHERE ulid = $1', [ulid.toUpperCase()]);
    return rows.length > 0;
  }

  async addOptOut(ulid: string, reason = 'user-request'): Promise<void> {
    const pool = await this.ensureMigrated();
    const key = ulid.toUpperCase();
    await pool.query(
      'INSERT INTO opt_outs (ulid, reason, created_at) VALUES ($1, $2, NOW()) ON CONFLICT (ulid) DO UPDATE SET reason = EXCLUDED.reason',
      [key, reason],
    );
    await this.deleteAccount(key);
  }

  async upsertProgressSnapshot(ulid: string, snapshot: ProgressSnapshot): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      `INSERT INTO progress_snapshots (
        ulid, snapshot_date, hardcore_points, casual_points, retro_points,
        platinum, completed, gold, silver, sapphire, beaten, beaten_hardcore, beaten_casual,
        earned_hc, earned_all, captured_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      ON CONFLICT (ulid, snapshot_date) DO UPDATE SET
        hardcore_points = EXCLUDED.hardcore_points,
        casual_points = EXCLUDED.casual_points,
        retro_points = EXCLUDED.retro_points,
        platinum = EXCLUDED.platinum,
        sapphire = EXCLUDED.sapphire,
        beaten = EXCLUDED.beaten,
        beaten_hardcore = EXCLUDED.beaten_hardcore,
        beaten_casual = EXCLUDED.beaten_casual,
        earned_hc = EXCLUDED.earned_hc,
        earned_all = EXCLUDED.earned_all,
        captured_at = EXCLUDED.captured_at`,
      [
        ulid.toUpperCase(),
        snapshot.snapshotDate,
        snapshot.hardcorePoints,
        snapshot.casualPoints,
        snapshot.retroPoints,
        snapshot.platinum,
        0,
        0,
        0,
        snapshot.sapphire,
        snapshot.beatenHardcore + snapshot.beatenCasual,
        snapshot.beatenHardcore,
        snapshot.beatenCasual,
        snapshot.earnedHc,
        snapshot.earnedAll,
        snapshot.capturedAt,
      ],
    );
  }

  async getProgressSnapshots(ulid: string, limit = 60): Promise<ProgressSnapshot[]> {
    const pool = await this.ensureMigrated();
    const { rows } = await pool.query(
      'SELECT * FROM progress_snapshots WHERE ulid = $1 ORDER BY snapshot_date DESC LIMIT $2',
      [ulid.toUpperCase(), Math.max(1, Math.min(365, Math.trunc(limit)))],
    );
    return rows.map((r) => ({
      snapshotDate: r.snapshot_date,
      hardcorePoints: Number(r.hardcore_points),
      casualPoints: Number(r.casual_points),
      retroPoints: Number(r.retro_points),
      sapphire: Number(r.sapphire ?? 0),
      platinum: Number(r.platinum ?? 0),
      beatenHardcore: Number(r.beaten_hardcore ?? r.beaten ?? 0),
      beatenCasual: Number(r.beaten_casual ?? 0),
      earnedHc: Number(r.earned_hc),
      earnedAll: Number(r.earned_all),
      capturedAt: new Date(r.captured_at).toISOString(),
    }));
  }

  async getWatchlist(ownerUlid: string): Promise<WatchlistEntry[]> {
    const pool = await this.ensureMigrated();
    const { rows } = await pool.query(
      'SELECT * FROM friends_watchlist WHERE owner_ulid = $1 ORDER BY created_at ASC',
      [ownerUlid.toUpperCase()],
    );
    return rows.map((r) => ({
      friendUlid: r.friend_ulid,
      friendUsername: r.friend_username,
      note: r.note ?? '',
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }

  async upsertWatchlistEntry(ownerUlid: string, entry: WatchlistEntry): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      `INSERT INTO friends_watchlist (owner_ulid, friend_ulid, friend_username, note, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (owner_ulid, friend_ulid) DO UPDATE SET
         friend_username = EXCLUDED.friend_username,
         note = EXCLUDED.note`,
      [ownerUlid.toUpperCase(), entry.friendUlid.toUpperCase(), entry.friendUsername, entry.note, entry.createdAt],
    );
  }

  async removeWatchlistEntry(ownerUlid: string, friendUlid: string): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query(
      'DELETE FROM friends_watchlist WHERE owner_ulid = $1 AND friend_ulid = $2',
      [ownerUlid.toUpperCase(), friendUlid.toUpperCase()],
    );
  }

  async cleanupExpired(nowIso: string): Promise<void> {
    const pool = await this.ensureMigrated();
    await pool.query('DELETE FROM challenges WHERE expires_at < $1 OR consumed_at IS NOT NULL', [nowIso]);
    await pool.query('DELETE FROM sessions WHERE expires_at < $1 OR absolute_expires_at < $1 OR revoked_at IS NOT NULL', [nowIso]);
  }

  async ping(): Promise<boolean> {
    try {
      const pool = await this.ensureMigrated();
      await pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}

const globalForDb = globalThis as unknown as { __retrocabiDb?: DurableDatabase };

export function getDatabase(): DurableDatabase {
  if (!globalForDb.__retrocabiDb) {
    const pgUrl = process.env.DATABASE_URL?.trim();
    if (pgUrl && (pgUrl.startsWith('postgres://') || pgUrl.startsWith('postgresql://'))) {
      globalForDb.__retrocabiDb = new PostgresDatabase(pgUrl);
    } else {
      const sqlitePath = process.env.SQLITE_PATH?.trim() || resolve(process.cwd(), 'data/retrocabi.db');
      globalForDb.__retrocabiDb = new SqliteDatabase(sqlitePath);
    }
  }
  return globalForDb.__retrocabiDb;
}

export function setTestDatabase(db: DurableDatabase): void {
  globalForDb.__retrocabiDb = db;
}

export function createInMemoryTestDatabase(): DurableDatabase {
  return new SqliteDatabase(':memory:');
}
