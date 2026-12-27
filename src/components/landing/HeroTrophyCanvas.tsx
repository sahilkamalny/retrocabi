'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildTrophyGroup, type TrophyVisualKind } from '@/lib/trophy3d/geometry';

export interface HeroTrophyItem {
  kind: TrophyVisualKind;
  spotHex: string;
}

/** Exact same RoomEnvironment PMREM setup used by render-trophies.ts & TrophyCanvas.tsx. */
function StudioEnv() {
  const get = useThree((s) => s.get);

  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.06);
    scene.environment = envTarget.texture;

    return () => {
      if (scene.environment === envTarget.texture) scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [get]);

  return null;
}

/**
 * Single shared dynamic spotlight glides between hovered trophies (1 pointLight instead of 5!)
 * — identical per-trophy colored specular reflections with ~80% less PBR fragment shader math.
 */
function SharedHoverSpotlight({
  items,
  hoveredIndexRef,
}: {
  items: HeroTrophyItem[];
  hoveredIndexRef: React.MutableRefObject<number | null>;
}) {
  const { viewport } = useThree();
  const lightRef = useRef<THREE.PointLight | null>(null);
  const targetColors = useMemo(() => items.map((it) => new THREE.Color(it.spotHex)), [items]);

  useFrame((_, rawDelta) => {
    const light = lightRef.current;
    if (!light) return;
    const delta = Math.min(rawDelta, 0.05);
    const idx = hoveredIndexRef.current;
    const colWorldW = viewport.width / 5;

    if (idx !== null && targetColors[idx]) {
      const targetX = (idx - 2) * colWorldW;
      const targetColor = targetColors[idx]!;
      // Snap position & color immediately when waking from dark so hover reacts on frame 1
      if (light.intensity < 0.15) {
        light.position.x = targetX;
        light.color.copy(targetColor);
      } else {
        const move = Math.min(1, delta * 18);
        light.position.x += (targetX - light.position.x) * move;
        light.color.lerp(targetColor, move);
      }
      light.intensity += (18 - light.intensity) * Math.min(1, delta * 16);
    } else {
      light.intensity += (0 - light.intensity) * Math.min(1, delta * 14);
      if (light.intensity < 0.02) light.intensity = 0;
    }
  });

  return (
    <pointLight
      ref={lightRef}
      position={[0, 3.2, 1.5]}
      distance={8}
      decay={1.7}
      intensity={0}
    />
  );
}

function SpinningHeroTrophy({
  kind,
  index,
  hoveredIndexRef,
  onFirstFrame,
}: {
  kind: TrophyVisualKind;
  index: number;
  hoveredIndexRef: React.MutableRefObject<number | null>;
  onFirstFrame?: () => void;
}) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group | null>(null);
  const spinRef = useRef<THREE.Group | null>(null);
  const velYRef = useRef(0);
  const posYRef = useRef(0);
  const firstFrameRef = useRef(false);

  const { group, dispose } = useMemo(() => buildTrophyGroup(kind), [kind]);

  useEffect(() => {
    if (spinRef.current) spinRef.current.rotation.y = 0;
    return () => dispose();
  }, [dispose]);

  const colWorldW = viewport.width / 5;
  const xPos = (index - 2) * colWorldW;
  const uniformScale = Math.min(1.0, (colWorldW * 0.72) / 1.44);

  useFrame((_, rawDelta) => {
    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      onFirstFrame?.();
    }
    const delta = Math.min(rawDelta, 0.05);
    const isHovered = hoveredIndexRef.current === index;

    // Smooth continuous clockwise turntable spin (gentle speed boost on hover)
    if (spinRef.current) {
      spinRef.current.rotation.y -= delta * (isHovered ? 0.9 : 0.42);
    }

    // Crisp spring-damped upward hover lift (0ms React state latency via ref)
    if (groupRef.current) {
      const targetY = isHovered ? 0.17 : 0;
      const stiffness = 320;
      const damping = 21;
      const accel = (targetY - posYRef.current) * stiffness - velYRef.current * damping;
      velYRef.current += accel * delta;
      posYRef.current += velYRef.current * delta;
      if (Math.abs(targetY - posYRef.current) < 0.0008 && Math.abs(velYRef.current) < 0.001) {
        posYRef.current = targetY;
        velYRef.current = 0;
      }
      groupRef.current.position.y = posYRef.current;
    }
  });

  return (
    <group position={[xPos, 0, 0]}>
      <group ref={groupRef} scale={[uniformScale, uniformScale, uniformScale]}>
        <group ref={spinRef}>
          <primitive object={group} />
        </group>
      </group>
    </group>
  );
}

export const HeroTrophyCanvas = memo(function HeroTrophyCanvas({
  items,
  hoveredIndexRef,
  onFirstFrame,
  onContextLost,
}: {
  items: HeroTrophyItem[];
  hoveredIndexRef: React.MutableRefObject<number | null>;
  onFirstFrame?: () => void;
  onContextLost?: () => void;
}) {
  const [lost, setLost] = useState(false);

  if (lost) return null;

  return (
    <Canvas
      frameloop="always"
      dpr={[1, 2]}
      // Narrow telephoto fov=14 at z=12.8 keeps rich metallic depth while eliminating outer-column skew
      camera={{ position: [0, 1.72, 12.8], fov: 14, near: 1, far: 40 }}
      onCreated={({ gl, camera }) => {
        camera.lookAt(0, 1.06, 0);
        gl.domElement.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault();
            setLost(true);
            onContextLost?.();
          },
          false,
        );
      }}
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
      className="h-full w-full"
    >
      <StudioEnv />

      {/* Restrained museum softbox lighting matching render-trophies.ts */}
      <ambientLight intensity={0.22} color="#D6D9DF" />
      <directionalLight position={[3.0, 5.2, 4.2]} intensity={1.95} color="#FAF7F2" />
      <directionalLight position={[-3.5, 2.4, 1.5]} intensity={0.88} color="#C8D4E8" />
      <directionalLight position={[-2.2, 3.2, -3.5]} intensity={1.15} color="#E8ECF2" />

      <SharedHoverSpotlight items={items} hoveredIndexRef={hoveredIndexRef} />

      {items.map((item, idx) => (
        <SpinningHeroTrophy
          key={item.kind}
          kind={item.kind}
          index={idx}
          hoveredIndexRef={hoveredIndexRef}
          onFirstFrame={idx === 0 ? onFirstFrame : undefined}
        />
      ))}
    </Canvas>
  );
});
