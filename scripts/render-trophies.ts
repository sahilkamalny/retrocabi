import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { chromium } from '@playwright/test';

const TROPHY_OUT = join(process.cwd(), 'public/trophies');
const TROPHY_ICON_OUT = join(process.cwd(), 'public/trophies/icons');
const TROPHY_SPOTLIGHT_OUT = join(process.cwd(), 'public/trophies/spotlights');
const ICON_OUT = join(process.cwd(), 'public/icons');
mkdirSync(TROPHY_OUT, { recursive: true });
mkdirSync(TROPHY_ICON_OUT, { recursive: true });
mkdirSync(TROPHY_SPOTLIGHT_OUT, { recursive: true });
mkdirSync(ICON_OUT, { recursive: true });

async function generateAppIcons(): Promise<void> {
  const iconSvg = (maskable: boolean) => {
    const pad = maskable ? 96 : 48;
    const size = 512;
    const inner = size - pad * 2;
    const rx = maskable ? 0 : 112;
    return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#191B20"/>
          <stop offset="100%" stop-color="#0E0F12"/>
        </linearGradient>
        <linearGradient id="plat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="50%" stop-color="#DCE3ED"/>
          <stop offset="100%" stop-color="#96A1B2"/>
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" rx="${rx}" fill="url(#bg)"/>
      <rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="30" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="5"/>
      <ellipse cx="256" cy="200" rx="72" ry="16" fill="none" stroke="#CBD7E8" stroke-width="8" transform="rotate(-14 256 200)"/>
      <path d="M214 152 L298 152 L286 244 C282 272 268 286 266 306 L266 336 L296 352 L296 368 L216 368 L216 352 L246 336 L246 306 C244 286 230 272 226 244 Z" fill="url(#plat)"/>
      <polygon points="256,120 271,150 256,176 241,150" fill="#E3E9F2"/>
      <rect x="${pad + 34}" y="370" width="${inner - 68}" height="8" rx="4" fill="rgba(255,255,255,0.28)"/>
    </svg>`;
  };

  await sharp(Buffer.from(iconSvg(false))).resize(192, 192).png().toFile(join(ICON_OUT, 'icon-192.png'));
  await sharp(Buffer.from(iconSvg(false))).resize(512, 512).png().toFile(join(ICON_OUT, 'icon-512.png'));
  await sharp(Buffer.from(iconSvg(true))).resize(512, 512).png().toFile(join(ICON_OUT, 'icon-maskable-512.png'));
  await sharp(Buffer.from(iconSvg(false))).resize(180, 180).png().toFile(join(ICON_OUT, 'apple-touch-icon.png'));
  console.log('Generated minimal gallery app icons in public/icons/');
}

async function render3DTrophies(): Promise<void> {
  const esbuild = await import('esbuild');
  const res = await esbuild.build({
    stdin: {
      contents: `
        import * as THREE from 'three';
        import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
        import { buildTrophyGroup } from './src/lib/trophy3d/geometry.ts';

        window.renderTrophy = (kind) => {
          const size = 512;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
          renderer.setSize(size, size, false);
          renderer.setPixelRatio(1);
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.08;
          renderer.outputColorSpace = THREE.SRGBColorSpace;

          const scene = new THREE.Scene();
          const pmrem = new THREE.PMREMGenerator(renderer);
          scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;

          // SINGLE SHARED FIXED CAMERA for all 5 trophies so floor y = 0 aligns to the
          // exact same pixel baseline and real size ratios (B=S=G < C=P) render honestly.
          const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
          camera.position.set(0, 1.48, 5.15);
          camera.lookAt(0, 1.08, 0);

          // Restrained architectural gallery softbox lighting
          const key = new THREE.DirectionalLight('#FAF7F2', 2.0);
          key.position.set(3.0, 5.0, 4.0);
          scene.add(key);

          const fill = new THREE.DirectionalLight('#C8D4E8', 0.9);
          fill.position.set(-3.5, 2.4, 1.5);
          scene.add(fill);

          const rim = new THREE.DirectionalLight('#E8ECF2', 1.15);
          rim.position.set(-2.2, 3.2, -3.5);
          scene.add(rim);

          const amb = new THREE.AmbientLight('#D6D9DF', 0.2);
          scene.add(amb);

          const { group, dispose } = buildTrophyGroup(kind);
          scene.add(group);

          const box = new THREE.Box3().setFromObject(group);
          const dims = {
            minY: Number(box.min.y.toFixed(4)),
            maxY: Number(box.max.y.toFixed(4)),
            height: Number((box.max.y - box.min.y).toFixed(4)),
            widthX: Number((box.max.x - box.min.x).toFixed(4)),
          };

          renderer.render(scene, camera);
          const dataUrl = canvas.toDataURL('image/png');
          dispose();
          pmrem.dispose();
          renderer.dispose();
          return { dataUrl, dims };
        };
      `,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'iife',
  });

  const bundleCode = res.outputFiles[0]?.text ?? '';
  if (!bundleCode) throw new Error('esbuild unavailable for rendering 3D trophy models');

  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
    await page.setContent('<html><body style="margin:0;background:transparent"></body></html>');
    await page.addScriptTag({ content: bundleCode });

    const allDims: Record<string, { minY: number; maxY: number; height: number; widthX: number }> = {};
    for (const kind of ['bronze', 'silver', 'gold', 'beaten-casual', 'beaten-hardcore', 'platinum', 'sapphire'] as const) {
      const result = await page.evaluate((k) => {
        return (
          window as unknown as {
            renderTrophy: (x: string) => { dataUrl: string; dims: { minY: number; maxY: number; height: number; widthX: number } };
          }
        ).renderTrophy(k);
      }, kind);
      allDims[kind] = result.dims;
      const base64 = result.dataUrl.replace(/^data:image\/png;base64,/, '');
      const pngBuf = Buffer.from(base64, 'base64');
      await sharp(pngBuf).png().toFile(join(TROPHY_OUT, `${kind}.png`));
      await sharp(pngBuf).webp({ quality: 92, alphaQuality: 96 }).toFile(join(TROPHY_OUT, `${kind}.webp`));

      // Optically centered, tightly-trimmed 128x128 icon for inline placement next to text.
      // A 5-point star has ~2x the visual ink density of a narrow chalice, so scale stars to
      // 86x86 inside 128x128 (vs 112x112 for chalices) for cohesive designer-grade balance.
      // Also shift up 4px so the star's true 10-facet apex hub sits dead-on the 50% midline!
      const isStar = kind === 'beaten-casual' || kind === 'beaten-hardcore';
      const trimmed = await sharp(pngBuf).trim().toBuffer();
      const iconBuf = await sharp(trimmed)
        .resize(isStar ? 86 : 112, isStar ? 86 : 112, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .extend({
          top: isStar ? 17 : 8,
          bottom: isStar ? 25 : 8,
          left: isStar ? 21 : 8,
          right: isStar ? 21 : 8,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();
      await sharp(iconBuf).png().toFile(join(TROPHY_ICON_OUT, `${kind}.png`));
      await sharp(iconBuf).webp({ quality: 92, alphaQuality: 96 }).toFile(join(TROPHY_ICON_OUT, `${kind}.webp`));
      console.log(`Rendered ${kind}: height=${result.dims.height}, minY=${result.dims.minY}, width=${result.dims.widthX}`);
    }

    // Strict dimensional invariant check: B=S=G < Plat=Saph, and floating stars match each other
    if (
      allDims.bronze!.height !== allDims.silver!.height ||
      allDims.silver!.height !== allDims.gold!.height
    ) {
      throw new Error(`Standard trophy height mismatch: ${JSON.stringify(allDims)}`);
    }
    if (allDims['beaten-casual']!.height !== allDims['beaten-hardcore']!.height) {
      throw new Error(`Floating star height mismatch: ${JSON.stringify(allDims)}`);
    }
    if (allDims.platinum!.height !== allDims.sapphire!.height) {
      throw new Error(`Grand trophy height mismatch: ${JSON.stringify(allDims)}`);
    }
    if (allDims.sapphire!.height <= allDims.gold!.height) {
      throw new Error(`Hierarchy invariant failed: ${JSON.stringify(allDims)}`);
    }
  } finally {
    await browser.close();
  }
}

async function renderSpotlightTextures(): Promise<void> {
  const { TROPHY_SPOTLIGHT } = await import('../src/lib/trophy3d/spotlights');
  const browser = await chromium.launch({ headless: true });
  try {
    const beamPage = await browser.newPage({ viewport: { width: 440, height: 340 }, deviceScaleFactor: 1 });
    const poolPage = await browser.newPage({ viewport: { width: 280, height: 48 }, deviceScaleFactor: 1 });

    for (const [kind, token] of Object.entries(TROPHY_SPOTLIGHT)) {
      const rgb = token.rgb;
      // Pixel-for-pixel pre-baked volumetric spotlight cone (replaces 3 live CSS blur/mask passes!)
      await beamPage.setContent(`
        <html><body style="margin:0;background:transparent;width:440px;height:340px;position:relative;overflow:hidden;">
          <div style="position:absolute;left:22px;right:22px;top:16px;bottom:0;filter:blur(22px);
            background:radial-gradient(ellipse 46% 68% at 50% 42%, rgba(${rgb}, 0.28) 0%, rgba(${rgb}, 0.14) 42%, rgba(${rgb}, 0.04) 72%, transparent 100%);
            mask-image:linear-gradient(180deg, transparent 0%, black 26%, black 82%, transparent 100%);
            -webkit-mask-image:linear-gradient(180deg, transparent 0%, black 26%, black 82%, transparent 100%);"></div>
          <div style="position:absolute;left:48px;right:48px;top:24px;bottom:8px;filter:blur(16px);">
            <div style="width:100%;height:100%;clip-path:polygon(36% 0%, 64% 0%, 94% 100%, 6% 100%);
              background:linear-gradient(180deg, transparent 0%, rgba(${rgb}, 0.36) 20%, rgba(${rgb}, 0.2) 56%, rgba(${rgb}, 0.06) 88%, transparent 100%);"></div>
          </div>
          <div style="position:absolute;left:96px;right:96px;top:124px;bottom:16px;filter:blur(10px);
            background:radial-gradient(ellipse 48% 46% at 50% 58%, rgba(${rgb}, 0.32) 0%, rgba(${rgb}, 0.08) 58%, transparent 82%);"></div>
        </body></html>
      `);
      const beamBuf = await beamPage.screenshot({ omitBackground: true });
      await sharp(beamBuf)
        .resize(260, 200)
        .webp({ quality: 88, alphaQuality: 92 })
        .toFile(join(TROPHY_SPOTLIGHT_OUT, `${kind}.webp`));

      // Pre-baked glowing shelf deck pool
      await poolPage.setContent(`
        <html><body style="margin:0;background:transparent;width:280px;height:48px;position:relative;overflow:hidden;">
          <div style="position:absolute;left:24px;right:24px;top:14px;bottom:14px;border-radius:9999px;filter:blur(4px);
            background:radial-gradient(ellipse at center, rgba(${rgb}, 0.72) 0%, rgba(${rgb}, 0.24) 50%, transparent 78%);"></div>
        </body></html>
      `);
      const poolBuf = await poolPage.screenshot({ omitBackground: true });
      await sharp(poolBuf)
        .resize(200, 34)
        .webp({ quality: 88, alphaQuality: 92 })
        .toFile(join(TROPHY_SPOTLIGHT_OUT, `pool-${kind}.webp`));
    }
    console.log('Generated pre-baked volumetric spotlight WebPs in public/trophies/spotlights/');
  } finally {
    await browser.close();
  }
}

await generateAppIcons();
await render3DTrophies();
await renderSpotlightTextures();
