import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, periodX, periodY, seed) {
  const x = ((ix % periodX) + periodX) % periodX;
  const y = ((iy % periodY) + periodY) % periodY;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function periodicValueNoise(u, v, freqX, freqY, seed) {
  const fx = u * freqX;
  const fy = v * freqY;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = smoothstep(fx - ix);
  const ty = smoothstep(fy - iy);

  const n00 = hash2D(ix, iy, freqX, freqY, seed);
  const n10 = hash2D(ix + 1, iy, freqX, freqY, seed);
  const n01 = hash2D(ix, iy + 1, freqX, freqY, seed);
  const n11 = hash2D(ix + 1, iy + 1, freqX, freqY, seed);

  return lerp(lerp(n00, n10, tx), lerp(n01, n11, tx), ty);
}

function periodicFbm(u, v, baseFreqX, baseFreqY, octaves, seed, lacunarity = 2, gain = 0.5) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;

  for (let i = 0; i < octaves; i += 1) {
    sum += periodicValueNoise(u, v, fx, fy, seed + i * 97) * amp;
    norm += amp;
    fx *= lacunarity;
    fy *= lacunarity;
    amp *= gain;
  }

  return norm > 0 ? sum / norm : 0;
}

function periodicRidgedFbm(u, v, baseFreqX, baseFreqY, octaves, seed, lacunarity = 2, gain = 0.5) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;

  for (let i = 0; i < octaves; i += 1) {
    const n = periodicValueNoise(u, v, fx, fy, seed + i * 131);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += ridge * ridge * amp;
    norm += amp;
    fx *= lacunarity;
    fy *= lacunarity;
    amp *= gain;
  }

  return norm > 0 ? sum / norm : 0;
}

function makeDataTexture(data, size, colorSpace = THREE.NoColorSpace) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = colorSpace;
  texture.needsUpdate = true;
  return texture;
}

