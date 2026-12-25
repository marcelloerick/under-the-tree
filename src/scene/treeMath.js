import {
  BOARD_DEFAULT_ORNAMENT_TYPES,
  GROUND_DEFAULT_ORNAMENT_TYPES,
  TREE_BOUNDS,
  TREE_TIERS,
} from '../config/constants.js';
import {
  BULLETIN_BOARD_SPEC,
  OUTER_PLACEMENT_BOUNDS,
  WALKWAY_BOUNDS,
  boardLocalToWorld,
  classifyPlacementZone,
  findBenchAt,
  isBlockedBySceneProp,
  isBlockedByWildTreeTrunk,
  worldToBoardLocal,
} from './placementLayout.js';

const GOLDEN_ANGLE = 2.399963229728653;

function round4(value) {
  return Math.round(value * 10000) / 10000;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function getTreeRadiusAtY(y) {
  const { minY, maxY, baseRadius, topRadius } = TREE_BOUNDS;
  const clampedY = clamp(y, minY, maxY);
  const t = (clampedY - minY) / (maxY - minY);
  return baseRadius + (topRadius - baseRadius) * t;
}

export function getTreeFoliageRadiusAt(y, angle = 0) {
  const { minY, maxY } = TREE_BOUNDS;
  const clampedY = clamp(y, minY, maxY);
  let maxRadius = -1;

  for (const tier of TREE_TIERS) {
    const bottomY = tier.y - tier.height / 2;
    const topY = tier.y + tier.height / 2;
    if (clampedY >= bottomY && clampedY <= topY) {
      const rBase = tier.radius * ((topY - clampedY) / tier.height);
      const ridge =
        Math.sin(angle * 7 + tier.seed) * 0.09 +
        Math.cos(angle * 13 - tier.seed * 1.7) * 0.05;
      const rTier = Math.max(0.05, rBase * (1 + ridge));
      if (rTier > maxRadius) {
        maxRadius = rTier;
      }
    }
  }

  return maxRadius >= 0 ? maxRadius : getTreeRadiusAtY(clampedY);
}

export function projectToTreeSurface(x, y, z) {
  const { minY, maxY, surfaceOffset } = TREE_BOUNDS;
  const clampedY = clamp(y, minY, maxY);
  const angle = x === 0 && z === 0 ? 0 : Math.atan2(z, x);
  const radius = getTreeFoliageRadiusAt(clampedY, angle) + surfaceOffset;

  return {
    x: round4(Math.cos(angle) * radius),
    y: round4(clampedY),
    z: round4(Math.sin(angle) * radius),
  };
}

export function computeSpiralPosition(index) {
  const safeIndex = Math.max(0, Math.floor(Number(index) || 0));
  const { minY, maxY } = TREE_BOUNDS;

  // Distribusi vertikal merata & berulang halus bahkan untuk 200+ ornamen.
  // Mengisi dari tengah-bawah ke atas dengan pergeseran fasa per putaran.
  const cycleSize = 36;
  const cycle = Math.floor(safeIndex / cycleSize);
  const posInCycle = safeIndex % cycleSize;
  const frac = (posInCycle + 0.5) / cycleSize;

  // Sedikit offset vertikal agar ornamen di siklus berikutnya tidak menumpuk
  const offset = ((cycle * 0.37) % 1) * ((maxY - minY) / cycleSize);
  const rawY = minY + 0.25 + frac * (maxY - minY - 0.55) + offset;
  const clampedY = clamp(rawY, minY + 0.15, maxY - 0.15);

  // Gunakan golden angle agar sebaran horizontal alami dan seimbang
  const angle = safeIndex * GOLDEN_ANGLE + cycle * 0.52;
  const radius = getTreeFoliageRadiusAt(clampedY, angle) + TREE_BOUNDS.surfaceOffset;

  return {
    x: round4(Math.cos(angle) * radius),
    y: round4(clampedY),
    z: round4(Math.sin(angle) * radius),
  };
}

export function isValidTreePosition(x, y, z) {
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    typeof z !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z)
  ) {
    return false;
  }

  const { minY, maxY, baseRadius } = TREE_BOUNDS;
  if (y < minY - 0.2 || y > maxY + 0.2) {
    return false;
  }

  const horizontalRadius = Math.hypot(x, z);
  return horizontalRadius >= 0 && horizontalRadius <= baseRadius + 0.8;
}

