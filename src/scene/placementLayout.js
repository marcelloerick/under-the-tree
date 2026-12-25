import { TREE_BOUNDS } from '../config/constants.js';

export const FLAT_CLEARING_RADIUS = 10.5;

export const INNER_SNOW_BOUNDS = {
  minRadius: 0.72,
  maxRadius: 3.55,
  surfaceY: 0,
};

export const FLOOR_GIFT_SPECS = [
  { pos: [1.45, 0, 1.15], rot: 0.35, size: [0.68, 0.52, 0.62], box: 0xc93b4b, ribbon: 0xf4c430 },
  { pos: [-1.35, 0, 1.25], rot: -0.4, size: [0.74, 0.44, 0.58], box: 0x265f82, ribbon: 0xf8f9fa },
  { pos: [0.25, 0, 1.72], rot: 0.15, size: [0.54, 0.48, 0.54], box: 0xd9a441, ribbon: 0xb83232 },
  { pos: [-0.45, 0, -1.62], rot: 0.8, size: [0.72, 0.56, 0.65], box: 0x2c6e49, ribbon: 0xe63946 },
  { pos: [1.62, 0, -0.78], rot: -0.65, size: [0.58, 0.42, 0.58], box: 0x7b4c96, ribbon: 0xf4c430 },
  { pos: [-1.72, 0, -0.42], rot: 0.2, size: [0.62, 0.5, 0.52], box: 0xd46a4e, ribbon: 0xfff5e4 },
  { pos: [1.05, 0, 1.62], rot: -0.25, size: [0.42, 0.34, 0.42], box: 0x2ec4b6, ribbon: 0xf8f9fa },
];

export const WALKWAY_BOUNDS = {
  innerRadius: 3.6,
  outerRadius: 5.1,
  surfaceY: 0.1,
  plankCount: 64,
};

export const WILD_EDGE_BOUNDS = {
  innerRadius: 5.1,
  outerRadius: 8.4,
  surfaceY: 0,
};

export const OUTER_PLACEMENT_BOUNDS = {
  minRadius: 3.35,
  maxRadius: 8.55,
  minY: -0.02,
  maxY: 1.45,
};

export const SNOWMAN_NOSE_LOCAL_OFFSET = {
  x: 0,
  y: 0.47,
  z: 0.145,
};

function round4(value) {
  return Math.round(value * 10000) / 10000;
}

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getGroundHeight(x, z) {
  const dist = Math.hypot(x, z);
  if (dist <= FLAT_CLEARING_RADIUS) {
    return 0;
  }
  const excess = dist - FLAT_CLEARING_RADIUS;
  const blend = Math.min(1, excess / 2.2);
  return (
    blend *
    (Math.sin(x * 0.32) * 0.16 +
      Math.cos(z * 0.29) * 0.16 +
      Math.min(1.6, excess * 0.055))
  );
}

const BENCH_ANGLES = [Math.PI * 0.25, Math.PI * 1.25, Math.PI * 1.75];
const BENCH_RADIUS = 5.65;

export const BENCH_SPECS = BENCH_ANGLES.map((angle, idx) => {
  const x = round4(Math.cos(angle) * BENCH_RADIUS);
  const z = round4(Math.sin(angle) * BENCH_RADIUS);
  return {
    id: `bench-${idx + 1}`,
    angle,
    x,
    z,
    // Maps local +Z inward toward (0, 0, 0) in Three.js Y-up right-handed coordinates.
    rotationY: Math.atan2(-x, -z),
    width: 1.65,
    depth: 0.54,
    seatY: 0.5,
    backrestTopY: 0.98,
    seatSafeWidth: 1.06,
    seatSafeDepth: 0.28,
    seatSafeCenterZ: 0.05,
  };
});

export const CAMPFIRE_SPEC = {
  id: 'campfire',
  angle: Math.PI * 0.75,
  x: round4(Math.cos(Math.PI * 0.75) * 5.45),
  z: round4(Math.sin(Math.PI * 0.75) * 5.45),
  rotationY: Math.atan2(
    -round4(Math.cos(Math.PI * 0.75) * 5.45),
    -round4(Math.sin(Math.PI * 0.75) * 5.45)
  ),
  surfaceY: 0.01,
  radius: 0.78,
  gapHalfAngle: 0.44,
};

export const CAMPFIRE_LOG_SEATS = [
  {
    id: 'campfire-log-1',
    x: -4.92,
    z: 4.46,
    rotationY: Math.atan2(CAMPFIRE_SPEC.x - -4.92, CAMPFIRE_SPEC.z - 4.46),
    width: 1.15,
    depth: 0.34,
    seatY: 0.34,
  },
  {
    id: 'campfire-log-2',
    x: -3.22,
    z: 4.96,
    rotationY: Math.atan2(CAMPFIRE_SPEC.x - -3.22, CAMPFIRE_SPEC.z - 4.96),
    width: 1.15,
    depth: 0.34,
    seatY: 0.34,
  },
];

