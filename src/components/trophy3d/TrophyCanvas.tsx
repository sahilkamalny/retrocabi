'use client';

import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { buildTrophyGroup, type TrophyVisualKind } from '@/lib/trophy3d/geometry';

const emptySubscribe = () => () => {};

function TrophyModel({
  kind,
  tiltRef,
  draggingRef,
  reducedMotion,
}: {
  kind: TrophyVisualKind;
  tiltRef: React.MutableRefObject<{ x: number; y: number }>;
  draggingRef: React.MutableRefObject<boolean>;
  reducedMotion: boolean;
}) {
  const { invalidate } = useThree();
  const modelRef = useRef<THREE.Group | null>(null);
  const { group, dispose } = useMemo(() => buildTrophyGroup(kind), [kind]);

  useEffect(() => {
    invalidate();
    return () => {
      dispose();
    };
  }, [dispose, invalidate]);

  // Ref-driven subtle hover tilt when NOT dragging OrbitControls (zero React re-renders)
  useFrame((_, delta) => {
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

  return <primitive ref={modelRef} object={group} position={[0, -1.08, 0]} />;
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

export function TrophyCanvas({ kind, label, className, onStatusChange }: TrophyCanvasProps) {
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
      <div className={`relative flex flex-col items-center justify-end ${className ?? ''}`}>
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
        <ambientLight intensity={kind === 'completed' ? 0.16 : 0.24} color="#D8DCE3" />
        <directionalLight position={[3, 5, 4]} intensity={2.0} color="#FAF7F2" />
        <directionalLight position={[-3.5, 2.4, 1.5]} intensity={0.9} color="#C8D4E8" />
        <directionalLight position={[-2.2, 3.2, -3.5]} intensity={1.1} color="#E8ECF2" />

        {/* Procedural studio environment — zero CDN fetches */}
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.2} position={[0, 4.5, 2.5]} rotation={[Math.PI / 2.2, 0, 0]} scale={[7, 2.5, 1]} color="#FAF8F4" />
          <Lightformer form="rect" intensity={1.1} position={[-4.5, 1.6, 2]} rotation={[0, Math.PI / 2, 0]} scale={[4, 4, 1]} color="#D2DCEB" />
          <Lightformer form="ring" intensity={0.9} position={[4.2, 1.2, -2]} rotation={[0, -Math.PI / 2.2, 0]} scale={[3, 3, 1]} color="#E6E9EE" />
          <Lightformer form="rect" intensity={0.35} position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color="#16181C" />
        </Environment>

        <TrophyModel
          kind={kind}
          tiltRef={tiltRef}
          draggingRef={draggingRef}
          reducedMotion={reducedMotion}
        />
        <OrbitControls
          ref={controlsRef}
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
