import { describe, expect, it } from 'vitest';
import { TREE_BOUNDS } from '../src/config/constants.js';
import {
  computeBoardSpawnPosition,
  computeGroundSpawnPosition,
  computeInitialOrnamentPosition,
  computeSpiralPosition,
  getTreeFoliageRadiusAt,
  getTreeRadiusAtY,
  isValidOrnamentPosition,
  isValidTreePosition,
  normalizeOrnamentPosition,
  projectToTreeSurface,
} from '../src/scene/treeMath.js';
import {
  BENCH_SPECS,
  BULLETIN_BOARD_SPEC,
  WALKWAY_BOUNDS,
  boardLocalToWorld,
  classifyPlacementZone,
  worldToBoardLocal,
} from '../src/scene/placementLayout.js';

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

  it('projects points onto the real 5-tier foliage surface with clamped y and surfaceOffset', () => {
    const projected = projectToTreeSurface(3, 100, 4);
    expect(projected.y).toBe(TREE_BOUNDS.maxY);
    const angle = Math.atan2(4, 3);
    const expectedRadius =
      getTreeFoliageRadiusAt(TREE_BOUNDS.maxY, angle) + TREE_BOUNDS.surfaceOffset;
    expect(Math.hypot(projected.x, projected.z)).toBeCloseTo(expectedRadius, 3);

    const origin = projectToTreeSurface(0, 2.5, 0);
    expect(Math.hypot(origin.x, origin.z)).toBeCloseTo(
      getTreeFoliageRadiusAt(2.5, 0) + TREE_BOUNDS.surfaceOffset,
      3
    );

    // Check tier-dip heights hug the actual tiered pine cones cleanly
    for (const [x, y, z] of [
      [1.8, 2.5, 0.4],
      [0.6, 4.5, 1.1],
    ]) {
      const snapped = projectToTreeSurface(x, y, z);
      const a = Math.atan2(z, x);
      expect(Math.hypot(snapped.x, snapped.z)).toBeCloseTo(
        getTreeFoliageRadiusAt(y, a) + TREE_BOUNDS.surfaceOffset,
        3
      );
    }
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

  it('validates and normalizes ornaments across tree, walkway, bench, and wild_edge', () => {
    expect(isValidOrnamentPosition(1.2, 2.5, 1.0)).toBe(true);
    expect(isValidOrnamentPosition(4.35, WALKWAY_BOUNDS.surfaceY, 0)).toBe(true);
    expect(isValidOrnamentPosition(BENCH_SPECS[0].x, BENCH_SPECS[0].seatY, BENCH_SPECS[0].z)).toBe(true);
    expect(isValidOrnamentPosition(0, 0.47, 7.0)).toBe(true);
    expect(isValidOrnamentPosition(15, 0, 0)).toBe(false);

    const treeBasePos = normalizeOrnamentPosition(2.6, 0, 0.2);
    expect(treeBasePos.x).toBeCloseTo(2.6, 3);
    expect(treeBasePos.y).toBeCloseTo(0, 3);
    expect(treeBasePos.z).toBeCloseTo(0.2, 3);

    const benchPos = normalizeOrnamentPosition(
      BENCH_SPECS[0].x,
      BENCH_SPECS[0].seatY + 0.47,
      BENCH_SPECS[0].z
    );
    expect(benchPos.x).toBeCloseTo(BENCH_SPECS[0].x, 3);
    expect(benchPos.y).toBeCloseTo(BENCH_SPECS[0].seatY + 0.47, 3);
    expect(benchPos.z).toBeCloseTo(BENCH_SPECS[0].z, 3);

    const treePos = normalizeOrnamentPosition(1.5, 3.0, 1.5);
    const treeAngle = Math.atan2(1.5, 1.5);
    expect(Math.hypot(treePos.x, treePos.z)).toBeCloseTo(
      getTreeFoliageRadiusAt(3.0, treeAngle) + TREE_BOUNDS.surfaceOffset,
      3
    );
  });

  it('spawns character ornaments on open ground spots and classic ornaments on the tree spiral', () => {
    for (let i = 0; i < 30; i++) {
      const groundPos = computeGroundSpawnPosition(i);
      expect(isValidOrnamentPosition(groundPos.x, groundPos.y, groundPos.z)).toBe(true);
      expect(Math.hypot(groundPos.x, groundPos.z)).toBeGreaterThanOrEqual(4.0);
    }

    const snowmanPos = computeInitialOrnamentPosition(0, 'snowman');
    expect(Math.hypot(snowmanPos.x, snowmanPos.z)).toBeGreaterThan(3.5);

    const baublePos = computeInitialOrnamentPosition(0, 'bauble');
    expect(Math.hypot(baublePos.x, baublePos.z)).toBeLessThan(TREE_BOUNDS.baseRadius + 0.5);

    const paperPos = computeInitialOrnamentPosition(0, 'paper');
    expect(classifyPlacementZone(paperPos.x, paperPos.y, paperPos.z)).toBe('board');

    // Out-of-edge board coordinate snaps cleanly back to the pin area & boardSurfaceZ
    const nearEdge = boardLocalToWorld(
      BULLETIN_BOARD_SPEC.pinHalfWidth + 0.05,
      BULLETIN_BOARD_SPEC.pinHalfHeight + 0.04,
      BULLETIN_BOARD_SPEC.boardSurfaceZ + 0.12
    );
    const normalizedBoard = normalizeOrnamentPosition(nearEdge.x, nearEdge.y, nearEdge.z);
    const localNorm = worldToBoardLocal(normalizedBoard.x, normalizedBoard.y, normalizedBoard.z);
    expect(Math.abs(localNorm.lx)).toBeLessThanOrEqual(BULLETIN_BOARD_SPEC.pinHalfWidth + 0.001);
    expect(Math.abs(localNorm.ly)).toBeLessThanOrEqual(BULLETIN_BOARD_SPEC.pinHalfHeight + 0.001);
    expect(localNorm.lz).toBeCloseTo(BULLETIN_BOARD_SPEC.boardSurfaceZ, 3);

    const gridPos = computeBoardSpawnPosition(7);
    expect(classifyPlacementZone(gridPos.x, gridPos.y, gridPos.z)).toBe('board');
  });
});