export const GRAMOPHONE_SPEC = {
  id: 'gramophone',
  angle: 0.19,
  x: 5.88,
  z: 1.14,
  rotationY: -0.95,
  blockRadius: 0.62,
};

export const SLEIGH_SCENE_SPEC = {
  anchorX: -7.4,
  anchorZ: -0.1,
  blockRect: {
    minX: -9.2,
    maxX: -5.5,
    minZ: -3.4,
    maxZ: 2.9,
  },
};

export const NATIVITY_SCENE_SPEC = {
  id: 'nativity-creche',
  x: 19.2,
  z: -8.2,
  rotationY: -0.98,
  blockRect: {
    minX: 14.5,
    maxX: 25.5,
    minZ: -13.5,
    maxZ: -3.5,
  },
};

export const WISE_MEN_MOUND_SPEC = {
  id: 'wise-men-mound',
  x: 16.5,
  z: 22.5,
  rotationY: Math.atan2(NATIVITY_SCENE_SPEC.x - 16.5, NATIVITY_SCENE_SPEC.z - 22.5),
  blockRect: {
    minX: 6.5,
    maxX: 26.5,
    minZ: 12.5,
    maxZ: 32.5,
  },
};

export const BULLETIN_BOARD_SPEC = {
  id: 'bulletin-board',
  x: 0,
  z: 7.65,
  // Local +Z menghadap lurus ke arah pohon utama & jalan setapak batu (0, 0, 0)
  rotationY: Math.PI,
  boardWidth: 3.3,
  boardHeight: 1.88,
  boardCenterY: 1.78,
  boardSurfaceZ: 0.095,
  pinHalfWidth: 1.52,
  pinHalfHeight: 0.82,
  blockHalfWidth: 1.88,
  blockHalfDepth: 0.52,
};

export function worldToBoardLocal(x, y, z) {
  const spec = BULLETIN_BOARD_SPEC;
  const dx = x - spec.x;
  const dz = z - spec.z;
  const cos = Math.cos(spec.rotationY);
  const sin = Math.sin(spec.rotationY);
  return {
    lx: dx * cos - dz * sin,
    ly: y - spec.boardCenterY,
    lz: dx * sin + dz * cos,
  };
}

export function boardLocalToWorld(lx, ly, lz = BULLETIN_BOARD_SPEC.boardSurfaceZ) {
  const spec = BULLETIN_BOARD_SPEC;
  const cos = Math.cos(spec.rotationY);
  const sin = Math.sin(spec.rotationY);
  return {
    x: round4(spec.x + lx * cos + lz * sin),
    y: round4(spec.boardCenterY + ly),
    z: round4(spec.z - lx * sin + lz * cos),
  };
}

export function isOnBulletinBoard(x, y, z, padding = 0.08) {
  const spec = BULLETIN_BOARD_SPEC;
  const { lx, ly, lz } = worldToBoardLocal(x, y, z);
  return (
    Math.abs(lx) <= spec.pinHalfWidth + padding &&
    Math.abs(ly) <= spec.pinHalfHeight + padding &&
    Math.abs(lz - spec.boardSurfaceZ) <= 0.24
  );
}

function generateWildTrees() {
  const rng = createMulberry32(20261225);
  const trees = [];
  const minSpacing = 2.6;

  function placeRing({ count, minR, maxR, minH, maxH, minBaseR, maxBaseR, minTrunk, maxTrunk, prefix }) {
    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2;
      let chosen = null;

      for (let attempt = 0; attempt < 24; attempt++) {
        const jitterScale = attempt === 0 ? 0.26 : 0.48;
        const angle = baseAngle + (rng() - 0.5) * jitterScale * ((Math.PI * 2) / count) * 2;
        const radius = minR + rng() * (maxR - minR);
        const x = round4(Math.cos(angle) * radius);
        const z = round4(Math.sin(angle) * radius);

        const tooClose = trees.some((t) => Math.hypot(x - t.x, z - t.z) < minSpacing);
        if (!tooClose) {
          chosen = { x, z };
          break;
        }
        if (!chosen && attempt === 23) {
          chosen = { x, z };
        }
      }

      const height = round4(minH + rng() * (maxH - minH));
      const baseRadius = round4(minBaseR + rng() * (maxBaseR - minBaseR));
      const trunkRadius = round4(minTrunk + rng() * (maxTrunk - minTrunk));
      const rotY = round4(rng() * Math.PI * 2);
      const seed = round4(rng() * 100);

      trees.push({
        id: `${prefix}-${i + 1}`,
        x: chosen.x,
        z: chosen.z,
        y: round4(getGroundHeight(chosen.x, chosen.z)),
        height,
        baseRadius,
        trunkRadius,
        tiers: 4,
        rotY,
        seed,
      });
    }
  }

  placeRing({
    count: 10,
    minR: 8.7,
    maxR: 10.6,
    minH: 3.8,
    maxH: 5.6,
    minBaseR: 1.35,
    maxBaseR: 1.85,
    minTrunk: 0.24,
    maxTrunk: 0.34,
    prefix: 'wild-inner',
  });

  placeRing({
    count: 8,
    minR: 11.8,
    maxR: 16.0,
    minH: 4.4,
    maxH: 6.4,
    minBaseR: 1.55,
    maxBaseR: 2.15,
    minTrunk: 0.28,
    maxTrunk: 0.38,
    prefix: 'wild-outer',
  });

  return trees;
}

