import * as THREE from 'three';

export type TrophyVisualKind = 'platinum' | 'completed' | 'gold' | 'silver' | 'bronze';

export interface TrophyMaterialSet {
  primary: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshPhysicalMaterial;
  plinth: THREE.MeshStandardMaterial;
}

export function createTrophyMaterials(kind: TrophyVisualKind): TrophyMaterialSet {
  const plinth = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0E1526'),
    metalness: 0.42,
    roughness: 0.34,
  });

  switch (kind) {
    case 'platinum':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#DCE6F4'),
          metalness: 0.98,
          roughness: 0.14,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          reflectivity: 1,
          iridescence: 0.42,
          iridescenceIOR: 1.38,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#95BDFF'),
          metalness: 0.92,
          roughness: 0.16,
          emissive: new THREE.Color('#3B7CFF'),
          emissiveIntensity: 0.25,
          clearcoat: 1,
        }),
        plinth,
      };
    case 'completed':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#9DB1CC'),
          metalness: 0.34,
          roughness: 0.62,
          clearcoat: 0.12,
          clearcoatRoughness: 0.52,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#7C93B2'),
          metalness: 0.38,
          roughness: 0.58,
        }),
        plinth: new THREE.MeshStandardMaterial({
          color: new THREE.Color('#131C30'),
          metalness: 0.22,
          roughness: 0.7,
        }),
      };
    case 'gold':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#E3B552'),
          metalness: 0.96,
          roughness: 0.2,
          clearcoat: 0.55,
          clearcoatRoughness: 0.16,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#F5D788'),
          metalness: 0.98,
          roughness: 0.15,
        }),
        plinth,
      };
    case 'silver':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#B4BECA'),
          metalness: 0.92,
          roughness: 0.24,
          clearcoat: 0.38,
          clearcoatRoughness: 0.2,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#DDE6F0'),
          metalness: 0.95,
          roughness: 0.18,
        }),
        plinth,
      };
    case 'bronze':
      return {
        primary: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#B9784A'),
          metalness: 0.9,
          roughness: 0.28,
          clearcoat: 0.28,
          clearcoatRoughness: 0.26,
        }),
        accent: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#E2A273'),
          metalness: 0.94,
          roughness: 0.2,
        }),
        plinth,
      };
  }
}

