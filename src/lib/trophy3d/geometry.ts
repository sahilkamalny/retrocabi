import * as THREE from 'three';

export type TrophyVisualKind =
  | 'sapphire'
  | 'platinum'
  | 'beaten-hardcore'
  | 'beaten-casual'
  | 'gold'
  | 'silver'
  | 'bronze';

export interface TrophyMaterialSet {
  primary: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshPhysicalMaterial;
  plinth: THREE.MeshStandardMaterial;
}

/**
 * Exact architectural dimensions (meters/units, floor plane y = 0.000):
 * - Standard plinth tier (bronze, silver, gold):
 *     IDENTICAL height (1.750) & round plinth (r=0.560, h=0.260)
 * - Floating star tier (beaten-casual silver star, beaten-hardcore gold star):
 *     NO base/plinth — sculpted 10-facet floating 3D 5-point star (height 1.380, centered above y=0.20)
 * - Grand mastery tier (platinum = 100% Casual, sapphire = 100% Hardcore):
 *     IDENTICAL grand orbital silhouette, height (2.280) & round plinth (r=0.660, h=0.310)
 */
export const TROPHY_SPECS = {
  standard: {
    height: 1.75,
    plinthRadius: 0.56,
    plinthHeight: 0.26,
  },
  star: {
    height: 1.04,
    floatOffsetY: 0.36,
  },
  grand: {
    height: 2.28,
    plinthRadius: 0.66,
    plinthHeight: 0.31,
  },
} as const;

export function getTrophySpec(kind: TrophyVisualKind) {
  return kind === 'sapphire' || kind === 'platinum'
    ? TROPHY_SPECS.grand
    : TROPHY_SPECS.standard;
}

export function createTrophyMaterials(kind: TrophyVisualKind): TrophyMaterialSet {
  // Quiet, matte anodized charcoal plinth shared identically across every trophy
  const plinth = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1B1D22'),
    metalness: 0.28,
    roughness: 0.52,
  });

  switch (kind) {
    case 'sapphire':
      // Grand orbital silhouette — high-luster crystalline royal-cobalt sapphire (100% Hardcore)
      // Matches Platinum's specular polish & iridescence while keeping shimmer strictly cyan->cobalt
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#2B7AE2'),
          metalness: 0.9,
          roughness: 0.09,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          reflectivity: 1.0,
          envMapIntensity: 1.55,
          iridescence: 0.65,
          iridescenceIOR: 1.68,
          iridescenceThicknessMinimum: 320,
          iridescenceThicknessMaximum: 440,
          emissive: new THREE.Color('#1450A8'),
          emissiveIntensity: 0.04,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#5AA4F8'),
          metalness: 0.94,
          roughness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          envMapIntensity: 1.75,
          iridescence: 0.72,
          iridescenceIOR: 1.72,
          iridescenceThicknessMinimum: 320,
          iridescenceThicknessMaximum: 450,
        }),
        plinth,
      };
    case 'beaten-hardcore':
      // Base-less floating sculpted brushed-gold 5-point Star (Beaten in Hardcore)
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#DEB85F'),
          metalness: 0.94,
          roughness: 0.16,
          clearcoat: 0.72,
          clearcoatRoughness: 0.1,
          reflectivity: 1.0,
          envMapIntensity: 1.48,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#F2DA96'),
          metalness: 0.96,
          roughness: 0.11,
          clearcoat: 0.78,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.56,
        }),
        plinth,
      };
    case 'beaten-casual':
      // Identical base-less floating sculpted satin-silver 5-point Star (Beaten in Casual)
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#BFC9D6'),
          metalness: 0.93,
          roughness: 0.18,
          clearcoat: 0.68,
          clearcoatRoughness: 0.12,
          reflectivity: 1.0,
          envMapIntensity: 1.42,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#E3EAF2'),
          metalness: 0.95,
          roughness: 0.12,
          clearcoat: 0.74,
          clearcoatRoughness: 0.09,
          envMapIntensity: 1.5,
        }),
        plinth,
      };
    case 'platinum':
      // Identical grand orbital silhouette — high-contrast crystalline ice-platinum (100% Casual)
      // High envMapIntensity + low roughness + iridescence gives jewel-like reflections distinct from brushed Silver
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#DCE8F7'),
          metalness: 0.92,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          reflectivity: 1.0,
          envMapIntensity: 1.55,
          iridescence: 1.0,
          iridescenceIOR: 1.8,
          iridescenceThicknessMinimum: 260,
          iridescenceThicknessMaximum: 580,
          emissive: new THREE.Color('#6B9AD6'),
          emissiveIntensity: 0.02,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#EFF6FF'),
          metalness: 0.94,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          envMapIntensity: 1.75,
          iridescence: 1.0,
          iridescenceIOR: 1.9,
          iridescenceThicknessMinimum: 280,
          iridescenceThicknessMaximum: 600,
        }),
        plinth,
      };
    case 'gold':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#DCB65D'),
          metalness: 0.95,
          roughness: 0.22,
          clearcoat: 0.42,
          clearcoatRoughness: 0.22,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#EDD187'),
          metalness: 0.96,
          roughness: 0.17,
        }),
        plinth,
      };
    case 'silver':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#AEB6C2'),
          metalness: 0.92,
          roughness: 0.3,
          clearcoat: 0.24,
          clearcoatRoughness: 0.3,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#C8CFD9'),
          metalness: 0.93,
          roughness: 0.25,
        }),
        plinth,
      };
    case 'bronze':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#BE8357'),
          metalness: 0.9,
          roughness: 0.27,
          clearcoat: 0.24,
          clearcoatRoughness: 0.28,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#D6A179'),
          metalness: 0.92,
          roughness: 0.22,
        }),
        plinth,
      };
  }
}

