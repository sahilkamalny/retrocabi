'use client';

import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { buildTrophyGroup, type TrophyVisualKind } from '@/lib/trophy3d/geometry';

function TrophyModel({
  kind,
  tiltX,
  tiltY,
  reducedMotion,
}: {
  kind: TrophyVisualKind;
  tiltX: number;
  tiltY: number;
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

  useFrame(() => {
    if (!modelRef.current) return;
    if (reducedMotion) return;
    const targetRotX = tiltY * 0.16;
    const targetRotY = tiltX * 0.35;
    modelRef.current.rotation.x += (targetRotX - modelRef.current.rotation.x) * 0.12;
    modelRef.current.rotation.y += (targetRotY - modelRef.current.rotation.y) * 0.12;
  });

  return <primitive ref={modelRef} object={group} position={[0, -0.04, 0]} />;
}

// Type-only reference for ref typing without importing full three runtime eagerly
import type * as THREE from 'three';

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
  accentColor?: string | null;
  label: string;
  className?: string;
}

const emptySubscribe = () => () => {};

export function TrophyCanvas({ kind, accentColor, label, className }: TrophyCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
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

  // Optional device orientation reflection tilt (non-blocking)
  useEffect(() => {
    if (reducedMotion || !webglReady) return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const gamma = Math.max(-25, Math.min(25, e.gamma ?? 0)) / 25;
      const beta = Math.max(-25, Math.min(25, (e.beta ?? 45) - 45)) / 25;
      setTilt({ x: gamma, y: beta });
    };
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [reducedMotion, webglReady]);

  if (contextLost || !webglReady) {
    return (
      <div className={`relative flex items-center justify-center ${className ?? ''}`}>
        <img
          src={`/trophies/${kind}.webp`}
          alt={label}
          className="h-full w-full object-contain drop-shadow-[0_24px_36px_rgba(0,0,0,0.65)]"
        />
      </div>
    );
  }

  const keyLightColor = accentColor && /^#[0-9a-f]{6}$/i.test(accentColor) ? accentColor : '#4C8DFF';

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full touch-pan-y ${className ?? ''}`}
      onPointerMove={(e) => {
        if (reducedMotion || !containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        setTilt({ x: nx, y: ny });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      aria-label={`Interactive 3D trophy: ${label}. Drag to rotate.`}
    >
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ position: [0, 0.32, 4.1], fov: 36 }}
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
        <ambientLight intensity={0.4} />
        <directionalLight position={[2.8, 4.2, 3.6]} intensity={2.1} color="#F5F8FF" />
        <directionalLight position={[-3.2, 1.8, -2.5]} intensity={1.1} color={keyLightColor} />
        <spotLight position={[0, 4.8, 1.2]} angle={0.42} penumbra={0.9} intensity={2.4} color="#FFFFFF" />

        {/* Procedural environment map in code — zero CDN fetches */}
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.8} position={[0, 4.5, 2]} rotation={[Math.PI / 2.2, 0, 0]} scale={[7, 2.5, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.6} position={[-4.5, 1.5, 2]} rotation={[0, Math.PI / 2, 0]} scale={[4, 4, 1]} color={keyLightColor} />
          <Lightformer form="ring" intensity={1.2} position={[4.2, 1.0, -2]} rotation={[0, -Math.PI / 2.3, 0]} scale={[3, 3, 1]} color="#DCE7FF" />
          <Lightformer form="rect" intensity={0.5} position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color="#0A0F1F" />
        </Environment>

        <TrophyModel kind={kind} tiltX={tilt.x} tiltY={tilt.y} reducedMotion={reducedMotion} />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          dampingFactor={0.08}
          minPolarAngle={Math.PI * 0.28}
          maxPolarAngle={Math.PI * 0.62}
        />
      </Canvas>
    </div>
  );
}
