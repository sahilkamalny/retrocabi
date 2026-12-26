import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTrophyGroup, TROPHY_SPECS } from './geometry';

describe('trophy architectural dimensions & base consistency', () => {
  it('enforces exact shared dimensions: bronze = silver = gold < completed = platinum', () => {
    const measure = (kind: 'bronze' | 'silver' | 'gold' | 'completed' | 'platinum') => {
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
    const completed = measure('completed');
    const platinum = measure('platinum');

    // Every trophy rests flush on y = 0.000
    for (const m of [bronze, silver, gold, completed, platinum]) {
      expect(m.minY).toBeCloseTo(0, 3);
    }

    // Bronze, Silver, Gold exact same height
    expect(bronze.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);
    expect(silver.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);
    expect(gold.height).toBeCloseTo(TROPHY_SPECS.standard.height, 3);

    // Completed & Platinum exact same grand height (> standard)
    expect(completed.height).toBeCloseTo(TROPHY_SPECS.grand.height, 3);
    expect(platinum.height).toBeCloseTo(TROPHY_SPECS.grand.height, 3);
    expect(platinum.height).toBeGreaterThan(gold.height + 0.4);
  });
});