function heightFieldToNormalData(height, size, strength = 2.0) {
  const data = new Uint8Array(size * size * 4);
  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Sobel gradient for smooth tileable normals
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(clamp01((-dx * invLen) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(clamp01((-dy * invLen) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(clamp01((dz * invLen) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  return data;
}

function grayscaleFieldToData(field, size) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const v = Math.round(clamp01(field[i]) * 255);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  return data;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, py - ay);
  const t = clamp01(((px - ax) * abx + (py - ay) * aby) / lenSq);
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

export function createTurbulenceTexture(size = 128, seed = 42) {
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const r1 = periodicRidgedFbm(u, v, 4, 4, 5, seed);
      const r2 = periodicRidgedFbm(u + 0.17 * r1, v + 0.13 * r1, 6, 6, 4, seed + 503);
      const val = clamp01(r1 * 0.55 + r2 * 0.45);
      const byte = Math.round(val * 255);
      const idx = (y * size + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }

  return makeDataTexture(data, size, THREE.NoColorSpace);
}

export function createFoliageAlphaMaskTexture(size = 128) {
  const data = new Uint8Array(size * size * 4);
  const rng = mulberry32(9187);

  // Precompute deterministic pine needle frond segments radiating from central stem
  const segments = [
    // Main central twig stem
    { ax: 0.5, ay: 0.04, bx: 0.5, by: 0.96, width: 0.022 },
  ];

  const rows = 20;
  for (let i = 0; i < rows; i += 1) {
    const t = i / (rows - 1);
    const stemY = 0.09 + t * 0.82;
    const envelope = Math.sin(clamp01(t * 0.95 + 0.05) * Math.PI);
    const reach = (0.14 + 0.31 * envelope) * (0.85 + rng() * 0.3);
    const lift = 0.07 + 0.05 * t;

    for (const side of [-1, 1]) {
      const jitterY = (rng() - 0.5) * 0.025;
      const needleLen = reach * (0.86 + rng() * 0.24);
      const ax = 0.5;
      const ay = stemY + jitterY;
      const bx = 0.5 + side * needleLen;
      const by = clamp01(ay + lift + (rng() - 0.5) * 0.03);
      segments.push({ ax, ay, bx, by, width: 0.017 + 0.008 * (1 - t) });

      // Sub-needles branching slightly off main lateral needle
      if (needleLen > 0.16) {
        const subAx = lerp(ax, bx, 0.45);
        const subAy = lerp(ay, by, 0.45);
        const subBx = clamp01(subAx + side * needleLen * 0.36);
        const subBy = clamp01(subAy + 0.07 + rng() * 0.025);
        segments.push({ ax: subAx, ay: subAy, bx: subBx, by: subBy, width: 0.013 });
      }
    }
  }

  for (let y = 0; y < size; y += 1) {
    const py = (y + 0.5) / size;
    for (let x = 0; x < size; x += 1) {
      const px = (x + 0.5) / size;
      let mask = 0;

      for (let s = 0; s < segments.length; s += 1) {
        const seg = segments[s];
        const d = distToSegment(px, py, seg.ax, seg.ay, seg.bx, seg.by);
        const edge = 1 - clamp01((d - seg.width * 0.5) / (seg.width * 0.9));
        if (edge > mask) mask = edge;
      }

      // Soften slightly near edges and sharpen contrast for clean alphaTest
      const c = smoothstep(mask);
      const byte = Math.round(clamp01(c) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = byte;
    }
  }

  return makeDataTexture(data, size, THREE.NoColorSpace);
}

export function createSnowflakeAlphaMaskTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const segments = [];

  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    segments.push({ ax: 0.5, ay: 0.5, bx: 0.5 + dx * 0.42, by: 0.5 + dy * 0.42, width: 0.032 });

    // Side barbs along each arm
    for (const r of [0.21, 0.31]) {
      const ox = 0.5 + dx * r;
      const oy = 0.5 + dy * r;
      const barbLen = r === 0.21 ? 0.12 : 0.085;
      for (const turn of [-1, 1]) {
        const ba = angle + turn * (Math.PI / 3);
        segments.push({
          ax: ox,
          ay: oy,
          bx: ox + Math.cos(ba) * barbLen,
          by: oy + Math.sin(ba) * barbLen,
          width: 0.024,
        });
      }
    }
  }

  for (let y = 0; y < size; y += 1) {
    const py = (y + 0.5) / size;
    for (let x = 0; x < size; x += 1) {
      const px = (x + 0.5) / size;
      const radial = Math.hypot(px - 0.5, py - 0.5);
      const core = Math.pow(clamp01(1 - radial / 0.22), 2.0) * 0.85;
      let flake = core;

      for (let s = 0; s < segments.length; s += 1) {
        const seg = segments[s];
        const d = distToSegment(px, py, seg.ax, seg.ay, seg.bx, seg.by);
        const arm = clamp01(1 - d / (seg.width * 1.45));
        if (arm > flake) flake = arm;
      }

      // Fade cleanly to zero before texture border
      const edgeFade = clamp01(1 - Math.max(0, radial - 0.38) / 0.11);
      const alpha = clamp01(smoothstep(flake) * edgeFade);
      const byte = Math.round(alpha * 255);
      const idx = (y * size + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = byte;
    }
  }

  return makeDataTexture(data, size, THREE.NoColorSpace);
}

function buildSnowTextures(size = 128) {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const rng = mulberry32(101);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const drift = periodicFbm(u, v, 3, 2, 4, 11);
      const ripples = Math.sin((u * 2 + drift * 0.5) * Math.PI * 2) * 0.5 + 0.5;
      const micro = periodicFbm(u, v, 16, 16, 3, 29);
      const h = clamp01(drift * 0.58 + ripples * 0.16 + micro * 0.26);
      height[y * size + x] = h;

      const glint = rng() > 0.985 ? 0.28 : 0;
      rough[y * size + x] = clamp01(0.76 + (1 - h) * 0.18 - glint);

      const idx = (y * size + x) * 4;
      albedo[idx] = Math.round(lerp(212, 246, h));
      albedo[idx + 1] = Math.round(lerp(223, 250, h));
      albedo[idx + 2] = Math.round(lerp(236, 255, h));
      albedo[idx + 3] = 255;
    }
  }

  return {
    snowAlbedo: makeDataTexture(albedo, size, THREE.SRGBColorSpace),
    snowNormal: makeDataTexture(heightFieldToNormalData(height, size, 1.5), size, THREE.NoColorSpace),
    snowRoughness: makeDataTexture(grayscaleFieldToData(rough, size), size, THREE.NoColorSpace),
    snowDisplacement: makeDataTexture(grayscaleFieldToData(height, size), size, THREE.NoColorSpace),
  };
}

function buildBarkTextures(size = 128) {
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const warp = periodicFbm(u, v, 4, 2, 3, 307) * 0.12;
      const fissure = periodicRidgedFbm(u + warp, v, 10, 3, 4, 419);
      const plates = periodicFbm(u, v, 6, 12, 3, 521);
      const h = clamp01(fissure * 0.7 + plates * 0.3);
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      albedo[idx] = Math.round(lerp(42, 102, h));
      albedo[idx + 1] = Math.round(lerp(28, 70, h));
      albedo[idx + 2] = Math.round(lerp(20, 48, h));
      albedo[idx + 3] = 255;
    }
  }

  return {
    barkAlbedo: makeDataTexture(albedo, size, THREE.SRGBColorSpace),
    barkNormal: makeDataTexture(heightFieldToNormalData(height, size, 3.2), size, THREE.NoColorSpace),
  };
}

function buildStoneTextures(size = 128) {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);

  const rows = 4;
  const cols = 4;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const row = Math.floor(v * rows);
    const rowFrac = v * rows - row;
    const stagger = (row % 2) * 0.5;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const sx = (u * cols + stagger) % cols;
      const col = Math.floor(sx);
      const colFrac = sx - col;

      const grain = periodicFbm(u, v, 8, 8, 4, 613);
      const mortarEdge = Math.min(
        Math.min(colFrac, 1 - colFrac),
        Math.min(rowFrac, 1 - rowFrac),
      );
      const bevel = smoothstep(clamp01((mortarEdge - 0.045) / 0.075));
      const blockTint = hash2D(col, row, cols, rows, 701);
      const h = clamp01(bevel * (0.62 + grain * 0.28 + blockTint * 0.1) + (1 - bevel) * (0.12 + grain * 0.1));
      height[y * size + x] = h;
      rough[y * size + x] = clamp01(lerp(0.92, 0.58 + grain * 0.25, bevel));

      const shade = lerp(0.32, 0.58 + blockTint * 0.18 + (grain - 0.5) * 0.18, bevel);
      const frost = bevel > 0.7 ? Math.max(0, grain - 0.65) * 0.45 : 0;
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.round(clamp01(shade * 0.94 + frost) * 255);
      albedo[idx + 1] = Math.round(clamp01(shade * 0.96 + frost) * 255);
      albedo[idx + 2] = Math.round(clamp01(shade * 1.03 + frost * 1.1) * 255);
      albedo[idx + 3] = 255;
    }
  }

  return {
    stoneAlbedo: makeDataTexture(albedo, size, THREE.SRGBColorSpace),
    stoneNormal: makeDataTexture(heightFieldToNormalData(height, size, 2.8), size, THREE.NoColorSpace),
    stoneRoughness: makeDataTexture(grayscaleFieldToData(rough, size), size, THREE.NoColorSpace),
  };
}

