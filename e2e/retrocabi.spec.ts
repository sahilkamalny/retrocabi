import { expect, test } from '@playwright/test';

test.describe('retrocabi.net core flows', () => {
  test('landing page loads cleanly with no console errors and navigates to demo shelf', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /RetroAchievements, displayed\./i })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);

    await page.getByRole('link', { name: /Try demo/i }).click();
    await expect(page).toHaveURL(/\/u\/VaultKeeper/);
    await expect(page.getByRole('heading', { name: 'VaultKeeper' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('shelf supports grid/list toggle, search filter, and game page navigation', async ({ page, isMobile }) => {
    await page.goto('/u/VaultKeeper');
    await expect(page.getByText('Chrono Vault: Echoes of Time').first()).toBeVisible();

    // Search games (assert visible shelf button so mobile doesn't hit hidden sm:block cover label)
    await page.getByLabel('Search games on shelf').fill('Harbor');
    await expect(page.getByRole('region', { name: 'Trophies' }).getByRole('button', { name: /^Harbor Courier,/i })).toBeVisible();
    await page.getByLabel('Search games on shelf').fill('');

    // Toggle list view
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Grid view' }).click();

    if (isMobile) {
      await page.locator('button[aria-label*="item 1 of"]').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByRole('link', { name: /View game/i }).click();
    } else {
      await page.locator('button[aria-label*="item 1 of"]').first().click();
    }

    await expect(page).toHaveURL(/\/u\/VaultKeeper\/game\//);
    await expect(page.getByRole('button', { name: /Missable/i })).toBeVisible();
  });

  test('edge profiles render honestly: empty, one game, unranked, 1000+ games, and hostile input', async ({ page }) => {
    // Empty profile opens Progress tab
    await page.goto('/u/EmptyPlayer');
    await expect(page.getByRole('tab', { name: /Progress/i })).toHaveAttribute('aria-selected', 'true');

    // One game
    await page.goto('/u/OneGamePlayer');
    await expect(page.getByRole('heading', { name: 'OneGamePlayer' })).toBeVisible();

    // Unranked player
    await page.goto('/u/UnrankedPlayer');
    await expect(page.getByText('Unranked', { exact: true })).toBeVisible();

    // 1,050 game virtualized/paginated shelf
    await page.goto('/u/MegaLibrary1000');
    await expect(page.getByRole('tab', { name: /All \(1050\)/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Mastered \(/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Incomplete \(/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Chasing/i })).toHaveCount(0); // owner-only!

    // Hostile XSS attempt rejected cleanly
    const res = await page.goto('/u/%3Cscript%3Ealert(1)%3C%2Fscript%3E');
    expect(res?.status()).toBe(404);
  });

  test('security headers, robots.txt, health, legal pages, and OG PNG routes', async ({ request }) => {
    const home = await request.get('/');
    expect(home.headers()['x-content-type-options']).toBe('nosniff');
    expect(home.headers()['x-frame-options']).toBe('DENY');
    expect(home.headers()['content-security-policy']).toContain('media.retroachievements.org');

    const profile = await request.get('/u/VaultKeeper');
    expect(profile.headers()['x-robots-tag']).toContain('noindex');
    const html = await profile.text();
    expect(html).toContain('og:image');

    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).not.toMatch(/Disallow:\s*\/u\//i);

    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);
    const healthJson = await health.json();
    expect(healthJson.ok).toBe(true);

    const me = await request.get('/api/me');
    expect(me.status()).toBe(401);
    expect(me.headers()['cache-control']).toContain('private');
    expect(me.headers()['cache-control']).toContain('no-store');

    for (const ogPath of [
      '/api/og/shelf/VaultKeeper',
      '/api/og/trophy/VaultKeeper/1001',
      '/api/og/story/VaultKeeper',
      '/api/og/mosaic/VaultKeeper',
    ]) {
      const res = await request.get(ogPath);
      expect(res.status(), ogPath).toBe(200);
      expect(res.headers()['content-type'], ogPath).toContain('image/png');
    }

    expect((await request.get('/privacy')).status()).toBe(200);
    expect((await request.get('/terms')).status()).toBe(200);
    expect((await request.get('/sitemap.xml')).status()).toBe(200);
    expect((await request.get('/sw.js')).status()).toBe(200);

    // P2: embeddable SVG badge (full + compact) & box-art mosaic
    for (const badgePath of ['/api/badge/VaultKeeper', '/api/badge/VaultKeeper?style=compact']) {
      const bRes = await request.get(badgePath);
      expect(bRes.status(), badgePath).toBe(200);
      expect(bRes.headers()['content-type']).toContain('image/svg+xml');
      const svg = await bRes.text();
      expect(svg).toContain('<svg');
      expect(svg).toContain('VaultKeeper');
    }

    const boxMosaic = await request.get('/api/og/mosaic/VaultKeeper?mode=boxart');
    expect(boxMosaic.status()).toBe(200);
    expect(boxMosaic.headers()['content-type']).toContain('image/png');

    // New authenticated owner endpoints fail closed with private, no-store
    for (const authPath of ['/api/me/snapshots', '/api/me/watchlist']) {
      const aRes = await request.get(authPath);
      expect(aRes.status(), authPath).toBe(401);
      expect(aRes.headers()['cache-control']).toContain('private');
      expect(aRes.headers()['cache-control']).toContain('no-store');
    }
  });

  test('compare players, friends watchlist, easy-to-finish filter, and theme switching', async ({ page }) => {
    await page.goto('/compare?a=VaultKeeper&b=StarRunner');
    await expect(page.getByRole('heading', { name: /Compare players/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Shared games' })).toBeVisible();
    await expect(page.getByText(/both Sapphire/i)).toBeVisible();

    await page.goto('/friends');
    await expect(page.getByRole('heading', { name: /Friends & Rivals/i })).toBeVisible();

    await page.goto('/u/VaultKeeper');
    await page.getByRole('tab', { name: /Progress/i }).click();
    await page.getByRole('button', { name: /Easy to finish/i }).click();
    await expect(page.getByRole('button', { name: /Easy to finish/i })).toHaveAttribute('aria-pressed', 'true');

    // Dedicated Appearance visual preferences sheet
    await page.getByRole('button', { name: 'Appearance' }).first().click();
    await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible();
    await page.getByRole('button', { name: /Brass/i }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.locator('[data-shelf-theme="brass"]')).toBeVisible();
  });

  test('code-splitting: three.js is not loaded on initial shelf render', async ({ page }) => {
    const threeRequests: string[] = [];
    page.on('request', (req) => {
      if (/three/i.test(req.url())) threeRequests.push(req.url());
    });
    await page.goto('/u/VaultKeeper');
    await page.waitForTimeout(500);
    expect(threeRequests).toEqual([]);
  });

  test('no horizontal overflow on shelf at current viewport', async ({ page }) => {
    await page.goto('/u/VaultKeeper');
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('unearned share-link pin is ignored server-side', async ({ page }) => {
    await page.goto('/u/OneGamePlayer?pins=1001,1005,999999');
    await expect(page.getByText('Crimson Castle')).toHaveCount(0);
  });
});
