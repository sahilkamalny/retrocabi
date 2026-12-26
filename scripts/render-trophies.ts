import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { chromium } from '@playwright/test';

const TROPHY_OUT = join(process.cwd(), 'public/trophies');
const ICON_OUT = join(process.cwd(), 'public/icons');
mkdirSync(TROPHY_OUT, { recursive: true });
mkdirSync(ICON_OUT, { recursive: true });

async function generateAppIcons(): Promise<void> {
  const iconSvg = (maskable: boolean) => {
    const pad = maskable ? 92 : 42;
    const size = 512;
    const inner = size - pad * 2;
    const rx = maskable ? 0 : 112;
    return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#132040"/>
          <stop offset="100%" stop-color="#070B18"/>
        </linearGradient>
        <radialGradient id="spot" cx="50%" cy="22%" r="60%">
          <stop offset="0%" stop-color="#4C8DFF" stop-opacity="0.38"/>
          <stop offset="100%" stop-color="#4C8DFF" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="plat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="45%" stop-color="#DDE7F3"/>
          <stop offset="100%" stop-color="#8CA4C8"/>
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" rx="${rx}" fill="url(#bg)"/>
      <rect width="${size}" height="${size}" rx="${rx}" fill="url(#spot)"/>
      <!-- Glass cabinet frame -->
      <rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="34" fill="none" stroke="rgba(221,231,243,0.28)" stroke-width="6"/>
      <!-- Soft overhead bar -->
      <rect x="${size * 0.3}" y="${pad + 18}" width="${size * 0.4}" height="6" rx="3" fill="#DDE7F3" opacity="0.85"/>
      <!-- Original chalice trophy silhouette -->
      <ellipse cx="256" cy="196" rx="74" ry="18" fill="none" stroke="#85B4FF" stroke-width="9" transform="rotate(-14 256 196)"/>
      <path d="M214 148 L298 148 L286 244 C282 272 268 286 266 306 L266 336 L296 352 L296 368 L216 368 L216 352 L246 336 L246 306 C244 286 230 272 226 244 Z" fill="url(#plat)"/>
      <polygon points="256,120 272,150 256,178 240,150" fill="#B8D4FF"/>
      <!-- Glass shelf ledge -->
      <rect x="${pad + 26}" y="370" width="${inner - 52}" height="14" rx="7" fill="url(#plat)" opacity="0.34"/>
    </svg>`;
  };

  await sharp(Buffer.from(iconSvg(false))).resize(192, 192).png().toFile(join(ICON_OUT, 'icon-192.png'));
  await sharp(Buffer.from(iconSvg(false))).resize(512, 512).png().toFile(join(ICON_OUT, 'icon-512.png'));
  await sharp(Buffer.from(iconSvg(true))).resize(512, 512).png().toFile(join(ICON_OUT, 'icon-maskable-512.png'));
  await sharp(Buffer.from(iconSvg(false))).resize(180, 180).png().toFile(join(ICON_OUT, 'apple-touch-icon.png'));
  console.log('Generated app icons in public/icons/');
}

async function render3DTrophies(): Promise<void> {
  // Build a self-contained HTML page bundling Three.js geometry module via esbuild
  const esbuild = await import('esbuild').catch(() => null);
  let bundleCode = '';
  if (esbuild) {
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
            renderer.toneMappingExposure = 1.18;
            renderer.outputColorSpace = THREE.SRGBColorSpace;

            const scene = new THREE.Scene();
            const pmrem = new THREE.PMREMGenerator(renderer);
            scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

            const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
            camera.position.set(0.32, 0.42, 4.95);
            camera.lookAt(0, 0.0, 0);

            const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
            key.position.set(2.8, 4.6, 3.8);
            scene.add(key);

            const rimColor = kind === 'platinum' ? '#6EA8FF' : kind === 'completed' ? '#6E8BB5' : kind === 'gold' ? '#FFE2A0' : kind === 'bronze' ? '#E8AE82' : '#B9CBE6';
            const rim = new THREE.DirectionalLight(rimColor, 1.5);
            rim.position.set(-3.4, 2.0, -2.5);
            scene.add(rim);

            const amb = new THREE.AmbientLight('#8AA0C4', kind === 'completed' ? 0.18 : 0.25);
            scene.add(amb);

            const { group, dispose } = buildTrophyGroup(kind);
            group.rotation.y = 0.2;
            scene.add(group);
            renderer.render(scene, camera);
            const dataUrl = canvas.toDataURL('image/png');
            dispose();
            pmrem.dispose();
            renderer.dispose();
            return dataUrl;
          };
        `,
        resolveDir: process.cwd(),
        loader: 'ts',
      },
      bundle: true,
      write: false,
      format: 'iife',
    });
    bundleCode = res.outputFiles[0]?.text ?? '';
  }

  if (!bundleCode) {
    throw new Error('esbuild unavailable for rendering 3D trophy models');
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
    await page.setContent('<html><body style="margin:0;background:transparent"></body></html>');
    await page.addScriptTag({ content: bundleCode });

    for (const kind of ['platinum', 'completed', 'gold', 'silver', 'bronze'] as const) {
      const dataUrl: string = await page.evaluate((k) => {
        return (window as unknown as { renderTrophy: (x: string) => string }).renderTrophy(k);
      }, kind);
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      const pngBuf = Buffer.from(base64, 'base64');
      await sharp(pngBuf).png().toFile(join(TROPHY_OUT, `${kind}.png`));
      await sharp(pngBuf).webp({ quality: 92, alphaQuality: 95 }).toFile(join(TROPHY_OUT, `${kind}.webp`));
      console.log(`Rendered public/trophies/${kind}.{png,webp}`);
    }
  } finally {
    await browser.close();
  }
}

await generateAppIcons();
await render3DTrophies();
