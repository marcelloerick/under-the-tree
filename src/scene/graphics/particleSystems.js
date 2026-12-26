import * as THREE from 'three';

/**
 * Deterministic seeded PRNG (Mulberry32).
 */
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

/**
 * Pure-JS soft radial glow DataTexture fallback (no Canvas2D, Node-safe).
 */
function createSoftParticleTexture(size = 32) {
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.min(1, Math.hypot(dx, dy));
      const falloff = Math.pow(1 - dist, 2.0);
      const alpha = Math.round(falloff * 255);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Create multi-emitter particle systems: campfire embers, campfire smoke, and magic dust.
 */
export function createAdvancedParticleSystems(
  scene,
  {
    campfirePos = { x: -3.85, y: 0.28, z: 3.85 },
    treeTopPos = { x: 0, y: 6.2, z: 0 },
    nativityPos = { x: 19.2, y: 1.5, z: -8.2 },
    textures = null,
  } = {},
) {
  const rng = mulberry32(20261225);
  const group = new THREE.Group();
  group.name = 'advancedParticleSystems';

  const ownedTexture = textures && textures.snowflakeAlpha ? null : createSoftParticleTexture(32);
  const particleMap = ownedTexture || textures.snowflakeAlpha;

  const geometries = [];
  const materials = [];

  // ---------------------------------------------------------------------------
  // 1. Campfire embers: warm rising swirling sparks above the campfire
  // ---------------------------------------------------------------------------
  const emberCount = 60;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberColors = new Float32Array(emberCount * 3);
  const emberMeta = [];

  for (let i = 0; i < emberCount; i += 1) {
    const life = rng();
    const speed = 0.55 + rng() * 0.75;
    const angle = rng() * Math.PI * 2;
    const radius = 0.04 + rng() * 0.28;
    const swirlSpeed = 1.4 + rng() * 2.2;
    const maxHeight = 1.8 + rng() * 1.9;

    emberMeta.push({ life, speed, angle, radius, swirlSpeed, maxHeight, phase: rng() * Math.PI * 2 });

    const y = campfirePos.y + life * maxHeight;
    const r = radius + life * 0.35;
    emberPositions[i * 3] = campfirePos.x + Math.cos(angle) * r;
    emberPositions[i * 3 + 1] = y;
    emberPositions[i * 3 + 2] = campfirePos.z + Math.sin(angle) * r;

    // Warm orange -> bright amber-gold tint
    emberColors[i * 3] = 1.0;
    emberColors[i * 3 + 1] = 0.42 + rng() * 0.42;
    emberColors[i * 3 + 2] = 0.08 + rng() * 0.14;
  }

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberColors, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.12,
    map: particleMap,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const campfireEmbers = new THREE.Points(emberGeo, emberMat);
  campfireEmbers.name = 'campfireEmbers';
  group.add(campfireEmbers);
  geometries.push(emberGeo);
  materials.push(emberMat);

  // ---------------------------------------------------------------------------
  // 2. Campfire smoke: soft drifting smoke wisps above campfire
  // ---------------------------------------------------------------------------
  const smokeCount = 36;
  const smokePositions = new Float32Array(smokeCount * 3);
  const smokeMeta = [];

  for (let i = 0; i < smokeCount; i += 1) {
    const life = rng();
    const speed = 0.18 + rng() * 0.16;
    const maxHeight = 3.6 + rng() * 2.4;
    const angle = rng() * Math.PI * 2;
    const driftSeed = rng() * Math.PI * 2;
    const spread = 0.14 + rng() * 0.35;

    smokeMeta.push({ life, speed, maxHeight, angle, driftSeed, spread });

    smokePositions[i * 3] = campfirePos.x + Math.cos(angle) * spread * (0.4 + life);
    smokePositions[i * 3 + 1] = campfirePos.y + 0.55 + life * maxHeight;
    smokePositions[i * 3 + 2] = campfirePos.z + Math.sin(angle) * spread * (0.4 + life);
  }

  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
  const smokeMat = new THREE.PointsMaterial({
    color: 0x9aa4b4,
    size: 0.85,
    map: particleMap,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.NormalBlending,
    sizeAttenuation: true,
  });
  const campfireSmoke = new THREE.Points(smokeGeo, smokeMat);
  campfireSmoke.name = 'campfireSmoke';
  group.add(campfireSmoke);
  geometries.push(smokeGeo);
  materials.push(smokeMat);

  // ---------------------------------------------------------------------------
  // 3. Magic dust: golden floating sparkles/fireflies around tree & Nativity
  // ---------------------------------------------------------------------------
  const dustCount = 80;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);
  const dustMeta = [];

  for (let i = 0; i < dustCount; i += 1) {
    const isNativity = i >= Math.floor(dustCount * 0.65);
    const anchor = isNativity ? nativityPos : treeTopPos;
    const orbitRadius = isNativity ? 0.9 + rng() * 2.2 : 1.1 + rng() * 2.8;
    const orbitSpeed = (0.16 + rng() * 0.24) * (rng() > 0.5 ? 1 : -1);
    const baseAngle = rng() * Math.PI * 2;
    const baseY = isNativity
      ? anchor.y - 0.8 + rng() * 2.6
      : 1.0 + rng() * Math.max(2.0, anchor.y - 0.3);
    const bobAmp = 0.15 + rng() * 0.3;
    const bobSpeed = 0.8 + rng() * 1.4;
    const phase = rng() * Math.PI * 2;

    dustMeta.push({ anchor, orbitRadius, orbitSpeed, baseAngle, baseY, bobAmp, bobSpeed, phase });

    dustPositions[i * 3] = anchor.x + Math.cos(baseAngle) * orbitRadius;
    dustPositions[i * 3 + 1] = baseY;
    dustPositions[i * 3 + 2] = anchor.z + Math.sin(baseAngle) * orbitRadius;

    dustColors[i * 3] = 1.0;
    dustColors[i * 3 + 1] = 0.84 + rng() * 0.14;
    dustColors[i * 3 + 2] = 0.45 + rng() * 0.3;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.16,
    map: particleMap,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const magicDust = new THREE.Points(dustGeo, dustMat);
  magicDust.name = 'magicDust';
  group.add(magicDust);
  geometries.push(dustGeo);
  materials.push(dustMat);

  if (scene && typeof scene.add === 'function') {
    scene.add(group);
  }

  return {
    group,
    update(dt = 0.016, elapsedTime = 0) {
      const safeDt = Math.max(0, Math.min(dt, 0.1));

      // Update campfire embers
      const ePos = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i += 1) {
        const m = emberMeta[i];
        m.life = (m.life + safeDt * m.speed * 0.45) % 1;
        const swirlAngle = m.angle + elapsedTime * m.swirlSpeed + m.life * 2.4;
        const radial = m.radius + m.life * 0.42 + Math.sin(elapsedTime * 3.0 + m.phase) * 0.08;

        ePos[i * 3] = campfirePos.x + Math.cos(swirlAngle) * radial;
        ePos[i * 3 + 1] = campfirePos.y + m.life * m.maxHeight;
        ePos[i * 3 + 2] = campfirePos.z + Math.sin(swirlAngle) * radial;
      }
      emberGeo.attributes.position.needsUpdate = true;

      // Update campfire smoke with gentle sinusoidal turbulence drift
      const sPos = smokeGeo.attributes.position.array;
      for (let i = 0; i < smokeCount; i += 1) {
        const m = smokeMeta[i];
        m.life = (m.life + safeDt * m.speed) % 1;
        const turbX = Math.sin(elapsedTime * 0.55 + m.driftSeed + m.life * 4.2) * (0.28 + m.life * 0.55);
        const turbZ = Math.cos(elapsedTime * 0.48 + m.driftSeed * 1.3 + m.life * 3.8) * (0.24 + m.life * 0.48);
        const windX = m.life * 0.65;

        sPos[i * 3] = campfirePos.x + Math.cos(m.angle) * m.spread * (0.35 + m.life) + turbX + windX;
        sPos[i * 3 + 1] = campfirePos.y + 0.55 + m.life * m.maxHeight;
        sPos[i * 3 + 2] = campfirePos.z + Math.sin(m.angle) * m.spread * (0.35 + m.life) + turbZ;
      }
      smokeGeo.attributes.position.needsUpdate = true;

      // Update orbiting magic dust around tree & Nativity
      const dPos = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i += 1) {
        const m = dustMeta[i];
        const angle = m.baseAngle + elapsedTime * m.orbitSpeed;
        const r = m.orbitRadius + Math.sin(elapsedTime * 0.7 + m.phase) * 0.18;

        dPos[i * 3] = m.anchor.x + Math.cos(angle) * r;
        dPos[i * 3 + 1] = m.baseY + Math.sin(elapsedTime * m.bobSpeed + m.phase) * m.bobAmp;
        dPos[i * 3 + 2] = m.anchor.z + Math.sin(angle) * r;
      }
      dustGeo.attributes.position.needsUpdate = true;
    },
    dispose() {
      if (scene && typeof scene.remove === 'function') {
        scene.remove(group);
      }
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
      if (ownedTexture) {
        ownedTexture.dispose();
      }
    },
  };
}
