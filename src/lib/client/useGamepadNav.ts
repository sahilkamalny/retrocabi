'use client';

import { useEffect, useRef } from 'react';

export type GamepadDirection = 'left' | 'right' | 'up' | 'down' | 'confirm' | 'back' | 'prevTab' | 'nextTab';

interface UseGamepadOptions {
  enabled: boolean;
  onAction: (action: GamepadDirection) => void;
  onConnectedChange?: (connected: boolean) => void;
}

const DEADZONE = 0.4;
const REPEAT_DELAY_MS = 220;

/**
 * Gamepad API navigation hook:
 * - Requires HTTPS or localhost
 * - Checks document.hasFocus()
 * - Ignores input while typing in form fields
 * - Deadzone + repeat throttling prevents stick drift flooding
 */
export function useGamepadNav({ enabled, onAction, onConnectedChange }: UseGamepadOptions): void {
  const onActionRef = useRef(onAction);
  const lastFiredRef = useRef<number>(0);
  const prevButtonsRef = useRef<boolean[]>([]);

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !('getGamepads' in navigator)) return;

    const onConnect = () => onConnectedChange?.(true);
    const onDisconnect = () => {
      const pads = navigator.getGamepads?.() ?? [];
      onConnectedChange?.(pads.some(Boolean));
    };
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);

    let rafId = 0;
    const poll = (now: number) => {
      rafId = requestAnimationFrame(poll);
      if (!document.hasFocus()) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

      const pads = navigator.getGamepads?.() ?? [];
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;

      const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx: number) => pressed(idx) && !prevButtonsRef.current[idx];

      // One-shot button actions (standard mapping; fallback gracefully if unmapped)
      if (justPressed(0)) onActionRef.current('confirm');
      else if (justPressed(1)) onActionRef.current('back');
      else if (justPressed(4)) onActionRef.current('prevTab');
      else if (justPressed(5)) onActionRef.current('nextTab');

      prevButtonsRef.current = pad.buttons.map((b) => b.pressed);

      // Throttled D-pad / left stick movement
      if (now - lastFiredRef.current < REPEAT_DELAY_MS) return;

      const axisX = pad.axes[0] ?? 0;
      const axisY = pad.axes[1] ?? 0;

      if (pressed(14) || axisX < -DEADZONE) {
        onActionRef.current('left');
        lastFiredRef.current = now;
      } else if (pressed(15) || axisX > DEADZONE) {
        onActionRef.current('right');
        lastFiredRef.current = now;
      } else if (pressed(12) || axisY < -DEADZONE) {
        onActionRef.current('up');
        lastFiredRef.current = now;
      } else if (pressed(13) || axisY > DEADZONE) {
        onActionRef.current('down');
        lastFiredRef.current = now;
      }
    };

    rafId = requestAnimationFrame(poll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, [enabled, onConnectedChange]);
}
