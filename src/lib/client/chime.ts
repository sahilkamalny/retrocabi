'use client';

let sharedCtx: AudioContext | null = null;

/**
 * Original synthesized vault glass chime — warm pentatonic chord, zero external audio assets.
 * Only plays when explicitly enabled by the visitor and after a user gesture.
 */
export function playTrophyChime(kind: 'sapphire' | 'platinum' | 'beaten-hardcore' | 'beaten-casual' = 'sapphire'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }

    const now = sharedCtx.currentTime;
    const notes =
      kind === 'sapphire'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'platinum'
          ? [440, 554.37, 659.25, 880]
          : [392, 493.88, 587.33];

    notes.forEach((freq, idx) => {
      if (!sharedCtx) return;
      const osc = sharedCtx.createOscillator();
      const gain = sharedCtx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.06 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.65);

      osc.connect(gain);
      gain.connect(sharedCtx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.7);
    });
  } catch {
    // Silent fallback when audio is blocked
  }
}
