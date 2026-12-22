import { TREE_BOUNDS } from '../config/constants.js';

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

export function projectToTreeSurface(x, y, z) {
  const { minY, maxY, surfaceOffset } = TREE_BOUNDS;
  const clampedY = clamp(y, minY, maxY);
  const angle = x === 0 && z === 0 ? 0 : Math.atan2(z, x);
  const radius = getTreeRadiusAtY(clampedY) + surfaceOffset;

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
  const radius = getTreeRadiusAtY(clampedY) + TREE_BOUNDS.surfaceOffset;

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