function buildWoodTextures(size = 128) {
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const plank = Math.floor(v * 4);
    const plankFrac = v * 4 - plank;
    const seam = Math.min(plankFrac, 1 - plankFrac);
    const seamMask = smoothstep(clamp01((seam - 0.015) / 0.03));

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const plankShift = hash2D(plank, 0, 4, 1, 809);
      const wobble = periodicFbm(u, v, 3, 6, 3, 821) * 0.28;
      const rings = Math.sin((v * 14 + wobble + plankShift * 3) * Math.PI * 2) * 0.5 + 0.5;
      const fine = periodicFbm(u, v, 16, 4, 2, 853);
      const h = clamp01((rings * 0.65 + fine * 0.35) * (0.25 + 0.75 * seamMask));
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const warmth = 0.85 + plankShift * 0.25;
      albedo[idx] = Math.round(clamp01((lerp(66, 146, h) / 255) * warmth) * 255);
      albedo[idx + 1] = Math.round(clamp01((lerp(42, 98, h) / 255) * warmth) * 255);
      albedo[idx + 2] = Math.round(clamp01((lerp(24, 58, h) / 255) * warmth) * 255);
      albedo[idx + 3] = 255;
    }
  }

  return {
    woodAlbedo: makeDataTexture(albedo, size, THREE.SRGBColorSpace),
    woodNormal: makeDataTexture(heightFieldToNormalData(height, size, 2.2), size, THREE.NoColorSpace),
  };
}

function buildHayTextures(size = 128) {
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // Overlapping directional straw layers
      const layerA = periodicRidgedFbm(u + v * 0.35, v, 14, 4, 3, 911);
      const layerB = periodicRidgedFbm(u - v * 0.45, v * 1.0, 12, 6, 3, 947);
      const layerC = periodicFbm(u, v, 8, 16, 2, 977);
      const h = clamp01(Math.max(layerA, layerB) * 0.72 + layerC * 0.28);
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      albedo[idx] = Math.round(lerp(122, 224, h));
      albedo[idx + 1] = Math.round(lerp(94, 188, h));
      albedo[idx + 2] = Math.round(lerp(42, 108, h));
      albedo[idx + 3] = 255;
    }
  }

  return {
    hayAlbedo: makeDataTexture(albedo, size, THREE.SRGBColorSpace),
    hayNormal: makeDataTexture(heightFieldToNormalData(height, size, 2.5), size, THREE.NoColorSpace),
  };
}

function buildAoNoiseTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const rng = mulberry32(1337);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const n = periodicFbm(u, v, 8, 8, 3, 1423) * 0.5 + rng() * 0.5;
      const byte = Math.round(clamp01(n) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }

  return makeDataTexture(data, size, THREE.NoColorSpace);
}

export function createProceduralTextures() {
  const snow = buildSnowTextures(64);
  const bark = buildBarkTextures(64);
  const stone = buildStoneTextures(64);
  const wood = buildWoodTextures(64);
  const hay = buildHayTextures(64);
  const aoNoise = buildAoNoiseTexture(64);
  const turbulence = createTurbulenceTexture(64, 42);
  const foliageAlpha = createFoliageAlphaMaskTexture(96);
  const snowflakeAlpha = createSnowflakeAlphaMaskTexture(64);

  return {
    ...snow,
    ...bark,
    ...stone,
    ...wood,
    ...hay,
    aoNoise,
    turbulence,
    foliageAlpha,
    snowflakeAlpha,
  };
}
