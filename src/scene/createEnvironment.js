import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import gentilisBoldData from 'three/examples/fonts/gentilis_bold.typeface.json';
import {
  BENCH_SPECS,
  BULLETIN_BOARD_SPEC,
  CAMPFIRE_LOG_SEATS,
  CAMPFIRE_SPEC,
  FLAT_CLEARING_RADIUS,
  FLOOR_GIFT_SPECS,
  GRAMOPHONE_SPEC,
  INNER_SNOW_BOUNDS,
  WALKWAY_BOUNDS,
  WILD_EDGE_BOUNDS,
  WILD_TREES,
  getGroundHeight,
} from './placementLayout.js';
import {
  createBulletinBoard,
  createGramophone,
  createSantaSleighScene,
  createStoneCampfire,
} from './createParkProps.js';
import {
  createChristmasWreath,
  createChurchDecor,
} from './createChurchDecor.js';
import { createProceduralTextures } from './graphics/proceduralTextures.js';
import {
  applyEdgeWear,
  applySubsurfaceScattering,
} from './graphics/materialEnhancements.js';
import { createDisplacedSnowTerrain } from './graphics/terrainSplatting.js';
import { createFrozenReflectingPond } from './graphics/frozenPond.js';
import { samplePoissonRing } from './graphics/poissonDisk.js';
import { createFractalForest } from './graphics/fractalTree.js';
import {
  configureSoftShadows,
  ensureUv2ForAO,
  setupGlobalIllumination,
} from './graphics/lightingAndGI.js';
import { createVolumetricLights } from './graphics/volumetricLights.js';
import { createAdvancedParticleSystems } from './graphics/particleSystems.js';
import { createAuroraBorealis } from './graphics/auroraBorealis.js';

function createSnowTerrainGeometry() {
  const radii = [
    0,
    2.5,
    4.5,
    6.8,
    8.8,
    FLAT_CLEARING_RADIUS,
    12.2,
    14.5,
    17.2,
    20.4,
    24.0,
    28.0,
    32.5,
    37.5,
    43.0,
    49.0,
    58.0,
  ];
  const segments = 96;
  const positions = [];
  const indices = [];

  // Vertex 0: center
  positions.push(0, getGroundHeight(0, 0), 0);

  // Rings 1..radii.length-1
  for (let ri = 1; ri < radii.length; ri++) {
    const r = radii[ri];
    for (let si = 0; si < segments; si++) {
      const angle = (si / segments) * Math.PI * 2;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      positions.push(x, getGroundHeight(x, z), z);
    }
  }

  // Inner fan (center -> ring 1), winding gives +Y normal
  for (let si = 0; si < segments; si++) {
    const nextSi = (si + 1) % segments;
    const p10 = 1 + si;
    const p11 = 1 + nextSi;
    indices.push(0, p11, p10);
  }

  // Quad strips between consecutive rings, winding gives +Y normal
  for (let ri = 1; ri < radii.length - 1; ri++) {
    const ringStart = 1 + (ri - 1) * segments;
    const nextRingStart = 1 + ri * segments;
    for (let si = 0; si < segments; si++) {
      const nextSi = (si + 1) % segments;
      const p00 = ringStart + si;
      const p01 = ringStart + nextSi;
      const p10 = nextRingStart + si;
      const p11 = nextRingStart + nextSi;
      indices.push(p00, p01, p10);
      indices.push(p01, p11, p10);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSnowflakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.35, 'rgba(235, 245, 255, 0.85)');
  gradient.addColorStop(1, 'rgba(200, 225, 255, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createStarTexture() {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, 'rgba(255, 250, 235, 1)');
  gradient.addColorStop(0.4, 'rgba(255, 240, 210, 0.5)');
  gradient.addColorStop(1, 'rgba(255, 240, 210, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

function createFloorGiftBox(width, height, depth, boxColor, ribbonColor, textures = null) {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.42,
    metalness: 0.08,
    aoMap: textures?.aoNoise || null,
    aoMapIntensity: textures?.aoNoise ? 0.2 : 0,
  });
  applyEdgeWear(boxMat, { edgeColor: 0xf4e8da, wearStrength: 0.16, wearSharpness: 3.2 });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.25,
    metalness: 0.55,
  });

  const boxGeo = new THREE.BoxGeometry(width, height, depth);
  ensureUv2ForAO(boxGeo);
  const box = new THREE.Mesh(boxGeo, boxMat);
  box.position.y = height / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const ribbonThickness = 0.025;
  const ribbonWidth = Math.min(width, depth) * 0.16;

  const ribbonX = new THREE.Mesh(
    new THREE.BoxGeometry(width + ribbonThickness, height + ribbonThickness, ribbonWidth),
    ribbonMat
  );
  ribbonX.position.y = height / 2;
  group.add(ribbonX);

  const ribbonZ = new THREE.Mesh(
    new THREE.BoxGeometry(ribbonWidth, height + ribbonThickness, depth + ribbonThickness),
    ribbonMat
  );
  ribbonZ.position.y = height / 2;
  group.add(ribbonZ);

  const bowGeo = new THREE.TorusGeometry(ribbonWidth * 0.9, ribbonWidth * 0.28, 8, 16);
  const bowL = new THREE.Mesh(bowGeo, ribbonMat);
  bowL.position.set(-ribbonWidth * 0.65, height + ribbonWidth * 0.55, 0);
  bowL.rotation.z = 0.45;
  group.add(bowL);

  const bowR = new THREE.Mesh(bowGeo, ribbonMat);
  bowR.position.set(ribbonWidth * 0.65, height + ribbonWidth * 0.55, 0);
  bowR.rotation.z = -0.45;
  group.add(bowR);

  return group;
}

function createWildPineTree(spec, textures = null) {
  const group = new THREE.Group();

  const trunkHeight = spec.height * 0.26;
  const trunkMat = new THREE.MeshStandardMaterial({
    color: textures?.barkAlbedo ? 0xffffff : 0x452d1f,
    map: textures?.barkAlbedo || null,
    normalMap: textures?.barkNormal || null,
    roughness: 0.94,
    metalness: 0.0,
  });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(spec.trunkRadius * 0.72, spec.trunkRadius, trunkHeight, 9),
    trunkMat
  );
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const foliageColors = [0x163829, 0x19402e, 0x1d4834, 0x22513a];
  const snowRimMat = new THREE.MeshStandardMaterial({
    color: 0xe6f0fa,
    roughness: 0.92,
    metalness: 0.0,
    normalMap: textures?.snowNormal || null,
    transparent: true,
    opacity: 0.82,
  });
  applySubsurfaceScattering(snowRimMat, {
    sssColor: 0xbfdcf7,
    distortion: 0.22,
    power: 2.5,
    scale: 0.3,
  });

  const tierCount = spec.tiers || 4;
  for (let i = 0; i < tierCount; i++) {
    const t = i / (tierCount - 1);
    const radius = spec.baseRadius * (1 - t * 0.62);
    const coneHeight = spec.height * (0.4 - t * 0.09);
    const coneGeo = new THREE.ConeGeometry(radius, coneHeight, 10, 2);

    const pos = coneGeo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v);
      const vy = pos.getY(v);
      const vz = pos.getZ(v);
      const r = Math.hypot(vx, vz);
      if (r > 0.06) {
        const angle = Math.atan2(vz, vx);
        const ridge =
          Math.sin(angle * 5 + spec.seed + i * 1.3) * 0.1 +
          Math.cos(angle * 9 - spec.seed) * 0.05;
        const droop = vy < -coneHeight * 0.28 ? Math.sin(angle * 5 + spec.seed) * 0.05 : 0;
        pos.setXYZ(v, vx * (1 + ridge), vy + droop, vz * (1 + ridge));
      }
    }
    coneGeo.computeVertexNormals();

    ensureUv2ForAO(coneGeo);
    const coneMat = new THREE.MeshStandardMaterial({
      color: foliageColors[i % foliageColors.length],
      roughness: 0.88,
      metalness: 0.0,
      flatShading: true,
      aoMap: textures?.aoNoise || null,
      aoMapIntensity: textures?.aoNoise ? 0.22 : 0,
    });
    applySubsurfaceScattering(coneMat, {
      sssColor: 0x327549,
      distortion: 0.22,
      power: 2.4,
      scale: 0.25,
    });

    const centerY = trunkHeight * 0.82 + i * (spec.height * 0.18) + coneHeight * 0.34;
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = centerY;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    // Lapisan salju tipis alami di tepian dahan bawah tiap tingkat
    const snowGeo = new THREE.TorusGeometry(radius * 0.86, Math.max(0.04, radius * 0.055), 5, 14);
    snowGeo.rotateX(Math.PI / 2);
    const snowPos = snowGeo.attributes.position;
    for (let v = 0; v < snowPos.count; v++) {
      const sx = snowPos.getX(v);
      const sz = snowPos.getZ(v);
      const angle = Math.atan2(sz, sx);
      snowPos.setY(v, snowPos.getY(v) + Math.sin(angle * 5 + spec.seed + i * 1.3) * 0.035);
    }
    snowGeo.computeVertexNormals();
    const snowRim = new THREE.Mesh(snowGeo, snowRimMat);
    snowRim.position.y = centerY - coneHeight * 0.42;
    snowRim.receiveShadow = true;
    group.add(snowRim);
  }

  group.position.set(spec.x, spec.y, spec.z);
  group.rotation.y = spec.rotY;
  return group;
}

function angleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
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

function createCobbleGeometry(seedOffset = 0, sides = 7) {
  const rng = createMulberry32(9001 + seedOffset * 97);
  const geo = new THREE.CylinderGeometry(0.18, 0.21, 0.055, sides, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const angle = Math.atan2(z, x);
      const jitter =
        1 +
        Math.sin(angle * 3 + seedOffset * 1.7) * 0.08 +
        (rng() - 0.5) * 0.06;
      const topRound = y > 0 ? 0.94 : 1.02;
      pos.setXYZ(i, x * jitter * topRound, y, z * jitter * topRound);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createStoneWalkway(textures = null) {
  const group = new THREE.Group();
  const { innerRadius, outerRadius, surfaceY } = WALKWAY_BOUNDS;
  const rng = createMulberry32(20261222);
  const campAngle = CAMPFIRE_SPEC.angle;
  const gapHalf = CAMPFIRE_SPEC.gapHalfAngle;

  const mortarMat = new THREE.MeshStandardMaterial({
    color: 0x3f4956,
    roughness: 0.96,
    metalness: 0.02,
    normalMap: textures?.stoneNormal || null,
  });

  // Lapisan dasar mortar/kerikil berbentuk huruf C (putus bersih di area api unggun!)
  const bedGap = gapHalf * 0.85;
  const bedStart = campAngle + bedGap;
  const bedEnd = campAngle + Math.PI * 2 - bedGap;
  const bedOuterR = outerRadius + 0.06;
  const bedInnerR = innerRadius - 0.06;
  const bedShape = new THREE.Shape();
  bedShape.absarc(0, 0, bedOuterR, bedStart, bedEnd, false);
  bedShape.lineTo(Math.cos(bedEnd) * bedInnerR, Math.sin(bedEnd) * bedInnerR);
  bedShape.absarc(0, 0, bedInnerR, bedEnd, bedStart, true);
  bedShape.closePath();

  const bedGeo = new THREE.ExtrudeGeometry(bedShape, {
    depth: 0.068,
    bevelEnabled: false,
    curveSegments: 64,
  });
  bedGeo.rotateX(Math.PI / 2);
  const bed = new THREE.Mesh(bedGeo, mortarMat);
  bed.position.y = 0.068;
  bed.receiveShadow = true;
  group.add(bed);

  // Palet batu alam musim dingin (slate, granit abu hangat, batu sungai) — dibatch ke 1 InstancedMesh
  const stonePalette = [0x8a939e, 0x77818d, 0x9aa2ac, 0x6b7480, 0x83888f, 0x948f87];
  const cobbleInstMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
    normalMap: textures?.stoneNormal || null,
  });
  applyEdgeWear(cobbleInstMat, { edgeColor: 0xd4e2f0, wearStrength: 0.34, wearSharpness: 2.5 });
  const cobbleGeoBase = createCobbleGeometry(1, 7);

  const cobbleInstances = [];
  const curbInstances = [];
  const tmpStoneMat = new THREE.Matrix4();
  const tmpStonePos = new THREE.Vector3();
  const tmpStoneQuat = new THREE.Quaternion();
  const tmpStoneScale = new THREE.Vector3();
  const tmpStoneEuler = new THREE.Euler();

  // 3 jalur cincin batu bulat/flagstone berselang-seling (staggered)
  const courses = [
    { radius: 3.88, count: 44, radialScale: 1.05, tangScale: 1.24 },
    { radius: 4.35, count: 50, radialScale: 1.12, tangScale: 1.22 },
    { radius: 4.82, count: 56, radialScale: 1.05, tangScale: 1.24 },
  ];

  courses.forEach((course, courseIdx) => {
    const angleStep = (Math.PI * 2) / course.count;
    const phase = courseIdx % 2 === 1 ? angleStep * 0.5 : 0;

    for (let i = 0; i < course.count; i++) {
      const jitterAngle = (rng() - 0.5) * angleStep * 0.16;
      const jitterRadius = (rng() - 0.5) * 0.05;
      const angle = i * angleStep + phase + jitterAngle;
      const distFromFire = angleDiff(angle, campAngle);

      // Putus total tepat di area api unggun (kembali ke tanah mencair/salju)
      if (distFromFire < 0.28) continue;

      // Zona transisi hancur-hancur menjelang api unggun
      let crumbleShrink = 1;
      let sinkOffset = 0;
      let scatterTilt = 0;
      if (distFromFire < 0.56) {
        const crumbleFactor = 1 - (distFromFire - 0.28) / 0.28; // 1 near fire, 0 at outer edge
        if (rng() < crumbleFactor * 0.72) continue;
        crumbleShrink = 0.62 + (1 - crumbleFactor) * 0.26;
        sinkOffset = -crumbleFactor * 0.032;
        scatterTilt = (rng() - 0.5) * crumbleFactor * 0.28;
      }

      const r = course.radius + jitterRadius + (scatterTilt ? (rng() - 0.5) * 0.12 : 0);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      const colorHex = stonePalette[Math.floor(rng() * stonePalette.length)];
      const scaleX = course.tangScale * (0.9 + rng() * 0.22) * crumbleShrink;
      const scaleZ = course.radialScale * (0.9 + rng() * 0.2) * crumbleShrink;
      const stoneTopY = surfaceY + sinkOffset + (rng() - 0.5) * 0.01;
      const heightScale = 1.0 + rng() * 0.14;
      const halfH = (0.055 * heightScale) / 2;

      tmpStoneScale.set(scaleX, heightScale, scaleZ);
      tmpStonePos.set(x, stoneTopY - halfH, z);
      tmpStoneEuler.set(
        scatterTilt,
        Math.atan2(x, z) + (rng() - 0.5) * 0.28,
        scatterTilt * 0.6
      );
      tmpStoneQuat.setFromEuler(tmpStoneEuler);
      tmpStoneMat.compose(tmpStonePos, tmpStoneQuat, tmpStoneScale);
      cobbleInstances.push({ matrix: tmpStoneMat.clone(), color: colorHex });
    }
  });

  // Batu tepi (curb stones) slate gelap tebal di sepanjang sisi dalam & luar jalan — dibatch ke 1 InstancedMesh
  const curbPalette = [0x5c6673, 0x687280, 0x525c68];
  const curbInstMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
    normalMap: textures?.stoneNormal || null,
  });
  applyEdgeWear(curbInstMat, { edgeColor: 0xcad8e8, wearStrength: 0.38, wearSharpness: 2.3 });
  const curbGeo = new THREE.BoxGeometry(0.32, 0.125, 0.16);

  const innerCurbCount = 62;
  const innerCurbR = innerRadius - 0.07;
  for (let i = 0; i < innerCurbCount; i++) {
    const angle = (i / innerCurbCount) * Math.PI * 2;
    const distFromFire = angleDiff(angle, campAngle);
    if (distFromFire < 0.38) continue;

    const colorHex = curbPalette[i % curbPalette.length];
    const isCrumbleEdge = distFromFire < 0.56;
    const x = Math.cos(angle) * innerCurbR;
    const z = Math.sin(angle) * innerCurbR;
    const topY =
      surfaceY +
      0.025 +
      (isCrumbleEdge ? -0.025 : 0) +
      (rng() - 0.5) * 0.01;
    tmpStoneScale.set(
      (0.92 + rng() * 0.16) * (isCrumbleEdge ? 0.78 : 1),
      1,
      0.94 + rng() * 0.14
    );
    tmpStonePos.set(x, topY - 0.0625, z);
    tmpStoneEuler.set(
      isCrumbleEdge ? (rng() - 0.5) * 0.18 : 0,
      Math.atan2(x, z) + (rng() - 0.5) * (isCrumbleEdge ? 0.35 : 0.06),
      isCrumbleEdge ? (rng() - 0.5) * 0.16 : 0
    );
    tmpStoneQuat.setFromEuler(tmpStoneEuler);
    tmpStoneMat.compose(tmpStonePos, tmpStoneQuat, tmpStoneScale);
    curbInstances.push({ matrix: tmpStoneMat.clone(), color: colorHex });
  }

  const outerCurbCount = 86;
  const outerCurbR = outerRadius + 0.07;
  const bayWidth = 2.05;
  const baySpecs = [...BENCH_SPECS];
  const bayOpeningHalfAngle = Math.atan2(bayWidth / 2 - 0.04, outerRadius);
  for (let i = 0; i < outerCurbCount; i++) {
    const angle = (i / outerCurbCount) * Math.PI * 2;
    const distFromFire = angleDiff(angle, campAngle);
    if (distFromFire < 0.38) continue;

    const insideBay = baySpecs.some(
      (b) => angleDiff(angle, b.angle) < bayOpeningHalfAngle
    );
    if (insideBay) continue;

    const colorHex = curbPalette[i % curbPalette.length];
    const isCrumbleEdge = distFromFire < 0.56;
    const x = Math.cos(angle) * outerCurbR;
    const z = Math.sin(angle) * outerCurbR;
    const topY =
      surfaceY +
      0.025 +
      (isCrumbleEdge ? -0.025 : 0) +
      (rng() - 0.5) * 0.01;
    tmpStoneScale.set(
      (0.92 + rng() * 0.16) * (isCrumbleEdge ? 0.78 : 1),
      1,
      0.94 + rng() * 0.14
    );
    tmpStonePos.set(x, topY - 0.0625, z);
    tmpStoneEuler.set(
      isCrumbleEdge ? (rng() - 0.5) * 0.18 : 0,
      Math.atan2(x, z) + (rng() - 0.5) * (isCrumbleEdge ? 0.35 : 0.06),
      isCrumbleEdge ? (rng() - 0.5) * 0.16 : 0
    );
    tmpStoneQuat.setFromEuler(tmpStoneEuler);
    tmpStoneMat.compose(tmpStonePos, tmpStoneQuat, tmpStoneScale);
    curbInstances.push({ matrix: tmpStoneMat.clone(), color: colorHex });
  }

  // Alcove / bench bay berbatu yang menyatu rapi dari jalan setapak melingkar
  const bayColliders = [];
  const bayInnerR = 5.05;
  const bayOuterR = 6.15;
  const bayDepth = bayOuterR - bayInnerR;
  const bayMidR = (bayInnerR + bayOuterR) / 2;
  const bayMatrix = new THREE.Matrix4();
  const yAxisVec = new THREE.Vector3(0, 1, 0);

  for (const spec of baySpecs) {
    const bayGroup = new THREE.Group();
    const bx = Math.cos(spec.angle) * bayMidR;
    const bz = Math.sin(spec.angle) * bayMidR;
    bayGroup.position.set(bx, 0, bz);
    bayGroup.rotation.y = spec.rotationY;

    bayMatrix.compose(
      tmpStonePos.set(bx, 0, bz),
      tmpStoneQuat.setFromAxisAngle(yAxisVec, spec.rotationY),
      tmpStoneScale.set(1, 1, 1)
    );

    // Lapisan dasar mortar/kerikil gelap alcove bench
    const bayBed = new THREE.Mesh(
      new THREE.BoxGeometry(bayWidth + 0.06, 0.068, bayDepth + 0.06),
      mortarMat
    );
    bayBed.position.set(0, 0.034, 0);
    bayBed.receiveShadow = true;
    bayGroup.add(bayBed);

    // Susunan batu staggered di dalam alcove bench
    const rows = 3;
    const cols = 5;
    for (let rIdx = 0; rIdx < rows; rIdx++) {
      const zLocal = -bayDepth / 2 + 0.19 + rIdx * ((bayDepth - 0.36) / (rows - 1));
      const rowCols = rIdx % 2 === 1 ? cols - 1 : cols;
      for (let cIdx = 0; cIdx < rowCols; cIdx++) {
        const xSpan = bayWidth - 0.36;
        const xLocal =
          rowCols === 1
            ? 0
            : -xSpan / 2 + (cIdx / (rowCols - 1)) * xSpan + (rng() - 0.5) * 0.04;

        const colorHex = stonePalette[Math.floor(rng() * stonePalette.length)];
        const stoneTopY = surfaceY + (rng() - 0.5) * 0.008;
        const heightScale = 1.0 + rng() * 0.12;
        const halfH = (0.055 * heightScale) / 2;

        tmpStoneScale.set(1.06 + rng() * 0.16, heightScale, 0.96 + rng() * 0.16);
        tmpStonePos.set(xLocal, stoneTopY - halfH, zLocal + (rng() - 0.5) * 0.03);
        tmpStoneQuat.setFromAxisAngle(yAxisVec, (rng() - 0.5) * 0.35);
        tmpStoneMat.compose(tmpStonePos, tmpStoneQuat, tmpStoneScale);
        tmpStoneMat.premultiply(bayMatrix);
        cobbleInstances.push({ matrix: tmpStoneMat.clone(), color: colorHex });
      }
    }

    // Batu tepi kiri, kanan, dan belakang alcove bench
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const colorHex = curbPalette[(k + (side > 0 ? 1 : 0)) % curbPalette.length];
        const zLocal = -bayDepth / 2 + 0.18 + k * ((bayDepth - 0.36) / 2);
        const topY = surfaceY + 0.025 + (rng() - 0.5) * 0.008;
        tmpStoneScale.set(1.08, 1, 0.95);
        tmpStonePos.set(side * (bayWidth / 2 + 0.05), topY - 0.0625, zLocal);
        tmpStoneQuat.setFromAxisAngle(yAxisVec, Math.PI / 2 + (rng() - 0.5) * 0.06);
        tmpStoneMat.compose(tmpStonePos, tmpStoneQuat, tmpStoneScale);
        tmpStoneMat.premultiply(bayMatrix);
        curbInstances.push({ matrix: tmpStoneMat.clone(), color: colorHex });
      }
    }

    for (let k = 0; k < 6; k++) {
      const colorHex = curbPalette[k % curbPalette.length];
      const xLocal = -bayWidth / 2 + 0.16 + k * ((bayWidth - 0.32) / 5);
      const topY = surfaceY + 0.025 + (rng() - 0.5) * 0.008;
      tmpStoneScale.set(1.02, 1, 0.95);
      tmpStonePos.set(xLocal, topY - 0.0625, -(bayDepth / 2 + 0.05));
      tmpStoneQuat.setFromAxisAngle(yAxisVec, (rng() - 0.5) * 0.06);
      tmpStoneMat.compose(tmpStonePos, tmpStoneQuat, tmpStoneScale);
      tmpStoneMat.premultiply(bayMatrix);
      curbInstances.push({ matrix: tmpStoneMat.clone(), color: colorHex });
    }

    // Collider datar agar ornamen bisa dipasang di lantai batu area bench (kecuali area api unggun)
    if (spec.id !== CAMPFIRE_SPEC.id) {
      const bayColliderGeo = new THREE.PlaneGeometry(bayWidth - 0.04, bayDepth - 0.04);
      bayColliderGeo.rotateX(-Math.PI / 2);
      const bayCollider = new THREE.Mesh(
        bayColliderGeo,
        new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
      );
      bayCollider.position.y = surfaceY;
      bayCollider.name = `bench-bay-collider-${spec.id}`;
      bayCollider.userData = {
        placementZone: 'walkway',
        surfaceY,
      };
      bayGroup.add(bayCollider);
      bayColliders.push(bayCollider);
    }

    group.add(bayGroup);
  }

  if (cobbleInstances.length) {
    const cobbleInst = new THREE.InstancedMesh(cobbleGeoBase, cobbleInstMat, cobbleInstances.length);
    cobbleInst.name = 'walkwayCobblesInstanced';
    cobbleInst.castShadow = true;
    cobbleInst.receiveShadow = true;
    const tmpCol = new THREE.Color();
    for (let i = 0; i < cobbleInstances.length; i++) {
      cobbleInst.setMatrixAt(i, cobbleInstances[i].matrix);
      cobbleInst.setColorAt(i, tmpCol.setHex(cobbleInstances[i].color));
    }
    cobbleInst.instanceMatrix.needsUpdate = true;
    if (cobbleInst.instanceColor) cobbleInst.instanceColor.needsUpdate = true;
    group.add(cobbleInst);
  }

  if (curbInstances.length) {
    const curbInst = new THREE.InstancedMesh(curbGeo, curbInstMat, curbInstances.length);
    curbInst.name = 'walkwayCurbsInstanced';
    curbInst.castShadow = true;
    curbInst.receiveShadow = true;
    const tmpCol = new THREE.Color();
    for (let i = 0; i < curbInstances.length; i++) {
      curbInst.setMatrixAt(i, curbInstances[i].matrix);
      curbInst.setColorAt(i, tmpCol.setHex(curbInstances[i].color));
    }
    curbInst.instanceMatrix.needsUpdate = true;
    if (curbInst.instanceColor) curbInst.instanceColor.needsUpdate = true;
    group.add(curbInst);
  }

  // Collider datar jalan batu berbentuk huruf C (melewati celah api unggun)
  // Setelah rotateX(-Math.PI/2), world angle α dipetakan ke RingGeometry angle θ = -α
  const colliderGeo = new THREE.RingGeometry(
    innerRadius,
    outerRadius,
    64,
    1,
    -campAngle + gapHalf,
    Math.PI * 2 - gapHalf * 2
  );
  colliderGeo.rotateX(-Math.PI / 2);
  const colliderMat = new THREE.MeshBasicMaterial({
    visible: false,
    side: THREE.DoubleSide,
  });
  const colliderMesh = new THREE.Mesh(colliderGeo, colliderMat);
  colliderMesh.position.y = surfaceY;
  colliderMesh.name = 'walkway-collider';
  colliderMesh.userData = {
    placementZone: 'walkway',
    surfaceY,
  };
  group.add(colliderMesh);

  // Collider tanah salju di celah api unggun (r = 3.5..5.2) agar area sekitar api tetap bisa dipakai
  const gapGroundGeo = new THREE.RingGeometry(
    innerRadius - 0.1,
    outerRadius + 0.1,
    20,
    1,
    -campAngle - gapHalf,
    gapHalf * 2
  );
  gapGroundGeo.rotateX(-Math.PI / 2);
  const gapGroundCollider = new THREE.Mesh(
    gapGroundGeo,
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  gapGroundCollider.position.y = 0.004;
  gapGroundCollider.name = 'campfire-gap-collider';
  gapGroundCollider.userData = {
    placementZone: 'wild_edge',
    surfaceY: 0,
  };
  group.add(gapGroundCollider);

  return { group, colliderMesh, bayColliders, gapGroundColliders: [gapGroundCollider] };
}

