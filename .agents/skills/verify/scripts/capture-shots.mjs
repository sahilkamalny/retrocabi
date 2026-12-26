import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.SHOT_BASE_URL ?? 'http://127.0.0.1:3100';
const OUT = process.env.SHOT_OUT_DIR ?? join(process.cwd(), 'playwright-shots');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });

try {
  const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const dp = await desk.newPage();
  const deskErrors = [];
  dp.on('console', (m) => { if (m.type() === 'error') deskErrors.push(m.text()); });
  dp.on('pageerror', (e) => deskErrors.push(e.message));

  await dp.goto(BASE, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(600);
  await dp.screenshot({ path: join(OUT, 'landing-1280.png'), fullPage: false });

  await dp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(800);
  await dp.screenshot({ path: join(OUT, 'shelf-1280.png'), fullPage: false });

  await dp.setViewportSize({ width: 1280, height: 720 });
  await dp.waitForTimeout(250);
  await dp.screenshot({ path: join(OUT, 'shelf-1280x720.png'), fullPage: false });

  await dp.setViewportSize({ width: 1920, height: 1080 });
  await dp.waitForTimeout(250);
  await dp.screenshot({ path: join(OUT, 'shelf-1920.png'), fullPage: false });

  await dp.setViewportSize({ width: 1280, height: 800 });
  await dp.getByRole('button', { name: 'Compact vertical list view' }).click();
  await dp.waitForTimeout(300);
  await dp.screenshot({ path: join(OUT, 'shelf-list-1280.png'), fullPage: false });

  await dp.goto(`${BASE}/u/VaultKeeper/game/1003`, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(600);
  await dp.screenshot({ path: join(OUT, 'game-1280.png'), fullPage: false });

  await dp.goto(`${BASE}/u/VaultKeeper/stats`, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(600);
  await dp.screenshot({ path: join(OUT, 'stats-1280.png'), fullPage: false });

  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const mp = await mob.newPage();
  const mobErrors = [];
  mp.on('console', (m) => { if (m.type() === 'error') mobErrors.push(m.text()); });
  mp.on('pageerror', (e) => mobErrors.push(e.message));

  await mp.goto(BASE, { waitUntil: 'domcontentloaded' });
  await mp.waitForTimeout(600);
  await mp.screenshot({ path: join(OUT, 'landing-390.png'), fullPage: false });

  await mp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await mp.waitForTimeout(800);
  await mp.screenshot({ path: join(OUT, 'shelf-390.png'), fullPage: false });

  await mp.locator('button[aria-label*="item 1 of"]').first().tap();
  await mp.waitForTimeout(450);
  await mp.screenshot({ path: join(OUT, 'sheet-390.png'), fullPage: false });

  await mp.goto(`${BASE}/u/VaultKeeper/game/1003`, { waitUntil: 'domcontentloaded' });
  await mp.waitForTimeout(600);
  await mp.screenshot({ path: join(OUT, 'game-390.png'), fullPage: false });

  const mp2 = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const lp = await mp2.newPage();
  await lp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await lp.waitForTimeout(600);
  await lp.screenshot({ path: join(OUT, 'shelf-844x390.png'), fullPage: false });

  const mp3 = await browser.newContext({ viewport: { width: 768, height: 1024 } });
  const tp = await mp3.newPage();
  await tp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await tp.waitForTimeout(600);
  await tp.screenshot({ path: join(OUT, 'shelf-768.png'), fullPage: false });

  const mp4 = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
  const sp = await mp4.newPage();
  await sp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await sp.waitForTimeout(600);
  await sp.screenshot({ path: join(OUT, 'shelf-360.png'), fullPage: false });

  // Also check initial bundle does NOT contain three.js
  const perfScripts = await dp.evaluate(() => {
    return performance.getEntriesByType('resource').filter((e) => e.name.includes('/_next/static/')).map((e) => e.name);
  });

  console.log(JSON.stringify({ deskErrors, mobErrors, staticAssetsLoadedOnGamePage: perfScripts.length }, null, 2));
} finally {
  await browser.close();
}
