import { describe, expect, it } from 'vitest';
import {
  BENCH_SPECS,
  BULLETIN_BOARD_SPEC,
  CAMPFIRE_LOG_SEATS,
  CAMPFIRE_SPEC,
  FLAT_CLEARING_RADIUS,
  FLOOR_GIFT_SPECS,
  GRAMOPHONE_SPEC,
  NATIVITY_SCENE_SPEC,
  OUTER_PLACEMENT_BOUNDS,
  SLEIGH_SCENE_SPEC,
  WALKWAY_BOUNDS,
  WILD_TREES,
  WISE_MEN_MOUND_SPEC,
  boardLocalToWorld,
  classifyPlacementZone,
  findBenchAt,
  getGroundHeight,
  isBlockedByFloorGift,
  isBlockedBySceneProp,
  isBlockedByWildTreeTrunk,
} from '../src/scene/placementLayout.js';

describe('placementLayout', () => {
  it('keeps clearing completely flat up to FLAT_CLEARING_RADIUS and rises smoothly beyond', () => {
    expect(FLAT_CLEARING_RADIUS).toBeGreaterThan(OUTER_PLACEMENT_BOUNDS.maxRadius);

    expect(getGroundHeight(0, 0)).toBe(0);
    expect(getGroundHeight(4.5, 0)).toBe(0);
    expect(getGroundHeight(OUTER_PLACEMENT_BOUNDS.maxRadius, 0)).toBe(0);
    expect(getGroundHeight(0, OUTER_PLACEMENT_BOUNDS.maxRadius)).toBe(0);
    expect(getGroundHeight(FLAT_CLEARING_RADIUS, 0)).toBe(0);
    expect(getGroundHeight(0, FLAT_CLEARING_RADIUS)).toBe(0);

    for (const bench of BENCH_SPECS) {
      expect(getGroundHeight(bench.x, bench.z)).toBe(0);
    }

    const farHeight = getGroundHeight(18, 12);
    expect(Number.isFinite(farHeight)).toBe(true);
    expect(farHeight).not.toBe(0);
  });

  it('generates 18 deterministic wild pine trees with valid geometry', () => {
    expect(WILD_TREES).toHaveLength(18);
    for (const tree of WILD_TREES) {
      const dist = Math.hypot(tree.x, tree.z);
      expect(dist).toBeGreaterThanOrEqual(8.5);
      expect(tree.height).toBeGreaterThan(3.5);
      expect(tree.baseRadius).toBeGreaterThan(1.2);
      expect(tree.trunkRadius).toBeGreaterThan(0.2);
      expect(tree.y).toBeCloseTo(getGroundHeight(tree.x, tree.z), 3);
    }
  });

  it('rotates bench hit detection accurately using Three.js Y-rotation convention', () => {
    expect(BENCH_SPECS).toHaveLength(3);
    for (const bench of BENCH_SPECS) {
      // Bench center must hit itself
      expect(findBenchAt(bench.x, bench.z)?.id).toBe(bench.id);

      // Local +Z should map inward toward the origin (0, 0, 0)
      const cos = Math.cos(bench.rotationY);
      const sin = Math.sin(bench.rotationY);
      const frontX = bench.x + 0.15 * sin;
      const frontZ = bench.z + 0.15 * cos;
      expect(Math.hypot(frontX, frontZ)).toBeLessThan(Math.hypot(bench.x, bench.z));
      expect(findBenchAt(frontX, frontZ)?.id).toBe(bench.id);

      // Offset along local X within half-width should hit, outside should miss
      const sideInX = bench.x + 0.65 * cos;
      const sideInZ = bench.z - 0.65 * sin;
      expect(findBenchAt(sideInX, sideInZ)?.id).toBe(bench.id);

      const sideOutX = bench.x + 1.25 * cos;
      const sideOutZ = bench.z - 1.25 * sin;
      expect(findBenchAt(sideOutX, sideOutZ)).toBeNull();
    }
  });

  it('blocks placements colliding with wild tree trunks', () => {
    const innerTree = WILD_TREES[0];
    expect(isBlockedByWildTreeTrunk(innerTree.x, innerTree.z)).toBe(true);
    expect(isBlockedByWildTreeTrunk(0, 0)).toBe(false);
    expect(isBlockedByWildTreeTrunk(4.35, 0)).toBe(false);
  });

  it('blocks placements overlapping campfire, gramophone, and sleigh scene', () => {
    expect(isBlockedBySceneProp(CAMPFIRE_SPEC.x, CAMPFIRE_SPEC.z)).toBe(true);
    expect(classifyPlacementZone(CAMPFIRE_SPEC.x, 0.2, CAMPFIRE_SPEC.z)).toBeNull();

    expect(isBlockedBySceneProp(GRAMOPHONE_SPEC.x, GRAMOPHONE_SPEC.z)).toBe(true);
    expect(classifyPlacementZone(GRAMOPHONE_SPEC.x, 0.1, GRAMOPHONE_SPEC.z)).toBeNull();

    expect(
      isBlockedBySceneProp(SLEIGH_SCENE_SPEC.anchorX, SLEIGH_SCENE_SPEC.anchorZ)
    ).toBe(true);
    expect(
      classifyPlacementZone(SLEIGH_SCENE_SPEC.anchorX, 0, SLEIGH_SCENE_SPEC.anchorZ)
    ).toBeNull();

    expect(
      isBlockedBySceneProp(NATIVITY_SCENE_SPEC.x, NATIVITY_SCENE_SPEC.z)
    ).toBe(true);
    expect(
      classifyPlacementZone(NATIVITY_SCENE_SPEC.x, 0, NATIVITY_SCENE_SPEC.z)
    ).toBeNull();

    expect(
      isBlockedBySceneProp(WISE_MEN_MOUND_SPEC.x, WISE_MEN_MOUND_SPEC.z)
    ).toBe(true);
    expect(
      classifyPlacementZone(WISE_MEN_MOUND_SPEC.x, 0, WISE_MEN_MOUND_SPEC.z)
    ).toBeNull();

    // Bulletin board footprint blocks ground placement, while its corkboard face is zone 'board'
    expect(
      isBlockedBySceneProp(BULLETIN_BOARD_SPEC.x, BULLETIN_BOARD_SPEC.z)
    ).toBe(true);
    expect(
      classifyPlacementZone(BULLETIN_BOARD_SPEC.x, 0, BULLETIN_BOARD_SPEC.z)
    ).toBeNull();
    const pinSpot = boardLocalToWorld(0.3, -0.1);
    expect(classifyPlacementZone(pinSpot.x, pinSpot.y, pinSpot.z)).toBe('board');

    expect(isBlockedBySceneProp(4.35, 0)).toBe(false);

    // Wooden campfire log seats are valid bench placements
    for (const log of CAMPFIRE_LOG_SEATS) {
      expect(findBenchAt(log.x, log.z)?.id).toBe(log.id);
      expect(classifyPlacementZone(log.x, log.seatY, log.z)).toBe('bench');
    }
  });

  it('classifies tree, walkway, bench, wild_edge, and rejects invalid coordinates', () => {
    expect(classifyPlacementZone(1.2, 2.5, 1.0)).toBe('tree');
    expect(classifyPlacementZone(4.35, WALKWAY_BOUNDS.surfaceY, 0)).toBe('walkway');

    const b = BENCH_SPECS[0];
    expect(classifyPlacementZone(b.x, b.seatY, b.z)).toBe('bench');
    // Carrot mounted on a snowman sitting on a bench
    expect(classifyPlacementZone(b.x, b.seatY + 0.47, b.z)).toBe('bench');

    expect(classifyPlacementZone(0, 0, 7.0)).toBe('wild_edge');
    expect(classifyPlacementZone(0, 0.47, 7.0)).toBe('wild_edge');

    // Open snow beneath tree inside stone ring is allowed ('tree_base')
    expect(classifyPlacementZone(2.8, 0.1, 0)).toBe('tree_base');
    // Tree trunk center and decorative floor gift centers are blocked
    expect(classifyPlacementZone(0, 0, 0)).toBeNull();
    const firstGift = FLOOR_GIFT_SPECS[0];
    expect(isBlockedByFloorGift(firstGift.pos[0], firstGift.pos[2])).toBe(true);
    expect(classifyPlacementZone(firstGift.pos[0], 0, firstGift.pos[2])).toBeNull();

    // Out-of-bounds rejections
    expect(classifyPlacementZone(12, 0, 0)).toBeNull();
    expect(classifyPlacementZone(4.35, 2.5, 0)).toBeNull();
    expect(classifyPlacementZone(NaN, 0, 4.35)).toBeNull();
  });
});
