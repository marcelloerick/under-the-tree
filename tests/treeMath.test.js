import { describe, expect, it } from 'vitest';
import { TREE_BOUNDS } from '../src/config/constants.js';
import {
  computeSpiralPosition,
  getTreeRadiusAtY,
  isValidTreePosition,
  projectToTreeSurface,
} from '../src/scene/treeMath.js';

describe('treeMath', () => {
  it('decreases radius monotonically from minY to maxY and clamps out-of-range y', () => {
    const rLow = getTreeRadiusAtY(TREE_BOUNDS.minY);
    const rMid = getTreeRadiusAtY((TREE_BOUNDS.minY + TREE_BOUNDS.maxY) / 2);
    const rHigh = getTreeRadiusAtY(TREE_BOUNDS.maxY);

    expect(rLow).toBeCloseTo(TREE_BOUNDS.baseRadius, 4);
    expect(rHigh).toBeCloseTo(TREE_BOUNDS.topRadius, 4);
    expect(rLow).toBeGreaterThan(rMid);
    expect(rMid).toBeGreaterThan(rHigh);

    expect(getTreeRadiusAtY(-10)).toBeCloseTo(TREE_BOUNDS.baseRadius, 4);
    expect(getTreeRadiusAtY(999)).toBeCloseTo(TREE_BOUNDS.topRadius, 4);
  });

  it('projects points onto the tree surface with clamped y and surfaceOffset', () => {
    const projected = projectToTreeSurface(3, 100, 4);
    expect(projected.y).toBe(TREE_BOUNDS.maxY);
    const expectedRadius = TREE_BOUNDS.topRadius + TREE_BOUNDS.surfaceOffset;
    expect(Math.hypot(projected.x, projected.z)).toBeCloseTo(expectedRadius, 3);

    const origin = projectToTreeSurface(0, 2.5, 0);
    expect(Math.hypot(origin.x, origin.z)).toBeCloseTo(
      getTreeRadiusAtY(2.5) + TREE_BOUNDS.surfaceOffset,
      3
    );
  });

  it('generates distinct valid positions along the spiral for indices 0..100', () => {
    const seen = new Set();
    for (let i = 0; i <= 100; i++) {
      const pos = computeSpiralPosition(i);
      expect(isValidTreePosition(pos.x, pos.y, pos.z)).toBe(true);
      const key = `${pos.x},${pos.y},${pos.z}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it('validates tree position bounds properly', () => {
    expect(isValidTreePosition(1, 2.5, 1)).toBe(true);
    expect(isValidTreePosition(NaN, 2.5, 1)).toBe(false);
    expect(isValidTreePosition(1, Infinity, 1)).toBe(false);
    expect(isValidTreePosition(1, 0, 1)).toBe(false);
    expect(isValidTreePosition(10, 2.5, 1)).toBe(false);
  });
});
