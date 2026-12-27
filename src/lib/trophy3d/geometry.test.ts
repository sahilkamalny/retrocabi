import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTrophyGroup, TROPHY_SPECS } from './geometry';

describe('trophy architectural dimensions & base consistency', () => {
  it('enforces exact shared dimensions: bronze = silver = gold = beaten < platinum = sapphire', () => {
    const measure = (kind: 'bronze' | 'silver' | 'gold' | 'beaten' | 'platinum' | 'sapphire') => {
      const { group, dispose } = buildTrophyGroup(kind);
      const box = new THREE.Box3().setFromObject(group);
      const height = box.max.y - box.min.y;
      const minY = box.min.y;
      dispose();
      return { height, minY };
    };

    const bronze = measure('bronze');
    const silver = measure('silver');
    const gold = measure('gold');
    const beaten = measure('beaten');
    const platinum = measure('platinum');
    const sapphire = measure('sapphire');

    // Every trophy rests flush on y = 0.000
    for (const m of [bronze, silver, gold, beaten, platinum, sapphire]) {
      expect(m.minY).toBeCloseTo(0, 3);
    }

    // Bronze, Silver, Gold, Beaten Star exact same height
    expect(bronze.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);
    expect(silver.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);
    expect(gold.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);
    expect(beaten.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);

    // Platinum (100% Casual) & Sapphire (100% Hardcore) exact same grand height (> standard)
    expect(platinum.height).toBeCloseTo(TROPHY_SPECS.grand.height, 3);
    expect(sapphire.height).toBeCloseTo(TROPHY_SPECS.grand.height, 3);
    expect(sapphire.height).toBeGreaterThan(gold.height + 0.4);
  });
});
