'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { buildTrophyGroup, type TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { isWebGLHardwareAvailable, TROPHY_SPOTLIGHT } from '@/lib/trophy3d/spotlights';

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
  hoveredRef,
  draggingRef,
  reducedMotion,
  onFirstFrame,
}: {
  kind: TrophyVisualKind;
  hoveredRef: React.MutableRefObject<boolean>;
  draggingRef: React.MutableRefObject<boolean>;
  reducedMotion: boolean;
  onFirstFrame?: () => void;
}) {
  const { invalidate } = useThree();
  const outerRef = useRef<THREE.Group | null>(null);
  const spinRef = useRef<THREE.Group | null>(null);
  const lightRef = useRef<THREE.PointLight | null>(null);
  const velYRef = useRef(0);
  const posYRef = useRef(0);
  const firstFrameRef = useRef(false);

  const { group, dispose } = useMemo(() => buildTrophyGroup(kind), [kind]);
  const spotColor = useMemo(() => new THREE.Color(TROPHY_SPOTLIGHT[kind].hex), [kind]);

  useEffect(() => {
    firstFrameRef.current = false;
    invalidate();
    return () => {
      dispose();
    };
  }, [dispose, invalidate]);

  // Continuous clockwise spin + spring hover bounce + exact-color overhead spotlight
  // (pauses spin seamlessly while dragging OrbitControls or under prefers-reduced-motion)
  useFrame((_, rawDelta) => {
    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      onFirstFrame?.();
    }
    const delta = Math.min(rawDelta, 0.05);
    let needsNextFrame = false;

    const isHovered = hoveredRef.current;

    if (!reducedMotion && !draggingRef.current && spinRef.current) {
      const speed = isHovered ? 0.9 : 0.42;
      spinRef.current.rotation.y -= delta * speed;
      needsNextFrame = true;
    }

    if (outerRef.current) {
      const targetY = !reducedMotion && isHovered && !draggingRef.current ? 0.16 : 0;
      const stiffness = 320;
      const damping = 21;
      const accel = (targetY - posYRef.current) * stiffness - velYRef.current * damping;
      velYRef.current += accel * delta;
      posYRef.current += velYRef.current * delta;
      if (Math.abs(targetY - posYRef.current) < 0.0008 && Math.abs(velYRef.current) < 0.001) {
        posYRef.current = targetY;
        velYRef.current = 0;
      } else {
        needsNextFrame = true;
      }
      outerRef.current.position.y = -1.08 + posYRef.current;
    }

    if (lightRef.current) {
      const targetIntensity = isHovered ? 18 : 0;
      const next =
        lightRef.current.intensity +
        (targetIntensity - lightRef.current.intensity) * Math.min(1, delta * 16);
      lightRef.current.intensity = Math.abs(targetIntensity - next) < 0.02 ? targetIntensity : next;
      if (Math.abs(targetIntensity - lightRef.current.intensity) > 0.02) {
        needsNextFrame = true;
      }
    }

    if (needsNextFrame) invalidate();
  });

  // Outer group applies the camera-target offset (-1.08) so inner group.position.y
  // (e.g. +0.50 floatOffsetY for proportional base-less stars) is NEVER overwritten!
  return (
    <group>
      <pointLight
        ref={lightRef}
        color={spotColor}
        position={[0, 2.2, 1.5]}
        distance={8}
        decay={1.7}
        intensity={0}
      />
      <group ref={outerRef} position={[0, -1.08, 0]}>
        <group ref={spinRef}>
          <primitive object={group} />
        </group>
      </group>
    </group>
  );
}

export interface TrophyCanvasProps {
  kind: TrophyVisualKind;
  label: string;
  className?: string;
  onStatusChange?: (status: 'live' | 'fallback') => void;
  onFirstFrame?: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

function InvalidateBridge({ register }: { register: (fn: () => void) => void }) {
  const { invalidate } = useThree();
  useEffect(() => {
    register(invalidate);
  }, [invalidate, register]);
  return null;
}

export function TrophyCanvas({
  kind,
  label,
  className,
  onStatusChange,
  onFirstFrame,
  onHoverChange,
}: TrophyCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const hoveredRef = useRef(false);
  const draggingRef = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const invalidateRef = useRef<() => void>(() => {});
  const containerRef = useRef<HTMLDivElement>(null);

  const reducedMotion = useSyncExternalStore(
    emptySubscribe,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
  // Memoized probe releases its temporary context immediately so re-renders never exhaust WebGL limits
  const webglReady = useSyncExternalStore(
    emptySubscribe,
    () => isWebGLHardwareAvailable(),
    () => false,
  );

  useEffect(() => {
    onStatusChange?.(contextLost || !webglReady ? 'fallback' : 'live');
  }, [contextLost, webglReady, onStatusChange]);

  if (contextLost || !webglReady) {
    return (
      <div className={`relative flex h-full w-full flex-col items-center justify-end ${className ?? ''}`}>
        <img
          src={`/trophies/${kind}.webp?v=9`}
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
      onPointerEnter={() => {
        hoveredRef.current = true;
        onHoverChange?.(true);
        invalidateRef.current();
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
        onHoverChange?.(false);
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
          stencil: false,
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
          hoveredRef={hoveredRef}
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
