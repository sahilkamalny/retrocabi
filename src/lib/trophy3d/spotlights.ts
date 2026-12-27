import type { TrophyVisualKind } from './geometry';

export interface TrophySpotlightToken {
  /** Exact primary/accent metal color matching src/lib/trophy3d/geometry.ts */
  hex: string;
  /** RGB triplet for smooth feathered CSS volumetric spotlight cones & deck pools */
  rgb: string;
}

export const TROPHY_SPOTLIGHT: Record<TrophyVisualKind, TrophySpotlightToken> = {
  bronze: { hex: '#BE8357', rgb: '190, 131, 87' },
  silver: { hex: '#C8CFD9', rgb: '200, 207, 217' },
  gold: { hex: '#DCB65D', rgb: '220, 182, 93' },
  'beaten-casual': { hex: '#C7D2E0', rgb: '199, 210, 224' },
  'beaten-hardcore': { hex: '#DEB85F', rgb: '222, 184, 95' },
  platinum: { hex: '#DCE8F7', rgb: '220, 232, 247' },
  sapphire: { hex: '#2B7AE2', rgb: '43, 122, 226' },
};

let cachedHardwareWebGL: boolean | null = null;

/**
 * Probes WebGL hardware availability ONCE per page session and immediately releases the
 * temporary probe context so re-renders / hover state changes NEVER exhaust browser
 * WebGL context limits (~8-16 contexts) and cause webglcontextlost.
 */
export function isWebGLHardwareAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedHardwareWebGL !== null) return cachedHardwareWebGL;

  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) {
    cachedHardwareWebGL = false;
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedHardwareWebGL = false;
      return false;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    let ok = true;
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/swiftshader|llvmpipe|software/i.test(renderer)) {
        ok = false;
      }
    }
    // Immediately release the probe context so it never counts against the browser's cap
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedHardwareWebGL = ok;
    return ok;
  } catch {
    cachedHardwareWebGL = false;
    return false;
  }
}