export const WILD_TREES = generateWildTrees();

export function findBenchAt(x, z, padding = 0.08) {
  const allSeats = [...BENCH_SPECS, ...CAMPFIRE_LOG_SEATS];
  for (const bench of allSeats) {
    const dx = x - bench.x;
    const dz = z - bench.z;
    const cos = Math.cos(bench.rotationY);
    const sin = Math.sin(bench.rotationY);
    // Inverse of Three.js Y-rotation: world (x = lx*cos + lz*sin, z = -lx*sin + lz*cos)
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    if (
      Math.abs(localX) <= bench.width / 2 + padding &&
      Math.abs(localZ) <= bench.depth / 2 + padding
    ) {
      return bench;
    }
  }
  return null;
}

export function isBlockedByWildTreeTrunk(x, z) {
  return WILD_TREES.some(
    (tree) => Math.hypot(x - tree.x, z - tree.z) < tree.trunkRadius + 0.35
  );
}

export function isBlockedBySceneProp(x, z) {
  if (Math.hypot(x - CAMPFIRE_SPEC.x, z - CAMPFIRE_SPEC.z) < CAMPFIRE_SPEC.radius) {
    return true;
  }
  if (Math.hypot(x - GRAMOPHONE_SPEC.x, z - GRAMOPHONE_SPEC.z) < GRAMOPHONE_SPEC.blockRadius) {
    return true;
  }
  const { minX, maxX, minZ, maxZ } = SLEIGH_SCENE_SPEC.blockRect;
  if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
    return true;
  }
  const nat = NATIVITY_SCENE_SPEC.blockRect;
  if (x >= nat.minX && x <= nat.maxX && z >= nat.minZ && z <= nat.maxZ) {
    return true;
  }
  const mound = WISE_MEN_MOUND_SPEC.blockRect;
  if (x >= mound.minX && x <= mound.maxX && z >= mound.minZ && z <= mound.maxZ) {
    return true;
  }
  const boardLocal = worldToBoardLocal(x, 0, z);
  if (
    Math.abs(boardLocal.lx) <= BULLETIN_BOARD_SPEC.blockHalfWidth &&
    Math.abs(boardLocal.lz) <= BULLETIN_BOARD_SPEC.blockHalfDepth
  ) {
    return true;
  }
  return false;
}

export function isBlockedByFloorGift(x, z) {
  return FLOOR_GIFT_SPECS.some((gift) => {
    const halfFootprint = Math.hypot(gift.size[0], gift.size[2]) * 0.45 + 0.16;
    return Math.hypot(x - gift.pos[0], z - gift.pos[2]) < halfFootprint;
  });
}

export function classifyPlacementZone(x, y, z) {
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    typeof z !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z)
  ) {
    return null;
  }

  const r = Math.hypot(x, z);

  if (isOnBulletinBoard(x, y, z)) {
    return 'board';
  }

  if (
    r <= TREE_BOUNDS.baseRadius + 0.8 &&
    y >= TREE_BOUNDS.minY - 0.2 &&
    y <= TREE_BOUNDS.maxY + 0.2
  ) {
    return 'tree';
  }

  if (
    r >= INNER_SNOW_BOUNDS.minRadius &&
    r <= INNER_SNOW_BOUNDS.maxRadius &&
    y >= OUTER_PLACEMENT_BOUNDS.minY &&
    y <= 0.82 &&
    !isBlockedByFloorGift(x, z)
  ) {
    return 'tree_base';
  }

  if (
    r >= OUTER_PLACEMENT_BOUNDS.minRadius &&
    r <= OUTER_PLACEMENT_BOUNDS.maxRadius &&
    y >= OUTER_PLACEMENT_BOUNDS.minY &&
    y <= OUTER_PLACEMENT_BOUNDS.maxY &&
    !isBlockedByWildTreeTrunk(x, z) &&
    !isBlockedBySceneProp(x, z)
  ) {
    if (findBenchAt(x, z, 0.14) && y >= 0.32) {
      return 'bench';
    }
    if (r >= WALKWAY_BOUNDS.innerRadius - 0.15 && r <= WALKWAY_BOUNDS.outerRadius + 0.15) {
      return 'walkway';
    }
    return 'wild_edge';
  }

  return null;
}