function buildSmoothLathe(
  controlPoints: Array<[number, number]>,
  radialSegments = 88,
  curveSamples = 48,
): THREE.LatheGeometry {
  const curve = new THREE.SplineCurve(
    controlPoints.map(([x, y]) => new THREE.Vector2(Math.max(0.002, x), y)),
  );
  const sampled = curve.getPoints(curveSamples);
  sampled[0] = new THREE.Vector2(0, controlPoints[0]![1]);
  sampled[sampled.length - 1] = new THREE.Vector2(0, controlPoints[controlPoints.length - 1]![1]);
  const geo = new THREE.LatheGeometry(sampled, radialSegments);
  // Rotate seam to the rear away from viewer
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared smooth circular architectural plinth (96 radial segments) used across
 * all five trophies. Floor rests flush at y = 0.000.
 */
function buildRoundPlinth(
  radius: number,
  height: number,
  mats: TrophyMaterialSet,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const baseH = height * 0.64;
  const stepH = height * 0.36;

  // Lower matte chamfered cylinder
  const lower = new THREE.Mesh(
    track(
      buildSmoothLathe(
        [
          [0, 0],
          [radius, 0],
          [radius, baseH * 0.72],
          [radius * 0.91, baseH],
          [0, baseH],
        ],
        96,
        20,
      ),
    ),
    mats.plinth,
  );
  g.add(lower);

  // Upper metallic collar step
  const upper = new THREE.Mesh(
    track(
      buildSmoothLathe(
        [
          [0, baseH],
          [radius * 0.84, baseH],
          [radius * 0.81, baseH + stepH * 0.6],
          [radius * 0.71, height],
          [0, height],
        ],
        96,
        16,
      ),
    ),
    mats.accent,
  );
  g.add(upper);

  return g;
}

/**
 * Normalizes a built trophy group so its bounding-box bottom sits flush at y = 0.000
 * and its total height matches the exact specification (`1.750` standard, `2.280` grand).
 */
function normalizeHeightAndFloor(group: THREE.Group, targetHeight: number): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const currentHeight = box.max.y - box.min.y;
  if (currentHeight > 0.001) {
    const sy = targetHeight / currentHeight;
    group.scale.y *= sy;
    group.updateMatrixWorld(true);
  }
  const finalBox = new THREE.Box3().setFromObject(group);
  group.position.y -= finalBox.min.y;
  group.updateMatrixWorld(true);
}

/**
 * Builds an original, sculpted trophy group resting flush at y = 0.000:
 * - Bronze, Silver, Gold: identical round plinth (r=0.56) & exact height (1.750)
 * - Platinum (100% Casual) & Sapphire (100% Hardcore): identical grand orbital silhouette, plinth (r=0.66) & height (2.280)
 */
