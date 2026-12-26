import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.SHOT_BASE_URL ?? 'http://127.0.0.1:3100';
const OUT = process.env.SHOT_OUT_DIR ?? join(process.cwd(), 'playwright-shots');
mkdirSync(OUT, { recursive: true });

async function collectVitals(page) {
  return page.evaluate(async () => {
    let lcp = null;
    let cls = 0;
    let longTasks = 0;
    let longTaskMs = 0;

    try {
      const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
      if (lcpEntries.length > 0) lcp = Math.round(lcpEntries[lcpEntries.length - 1].startTime);
    } catch {
      // ignore
    }

    await new Promise((resolve) => {
      try {
        const obs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === 'layout-shift' && !entry.hadRecentInput) cls += entry.value;
            if (entry.entryType === 'longtask') {
              longTasks += 1;
              longTaskMs += entry.duration;
            }
          }
        });
        obs.observe({ type: 'layout-shift', buffered: true });
        obs.observe({ type: 'longtask', buffered: true });
        setTimeout(() => {
          obs.disconnect();
          resolve();
        }, 250);
      } catch {
        setTimeout(resolve, 100);
      }
    });

    const resources = performance.getEntriesByType('resource');
    const jsBytes = resources
      .filter((r) => r.name.includes('/_next/static/') && r.name.endsWith('.js'))
      .reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0);
    const cssBytes = resources
      .filter((r) => r.name.includes('/_next/static/') && r.name.endsWith('.css'))
      .reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0);
    const loadedThree = resources.some((r) => /three/i.test(r.name));
    const domNodes = document.querySelectorAll('*').length;
    const overflowX = document.documentElement.scrollWidth - window.innerWidth;

    return {
      lcpMs: lcp,
      cls: Number(cls.toFixed(4)),
      longTasks,
      longTaskMs: Math.round(longTaskMs),
      jsTransferKB: Math.round(jsBytes / 1024),
      cssTransferKB: Math.round(cssBytes / 1024),
      loadedThree,
      domNodes,
      overflowX,
    };
  });
}

const browser = await chromium.launch({ headless: true });

try {
  const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const dp = await desk.newPage();
  const deskErrors = [];
  dp.on('console', (m) => { if (m.type() === 'error') deskErrors.push(m.text()); });
  dp.on('pageerror', (e) => deskErrors.push(e.message));

  await dp.goto(BASE, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(700);
  const landingVitals = await collectVitals(dp);
  await dp.screenshot({ path: join(OUT, 'landing-1280.png'), fullPage: false });

  await dp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(800);
  const shelfVitals = await collectVitals(dp);
  await dp.screenshot({ path: join(OUT, 'shelf-1280.png'), fullPage: false });

  await dp.setViewportSize({ width: 1280, height: 720 });
  await dp.waitForTimeout(250);
  await dp.screenshot({ path: join(OUT, 'shelf-1280x720.png'), fullPage: false });

  await dp.setViewportSize({ width: 1920, height: 1080 });
  await dp.waitForTimeout(250);
  await dp.screenshot({ path: join(OUT, 'shelf-1920.png'), fullPage: false });

  await dp.setViewportSize({ width: 1280, height: 800 });
  await dp.getByRole('button', { name: 'List view' }).click();
  await dp.waitForTimeout(300);
  await dp.screenshot({ path: join(OUT, 'shelf-list-1280.png'), fullPage: false });

  await dp.goto(`${BASE}/u/MegaLibrary1000`, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(700);
  const megaVitals = await collectVitals(dp);

  await dp.goto(`${BASE}/u/VaultKeeper/game/1003`, { waitUntil: 'domcontentloaded' });
  await dp.waitForTimeout(650);
  const gameVitals = await collectVitals(dp);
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
  await mp.waitForTimeout(650);
  await mp.screenshot({ path: join(OUT, 'landing-390.png'), fullPage: false });

  await mp.goto(`${BASE}/u/VaultKeeper`, { waitUntil: 'domcontentloaded' });
  await mp.waitForTimeout(800);
  const mobileShelfVitals = await collectVitals(mp);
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
  const shelf360Overflow = await sp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await sp.screenshot({ path: join(OUT, 'shelf-360.png'), fullPage: false });

  // Save all OG PNGs including ascending 0/1/3 shelf states for visual inspection
  for (const [name, path] of [
    ['shelf.png', '/api/og/shelf/VaultKeeper'],
    ['shelf-one.png', '/api/og/shelf/OneGamePlayer'],
    ['shelf-empty.png', '/api/og/shelf/EmptyPlayer'],
    ['trophy.png', '/api/og/trophy/VaultKeeper/1001'],
    ['story.png', '/api/og/story/VaultKeeper'],
    ['mosaic.png', '/api/og/mosaic/VaultKeeper'],
  ]) {
    const res = await fetch(`${BASE}${path}`);
    if (res.ok) writeFileSync(join(OUT, name), Buffer.from(await res.arrayBuffer()));
  }

  console.log(
    JSON.stringify(
      {
        deskErrors,
        mobErrors,
        vitals: {
          landing1280: landingVitals,
          shelf1280: shelfVitals,
          megaLibrary1050: megaVitals,
          game1280: gameVitals,
          shelf390: mobileShelfVitals,
          shelf360Overflow,
        },
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
