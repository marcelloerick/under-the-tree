import * as THREE from 'three';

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

// Reusable base geometries shared across all fractal pine trees.
let _sharedGeometries = null;

function getSharedGeometries() {
  if (_sharedGeometries) return _sharedGeometries;

  // Unit tapered cylinder aligned along +Y from y=0 to y=1.
  const trunkSegment = new THREE.CylinderGeometry(0.72, 1.0, 1.0, 6, 1, false);
  trunkSegment.translate(0, 0.5, 0);

  const branchSegment = new THREE.CylinderGeometry(0.55, 1.0, 1.0, 5, 1, false);
  branchSegment.translate(0, 0.5, 0);

  // Unit frond card plane for crossed alpha-masked needle clusters.
  const frondPlane = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);

  // Subtle snow accent tuft flattened on the branch top.
  const snowTuft = new THREE.DodecahedronGeometry(0.14, 0);
  snowTuft.scale(1.15, 0.24, 0.85);

  _sharedGeometries = {
    trunkSegment,
    branchSegment,
    frondPlane,
    snowTuft,
  };
  return _sharedGeometries;
}

// Shared material cache keyed by texture set identity.
const _materialCacheByTextures = new WeakMap();
let _defaultMaterialSet = null;

function buildMaterialSet(textures) {
  const barkAlbedo = textures?.barkAlbedo || null;
  const barkNormal = textures?.barkNormal || null;
  const foliageAlpha = textures?.foliageAlpha || null;
  const snowAlbedo = textures?.snowAlbedo || null;

  const bark = new THREE.MeshStandardMaterial({
    color: barkAlbedo ? 0xffffff : 0x5c4030,
    map: barkAlbedo,
    normalMap: barkNormal,
    roughness: 0.92,
    metalness: 0.02,
  });

  const foliage = new THREE.MeshStandardMaterial({
    color: 0x2f5e36,
    alphaMap: foliageAlpha,
    alphaTest: foliageAlpha ? 0.45 : 0,
    side: THREE.DoubleSide,
    transparent: false,
    roughness: 0.86,
    metalness: 0.02,
  });

  const snow = new THREE.MeshStandardMaterial({
    color: snowAlbedo ? 0xf6f9ff : 0xeef4fb,
    map: snowAlbedo,
    roughness: 0.78,
    metalness: 0.02,
  });

  return { bark, foliage, snow };
}

function getSharedMaterials(textures) {
  if (!textures || typeof textures !== 'object') {
    if (!_defaultMaterialSet) {
      _defaultMaterialSet = buildMaterialSet(null);
    }
    return _defaultMaterialSet;
  }

  let cached = _materialCacheByTextures.get(textures);
  if (
    !cached ||
    cached.barkAlbedo !== (textures.barkAlbedo || null) ||
    cached.barkNormal !== (textures.barkNormal || null) ||
    cached.foliageAlpha !== (textures.foliageAlpha || null) ||
    cached.snowAlbedo !== (textures.snowAlbedo || null)
  ) {
    const materials = buildMaterialSet(textures);
    cached = {
      barkAlbedo: textures.barkAlbedo || null,
      barkNormal: textures.barkNormal || null,
      foliageAlpha: textures.foliageAlpha || null,
      snowAlbedo: textures.snowAlbedo || null,
      materials,
    };
    _materialCacheByTextures.set(textures, cached);
  }
  return cached.materials;
}

const UP = new THREE.Vector3(0, 1, 0);

function placeSegmentMesh(group, geometry, material, start, end, radiusBottom, name) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  if (length < 1e-4) return null;

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.copy(start);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  mesh.scale.set(radiusBottom, length, radiusBottom);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addFrondCluster(group, geometries, material, pos, dir, size, rand) {
  const baseQuat = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  const spin = rand() * Math.PI;

  for (let i = 0; i < 2; i++) {
    const card = new THREE.Mesh(geometries.frondPlane, material);
    card.name = 'pineFrond';
    card.position.copy(pos);
    card.quaternion.copy(baseQuat);

    const rotY = new THREE.Quaternion().setFromAxisAngle(UP, spin + i * (Math.PI * 0.5));
    const tilt = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      (i === 0 ? 0.16 : -0.14) + (rand() - 0.5) * 0.18
    );
    card.quaternion.multiply(rotY).multiply(tilt);

    const w = size * (0.88 + rand() * 0.24);
    const h = size * (1.05 + rand() * 0.28);
    card.scale.set(w, h, 1);
    card.castShadow = true;
    card.receiveShadow = true;
    group.add(card);
  }
}

function addSnowTuft(group, geometries, material, pos, scale, rand) {
  const tuft = new THREE.Mesh(geometries.snowTuft, material);
  tuft.name = 'snowTuft';
  tuft.position.set(pos.x, pos.y + 0.07 * scale, pos.z);
  tuft.rotation.y = rand() * Math.PI * 2;
  const s = scale * (0.85 + rand() * 0.45);
  tuft.scale.set(s, s, s);
  tuft.castShadow = false;
  tuft.receiveShadow = true;
  group.add(tuft);
}

