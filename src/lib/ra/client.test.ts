import { beforeEach, describe, expect, it } from 'vitest';
import {
  createInMemoryTestDatabase,
  DEFAULT_USER_PREFERENCES,
  setTestDatabase,
} from '@/lib/db/database';
import { resetStoreForTests } from '@/lib/store/shared-store';
import { constantTimeEqual, generateMottoCode, hmacHash } from '@/lib/security/auth';
import { validateRaMediaPath } from '@/lib/security/safe-media';
import { APP_CONFIG } from '@/lib/config';

describe('database, auth crypto, opt-out blocklist, and media allowlist', () => {
  beforeEach(() => {
    resetStoreForTests();
    setTestDatabase(createInMemoryTestDatabase());
  });

  it('handles full account lifecycle, single-use challenges, sign-out-everywhere, and deletion', async () => {
    const db = (await import('@/lib/db/database')).getDatabase();
    const ulid = '01JTEST0000000000000000001';
    const now = new Date().toISOString();
    const later = new Date(Date.now() + 600_000).toISOString();

    await db.upsertAccount({
      ulid,
      pinnedHomeUlid: ulid,
      preferences: DEFAULT_USER_PREFERENCES,
      lastSeenAwardedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    const code = generateMottoCode(APP_CONFIG.mottoCodePrefix);
    expect(code.startsWith('retrocabi-')).toBe(true);
    expect(code.length).toBeLessThanOrEqual(24);

    await db.createChallenge({
      id: 'chal-1',
      ulid,
      username: 'TestUser',
      codeHash: hmacHash(code),
      browserNonceHash: hmacHash('nonce-1'),
      previousMotto: 'old motto',
      expiresAt: later,
      consumedAt: null,
      createdAt: now,
    });

    expect(constantTimeEqual(hmacHash(code), hmacHash(code))).toBe(true);
    expect(constantTimeEqual(hmacHash(code), hmacHash('wrong'))).toBe(false);

    // First consume succeeds, second fails (single-use)
    expect(await db.consumeChallenge('chal-1', now)).toBe(true);
    expect(await db.consumeChallenge('chal-1', now)).toBe(false);

    const tokHash = hmacHash('sess-1');
    await db.createSession({
      tokenHash: tokHash,
      ulid,
      csrfToken: 'csrf-1',
      lastActiveAt: now,
      expiresAt: later,
      absoluteExpiresAt: later,
      revokedAt: null,
      createdAt: now,
    });

    await db.revokeAllSessionsForUser(ulid, now);
    const afterRevoke = await db.getSession(tokHash);
    expect(afterRevoke?.revokedAt).not.toBeNull();

    // Opt-out removes account and blocks future lookups
    await db.addOptOut(ulid, 'gdpr');
    expect(await db.isOptedOut(ulid)).toBe(true);
    expect(await db.getAccount(ulid)).toBeNull();
  });

  it('strictly validates media paths and blocks SSRF/SVG', () => {
    expect(validateRaMediaPath('/Images/067057.png')).toBe('/Images/067057.png');
    expect(validateRaMediaPath('/UserPic/Bob.png')).toBe('/UserPic/Bob.png');
    expect(validateRaMediaPath('/Badge/12345.png')).toBe('/Badge/12345.png');
    expect(validateRaMediaPath('/Badge/12345.svg')).toBeNull();
    expect(validateRaMediaPath('/../../etc/passwd.png')).toBeNull();
    expect(validateRaMediaPath('http://127.0.0.1/Images/1.png')).toBeNull();
  });
});