export function buildTrophyGroup(kind: TrophyVisualKind): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const mats = createTrophyMaterials(kind);
  const geometries: THREE.BufferGeometry[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  if (kind === 'beaten-hardcore' || kind === 'beaten-casual') {
    // Pure base-less floating sculpted 3D diamond-faceted 5-point Star
    const outerR = 0.72;
    const innerR = 0.3;
    const apexZ = 0.25;
    const positions: number[] = [];
    const ring: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / 5 + Math.PI / 2;
      ring.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
    const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    const frontApex: [number, number, number] = [0, 0, apexZ];
    const backApex: [number, number, number] = [0, 0, -apexZ];
    for (let i = 0; i < 10; i++) {
      const p1 = ring[i]!;
      const p2 = ring[(i + 1) % 10]!;
      pushTri(frontApex, [p1[0], p1[1], 0], [p2[0], p2[1], 0]);
      pushTri(backApex, [p2[0], p2[1], 0], [p1[0], p1[1], 0]);
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    starGeo.computeVertexNormals();

    const starMesh = new THREE.Mesh(starGeo, mats.primary);
    group.add(starMesh);

    // Uniformly scale X/Y/Z so the 5-point star stays strictly regular (never squashed!)
    group.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(group);
    const rawHeight = rawBox.max.y - rawBox.min.y;
    if (rawHeight > 0.001) {
      group.scale.setScalar(TROPHY_SPECS.star.height / rawHeight);
      group.updateMatrixWorld(true);
    }
    const scaledBox = new THREE.Box3().setFromObject(group);
    group.position.y -= scaledBox.min.y;
    // Elevate gracefully above y=0 so the base-less star hovers centered beside chalices
    group.position.y += TROPHY_SPECS.star.floatOffsetY;
    group.updateMatrixWorld(true);

    return {
      group,
      dispose: () => {
        for (const g of geometries) g.dispose();
        mats.primary.dispose();
        mats.accent.dispose();
        mats.plinth.dispose();
      },
    };
  }

  const spec = getTrophySpec(kind);
  group.add(buildRoundPlinth(spec.plinthRadius, spec.plinthHeight, mats, track));
  const pTop = spec.plinthHeight;

  if (kind === 'sapphire' || kind === 'platinum') {
    // Grand silhouette shared verbatim by Platinum (crystal ice) and Sapphire (royal cobalt)
    const body = new THREE.Mesh(
      track(
        buildSmoothLathe([
          [0, pTop],
          [0.37, pTop],
          [0.29, pTop + 0.14],
          [0.12, pTop + 0.36],
          [0.1, pTop + 0.68],
          [0.15, pTop + 0.88],
          [0.38, pTop + 1.14],
          [0.5, pTop + 1.48],
          [0.46, pTop + 1.72],
          [0.37, pTop + 1.76],
          [0.3, pTop + 1.66],
          [0.33, pTop + 1.42],
          [0.22, pTop + 1.18],
          [0, pTop + 1.06],
        ]),
      ),
      mats.primary,
    );
    group.add(body);

    const stemRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.14, 0.032, 16, 64)), mats.accent);
    stemRing.rotation.x = Math.PI / 2;
    stemRing.position.y = pTop + 0.72;
    group.add(stemRing);

    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.43, 0.025, 16, 72)), mats.accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = pTop + 1.7;
    group.add(rim);

    // Floating tilted orbital ring
    const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.66, 0.028, 20, 96)), mats.accent);
    halo.position.y = pTop + 1.42;
    halo.rotation.set(Math.PI * 0.39, 0.14, -0.25);
    group.add(halo);

    // Minimal faceted diamond finial (sits strictly at top = 2.280 after normalization)
    const finial = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.175, 0)), mats.accent);
    finial.scale.set(0.76, 1.25, 0.76);
    finial.position.y = pTop + 1.755;
    group.add(finial);
  } else if (kind === 'gold') {
    const cup = new THREE.Mesh(
      track(
        buildSmoothLathe([
          [0, pTop],
          [0.33, pTop],
          [0.25, pTop + 0.13],
          [0.11, pTop + 0.34],
          [0.1, pTop + 0.62],
          [0.17, pTop + 0.76],
          [0.4, pTop + 0.96],
          [0.49, pTop + 1.26],
          [0.46, pTop + 1.47],
          [0.39, pTop + 1.49],
          [0.34, pTop + 1.4],
          [0.35, pTop + 1.18],
          [0.25, pTop + 0.95],
          [0, pTop + 0.86],
        ]),
      ),
      mats.primary,
    );
    group.add(cup);

    const stemRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.135, 0.03, 16, 56)), mats.accent);
    stemRing.rotation.x = Math.PI / 2;
    stemRing.position.y = pTop + 0.6;
    group.add(stemRing);

    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.43, 0.024, 16, 64)), mats.accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = pTop + 1.45;
    group.add(rim);

    // Sculpted loop handles anchored deeply into both cup rim & lower stem
    const handlePts = [
      new THREE.Vector3(0.32, pTop + 1.35, 0),
      new THREE.Vector3(0.64, pTop + 1.32, 0),
      new THREE.Vector3(0.7, pTop + 1.04, 0),
      new THREE.Vector3(0.54, pTop + 0.8, 0),
      new THREE.Vector3(0.08, pTop + 0.76, 0),
    ];
    const rHandle = new THREE.Mesh(
      track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 36, 0.04, 16, false)),
      mats.accent,
    );
    group.add(rHandle);

    const lHandle = new THREE.Mesh(
      track(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(handlePts.map((p) => new THREE.Vector3(-p.x, p.y, p.z))),
          36,
          0.04,
          16,
          false,
        ),
      ),
      mats.accent,
    );
    group.add(lHandle);
  } else if (kind === 'silver') {
    const urn = new THREE.Mesh(
      track(
        buildSmoothLathe([
          [0, pTop],
          [0.32, pTop],
          [0.24, pTop + 0.14],
          [0.11, pTop + 0.34],
          [0.1, pTop + 0.62],
          [0.2, pTop + 0.78],
          [0.43, pTop + 1.02],
          [0.39, pTop + 1.26],
          [0.42, pTop + 1.45],
          [0.35, pTop + 1.49],
          [0.29, pTop + 1.4],
          [0.3, pTop + 1.12],
          [0.21, pTop + 0.94],
          [0, pTop + 0.86],
        ]),
      ),
      mats.primary,
    );
    group.add(urn);

    const stemRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.135, 0.03, 16, 56)), mats.accent);
    stemRing.rotation.x = Math.PI / 2;
    stemRing.position.y = pTop + 0.6;
    group.add(stemRing);

    const waistRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.41, 0.022, 16, 64)), mats.accent);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = pTop + 1.04;
    group.add(waistRing);

    const crownRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.39, 0.026, 16, 64)), mats.accent);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = pTop + 1.44;
    group.add(crownRing);
  } else {
    // Bronze — clean minimalist flared chalice, exact same plinth & height as silver/gold
    const cup = new THREE.Mesh(
      track(
        buildSmoothLathe([
          [0, pTop],
          [0.31, pTop],
          [0.23, pTop + 0.14],
          [0.11, pTop + 0.36],
          [0.1, pTop + 0.64],
          [0.18, pTop + 0.82],
          [0.38, pTop + 1.08],
          [0.44, pTop + 1.38],
          [0.4, pTop + 1.49],
          [0.33, pTop + 1.49],
          [0.29, pTop + 1.38],
          [0.27, pTop + 1.12],
          [0.18, pTop + 0.94],
          [0, pTop + 0.86],
        ]),
      ),
      mats.primary,
    );
    group.add(cup);

    const stemRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.135, 0.028, 16, 56)), mats.accent);
    stemRing.rotation.x = Math.PI / 2;
    stemRing.position.y = pTop + 0.6;
    group.add(stemRing);

    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.39, 0.024, 16, 64)), mats.accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = pTop + 1.45;
    group.add(rim);
  }

  normalizeHeightAndFloor(group, spec.height);

  return {
    group,
    dispose: () => {
      for (const g of geometries) g.dispose();
      mats.primary.dispose();
      mats.accent.dispose();
      mats.plinth.dispose();
    },
  };
}