function createSkyMerryChristmas(scene) {
  const group = new THREE.Group();
  const baseY = 10.65;

  const font = new FontLoader().parse(gentilisBoldData);
  const textGeo = new TextGeometry('Merry Christmas', {
    font,
    size: 1.65,
    depth: 0.42,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 4,
  });

  textGeo.computeBoundingBox();
  const bbox = textGeo.boundingBox;
  const centerX = (bbox.min.x + bbox.max.x) / 2;
  const centerY = (bbox.min.y + bbox.max.y) / 2;
  const centerZ = (bbox.min.z + bbox.max.z) / 2;
  textGeo.translate(-centerX, -centerY, -centerZ);

  // Melengkung lembut mengikuti kubah langit (tetap teks 3D utuh dengan kedalaman)
  const pos = textGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, pos.getZ(i) + x * x * 0.011);
  }
  textGeo.computeVertexNormals();

  // Material PBR HDR emissive agar cahaya benar-benar memancar dari bentuk huruf 3D
  const frontMat = new THREE.MeshStandardMaterial({
    color: 0xfff2c2,
    emissive: 0xffc84a,
    emissiveIntensity: 2.25,
    roughness: 0.22,
    metalness: 0.45,
    fog: false,
  });

  const sideMat = new THREE.MeshStandardMaterial({
    color: 0xd9961e,
    emissive: 0xb86d0b,
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.85,
    fog: false,
  });

  const textMesh = new THREE.Mesh(textGeo, [frontMat, sideMat]);
  group.add(textMesh);

  // Cahaya hangat halus yang memancar dari tulisan 3D ke pucuk pohon sekitar
  const textLight = new THREE.PointLight(0xffd27a, 14, 26, 1.5);
  textLight.position.set(0, 9.6, -12.0);
  scene.add(textLight);

  group.position.set(0, baseY, -14.8);
  scene.add(group);

  function update(elapsedTime) {
    frontMat.emissiveIntensity = 2.1 + Math.sin(elapsedTime * 1.25) * 0.32;
    sideMat.emissiveIntensity = 0.9 + Math.sin(elapsedTime * 1.25) * 0.14;
    group.position.y = baseY + Math.sin(elapsedTime * 0.7) * 0.08;
  }

  return { group, update };
}

