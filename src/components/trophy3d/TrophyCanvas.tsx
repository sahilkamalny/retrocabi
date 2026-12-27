'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { buildTrophyGroup, type TrophyVisualKind } from '@/lib/trophy3d/geometry';

const emptySubscribe = () => () => {};

/** Exact same RoomEnvironment PMREM setup used by scripts/render-trophies.ts for 1:1 visual parity. */
function MatchingStudioEnvironment() {
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.06);
    scene.environment = envTarget.texture;
    invalidate();

    return () => {
      if (scene.environment === envTarget.texture) scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [get, invalidate]);

  return null;
}

function TrophyModel({
  kind,
  tiltRef,
  draggingRef,
  reducedMotion,
  onFirstFrame,
}: {
  kind: TrophyVisualKind;
  tiltRef: React.MutableRefObject<{ x: number; y: number }>;
  draggingRef: React.MutableRefObject<boolean>;
  reducedMotion: boolean;
  onFirstFrame?: () => void;
}) {
  const { invalidate } = useThree();
  const modelRef = useRef<THREE.Group | null>(null);
  const firstFrameRef = useRef(false);
  const { group, dispose } = useMemo(() => buildTrophyGroup(kind), [kind]);

  useEffect(() => {
    firstFrameRef.current = false;
    invalidate();
    return () => {
      dispose();
    };
  }, [dispose, invalidate]);

  // Ref-driven subtle hover tilt when NOT dragging OrbitControls (zero React re-renders)
  useFrame((_, delta) => {
    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      onFirstFrame?.();
    }
    const obj = modelRef.current;
    if (!obj || reducedMotion) return;
    const step = Math.min(1, delta * 8);
    const targetX = draggingRef.current ? 0 : tiltRef.current.y * 0.08;
    const targetY = draggingRef.current ? 0 : tiltRef.current.x * 0.16;
    const dx = targetX - obj.rotation.x;
    const dy = targetY - obj.rotation.y;
    if (Math.abs(dx) > 0.0008 || Math.abs(dy) > 0.0008) {
      obj.rotation.x += dx * step;
      obj.rotation.y += dy * step;
      invalidate();
    }
  });

  // Outer group applies the camera-target offset (-1.08) so inner group.position.y
  // (e.g. +0.22 floatOffsetY for base-less stars) is NEVER overwritten!
  return (
    <group ref={modelRef} position={[0, -1.08, 0]}>
      <primitive object={group} />
    </group>
  );
}

function isSoftwareOrLowData(): boolean {
  if (typeof window === 'undefined') return true;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/swiftshader|llvmpipe|software/i.test(renderer)) return true;
    }
    return false;
  } catch {
    return true;
  }
}

export interface TrophyCanvasProps {
  kind: TrophyVisualKind;
  label: string;
  className?: string;
  onStatusChange?: (status: 'live' | 'fallback') => void;
  onFirstFrame?: () => void;
}

function InvalidateBridge({
  register,
}: {
  register: (fn: () => void) => void;
}) {
  const { invalidate } = useThree();
  useEffect(() => {
    register(invalidate);
  }, [invalidate, register]);
  return null;
}

export function TrophyCanvas({ kind, label, className, onStatusChange, onFirstFrame }: TrophyCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const tiltRef = useRef({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const invalidateRef = useRef<() => void>(() => {});
  const containerRef = useRef<HTMLDivElement>(null);

  const reducedMotion = useSyncExternalStore(
    emptySubscribe,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
  const webglReady = useSyncExternalStore(
    emptySubscribe,
    () => !isSoftwareOrLowData(),
    () => false,
  );

  useEffect(() => {
    onStatusChange?.(contextLost || !webglReady ? 'fallback' : 'live');
  }, [contextLost, webglReady, onStatusChange]);

  // Device orientation tilt updates ref directly (zero React re-renders!)
  useEffect(() => {
    if (reducedMotion || !webglReady) return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (draggingRef.current) return;
      const gamma = Math.max(-25, Math.min(25, e.gamma ?? 0)) / 25;
      const beta = Math.max(-25, Math.min(25, (e.beta ?? 45) - 45)) / 25;
      tiltRef.current.x = gamma;
      tiltRef.current.y = beta;
      invalidateRef.current();
    };
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [reducedMotion, webglReady]);

  if (contextLost || !webglReady) {
    return (
      <div className={`relative flex h-full w-full flex-col items-center justify-end ${className ?? ''}`}>
        <img
          src={`/trophies/${kind}.webp`}
          alt={label}
          className="h-full w-auto object-contain object-bottom"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full cursor-grab touch-none active:cursor-grabbing ${className ?? ''}`}
      onPointerMove={(e) => {
        if (reducedMotion || draggingRef.current || !containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        tiltRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        tiltRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        invalidateRef.current();
      }}
      onPointerLeave={() => {
        tiltRef.current.x = 0;
        tiltRef.current.y = 0;
        invalidateRef.current();
      }}
      onDoubleClick={() => {
        controlsRef.current?.reset();
        invalidateRef.current();
      }}
      aria-label={`Interactive 3D trophy: ${label}. Drag to orbit 360 degrees. Double-click to reset.`}
    >
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ position: [0, 0.4, 5.15], fov: 30 }}
        gl={{
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: false,
          powerPreference: 'default',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
              setContextLost(true);
            },
            false,
          );
        }}
      >
        <InvalidateBridge register={(fn) => { invalidateRef.current = fn; }} />
        <MatchingStudioEnvironment />

        {/* Exact same lights, colors, positions & intensities as scripts/render-trophies.ts */}
        <ambientLight intensity={0.2} color="#D6D9DF" />
        <directionalLight position={[3.0, 5.0, 4.0]} intensity={2.0} color="#FAF7F2" />
        <directionalLight position={[-3.5, 2.4, 1.5]} intensity={0.9} color="#C8D4E8" />
        <directionalLight position={[-2.2, 3.2, -3.5]} intensity={1.15} color="#E8ECF2" />

        <TrophyModel
          kind={kind}
          tiltRef={tiltRef}
          draggingRef={draggingRef}
          reducedMotion={reducedMotion}
          onFirstFrame={onFirstFrame}
        />
        <OrbitControls
          ref={controlsRef}
          target={[0, 0, 0]}
          enableDamping
          enableZoom={false}
          enablePan={false}
          dampingFactor={0.08}
          minPolarAngle={Math.PI * 0.14}
          maxPolarAngle={Math.PI * 0.62}
          onStart={() => {
            draggingRef.current = true;
            tiltRef.current.x = 0;
            tiltRef.current.y = 0;
            invalidateRef.current();
          }}
          onEnd={() => {
            draggingRef.current = false;
            invalidateRef.current();
          }}
        />
      </Canvas>
    </div>
  );
}