/**
 * Create a recursive 3-level fractal pine tree with alpha-masked pine needle frond cards
 * and subtle snow accent tufts on upper branch tips.
 */
export function createFractalPineTree({
  height = 4.6,
  baseRadius = 1.4,
  depth = 3,
  seed = 1,
  textures = null,
} = {}) {
  const rand = createMulberry32(seed);
  const clampedDepth = Math.max(1, Math.min(4, Math.floor(depth)));
  const geometries = getSharedGeometries();
  const materials = getSharedMaterials(textures);

  const treeGroup = new THREE.Group();
  treeGroup.name = 'fractalPineTree';

  // Build tapered curved trunk from connected segments.
  const trunkSteps = 6;
  const trunkPoints = [new THREE.Vector3(0, 0, 0)];
  const leanAngle = rand() * Math.PI * 2;
  const leanMag = 0.06 + rand() * 0.08;
  const baseTrunkR = Math.max(0.08, height * 0.036);

  for (let i = 1; i <= trunkSteps; i++) {
    const t = i / trunkSteps;
    const curve = Math.sin(t * Math.PI) * leanMag;
    const x = Math.cos(leanAngle) * curve + (rand() - 0.5) * 0.04;
    const z = Math.sin(leanAngle) * curve + (rand() - 0.5) * 0.04;
    trunkPoints.push(new THREE.Vector3(x, t * height, z));
  }

  for (let i = 0; i < trunkSteps; i++) {
    const t = i / trunkSteps;
    const r = baseTrunkR * Math.pow(1 - t * 0.84, 1.05);
    placeSegmentMesh(
      treeGroup,
      geometries.trunkSegment,
      materials.bark,
      trunkPoints[i],
      trunkPoints[i + 1],
      Math.max(0.025, r),
      'trunkSegment'
    );
  }

  // Helper to sample a point along the curved trunk polyline for t ∈ [0, 1].
  const sampleTrunkPoint = (t) => {
    const f = Math.max(0, Math.min(1, t)) * trunkSteps;
    const idx = Math.min(trunkSteps - 1, Math.floor(f));
    const localT = f - idx;
    return new THREE.Vector3().lerpVectors(trunkPoints[idx], trunkPoints[idx + 1], localT);
  };

  // Recursive branch builder (levels: 1=primary, 2=secondary, 3=tertiary twigs).
  const growBranch = (origin, dir, length, radius, level, heightFrac) => {
    const unitDir = dir.clone().normalize();
    const tip = origin.clone().addScaledVector(unitDir, length);

    placeSegmentMesh(
      treeGroup,
      geometries.branchSegment,
      materials.bark,
      origin,
      tip,
      Math.max(0.014, radius),
      `branchL${level}`
    );

    const shouldFork = level < clampedDepth;
    if (shouldFork) {
      const forkCount = level === 1 ? 2 : 2;
      const sideAxis = new THREE.Vector3(-unitDir.z, 0, unitDir.x);
      if (sideAxis.lengthSq() < 1e-4) sideAxis.set(1, 0, 0);
      sideAxis.normalize();

      for (let f = 0; f < forkCount; f++) {
        const forkT = level === 1 ? 0.46 + f * 0.34 : 0.62 + f * 0.25;
        const forkStart = origin.clone().lerp(tip, Math.min(0.95, forkT));
        const sign = f % 2 === 0 ? 1 : -1;
        const yaw = sign * (0.48 + rand() * 0.28);
        const childDir = unitDir
          .clone()
          .applyAxisAngle(UP, yaw)
          .add(new THREE.Vector3(0, 0.14 + heightFrac * 0.16 + (rand() - 0.5) * 0.08, 0))
          .normalize();
        const childLen = length * (0.56 + rand() * 0.14);
        const childRad = radius * 0.58;
        growBranch(forkStart, childDir, childLen, childRad, level + 1, heightFrac);
      }
    }

    // Add alpha-masked pine needle frond clusters on outer branch levels or tips.
    if (level >= Math.min(2, clampedDepth) || !shouldFork) {
      const frondScale = (0.42 + (1 - heightFrac) * 0.36) * (baseRadius / 1.4) * (level === 2 ? 1.05 : 0.82);
      const mid = origin.clone().lerp(tip, 0.68);
      addFrondCluster(treeGroup, geometries, materials.foliage, mid, unitDir, frondScale, rand);
      addFrondCluster(treeGroup, geometries, materials.foliage, tip, unitDir, frondScale * 0.88, rand);

      // Subtle snow accent tufts on upper branch tips only so lower fronds stay clean.
      if (heightFrac > 0.48 && rand() < 0.28 + heightFrac * 0.35) {
        addSnowTuft(
          treeGroup,
          geometries,
          materials.snow,
          tip,
          0.75 + heightFrac * 0.5,
          rand
        );
      }
    }
  };

  // Whorled primary branches forming a natural pine silhouette.
  const whorlCount = 6;
  const minFrac = 0.28;
  const maxFrac = 0.90;

  for (let w = 0; w < whorlCount; w++) {
    const wt = w / (whorlCount - 1);
    const heightFrac = minFrac + wt * (maxFrac - minFrac);
    const origin = sampleTrunkPoint(heightFrac);
    const count = wt < 0.35 ? 5 : wt < 0.72 ? 4 : 3;
    const baseAngle = w * 1.13 + rand() * 0.55;
    const profile = Math.pow(1 - wt * 0.82, 0.92);
    const branchLen = Math.max(0.32, baseRadius * profile * (0.9 + rand() * 0.18));
    const branchRad = Math.max(0.02, baseTrunkR * 0.42 * (1 - wt * 0.55));
    // Lower branches droop slightly; upper branches sweep upward.
    const pitchY = -0.22 + wt * 0.54;

    for (let b = 0; b < count; b++) {
      const azimuth = baseAngle + (b / count) * Math.PI * 2 + (rand() - 0.5) * 0.28;
      const dir = new THREE.Vector3(Math.cos(azimuth), pitchY + (rand() - 0.5) * 0.1, Math.sin(azimuth));
      growBranch(origin, dir, branchLen * (0.88 + rand() * 0.24), branchRad, 1, heightFrac);
    }
  }

  // Crown leader frond cluster + snow cap near trunk apex.
  const apex = trunkPoints[trunkSteps];
  addFrondCluster(
    treeGroup,
    geometries,
    materials.foliage,
    apex.clone().add(new THREE.Vector3(0, -0.08, 0)),
    UP,
    0.52 * (baseRadius / 1.4),
    rand
  );
  addSnowTuft(treeGroup, geometries, materials.snow, apex, 0.95, rand);

  treeGroup.userData.isFractalPineTree = true;
  treeGroup.userData.depth = clampedDepth;
  treeGroup.userData.seed = seed;
  return treeGroup;
}