function createWoodenBench(spec, textures = null) {
  const group = new THREE.Group();

  const slatMat = new THREE.MeshStandardMaterial({
    color: 0x7d5034,
    roughness: 0.82,
    metalness: 0.04,
    normalMap: textures?.woodNormal || null,
  });
  const slatAltMat = new THREE.MeshStandardMaterial({
    color: 0x6b432b,
    roughness: 0.86,
    metalness: 0.04,
    normalMap: textures?.woodNormal || null,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    roughness: 0.55,
    metalness: 0.55,
  });
  applyEdgeWear(slatMat, { edgeColor: 0xc8ad8c, wearStrength: 0.28, wearSharpness: 2.8 });
  applyEdgeWear(slatAltMat, { edgeColor: 0xc0a27e, wearStrength: 0.28, wearSharpness: 2.8 });
  applyEdgeWear(frameMat, { edgeColor: 0x9aa6b5, wearStrength: 0.36, wearSharpness: 3.0 });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fb,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
  });

  const { width, depth, seatY, backrestTopY } = spec;
  const slatThickness = 0.045;
  const slatDepth = (depth - 0.08) / 3;

  // 3 bilah dudukan kayu (permukaan atas tepat di y = seatY)
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(width, slatThickness, slatDepth),
      i % 2 === 0 ? slatMat : slatAltMat
    );
    const zOffset = (i - 1) * (slatDepth + 0.028);
    slat.position.set(0, seatY - slatThickness / 2, zOffset);
    slat.castShadow = true;
    slat.receiveShadow = true;
    group.add(slat);
  }

  // Sandaran sedikit miring di sisi belakang (-Z lokal)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, seatY, -depth * 0.42);
  backGroup.rotation.x = -0.18;
  group.add(backGroup);

  const backHeight = backrestTopY - seatY;
  for (let i = 0; i < 2; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.13, 0.04),
      i === 0 ? slatAltMat : slatMat
    );
    slat.position.set(0, 0.18 + i * (backHeight * 0.42), 0);
    slat.castShadow = true;
    slat.receiveShadow = true;
    backGroup.add(slat);
  }

  // Sedikit taburan salju di atas sandaran
  const backrestSnow = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, 0.028, 0.052),
    snowMat
  );
  backrestSnow.position.set(0, 0.18 + backHeight * 0.42 + 0.072, 0);
  backGroup.add(backrestSnow);

  // Garland daun pinus + lampu hangat + pita merah-emas di sepanjang sandaran bangku jemaat
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0x1b5e36,
    roughness: 0.84,
    metalness: 0.02,
  });
  const garlandBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe8a6,
    emissive: 0xffc656,
    emissiveIntensity: 1.4,
    roughness: 0.22,
  });
  const garlandBowMat = new THREE.MeshStandardMaterial({
    color: 0xb81d2c,
    roughness: 0.56,
    metalness: 0.1,
  });
  const garlandY = 0.18 + backHeight * 0.42 + 0.015;
  const garlandBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, width * 0.94, 8),
    garlandMat
  );
  garlandBar.rotation.z = Math.PI / 2;
  garlandBar.position.set(0, garlandY, 0.035);
  backGroup.add(garlandBar);

  for (let b = 0; b < 5; b++) {
    const bx = -width * 0.36 + (b / 4) * (width * 0.72);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), garlandBulbMat);
    bulb.position.set(bx, garlandY - 0.012, 0.072);
    backGroup.add(bulb);
  }

  for (const side of [-1, 1]) {
    const bowDot = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 12), garlandBowMat);
    bowDot.position.set(side * (width * 0.42), garlandY, 0.055);
    backGroup.add(bowDot);
  }

  // Wreath Natal melingkar di tengah sandaran bangku (aman di luar area collider dudukan)
  const benchWreath = createChristmasWreath(0.18);
  benchWreath.position.set(0, 0.29, -0.045);
  benchWreath.rotation.y = Math.PI;
  backGroup.add(benchWreath);

  // Kaki & sandaran tangan kiri/kanan bertumpu rapi di atas dek kayu alcove bench
  const legBaseY = WALKWAY_BOUNDS.surfaceY;
  const frontLegHeight = seatY - legBaseY;
  const backLegHeight = backrestTopY - 0.06 - legBaseY;
  const legPositionsX = [-width * 0.42, width * 0.42];
  for (const lx of legPositionsX) {
    const frontLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, frontLegHeight, 0.06),
      frameMat
    );
    frontLeg.position.set(lx, legBaseY + frontLegHeight / 2, depth * 0.34);
    frontLeg.castShadow = true;
    frontLeg.receiveShadow = true;
    group.add(frontLeg);

    const backLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, backLegHeight, 0.06),
      frameMat
    );
    backLeg.position.set(lx, legBaseY + backLegHeight / 2, -depth * 0.38);
    backLeg.castShadow = true;
    backLeg.receiveShadow = true;
    group.add(backLeg);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, depth * 0.78), frameMat);
    crossBar.position.set(lx, seatY - 0.055, -0.02);
    crossBar.castShadow = true;
    group.add(crossBar);

    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.04, depth * 0.74), frameMat);
    armrest.position.set(lx, seatY + 0.21, -0.03);
    armrest.castShadow = true;
    group.add(armrest);

    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.21, 0.05), frameMat);
    armPost.position.set(lx, seatY + 0.105, depth * 0.3);
    armPost.castShadow = true;
    group.add(armPost);
  }

  // Collider dudukan bench dipersempit agar ornamen selalu di dalam batas sandaran & lengan kursi
  const safeW = spec.seatSafeWidth ?? width - 0.5;
  const safeD = spec.seatSafeDepth ?? depth - 0.24;
  const safeZ = spec.seatSafeCenterZ ?? 0.04;
  const colliderGeo = new THREE.PlaneGeometry(safeW, safeD);
  colliderGeo.rotateX(-Math.PI / 2);
  const colliderMat = new THREE.MeshBasicMaterial({
    visible: false,
    side: THREE.DoubleSide,
  });
  const colliderMesh = new THREE.Mesh(colliderGeo, colliderMat);
  colliderMesh.position.set(0, seatY, safeZ);
  colliderMesh.name = `bench-collider-${spec.id}`;
  colliderMesh.userData = {
    placementZone: 'bench',
    surfaceY: seatY,
    benchId: spec.id,
    rotationY: spec.rotationY,
  };
  group.add(colliderMesh);

  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.rotationY;

  return { group, colliderMesh };
}

