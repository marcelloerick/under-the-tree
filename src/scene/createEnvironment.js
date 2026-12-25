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

function createFloorGiftBox(width, height, depth, boxColor, ribbonColor) {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.42,
    metalness: 0.08,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.25,
    metalness: 0.55,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), boxMat);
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

function createWildPineTree(spec) {
  const group = new THREE.Group();

  const trunkHeight = spec.height * 0.26;
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x452d1f,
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
    transparent: true,
    opacity: 0.78,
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

    const coneMat = new THREE.MeshStandardMaterial({
      color: foliageColors[i % foliageColors.length],
      roughness: 0.88,
      metalness: 0.0,
      flatShading: true,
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

function createStoneWalkway() {
  const group = new THREE.Group();
  const { innerRadius, outerRadius, surfaceY } = WALKWAY_BOUNDS;
  const rng = createMulberry32(20261222);
  const campAngle = CAMPFIRE_SPEC.angle;
  const gapHalf = CAMPFIRE_SPEC.gapHalfAngle;

  const mortarMat = new THREE.MeshStandardMaterial({
    color: 0x3f4956,
    roughness: 0.96,
    metalness: 0.02,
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

  // Palet batu alam musim dingin (slate, granit abu hangat, batu sungai)
  const stonePalette = [0x8a939e, 0x77818d, 0x9aa2ac, 0x6b7480, 0x83888f, 0x948f87];
  const stoneMaterials = stonePalette.map(
    (color, idx) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85 + (idx % 3) * 0.035,
        metalness: 0.04,
        flatShading: true,
      })
  );

  const cobbleGeos = [
    createCobbleGeometry(1, 7),
    createCobbleGeometry(2, 8),
    createCobbleGeometry(3, 6),
    createCobbleGeometry(4, 7),
  ];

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

      const stoneGeo = cobbleGeos[(i + courseIdx * 3) % cobbleGeos.length];
      const stoneMat = stoneMaterials[Math.floor(rng() * stoneMaterials.length)];
      const stone = new THREE.Mesh(stoneGeo, stoneMat);

      const scaleX = course.tangScale * (0.9 + rng() * 0.22) * crumbleShrink;
      const scaleZ = course.radialScale * (0.9 + rng() * 0.2) * crumbleShrink;
      const stoneTopY = surfaceY + sinkOffset + (rng() - 0.5) * 0.01;
      const heightScale = 1.0 + rng() * 0.14;
      const halfH = (0.055 * heightScale) / 2;

      stone.scale.set(scaleX, heightScale, scaleZ);
      stone.position.set(x, stoneTopY - halfH, z);
      stone.rotation.set(
        scatterTilt,
        Math.atan2(x, z) + (rng() - 0.5) * 0.28,
        scatterTilt * 0.6
      );
      stone.castShadow = true;
      stone.receiveShadow = true;
      group.add(stone);
    }
  });

  // Batu tepi (curb stones) slate gelap tebal di sepanjang sisi dalam & luar jalan
  const curbPalette = [0x5c6673, 0x687280, 0x525c68];
  const curbMaterials = curbPalette.map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9,
        metalness: 0.04,
        flatShading: true,
      })
  );
  const curbGeo = new THREE.BoxGeometry(0.32, 0.125, 0.16);

  const innerCurbCount = 62;
  const innerCurbR = innerRadius - 0.07;
  for (let i = 0; i < innerCurbCount; i++) {
    const angle = (i / innerCurbCount) * Math.PI * 2;
    const distFromFire = angleDiff(angle, campAngle);
    if (distFromFire < 0.38) continue;

    const curb = new THREE.Mesh(curbGeo, curbMaterials[i % curbMaterials.length]);
    const isCrumbleEdge = distFromFire < 0.56;
    const x = Math.cos(angle) * innerCurbR;
    const z = Math.sin(angle) * innerCurbR;
    const topY =
      surfaceY +
      0.025 +
      (isCrumbleEdge ? -0.025 : 0) +
      (rng() - 0.5) * 0.01;
    curb.scale.set(
      (0.92 + rng() * 0.16) * (isCrumbleEdge ? 0.78 : 1),
      1,
      0.94 + rng() * 0.14
    );
    curb.position.set(x, topY - 0.0625, z);
    curb.rotation.set(
      isCrumbleEdge ? (rng() - 0.5) * 0.18 : 0,
      Math.atan2(x, z) + (rng() - 0.5) * (isCrumbleEdge ? 0.35 : 0.06),
      isCrumbleEdge ? (rng() - 0.5) * 0.16 : 0
    );
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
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

    const curb = new THREE.Mesh(curbGeo, curbMaterials[i % curbMaterials.length]);
    const isCrumbleEdge = distFromFire < 0.56;
    const x = Math.cos(angle) * outerCurbR;
    const z = Math.sin(angle) * outerCurbR;
    const topY =
      surfaceY +
      0.025 +
      (isCrumbleEdge ? -0.025 : 0) +
      (rng() - 0.5) * 0.01;
    curb.scale.set(
      (0.92 + rng() * 0.16) * (isCrumbleEdge ? 0.78 : 1),
      1,
      0.94 + rng() * 0.14
    );
    curb.position.set(x, topY - 0.0625, z);
    curb.rotation.set(
      isCrumbleEdge ? (rng() - 0.5) * 0.18 : 0,
      Math.atan2(x, z) + (rng() - 0.5) * (isCrumbleEdge ? 0.35 : 0.06),
      isCrumbleEdge ? (rng() - 0.5) * 0.16 : 0
    );
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Alcove / bench bay berbatu yang menyatu rapi dari jalan setapak melingkar
  const bayColliders = [];
  const bayInnerR = 5.05;
  const bayOuterR = 6.15;
  const bayDepth = bayOuterR - bayInnerR;
  const bayMidR = (bayInnerR + bayOuterR) / 2;

  for (const spec of baySpecs) {
    const bayGroup = new THREE.Group();
    const bx = Math.cos(spec.angle) * bayMidR;
    const bz = Math.sin(spec.angle) * bayMidR;
    bayGroup.position.set(bx, 0, bz);
    bayGroup.rotation.y = spec.rotationY;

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

        const stoneGeo = cobbleGeos[(rIdx * 3 + cIdx) % cobbleGeos.length];
        const stoneMat = stoneMaterials[Math.floor(rng() * stoneMaterials.length)];
        const stone = new THREE.Mesh(stoneGeo, stoneMat);

        const stoneTopY = surfaceY + (rng() - 0.5) * 0.008;
        const heightScale = 1.0 + rng() * 0.12;
        const halfH = (0.055 * heightScale) / 2;

        stone.scale.set(1.06 + rng() * 0.16, heightScale, 0.96 + rng() * 0.16);
        stone.position.set(xLocal, stoneTopY - halfH, zLocal + (rng() - 0.5) * 0.03);
        stone.rotation.y = (rng() - 0.5) * 0.35;
        stone.castShadow = true;
        stone.receiveShadow = true;
        bayGroup.add(stone);
      }
    }

    // Batu tepi kiri, kanan, dan belakang alcove bench
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const curb = new THREE.Mesh(curbGeo, curbMaterials[(k + (side > 0 ? 1 : 0)) % curbMaterials.length]);
        const zLocal = -bayDepth / 2 + 0.18 + k * ((bayDepth - 0.36) / 2);
        const topY = surfaceY + 0.025 + (rng() - 0.5) * 0.008;
        curb.scale.set(1.08, 1, 0.95);
        curb.position.set(side * (bayWidth / 2 + 0.05), topY - 0.0625, zLocal);
        curb.rotation.y = Math.PI / 2 + (rng() - 0.5) * 0.06;
        curb.castShadow = true;
        curb.receiveShadow = true;
        bayGroup.add(curb);
      }
    }

    for (let k = 0; k < 6; k++) {
      const curb = new THREE.Mesh(curbGeo, curbMaterials[k % curbMaterials.length]);
      const xLocal = -bayWidth / 2 + 0.16 + k * ((bayWidth - 0.32) / 5);
      const topY = surfaceY + 0.025 + (rng() - 0.5) * 0.008;
      curb.scale.set(1.02, 1, 0.95);
      curb.position.set(xLocal, topY - 0.0625, -(bayDepth / 2 + 0.05));
      curb.rotation.y = (rng() - 0.5) * 0.06;
      curb.castShadow = true;
      curb.receiveShadow = true;
      bayGroup.add(curb);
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

function createWoodenBench(spec) {
  const group = new THREE.Group();

  const slatMat = new THREE.MeshStandardMaterial({
    color: 0x7d5034,
    roughness: 0.82,
    metalness: 0.04,
  });
  const slatAltMat = new THREE.MeshStandardMaterial({
    color: 0x6b432b,
    roughness: 0.86,
    metalness: 0.04,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    roughness: 0.55,
    metalness: 0.55,
  });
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

export function createEnvironment(scene) {
  scene.background = new THREE.Color(0x060e1c);
  scene.fog = new THREE.FogExp2(0x060e1c, 0.019);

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

  // Tanah bersalju multi-ring: datar tepat di y = 0 sampai FLAT_CLEARING_RADIUS, lalu berbukit lembut
  const groundGeo = createSnowTerrainGeometry();

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xdbe8f5,
    roughness: 0.88,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // Jalan setapak bebatuan alam melingkar
  const walkway = createStoneWalkway();
  scene.add(walkway.group);

  // 3 Bench kayu menghadap pohon utama
  const benchColliders = [];
  for (const spec of BENCH_SPECS) {
    const bench = createWoodenBench(spec);
    scene.add(bench.group);
    benchColliders.push(bench.colliderMesh);
  }

  // Api unggun batu menyala menggantikan salah satu bench
  const campfire = createStoneCampfire(CAMPFIRE_SPEC);
  scene.add(campfire.group);

  // Gramafon 3D di samping jalan setapak batu (klik untuk mute/unmute musik)
  const gramophone = createGramophone(GRAMOPHONE_SPEC);
  scene.add(gramophone.group);

  // Papan mading pesan Natal di salju lapang dekat api unggun
  const bulletinBoard = createBulletinBoard(BULLETIN_BOARD_SPEC);
  scene.add(bulletinBoard.group);

  // Adegan sleigh Santa terperosok ke tumpukan salju + 4 rusa besar yang aman
  const sleighScene = createSantaSleighScene();
  scene.add(sleighScene.group);

  // Hiasan Natal Gereja: Gua Natal/Crèche, Altar & kain tematik, salib, lilin, candelabra, bunga, wreath, dan banner "Selamat Natal"
  const churchDecor = createChurchDecor(scene);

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
    const pine = createWildPineTree(treeSpec);
    pine.position.y = Math.max(
      treeSpec.y,
      churchDecor.getSurfaceHeightAt(treeSpec.x, treeSpec.z) - 0.15
    );
    scene.add(pine);
  }

  // Kado-kado dekoratif di bawah pohon utama (memakai FLOOR_GIFT_SPECS bersama)
  for (const spec of FLOOR_GIFT_SPECS) {
    const gift = createFloorGiftBox(
      spec.size[0],
      spec.size[1],
      spec.size[2],
      spec.box,
      spec.ribbon
    );
    gift.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    gift.rotation.y = spec.rot;
    scene.add(gift);
  }

  // Salju jatuh lembut
  const snowCount = 1050;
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
    size: 0.16,
    map: createSnowflakeTexture(),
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
    placementHighlights.update(elapsedTime);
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
    placementColliders,
    setPlacementHighlightsVisible: placementHighlights.setVisible,
    gramophone,
  };
}
