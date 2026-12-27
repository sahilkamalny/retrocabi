'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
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

function SpinningHeroTrophy({
  kind,
  spotHex,
  index,
  hoveredIndex,
  onFirstFrame,
}: {
  kind: TrophyVisualKind;
  spotHex: string;
  index: number;
  hoveredIndex: number | null;
  onFirstFrame?: () => void;
}) {
  const { viewport, size } = useThree();
  const groupRef = useRef<THREE.Group | null>(null);
  const spinRef = useRef<THREE.Group | null>(null);
  const lightRef = useRef<THREE.PointLight | null>(null);
  const velYRef = useRef(0);
  const posYRef = useRef(0);
  const firstFrameRef = useRef(false);

  const { group, dispose } = useMemo(() => buildTrophyGroup(kind), [kind]);
  const spotColor = useMemo(() => new THREE.Color(spotHex), [spotHex]);

  useEffect(() => {
    if (spinRef.current) {
      spinRef.current.rotation.y = 0;
    }
    return () => dispose();
  }, [dispose]);

  // Exact world alignment to the 5 CSS grid columns (`10%, 30%, 50%, 70%, 90%`)
  const colWorldW = viewport.width / 5;
  const xPos = (index - 2) * colWorldW;
  const isCompact = size.width < 640;
  // Slightly tighter scale on narrow phones so no two chalices overlap
  const uniformScale = Math.min(isCompact ? 0.88 : 1.0, (colWorldW * 0.7) / 1.44);

  useFrame((_, rawDelta) => {
    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      onFirstFrame?.();
    }
    const delta = Math.min(rawDelta, 0.05);
    const isHovered = hoveredIndex === index;

    // Smooth continuous clockwise turntable spin (gentle boost on hover)
    if (spinRef.current) {
      const speed = isHovered ? 0.85 : 0.42;
      spinRef.current.rotation.y -= delta * speed;
    }

    // Spring-damped upward hover lift matching the crisp cubic-bezier bounce feel
    if (groupRef.current) {
      const targetY = isHovered ? 0.16 : 0;
      const stiffness = 210;
      const damping = 16;
      const accel = (targetY - posYRef.current) * stiffness - velYRef.current * damping;
      velYRef.current += accel * delta;
      posYRef.current += velYRef.current * delta;
      groupRef.current.position.y = posYRef.current;
    }

    // Real physical overhead colored spotlight ramping smoothly into the metal
    if (lightRef.current) {
      const targetIntensity = isHovered ? 16 : 0;
      lightRef.current.intensity += (targetIntensity - lightRef.current.intensity) * Math.min(1, delta * 9);
    }
  });

  return (
    <group position={[xPos, 0, 0]}>
      <pointLight
        ref={lightRef}
        color={spotColor}
        position={[0, 3.2, 1.5]}
        distance={8}
        decay={1.7}
        intensity={0}
      />
      <group ref={groupRef} scale={[uniformScale, uniformScale, uniformScale]}>
        <group ref={spinRef}>
          <primitive object={group} />
        </group>
      </group>
    </group>
  );
}

export function HeroTrophyCanvas({
  items,
  hoveredIndex,
  onFirstFrame,
  onContextLost,
}: {
  items: HeroTrophyItem[];
  hoveredIndex: number | null;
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

      {items.map((item, idx) => (
        <SpinningHeroTrophy
          key={item.kind}
          kind={item.kind}
          spotHex={item.spotHex}
          index={idx}
          hoveredIndex={hoveredIndex}
          onFirstFrame={idx === 0 ? onFirstFrame : undefined}
        />
      ))}
    </Canvas>
  );
}