function createPlacementHighlights(scene) {
  const group = new THREE.Group();
  group.visible = false;
  const animatedMats = [];

  function trackMat(mat, baseOpacity) {
    animatedMats.push({ mat, baseOpacity });
    return mat;
  }

  // 0. Area salju bawah pohon di dalam lingkar jalan batu
  const innerSnowGeo = new THREE.RingGeometry(0.82, 3.48, 48);
  innerSnowGeo.rotateX(-Math.PI / 2);
  const innerSnowFill = new THREE.Mesh(
    innerSnowGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffeab8,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      0.1
    )
  );
  innerSnowFill.position.y = 0.015;
  group.add(innerSnowFill);

  // 1. Jalan batu melingkar (mengikuti celah huruf C di sekitar api unggun)
  const campAngle = CAMPFIRE_SPEC.angle;
  const gapHalf = CAMPFIRE_SPEC.gapHalfAngle;
  const arcStart = -campAngle + gapHalf;
  const arcLength = Math.PI * 2 - gapHalf * 2;

  const walkwayFillGeo = new THREE.RingGeometry(3.62, 5.08, 64, 1, arcStart, arcLength);
  walkwayFillGeo.rotateX(-Math.PI / 2);
  const walkwayFill = new THREE.Mesh(
    walkwayFillGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffeab8,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      0.13
    )
  );
  walkwayFill.position.y = WALKWAY_BOUNDS.surfaceY + 0.014;
  group.add(walkwayFill);

  const walkwayLineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffeab8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0.28
  );
  for (const r of [3.62, 5.08]) {
    const rimGeo = new THREE.RingGeometry(r - 0.025, r + 0.025, 64, 1, arcStart, arcLength);
    rimGeo.rotateX(-Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, walkwayLineMat);
    rim.position.y = WALKWAY_BOUNDS.surfaceY + 0.016;
    group.add(rim);
  }

  // 2. Dek alcove & dudukan 4 bench kayu
  const bayMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffeab8,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0.11
  );
  const seatMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffeab8,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0.18
  );
  const seatBorderMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xffeab8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    0.34
  );

  const bayInnerR = 5.05;
  const bayOuterR = 6.15;
  const bayDepth = bayOuterR - bayInnerR;
  const bayWidth = 2.05;
  const bayMidR = (bayInnerR + bayOuterR) / 2;

  for (const spec of BENCH_SPECS) {
    const bayGeo = new THREE.PlaneGeometry(bayWidth - 0.06, bayDepth - 0.06);
    bayGeo.rotateX(-Math.PI / 2);
    const bayHighlight = new THREE.Mesh(bayGeo, bayMat);
    bayHighlight.position.set(
      Math.cos(spec.angle) * bayMidR,
      WALKWAY_BOUNDS.surfaceY + 0.014,
      Math.sin(spec.angle) * bayMidR
    );
    bayHighlight.rotation.y = spec.rotationY;
    group.add(bayHighlight);

    const seatW = spec.seatSafeWidth ?? spec.width - 0.5;
    const seatD = spec.seatSafeDepth ?? spec.depth - 0.24;
    const seatZ = spec.seatSafeCenterZ ?? 0.04;
    const seatGeo = new THREE.PlaneGeometry(seatW, seatD);
    seatGeo.rotateX(-Math.PI / 2);
    const cosR = Math.cos(spec.rotationY);
    const sinR = Math.sin(spec.rotationY);
    const seatWorldX = spec.x + seatZ * sinR;
    const seatWorldZ = spec.z + seatZ * cosR;
    const seatHighlight = new THREE.Mesh(seatGeo, seatMat);
    seatHighlight.position.set(seatWorldX, spec.seatY + 0.014, seatWorldZ);
    seatHighlight.rotation.y = spec.rotationY;
    group.add(seatHighlight);

    const seatEdges = new THREE.EdgesGeometry(seatGeo);
    const seatBorder = new THREE.LineSegments(seatEdges, seatBorderMat);
    seatBorder.position.set(seatWorldX, spec.seatY + 0.016, seatWorldZ);
    seatBorder.rotation.y = spec.rotationY;
    group.add(seatBorder);
  }

  // Highlight lembut untuk 2 bangku kayu api unggun
  for (const logSpec of CAMPFIRE_LOG_SEATS) {
    const lGeo = new THREE.PlaneGeometry(logSpec.width - 0.2, logSpec.depth - 0.1);
    lGeo.rotateX(-Math.PI / 2);
    const lMesh = new THREE.Mesh(lGeo, seatMat);
    lMesh.position.set(logSpec.x, logSpec.seatY + 0.012, logSpec.z);
    lMesh.rotation.y = logSpec.rotationY;
    group.add(lMesh);
  }

  // Highlight lembut untuk muka papan mading Natal
  const boardHLGeo = new THREE.PlaneGeometry(
    BULLETIN_BOARD_SPEC.pinHalfWidth * 2,
    BULLETIN_BOARD_SPEC.pinHalfHeight * 2
  );
  const cosB = Math.cos(BULLETIN_BOARD_SPEC.rotationY);
  const sinB = Math.sin(BULLETIN_BOARD_SPEC.rotationY);
  const bz = BULLETIN_BOARD_SPEC.boardSurfaceZ + 0.008;
  const bWorldX = BULLETIN_BOARD_SPEC.x + bz * sinB;
  const bWorldZ = BULLETIN_BOARD_SPEC.z + bz * cosB;
  const boardHL = new THREE.Mesh(boardHLGeo, seatMat);
  boardHL.position.set(bWorldX, BULLETIN_BOARD_SPEC.boardCenterY, bWorldZ);
  boardHL.rotation.y = BULLETIN_BOARD_SPEC.rotationY;
  group.add(boardHL);

  const boardEdges = new THREE.EdgesGeometry(boardHLGeo);
  const boardBorder = new THREE.LineSegments(boardEdges, seatBorderMat);
  boardBorder.position.set(bWorldX, BULLETIN_BOARD_SPEC.boardCenterY, bWorldZ);
  boardBorder.rotation.y = BULLETIN_BOARD_SPEC.rotationY;
  group.add(boardBorder);

  // 3. Pesisir salju depan pohon liar (gradasi lembut memudar ke luar)
  const edgeSize = 256;
  const edgeCanvas = document.createElement('canvas');
  edgeCanvas.width = edgeSize;
  edgeCanvas.height = edgeSize;
  const edgeCtx = edgeCanvas.getContext('2d');
  const half = edgeSize / 2;
  const innerNorm = 5.15 / 8.35;
  const edgeGrad = edgeCtx.createRadialGradient(half, half, half * innerNorm, half, half, half);
  edgeGrad.addColorStop(0, 'rgba(255, 234, 184, 0.95)');
  edgeGrad.addColorStop(0.62, 'rgba(255, 234, 184, 0.52)');
  edgeGrad.addColorStop(1, 'rgba(255, 234, 184, 0.0)');
  edgeCtx.fillStyle = edgeGrad;
  edgeCtx.fillRect(0, 0, edgeSize, edgeSize);
  const edgeTex = new THREE.CanvasTexture(edgeCanvas);
  edgeTex.needsUpdate = true;

  const wildGeo = new THREE.RingGeometry(5.15, 8.35, 64);
  wildGeo.rotateX(-Math.PI / 2);
  // Remap UVs so radial gradient maps accurately across world XZ ring
  const wPos = wildGeo.attributes.position;
  const wUv = wildGeo.attributes.uv;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const z = wPos.getZ(i);
    wUv.setXY(i, x / (8.35 * 2) + 0.5, z / (8.35 * 2) + 0.5);
  }
  wUv.needsUpdate = true;

  const wildFill = new THREE.Mesh(
    wildGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        map: edgeTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      0.11
    )
  );
  wildFill.position.y = 0.016;
  group.add(wildFill);

  const outerRimGeo = new THREE.RingGeometry(8.32, 8.38, 72);
  outerRimGeo.rotateX(-Math.PI / 2);
  const outerRim = new THREE.Mesh(
    outerRimGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffeab8,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      0.22
    )
  );
  outerRim.position.y = 0.018;
  group.add(outerRim);

  scene.add(group);

  function setVisible(visible) {
    group.visible = Boolean(visible);
  }

  function update(elapsedTime) {
    if (!group.visible) return;
    const wave = 0.85 + Math.sin(elapsedTime * 2.2) * 0.15;
    for (const entry of animatedMats) {
      entry.mat.opacity = entry.baseOpacity * wave;
    }
  }

  return { setVisible, update };
}