function buildSmoothLathe(
  controlPoints: Array<[number, number]>,
  radialSegments = 72,
  curveSamples = 44,
): THREE.LatheGeometry {
  const curve = new THREE.SplineCurve(controlPoints.map(([x, y]) => new THREE.Vector2(Math.max(0.002, x), y)));
  const sampled = curve.getPoints(curveSamples);
  // Start and end flush near axis
  sampled[0] = new THREE.Vector2(0, controlPoints[0]![1]);
  sampled[sampled.length - 1] = new THREE.Vector2(0, controlPoints[controlPoints.length - 1]![1]);
  const geo = new THREE.LatheGeometry(sampled, radialSegments);
  // Rotate seam to the back (+Z is camera, default seam is +X/0)
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an original, sculpted lathe-turned trophy group centered around y = 0.
 * Seam is rotated to the rear; shared verbatim by live R3F viewer and static renderer.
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

  if (kind === 'platinum' || kind === 'completed') {
    // Stepped dark octagonal plinth
    const lowerPlinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.78, 0.24, 8)), mats.plinth);
    lowerPlinth.position.y = -1.1;
    group.add(lowerPlinth);

    const upperPlinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.52, 0.62, 0.14, 8)), mats.accent);
    upperPlinth.position.y = -0.92;
    group.add(upperPlinth);

    // Sculpted tall chalice (smoothly curved, museum silhouette)
    const bodyGeo = track(
      buildSmoothLathe(
        [
          [0.0, -0.86],
          [0.42, -0.86],
          [0.34, -0.74],
          [0.14, -0.52],
          [0.1, -0.18],
          [0.15, 0.02],
          [0.38, 0.3],
          [0.52, 0.68],
          [0.48, 0.94],
          [0.39, 0.98],
          [0.32, 0.91],
          [0.35, 0.64],
          [0.24, 0.38],
          [0.0, 0.26],
        ],
        72,
        48,
      ),
    );
    group.add(new THREE.Mesh(bodyGeo, mats.primary));

    // Recessed rim accent band
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.45, 0.026, 16, 64)), mats.accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.92;
    group.add(rim);

    // Suspended faceted diamond crown above the chalice opening
    const finial = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.22, 0)), mats.accent);
    finial.scale.set(0.76, 1.32, 0.76);
    finial.position.y = 1.04;
    group.add(finial);

    // Floating orbital halo collar
    const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.7, 0.032, 20, 80)), mats.accent);
    halo.position.y = 0.62;
    halo.rotation.set(Math.PI * 0.39, 0.16, -0.26);
    group.add(halo);

    // Delicate stem ring
    const node = new THREE.Mesh(track(new THREE.TorusGeometry(0.14, 0.036, 16, 48)), mats.accent);
    node.rotation.x = Math.PI / 2;
    node.position.y = -0.14;
    group.add(node);
  } else if (kind === 'gold') {
    // Beveled round pedestal
    const lowerPlinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.66, 0.76, 0.24, 48)), mats.plinth);
    lowerPlinth.position.y = -1.08;
    group.add(lowerPlinth);

    const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.58, 0.14, 48)), mats.accent);
    collar.position.y = -0.9;
    group.add(collar);

    // Smooth fluted goblet cup
    const cupGeo = track(
      buildSmoothLathe(
        [
          [0.0, -0.84],
          [0.39, -0.84],
          [0.3, -0.7],
          [0.14, -0.48],
          [0.12, -0.12],
          [0.2, 0.06],
          [0.48, 0.28],
          [0.58, 0.62],
          [0.54, 0.86],
          [0.46, 0.88],
          [0.41, 0.8],
          [0.42, 0.58],
          [0.3, 0.3],
          [0.0, 0.2],
        ],
        72,
        46,
      ),
    );
    group.add(new THREE.Mesh(cupGeo, mats.primary));

    // Rim molding
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.51, 0.03, 16, 64)), mats.accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.84;
    group.add(rim);

    // Stem collar
    const stemNode = new THREE.Mesh(track(new THREE.TorusGeometry(0.17, 0.042, 16, 48)), mats.accent);
    stemNode.rotation.x = Math.PI / 2;
    stemNode.position.y = -0.12;
    group.add(stemNode);

    // Solidly anchored twin swept tube handles (embedded into cup wall top AND stem bottom)
    const handlePoints = [
      new THREE.Vector3(0.36, 0.72, 0),
      new THREE.Vector3(0.76, 0.7, 0),
      new THREE.Vector3(0.84, 0.38, 0),
      new THREE.Vector3(0.64, 0.1, 0),
      new THREE.Vector3(0.1, 0.08, 0),
    ];
    const rightCurve = new THREE.CatmullRomCurve3(handlePoints);
    const rightHandle = new THREE.Mesh(track(new THREE.TubeGeometry(rightCurve, 32, 0.048, 16, false)), mats.accent);
    group.add(rightHandle);

    const leftCurve = new THREE.CatmullRomCurve3(handlePoints.map((p) => new THREE.Vector3(-p.x, p.y, p.z)));
    const leftHandle = new THREE.Mesh(track(new THREE.TubeGeometry(leftCurve, 32, 0.048, 16, false)), mats.accent);
    group.add(leftHandle);
  } else {
    // Silver / Bronze — sculpted crowned urn on hexagonal pedestal
    const scale = kind === 'bronze' ? 0.94 : 1.0;
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.72, 0.22, 6)), mats.plinth);
    base.position.y = -1.04;
    group.add(base);

    const trim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.54, 0.12, 6)), mats.accent);
    trim.position.y = -0.88;
    group.add(trim);

    const urnGeo = track(
      buildSmoothLathe(
        [
          [0.0, -0.82],
          [0.36, -0.82],
          [0.26, -0.66],
          [0.14, -0.44],
          [0.13, -0.14],
          [0.24, 0.04],
          [0.48, 0.28],
          [0.44, 0.56],
          [0.46, 0.78],
          [0.39, 0.82],
          [0.33, 0.74],
          [0.34, 0.42],
          [0.24, 0.22],
          [0.0, 0.16],
        ],
        72,
        44,
      ),
    );
    group.add(new THREE.Mesh(urnGeo, mats.primary));

    const crownRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.43, 0.036, 16, 48)), mats.accent);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 0.78;
    group.add(crownRing);

    const waistRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.47, 0.024, 16, 48)), mats.accent);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.34;
    group.add(waistRing);

    group.scale.setScalar(scale);
  }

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
