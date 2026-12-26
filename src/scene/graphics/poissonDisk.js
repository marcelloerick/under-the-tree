/**
 * Deterministic Bridson 2D Poisson Disk Sampling with spatial grid acceleration.
 * Produces well-spaced, organic blue-noise point distributions for flora placement.
 */

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runBridson2D({
  width,
  height,
  minDist,
  k = 30,
  seed = 2026,
  filter = null,
  pickInitial = null,
} = {}) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    !Number.isFinite(minDist) ||
    width <= 0 ||
    height <= 0 ||
    minDist <= 0 ||
    k <= 0
  ) {
    return [];
  }

  const rand = createMulberry32(seed);
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const minDistSq = minDist * minDist;
  const cellSize = minDist / Math.SQRT2;
  const cols = Math.max(1, Math.ceil(width / cellSize));
  const rows = Math.max(1, Math.ceil(height / cellSize));
  const grid = new Int32Array(cols * rows);
  grid.fill(-1);

  const points = [];
  const active = [];

  const toGridX = (x) => Math.min(cols - 1, Math.max(0, Math.floor((x + halfW) / cellSize)));
  const toGridZ = (z) => Math.min(rows - 1, Math.max(0, Math.floor((z + halfH) / cellSize)));

  const inBounds = (x, z) => x >= -halfW && x <= halfW && z >= -halfH && z <= halfH;

  const isValidCandidate = (x, z) => {
    if (!inBounds(x, z)) return false;
    if (filter && !filter(x, z)) return false;

    const gx = toGridX(x);
    const gz = toGridZ(z);
    const minGX = Math.max(0, gx - 2);
    const maxGX = Math.min(cols - 1, gx + 2);
    const minGZ = Math.max(0, gz - 2);
    const maxGZ = Math.min(rows - 1, gz + 2);

    for (let rz = minGZ; rz <= maxGZ; rz++) {
      const rowOffset = rz * cols;
      for (let cx = minGX; cx <= maxGX; cx++) {
        const idx = grid[rowOffset + cx];
        if (idx === -1) continue;
        const p = points[idx];
        const dx = x - p.x;
        const dz = z - p.z;
        if (dx * dx + dz * dz < minDistSq) {
          return false;
        }
      }
    }
    return true;
  };

  const addPoint = (x, z) => {
    const idx = points.length;
    points.push({ x, z });
    active.push(idx);
    grid[toGridZ(z) * cols + toGridX(x)] = idx;
  };

  // Pick a valid initial seed point (respecting bounds and optional filter).
  const maxSeedAttempts = Math.max(96, k * 10);
  let seeded = false;
  for (let attempt = 0; attempt < maxSeedAttempts; attempt++) {
    const candidate = pickInitial
      ? pickInitial(rand)
      : {
          x: (rand() - 0.5) * width,
          z: (rand() - 0.5) * height,
        };
    if (!candidate) continue;
    if (isValidCandidate(candidate.x, candidate.z)) {
      addPoint(candidate.x, candidate.z);
      seeded = true;
      break;
    }
  }

  if (!seeded) {
    return [];
  }

  // Standard Bridson active-list expansion.
  const TWO_PI = Math.PI * 2;
  while (active.length > 0) {
    const activePos = Math.floor(rand() * active.length);
    const base = points[active[activePos]];
    let found = false;

    for (let i = 0; i < k; i++) {
      const angle = rand() * TWO_PI;
      const dist = minDist * (1 + rand());
      const x = base.x + Math.cos(angle) * dist;
      const z = base.z + Math.sin(angle) * dist;

      if (isValidCandidate(x, z)) {
        addPoint(x, z);
        found = true;
        break;
      }
    }

    if (!found) {
      const last = active.pop();
      if (activePos < active.length) {
        active[activePos] = last;
      }
    }
  }

  return points;
}

/**
 * Sample 2D Poisson-disk points centered around (0, 0).
 * Returned points satisfy x ∈ [-width/2, width/2], z ∈ [-height/2, height/2].
 */
export function samplePoissonDisk2D({
  width,
  height,
  minDist,
  k = 30,
  seed = 2026,
  filter = null,
} = {}) {
  return runBridson2D({ width, height, minDist, k, seed, filter });
}

/**
 * Sample 2D Poisson-disk points strictly within an annular ring [minR, maxR].
 * Returns array of { x, z, radius, angle }.
 */
export function samplePoissonRing({
  minR,
  maxR,
  minDist,
  k = 30,
  seed = 2026,
  filter = null,
} = {}) {
  if (
    !Number.isFinite(minR) ||
    !Number.isFinite(maxR) ||
    !Number.isFinite(minDist) ||
    maxR <= 0 ||
    minR > maxR ||
    minDist <= 0 ||
    k <= 0
  ) {
    return [];
  }

  const innerR = Math.max(0, minR);
  const innerRSq = innerR * innerR;
  const outerRSq = maxR * maxR;
  const diameter = maxR * 2;
  const TWO_PI = Math.PI * 2;

  const ringFilter = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < innerR || r > maxR) return false;
    return filter ? Boolean(filter(x, z)) : true;
  };

  const pickInitial = (rand) => {
    const r = Math.sqrt(innerRSq + rand() * (outerRSq - innerRSq));
    const angle = rand() * TWO_PI;
    return {
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
    };
  };

  const pts = runBridson2D({
    width: diameter,
    height: diameter,
    minDist,
    k,
    seed,
    filter: ringFilter,
    pickInitial,
  });

  return pts.map((p) => ({
    x: p.x,
    z: p.z,
    radius: Math.hypot(p.x, p.z),
    angle: Math.atan2(p.z, p.x),
  }));
}