export function createEnvironment(scene, renderer = null) {
  scene.background = new THREE.Color(0x060e1c);
  scene.fog = new THREE.FogExp2(0x060e1c, 0.022);

  // Kumpulan tekstur prosedural pure-JS (snow, bark, stone, wood, hay, turbulence, alpha masks)
  const textures = createProceduralTextures();

  // Global Illumination (PMREM night sky + warm clearing + multi-bounce fill lights)
  const giSystem = setupGlobalIllumination(scene, renderer);

  // Pencahayaan malam yang hangat & lembut menjangkau jalan setapak, bench & pohon liar
  const hemiLight = new THREE.HemisphereLight(0x6e92c9, 0x22334d, 0.86);
  hemiLight.position.set(0, 22, 0);
  scene.add(hemiLight);

  const coolFill = new THREE.AmbientLight(0x52739e, 0.22);
  scene.add(coolFill);

  const moonLight = new THREE.DirectionalLight(0xd6e6ff, 1.15);
  moonLight.position.set(-10, 16, -11);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 42;
  const shadowSize = 12.5;
  moonLight.shadow.camera.left = -shadowSize;
  moonLight.shadow.camera.right = shadowSize;
  moonLight.shadow.camera.top = shadowSize;
  moonLight.shadow.camera.bottom = -shadowSize;
  moonLight.shadow.bias = -0.0005;
  if (renderer) {
    configureSoftShadows(renderer, moonLight);
  }
  scene.add(moonLight);

  const warmFill = new THREE.PointLight(0xffb56b, 16, 26, 1.5);
  warmFill.position.set(4.2, 3.4, 4.6);
  scene.add(warmFill);

  const warmBack = new THREE.PointLight(0xffc98b, 11, 24, 1.6);
  warmBack.position.set(-4.0, 2.8, -4.0);
  scene.add(warmBack);

  // Bulan lembut di kejauhan (digeser agar seimbang di samping tulisan langit)
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xf4f0dc })
  );
  moonMesh.position.set(-17.5, 13.5, -24);
  scene.add(moonMesh);

  // Tulisan "Merry Christmas" besar, megah, dan bercahaya di langit
  const skyText = createSkyMerryChristmas(scene);

  // Kubah bintang
  const starCount = 600;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.88);
    const radius = 56 + Math.random() * 18;
    starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    starPositions[i * 3 + 1] = Math.cos(phi) * radius + 2;
    starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.42,
    map: createStarTexture(),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xfff5de,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Tanah bersalju multi-ring dengan displacement mapping (area clearing tetap datar) + texture splatting
  const terrain = createDisplacedSnowTerrain(textures, {
    getGroundHeight,
    flatClearingRadius: FLAT_CLEARING_RADIUS,
    splatOpts: {
      campfirePos: { x: CAMPFIRE_SPEC.x, z: CAMPFIRE_SPEC.z },
      walkwayInnerR: WALKWAY_BOUNDS.innerRadius,
      walkwayOuterR: WALKWAY_BOUNDS.outerRadius,
      pondPos: { x: 8.0, z: -1.6 },
      pondRadius: 1.45,
    },
  });
  applySubsurfaceScattering(terrain.material, {
    sssColor: 0xbdd8f5,
    distortion: 0.22,
    power: 2.4,
    scale: 0.34,
  });
  scene.add(terrain.mesh);

  // Jalan setapak bebatuan alam melingkar dengan normal map & edge wear
  const walkway = createStoneWalkway(textures);
  scene.add(walkway.group);

  // 3 Bench kayu menghadap pohon utama
  const benchColliders = [];
  for (const spec of BENCH_SPECS) {
    const bench = createWoodenBench(spec, textures);
    scene.add(bench.group);
    benchColliders.push(bench.colliderMesh);
  }

  // Api unggun batu menyala menggantikan salah satu bench
  const campfire = createStoneCampfire(CAMPFIRE_SPEC, textures);
  scene.add(campfire.group);

  // Gramafon 3D di samping jalan setapak batu (klik untuk mute/unmute musik)
  const gramophone = createGramophone(GRAMOPHONE_SPEC, textures);
  scene.add(gramophone.group);

  // Papan mading pesan Natal di salju lapang dekat api unggun
  const bulletinBoard = createBulletinBoard(BULLETIN_BOARD_SPEC, textures);
  scene.add(bulletinBoard.group);

  // Adegan sleigh Santa terperosok ke tumpukan salju + 4 rusa besar yang aman
  const sleighScene = createSantaSleighScene(textures);
  scene.add(sleighScene.group);

  // Hiasan Natal Gereja: Gua Natal/Crèche, Altar & kain tematik, salib, lilin, candelabra, bunga, wreath, dan banner "Selamat Natal"
  const churchDecor = createChurchDecor(scene, textures);

  // Kolam mata air musim dingin setengah beku dengan planar reflection (Reflector) & flow map distortion
  const frozenPond = createFrozenReflectingPond(textures, {
    x: 8.0,
    z: -1.6,
    radius: 1.45,
    getSurfaceHeightAt: churchDecor.getSurfaceHeightAt,
  });
  scene.add(frozenPond.group);

  // Sinar volumetrik atmosferik (Bintang Betlehem -> Kandang, sinar bulan, halo puncak pohon)
  const volumetricLights = createVolumetricLights(scene, textures, {
    nativityPos: { x: 19.2, y: 0.4, z: -8.2 },
    moonPos: { x: -17.5, y: 13.5, z: -24 },
    treeTopPos: { x: 0, y: 6.25, z: 0 },
  });

  // Aurora Borealis beranimasi di langit utara (di belakang teks "Merry Christmas" & bulan)
  const aurora = createAuroraBorealis(scene, textures);

  // Sistem partikel multi-emitter (bara api unggun, asap lembut turbulen, debu emas/kunang-kunang)
  const particleSystems = createAdvancedParticleSystems(scene, {
    campfirePos: { x: CAMPFIRE_SPEC.x, y: 0.28, z: CAMPFIRE_SPEC.z },
    treeTopPos: { x: 0, y: 6.2, z: 0 },
    nativityPos: { x: 19.2, y: 1.5, z: -8.2 },
    textures,
  });

  // Collider area salju bawah pohon (di dalam lingkar batu, di luar batang & kado)
  const treeBaseGeo = new THREE.RingGeometry(
    INNER_SNOW_BOUNDS.minRadius,
    INNER_SNOW_BOUNDS.maxRadius,
    48
  );
  treeBaseGeo.rotateX(-Math.PI / 2);
  const treeBaseCollider = new THREE.Mesh(
    treeBaseGeo,
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  treeBaseCollider.position.y = 0.004;
  treeBaseCollider.name = 'tree-base-collider';
  treeBaseCollider.userData = {
    placementZone: 'tree_base',
    surfaceY: INNER_SNOW_BOUNDS.surfaceY,
  };
  scene.add(treeBaseCollider);

  // Collider area salju / pesisir depan pohon liar
  const wildEdgeGeo = new THREE.RingGeometry(
    WILD_EDGE_BOUNDS.innerRadius,
    WILD_EDGE_BOUNDS.outerRadius,
    64
  );
  wildEdgeGeo.rotateX(-Math.PI / 2);
  const wildEdgeCollider = new THREE.Mesh(
    wildEdgeGeo,
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  wildEdgeCollider.position.y = 0.004;
  wildEdgeCollider.name = 'wild-edge-collider';
  wildEdgeCollider.userData = {
    placementZone: 'wild_edge',
    surfaceY: WILD_EDGE_BOUNDS.surfaceY,
  };
  scene.add(wildEdgeCollider);

  // Pohon-pohon pinus liar bersalju tanpa lampu di sekeliling taman (selalu berdiri di atas lereng bukit salju)
  for (const treeSpec of WILD_TREES) {
    const pine = createWildPineTree(treeSpec, textures);
    pine.position.y = Math.max(
      treeSpec.y,
      churchDecor.getSurfaceHeightAt(treeSpec.x, treeSpec.z) - 0.15
    );
    scene.add(pine);
  }

  // 4 tiang lentera hangat kecil (didefinisikan lebih awal agar bebas bentrok dengan scatter batu)
  const gardenLampCoords = [
    [5.2, -5.2],
    [10.4, -3.8],
    [-3.1, 7.4],
    [3.1, 7.4],
  ];

  // Isi area salju kosong memakai Poisson Disk Sampling 360° + InstancedMesh ringan
  const pondPos = { x: 8.0, z: -1.6 };
  const scatterGroup = new THREE.Group();
  scatterGroup.name = 'poissonGroundScatter';
  const scatterSamples = samplePoissonRing({
    minR: 6.4,
    maxR: 15.2,
    minDist: 2.85,
    seed: 202699,
    filter: (x, z) => {
      if (Math.hypot(x - CAMPFIRE_SPEC.x, z - CAMPFIRE_SPEC.z) < 2.2) return false;
      if (Math.hypot(x - GRAMOPHONE_SPEC.x, z - GRAMOPHONE_SPEC.z) < 1.8) return false;
      if (Math.hypot(x - BULLETIN_BOARD_SPEC.x, z - BULLETIN_BOARD_SPEC.z) < 2.9) return false;
      if (Math.hypot(x - pondPos.x, z - pondPos.z) < 2.85) return false;
      if (Math.hypot(x - 19.2, z - -8.2) < 8.6) return false;
      if (x >= -9.8 && x <= -5.0 && z >= -3.8 && z <= 3.3) return false;
      if (BENCH_SPECS.some((b) => Math.hypot(x - b.x, z - b.z) < 1.8)) return false;
      if (gardenLampCoords.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 1.5)) return false;
      if (churchDecor.isNearWiseMenTrail(x, z, 2.5)) return false; // bebas dari jalan setapak Tiga Raja
      return WILD_TREES.every((t) => Math.hypot(x - t.x, z - t.z) >= 1.35);
    },
  });

  const rockMatrices = [];
  const shrubMatrices = [];
  const shrubCapMatrices = [];
  const driftMatrices = [];
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  scatterSamples.forEach((pt, idx) => {
    const sy = Math.max(getGroundHeight(pt.x, pt.z), churchDecor.getSurfaceHeightAt(pt.x, pt.z));
    const kind = idx % 3;
    const rotY = (idx * 2.17) % (Math.PI * 2);
    if (kind === 0) {
      tmpPos.set(pt.x, sy + 0.08, pt.z);
      tmpEuler.set((idx % 5) * 0.08, rotY, (idx % 3) * 0.06);
      tmpQuat.setFromEuler(tmpEuler);
      const s = 0.24 + (idx % 4) * 0.06;
      tmpScale.set(s * 1.25, s * 0.72, s);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      rockMatrices.push(tmpMat.clone());
    } else if (kind === 1) {
      // Semak musim dingin membulat bertopi salju (bukan kerucut segitiga polos)
      const s = 0.78 + (idx % 4) * 0.14;
      tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      tmpPos.set(pt.x, sy + 0.12 * s, pt.z);
      tmpScale.set(s * 1.15, s * 0.65, s * 1.05);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      shrubMatrices.push(tmpMat.clone());

      tmpPos.set(pt.x, sy + 0.22 * s, pt.z);
      tmpScale.set(s * 1.05, s * 0.52, s * 0.96);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      shrubCapMatrices.push(tmpMat.clone());
    } else {
      tmpPos.set(pt.x, sy - 0.03, pt.z);
      tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const s = 0.55 + (idx % 3) * 0.18;
      tmpScale.set(s * 1.85, s * 0.16, s * 1.55);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      driftMatrices.push(tmpMat.clone());
    }
  });

  if (rockMatrices.length) {
    const rMat = new THREE.MeshStandardMaterial({
      color: 0x636d7a,
      roughness: 0.9,
      metalness: 0.03,
      flatShading: true,
    });
    applyEdgeWear(rMat, { edgeColor: 0xd8e6f4, wearStrength: 0.36, wearSharpness: 2.3 });
    const rInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rMat, rockMatrices.length);
    rInst.receiveShadow = true;
    rockMatrices.forEach((m, i) => rInst.setMatrixAt(i, m));
    rInst.instanceMatrix.needsUpdate = true;
    scatterGroup.add(rInst);
  }
  if (shrubMatrices.length) {
    const sMat = new THREE.MeshStandardMaterial({
      color: 0x1e4f34,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    });
    applySubsurfaceScattering(sMat, { sssColor: 0x3f965d, distortion: 0.24, power: 2.3, scale: 0.28 });
    const sInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.32, 1),
      sMat,
      shrubMatrices.length
    );
    sInst.receiveShadow = true;
    shrubMatrices.forEach((m, i) => sInst.setMatrixAt(i, m));
    sInst.instanceMatrix.needsUpdate = true;
    scatterGroup.add(sInst);

    const scMat = new THREE.MeshStandardMaterial({
      color: 0xe8f1fa,
      roughness: 0.9,
      metalness: 0.02,
    });
    applySubsurfaceScattering(scMat, { sssColor: 0xbfdcf7, distortion: 0.22, power: 2.5, scale: 0.28 });
    const scInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.24, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      scMat,
      shrubCapMatrices.length
    );
    scInst.receiveShadow = true;
    shrubCapMatrices.forEach((m, i) => scInst.setMatrixAt(i, m));
    scInst.instanceMatrix.needsUpdate = true;
    scatterGroup.add(scInst);
  }
  if (driftMatrices.length) {
    const dMat = new THREE.MeshStandardMaterial({
      color: 0xe2ecf7,
      roughness: 0.9,
      metalness: 0.02,
      normalMap: textures.snowNormal || null,
    });
    applySubsurfaceScattering(dMat, { sssColor: 0xbfdcf7, distortion: 0.22, power: 2.5, scale: 0.3 });
    const dInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      dMat,
      driftMatrices.length
    );
    dInst.receiveShadow = true;
    driftMatrices.forEach((m, i) => dInst.setMatrixAt(i, m));
    dInst.instanceMatrix.needsUpdate = true;
    scatterGroup.add(dInst);
  }
  scene.add(scatterGroup);

  // 4 tiang lentera hangat kecil di sudut taman yang sebelumnya agak gelap/kosong
  const lampPostGeo = new THREE.CylinderGeometry(0.045, 0.06, 1.35, 7);
  const lampPostMat = new THREE.MeshStandardMaterial({
    color: 0x3a2a1f,
    roughness: 0.88,
    normalMap: textures.woodNormal || null,
  });
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xffe8a6,
    emissive: 0xffb84d,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  for (const [lx, lz] of gardenLampCoords) {
    const ly = Math.max(getGroundHeight(lx, lz), churchDecor.getSurfaceHeightAt(lx, lz));
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(lampPostGeo, lampPostMat);
    pole.position.y = 0.675;
    lamp.add(pole);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lampGlobeMat);
    globe.position.y = 1.42;
    lamp.add(globe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.11, 6), lampPostMat);
    cap.position.y = 1.54;
    lamp.add(cap);
    lamp.position.set(lx, ly, lz);
    scene.add(lamp);
  }

  // Hutan pinus fraktal rekursif (daun alpha-masked) tersebar rapat 360° memeluk kaki gunung
  const fractalSamples = samplePoissonRing({
    minR: 11.5,
    maxR: 23.5,
    minDist: 3.9,
    seed: 202612,
    filter: (x, z) => {
      if (Math.hypot(x - 19.2, z - -8.2) < 9.0) return false; // bebas dari Kandang Natal
      if (Math.hypot(x - 16.5, z - 22.5) < 10.0) return false; // bebas dari bukit 3 Raja
      if (Math.hypot(x - pondPos.x, z - pondPos.z) < 3.6) return false; // bebas dari kolam refleksi
      if (Math.hypot(x - 0, z - 7.65) < 3.6) return false; // bebas dari mading
      if (Math.hypot(x - CAMPFIRE_SPEC.x, z - CAMPFIRE_SPEC.z) < 6.5) return false; // bebas dari api unggun
      if (x >= -13.5 && x <= -4.5 && z >= -5.0 && z <= 6.5) return false; // bebas dari sleigh & rusa
      if (z > 6.0 && Math.abs(x) < 10.5) return false; // jaga koridor kamera depan & api unggun
      if (churchDecor.isNearWiseMenTrail(x, z, 3.8)) return false; // bebas dari jalan setapak Tiga Raja
      if (z < -8 && Math.abs(x) < 3.8) return false; // jaga koridor pandangan tulisan langit
      const hC = Math.max(getGroundHeight(x, z), churchDecor.getSurfaceHeightAt(x, z));
      const hMax = Math.max(
        churchDecor.getSurfaceHeightAt(x + 1.4, z),
        churchDecor.getSurfaceHeightAt(x - 1.4, z),
        churchDecor.getSurfaceHeightAt(x, z + 1.4),
        churchDecor.getSurfaceHeightAt(x, z - 1.4)
      );
      if (hMax - hC > 0.65) return false; // hindari lereng curam agar daun bawah tidak tertimbun salju
      return WILD_TREES.every((t) => Math.hypot(x - t.x, z - t.z) >= 2.8);
    },
  });
  const fractalSpecs = fractalSamples.map((pt, idx) => ({
    x: pt.x,
    y: Math.max(getGroundHeight(pt.x, pt.z), churchDecor.getSurfaceHeightAt(pt.x, pt.z)) - 0.04,
    z: pt.z,
    height: 4.2 + (idx % 4) * 0.65,
    baseRadius: 1.25 + (idx % 3) * 0.2,
    depth: 3,
    seed: 100 + idx * 17,
    rotY: (idx * 1.7) % (Math.PI * 2),
  }));
  const fractalForest = createFractalForest(fractalSpecs, textures);
  scene.add(fractalForest);

  // Kado-kado dekoratif di bawah pohon utama (memakai FLOOR_GIFT_SPECS bersama)
  for (const spec of FLOOR_GIFT_SPECS) {
    const gift = createFloorGiftBox(
      spec.size[0],
      spec.size[1],
      spec.size[2],
      spec.box,
      spec.ribbon,
      textures
    );
    gift.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    gift.rotation.y = spec.rot;
    scene.add(gift);
  }

  // Salju jatuh lembut
  const snowCount = 700;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowDrifts = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 34;
    snowPositions[i * 3 + 1] = Math.random() * 14 + 0.2;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    snowSpeeds[i] = 0.55 + Math.random() * 0.9;
    snowDrifts[i] = Math.random() * Math.PI * 2;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.2,
    map: textures.snowflakeAlpha || createSnowflakeTexture(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    color: 0xffffff,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // Highlight lembut zona penempatan valid saat mode geser aktif
  const placementHighlights = createPlacementHighlights(scene);

  function update(dt, elapsedTime) {
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      pos[idx + 1] -= snowSpeeds[i] * dt;
      pos[idx] += Math.sin(elapsedTime * 0.7 + snowDrifts[i]) * 0.22 * dt;
      pos[idx + 2] += Math.cos(elapsedTime * 0.55 + snowDrifts[i]) * 0.18 * dt;

      if (pos[idx + 1] < 0) {
        pos[idx + 1] = 13.5 + Math.random() * 1.5;
        pos[idx] = (Math.random() - 0.5) * 34;
        pos[idx + 2] = (Math.random() - 0.5) * 34;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // Sedikit kerlip halus pada bintang langit, tulisan Merry Christmas, api unggun, gramafon & rusa
    starMat.opacity = 0.78 + Math.sin(elapsedTime * 0.9) * 0.12;
    skyText.update(elapsedTime);
    campfire.update(dt, elapsedTime);
    gramophone.update(dt, elapsedTime);
    bulletinBoard.update(elapsedTime);
    sleighScene.update(elapsedTime);
    churchDecor.update(dt, elapsedTime);
    frozenPond.update(elapsedTime);
    volumetricLights.update(elapsedTime);
    aurora.update(elapsedTime);
    particleSystems.update(dt, elapsedTime);
    placementHighlights.update(elapsedTime);
  }

  function dispose() {
    giSystem.dispose?.();
    volumetricLights.dispose?.();
    aurora.dispose?.();
    particleSystems.dispose?.();
  }

  const placementColliders = [
    ...benchColliders,
    ...campfire.seatColliders,
    bulletinBoard.colliderMesh,
    walkway.colliderMesh,
    ...walkway.bayColliders,
    treeBaseCollider,
    wildEdgeCollider,
    ...walkway.gapGroundColliders,
  ];

  return {
    update,
    dispose,
    textures,
    placementColliders,
    setPlacementHighlightsVisible: placementHighlights.setVisible,
    gramophone,
  };
}