export function isValidOrnamentPosition(x, y, z) {
  return classifyPlacementZone(x, y, z) !== null;
}

export function normalizeOrnamentPosition(x, y, z) {
  const zone = classifyPlacementZone(x, y, z);
  if (zone === 'board') {
    const local = worldToBoardLocal(x, y, z);
    const lx = clamp(local.lx, -BULLETIN_BOARD_SPEC.pinHalfWidth, BULLETIN_BOARD_SPEC.pinHalfWidth);
    const ly = clamp(local.ly, -BULLETIN_BOARD_SPEC.pinHalfHeight, BULLETIN_BOARD_SPEC.pinHalfHeight);
    return boardLocalToWorld(lx, ly, BULLETIN_BOARD_SPEC.boardSurfaceZ);
  }
  if (zone === 'tree_base') {
    return {
      x: round4(x),
      y: round4(clamp(y, 0, 0.82)),
      z: round4(z),
    };
  }
  if (zone === 'walkway' || zone === 'bench' || zone === 'wild_edge') {
    return {
      x: round4(x),
      y: round4(clamp(y, 0, OUTER_PLACEMENT_BOUNDS.maxY)),
      z: round4(z),
    };
  }
  return projectToTreeSurface(x, y, z);
}

export function computeGroundSpawnPosition(index) {
  const safeIndex = Math.max(0, Math.floor(Number(index) || 0));
  const useWalkway = safeIndex % 2 === 0;
  const radius = useWalkway ? 4.35 : 6.9;
  const y = useWalkway ? WALKWAY_BOUNDS.surfaceY : 0;

  for (let step = 0; step < 32; step++) {
    const angle = safeIndex * GOLDEN_ANGLE + step * 0.41;
    const x = round4(Math.cos(angle) * radius);
    const z = round4(Math.sin(angle) * radius);
    if (
      !findBenchAt(x, z, 0.25) &&
      !isBlockedByWildTreeTrunk(x, z) &&
      !isBlockedBySceneProp(x, z)
    ) {
      return { x, y: round4(y), z };
    }
  }

  // Guaranteed open fallback on walkway
  return { x: 4.35, y: round4(WALKWAY_BOUNDS.surfaceY), z: 0 };
}

export function computeBoardSpawnPosition(index) {
  const safeIndex = Math.max(0, Math.floor(Number(index) || 0));
  const cols = 8;
  const rows = 4;
  const slot = safeIndex % (cols * rows);
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  const cellX = ((col + 0.5) / cols - 0.5) * (BULLETIN_BOARD_SPEC.pinHalfWidth * 1.9);
  const cellY = (0.5 - (row + 0.5) / rows) * (BULLETIN_BOARD_SPEC.pinHalfHeight * 1.85);
  const jitterX = Math.sin(safeIndex * 2.3 + 0.7) * 0.045;
  const jitterY = Math.cos(safeIndex * 1.9 + 0.3) * 0.04;
  const lx = clamp(cellX + jitterX, -BULLETIN_BOARD_SPEC.pinHalfWidth, BULLETIN_BOARD_SPEC.pinHalfWidth);
  const ly = clamp(cellY + jitterY, -BULLETIN_BOARD_SPEC.pinHalfHeight, BULLETIN_BOARD_SPEC.pinHalfHeight);
  return boardLocalToWorld(lx, ly, BULLETIN_BOARD_SPEC.boardSurfaceZ);
}

export function computeInitialOrnamentPosition(index, ornamentType) {
  if (BOARD_DEFAULT_ORNAMENT_TYPES.has(ornamentType)) {
    return computeBoardSpawnPosition(index);
  }
  if (GROUND_DEFAULT_ORNAMENT_TYPES.has(ornamentType)) {
    return computeGroundSpawnPosition(index);
  }
  return computeSpiralPosition(index);
}