/**
 * Spawn a fractal pine forest batched into 4 InstancedMesh draw calls
 * (trunks, branches, alpha-masked pine fronds, and snow tufts).
 * Each spec supports { x, y, z, height, baseRadius, depth, seed, rotationY, scale }.
 */
export function createFractalForest(specs = [], textures = null) {
  const forestGroup = new THREE.Group();
  forestGroup.name = 'fractalForest';
  if (!specs.length) return forestGroup;

  const geometries = getSharedGeometries();
  const materials = getSharedMaterials(textures);

  const trunkMatrices = [];
  const branchMatrices = [];
  const frondMatrices = [];
  const snowMatrices = [];

  const treeMatrix = new THREE.Matrix4();
  const treePos = new THREE.Vector3();
  const treeQuat = new THREE.Quaternion();
  const treeScale = new THREE.Vector3();
  const childMatrix = new THREE.Matrix4();
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i] || {};
    const tree = createFractalPineTree({
      height: spec.height ?? 4.6,
      baseRadius: spec.baseRadius ?? 1.4,
      depth: spec.depth ?? 3,
      seed: spec.seed ?? i + 1,
      textures,
    });

    const rotY =
      typeof spec.rotationY === 'number'
        ? spec.rotationY
        : typeof spec.rotation === 'number'
          ? spec.rotation
          : 0;
    const s = typeof spec.scale === 'number' ? spec.scale : 1;

    treePos.set(spec.x ?? 0, spec.y ?? 0, spec.z ?? 0);
    treeQuat.setFromAxisAngle(upVec, rotY);
    treeScale.setScalar(s);
    treeMatrix.compose(treePos, treeQuat, treeScale);

    tree.updateMatrixWorld(true);
    for (const child of tree.children) {
      if (!child.isMesh) continue;
      childMatrix.multiplyMatrices(treeMatrix, child.matrixWorld);
      if (child.name === 'trunkSegment') {
        trunkMatrices.push(childMatrix.clone());
      } else if (child.name === 'pineFrond') {
        frondMatrices.push(childMatrix.clone());
      } else if (child.name === 'snowTuft') {
        snowMatrices.push(childMatrix.clone());
      } else {
        branchMatrices.push(childMatrix.clone());
      }
    }
  }

  const buildInstanced = (name, geo, mat, matrices, castShadow, receiveShadow) => {
    if (!matrices.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    for (let i = 0; i < matrices.length; i++) {
      inst.setMatrixAt(i, matrices[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  };

  const trunkInst = buildInstanced('trunkInstanced', geometries.trunkSegment, materials.bark, trunkMatrices, true, true);
  const branchInst = buildInstanced('branchInstanced', geometries.branchSegment, materials.bark, branchMatrices, false, true);
  const frondInst = buildInstanced('frondInstanced', geometries.frondPlane, materials.foliage, frondMatrices, false, true);
  const snowInst = buildInstanced('snowTuftInstanced', geometries.snowTuft, materials.snow, snowMatrices, false, true);

  if (trunkInst) forestGroup.add(trunkInst);
  if (branchInst) forestGroup.add(branchInst);
  if (frondInst) forestGroup.add(frondInst);
  if (snowInst) forestGroup.add(snowInst);

  forestGroup.userData.treeCount = specs.length;
  forestGroup.userData.isInstancedForest = true;
  return forestGroup;
}
