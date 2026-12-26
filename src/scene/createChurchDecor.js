import * as THREE from 'three';
import {
  NATIVITY_SCENE_SPEC,
  WISE_MEN_MOUND_SPEC,
  getGroundHeight,
} from './placementLayout.js';
import {
  applyEdgeWear,
  applySubsurfaceScattering,
} from './graphics/materialEnhancements.js';
import { applyRockDisplacement } from './graphics/terrainSplatting.js';

// Palet warna liturgi Natal gereja: merah, hijau, emas, dan putih
const LITURGICAL = {
  red: 0xb81d2c,
  redBright: 0xd62839,
  green: 0x1b5e36,
  greenDeep: 0x144528,
  greenLight: 0x247344,
  gold: 0xe8be4a,
  goldBright: 0xf4c430,
  white: 0xfaf8f2,
  cream: 0xf2ebd9,
  woodDark: 0x4d311f,
  woodWarm: 0x6f4a2e,
  woodLight: 0x8f6540,
  hay: 0xd9b355,
  skin: 0xe8c4a2,
  skinWarm: 0xd4a47c,
  skinDeep: 0x9d6b47,
  maryBlue: 0x2c5c8f,
  emerald: 0x1f6b48,
};

function createSharedMats(textures = null) {
  const mats = {
    red: new THREE.MeshStandardMaterial({
      color: LITURGICAL.red,
      roughness: 0.62,
      metalness: 0.08,
    }),
    redBright: new THREE.MeshStandardMaterial({
      color: LITURGICAL.redBright,
      roughness: 0.48,
      metalness: 0.1,
    }),
    green: new THREE.MeshStandardMaterial({
      color: LITURGICAL.green,
      roughness: 0.82,
      metalness: 0.02,
    }),
    greenDeep: new THREE.MeshStandardMaterial({
      color: LITURGICAL.greenDeep,
      roughness: 0.86,
      metalness: 0.02,
    }),
    greenLight: new THREE.MeshStandardMaterial({
      color: LITURGICAL.greenLight,
      roughness: 0.78,
      metalness: 0.02,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: LITURGICAL.gold,
      emissive: 0xb88918,
      emissiveIntensity: 0.28,
      roughness: 0.24,
      metalness: 0.82,
    }),
    goldBright: new THREE.MeshStandardMaterial({
      color: LITURGICAL.goldBright,
      emissive: 0xffc83d,
      emissiveIntensity: 1.38,
      roughness: 0.2,
      metalness: 0.72,
    }),
    white: new THREE.MeshStandardMaterial({
      color: LITURGICAL.white,
      roughness: 0.68,
      metalness: 0.04,
    }),
    whiteGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff0c8,
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.05,
    }),
    cream: new THREE.MeshStandardMaterial({
      color: LITURGICAL.cream,
      roughness: 0.76,
      metalness: 0.02,
    }),
    wax: new THREE.MeshStandardMaterial({
      color: 0xfff9ea,
      emissive: 0xffdda0,
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.02,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: LITURGICAL.woodDark,
      roughness: 0.9,
      metalness: 0.02,
    }),
    woodWarm: new THREE.MeshStandardMaterial({
      color: LITURGICAL.woodWarm,
      roughness: 0.85,
      metalness: 0.02,
    }),
    woodLight: new THREE.MeshStandardMaterial({
      color: LITURGICAL.woodLight,
      roughness: 0.82,
      metalness: 0.02,
    }),
    hay: new THREE.MeshStandardMaterial({
      color: LITURGICAL.hay,
      roughness: 0.94,
      metalness: 0.0,
    }),
    hayLight: new THREE.MeshStandardMaterial({
      color: 0xe4c46a,
      roughness: 0.93,
      metalness: 0.0,
    }),
    hayDeep: new THREE.MeshStandardMaterial({
      color: 0xb68d36,
      roughness: 0.96,
      metalness: 0.0,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xb86240,
      roughness: 0.86,
      metalness: 0.02,
    }),
    terracottaDark: new THREE.MeshStandardMaterial({
      color: 0x8f482d,
      roughness: 0.88,
      metalness: 0.02,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x353a42,
      roughness: 0.62,
      metalness: 0.58,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x2b5a78,
      roughness: 0.18,
      metalness: 0.15,
    }),
    woodCut: new THREE.MeshStandardMaterial({
      color: 0xc9a87c,
      roughness: 0.88,
      metalness: 0.0,
    }),
    snow: new THREE.MeshStandardMaterial({
      color: 0xeef5fc,
      roughness: 0.92,
      metalness: 0.0,
    }),
    maryBlue: new THREE.MeshStandardMaterial({
      color: LITURGICAL.maryBlue,
      roughness: 0.72,
      metalness: 0.04,
    }),
    emerald: new THREE.MeshStandardMaterial({
      color: LITURGICAL.emerald,
      roughness: 0.65,
      metalness: 0.08,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: LITURGICAL.skin,
      roughness: 0.76,
      metalness: 0.02,
    }),
    skinWarm: new THREE.MeshStandardMaterial({
      color: LITURGICAL.skinWarm,
      roughness: 0.76,
      metalness: 0.02,
    }),
    skinDeep: new THREE.MeshStandardMaterial({
      color: LITURGICAL.skinDeep,
      roughness: 0.76,
      metalness: 0.02,
    }),
    hairDark: new THREE.MeshStandardMaterial({
      color: 0x3a2618,
      roughness: 0.88,
      metalness: 0.0,
    }),
    wool: new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      roughness: 0.92,
      metalness: 0.0,
    }),
    charcoal: new THREE.MeshStandardMaterial({
      color: 0x252830,
      roughness: 0.78,
      metalness: 0.05,
    }),
    marble: new THREE.MeshStandardMaterial({
      color: 0xf2eee6,
      roughness: 0.42,
      metalness: 0.08,
    }),
    eye: new THREE.MeshStandardMaterial({
      color: 0x181b20,
      roughness: 0.16,
      metalness: 0.2,
    }),
    eyeShine: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      roughness: 0.1,
    }),
    blush: new THREE.MeshStandardMaterial({
      color: 0xe9969e,
      roughness: 0.8,
      metalness: 0.0,
    }),
    innerEar: new THREE.MeshStandardMaterial({
      color: 0xe6b2ac,
      roughness: 0.82,
      metalness: 0.0,
    }),
    beardBrown: new THREE.MeshStandardMaterial({
      color: 0x4a3121,
      roughness: 0.88,
      metalness: 0.0,
    }),
    beardGrey: new THREE.MeshStandardMaterial({
      color: 0xd5d9e0,
      roughness: 0.86,
      metalness: 0.0,
    }),
    hairGold: new THREE.MeshStandardMaterial({
      color: 0xe2b659,
      roughness: 0.72,
      metalness: 0.08,
    }),
  };

  if (textures) {
    if (textures.woodNormal) {
      mats.woodDark.normalMap = textures.woodNormal;
      mats.woodWarm.normalMap = textures.woodNormal;
      mats.woodLight.normalMap = textures.woodNormal;
    }
    if (textures.hayNormal) {
      mats.hay.normalMap = textures.hayNormal;
      mats.hayLight.normalMap = textures.hayNormal;
      mats.hayDeep.normalMap = textures.hayNormal;
    }
    if (textures.snowNormal) {
      mats.snow.normalMap = textures.snowNormal;
    }
  }

  applySubsurfaceScattering(mats.wax, {
    sssColor: 0xffcf7a,
    distortion: 0.35,
    power: 2.0,
    scale: 0.65,
  });
  applySubsurfaceScattering(mats.redBright, {
    sssColor: 0xff6b6b,
    distortion: 0.25,
    power: 2.2,
    scale: 0.32,
  });
  applySubsurfaceScattering(mats.snow, {
    sssColor: 0xbfdcf7,
    distortion: 0.22,
    power: 2.5,
    scale: 0.38,
  });
  applyEdgeWear(mats.woodWarm, { edgeColor: 0xc2a27d, wearStrength: 0.28, wearSharpness: 2.8 });
  applyEdgeWear(mats.iron, { edgeColor: 0x9aa4b2, wearStrength: 0.42, wearSharpness: 3.1 });

  return mats;
}

function createBow(mat, accentMat = null, scale = 1) {
  const bow = new THREE.Group();
  const loopGeo = new THREE.TorusGeometry(0.048, 0.014, 7, 14);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, mat);
    loop.scale.set(1.15, 0.72, 0.7);
    loop.position.set(side * 0.045, 0.015, 0);
    loop.rotation.z = side * -0.45;
    bow.add(loop);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.085, 0.012), mat);
    tail.position.set(side * 0.026, -0.045, 0.005);
    tail.rotation.z = side * 0.34;
    bow.add(tail);
  }
  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 8, 8),
    accentMat || mat
  );
  bow.add(knot);
  bow.scale.setScalar(scale);
  return bow;
}

export function createChristmasWreath(radius = 0.24) {
  const group = new THREE.Group();
  const tube = radius * 0.25;

  const baseMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.greenDeep,
    roughness: 0.86,
    metalness: 0.02,
  });
  const tuftMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.greenLight,
    roughness: 0.8,
    metalness: 0.02,
  });
  const berryMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.redBright,
    emissive: 0x6e0e18,
    emissiveIntensity: 0.25,
    roughness: 0.26,
    metalness: 0.12,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.red,
    roughness: 0.55,
    metalness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.gold,
    roughness: 0.24,
    metalness: 0.82,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 26), baseMat);
  ring.castShadow = true;
  ring.receiveShadow = true;
  group.add(ring);

  // Ranting/tuft cemara agar tampak rimbun
  const tuftGeo = new THREE.ConeGeometry(tube * 0.72, tube * 1.9, 6);
  const tuftCount = 14;
  for (let i = 0; i < tuftCount; i++) {
    const a = (i / tuftCount) * Math.PI * 2;
    const tuft = new THREE.Mesh(tuftGeo, i % 2 === 0 ? tuftMat : baseMat);
    tuft.position.set(Math.cos(a) * radius, Math.sin(a) * radius, tube * 0.2);
    tuft.rotation.z = a + Math.PI * 0.25;
    group.add(tuft);
  }

  // Buah holly merah berkelompok 3 butir
  const berryGeo = new THREE.SphereGeometry(radius * 0.082, 8, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const bx = Math.cos(a) * radius;
    const by = Math.sin(a) * radius;
    for (const [ox, oy] of [
      [0, 0],
      [radius * 0.09, radius * 0.05],
      [-radius * 0.07, radius * 0.07],
    ]) {
      const berry = new THREE.Mesh(berryGeo, berryMat);
      berry.position.set(bx + ox, by + oy, tube * 0.92);
      group.add(berry);
    }
  }

  // Aksen bola emas kecil
  const beadGeo = new THREE.SphereGeometry(radius * 0.095, 8, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bead = new THREE.Mesh(beadGeo, goldMat);
    bead.position.set(Math.cos(a) * radius, Math.sin(a) * radius, tube * 0.95);
    group.add(bead);
  }

  // Pita merah-emas di puncak wreath
  const bow = createBow(ribbonMat, goldMat, radius * 4.1);
  bow.position.set(0, radius * 0.98, tube * 1.02);
  group.add(bow);

  return group;
}

export function createBethlehemStar(scale = 1) {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffe48a,
    emissive: 0xffc436,
    emissiveIntensity: 1.48,
    roughness: 0.18,
    metalness: 0.78,
    fog: false,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), goldMat);
  core.scale.set(1, 1, 0.58);
  group.add(core);

  // 4 sinar utama (atas, kiri, kanan, dan ekor bawah memanjang)
  const longRayGeo = new THREE.ConeGeometry(0.068, 0.58, 4);
  const topRay = new THREE.Mesh(longRayGeo, goldMat);
  topRay.position.y = 0.29;
  group.add(topRay);

  const bottomRay = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.88, 4), goldMat);
  bottomRay.rotation.z = Math.PI;
  bottomRay.position.y = -0.44;
  group.add(bottomRay);

  for (const side of [-1, 1]) {
    const sideRay = new THREE.Mesh(longRayGeo, goldMat);
    sideRay.scale.set(0.9, 0.86, 0.9);
    sideRay.rotation.z = side * -Math.PI / 2;
    sideRay.position.x = side * 0.25;
    group.add(sideRay);
  }

  // 4 sinar diagonal lebih pendek untuk membentuk Bintang Betlehem 8-sudut
  const diagRayGeo = new THREE.ConeGeometry(0.044, 0.34, 4);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const ray = new THREE.Mesh(diagRayGeo, goldMat);
      const angle = Math.atan2(sy, sx) - Math.PI / 2;
      ray.rotation.z = angle;
      ray.position.set(sx * 0.155, sy * 0.155, 0);
      group.add(ray);
    }
  }

  group.scale.setScalar(scale);
  return { group, material: goldMat };
}

function createCandleAssembly(mats, flames, { height = 0.42, radius = 0.048, holderHeight = 0.08, phase = 0 } = {}) {
  const group = new THREE.Group();

  // Dudukan kuningan/emas
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.45, radius * 1.75, holderHeight, 12),
    mats.gold
  );
  base.position.y = holderHeight / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.35, radius * 0.9, 0.03, 12),
    mats.gold
  );
  cup.position.y = holderHeight + 0.015;
  group.add(cup);

  // Batang lilin putih gading
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius, height, 12),
    mats.wax
  );
  body.position.y = holderHeight + height / 2;
  body.castShadow = true;
  group.add(body);

  // Api lilin HDR (memancar hangat via UnrealBloomPass)
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffa834,
    emissiveIntensity: 2.15,
    roughness: 0.2,
    metalness: 0.0,
    fog: false,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.56, radius * 2.1, 8), flameMat);
  flame.position.y = holderHeight + height + radius * 1.05;
  group.add(flame);

  flames.push({ mesh: flame, mat: flameMat, phase, baseIntensity: 2.15 });
  return group;
}

function createPoinsettiaCluster(mats, scale = 1) {
  const group = new THREE.Group();
  const leafGeo = new THREE.ConeGeometry(0.055, 0.14, 5);

  // Lapisan daun hijau bawah
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, mats.green);
    leaf.scale.set(1.0, 1.0, 0.25);
    leaf.position.set(Math.cos(a) * 0.075, 0.025, Math.sin(a) * 0.075);
    leaf.rotation.z = -Math.PI / 2 + 0.18;
    leaf.rotation.y = -a;
    group.add(leaf);
  }

  // Kelopak merah bintang Poinsettia (melambangkan Bintang Betlehem)
  const petalGeo = new THREE.ConeGeometry(0.046, 0.135, 5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const petal = new THREE.Mesh(petalGeo, i % 2 === 0 ? mats.redBright : mats.red);
    petal.scale.set(0.95, 1.0, 0.22);
    petal.position.set(Math.cos(a) * 0.062, 0.052, Math.sin(a) * 0.062);
    petal.rotation.z = -Math.PI / 2 + 0.35;
    petal.rotation.y = -a;
    group.add(petal);
  }

  // Putik emas di tengah
  const budGeo = new THREE.SphereGeometry(0.015, 6, 6);
  for (const [bx, bz] of [
    [0, 0],
    [0.018, 0.01],
    [-0.016, 0.012],
    [0.004, -0.018],
  ]) {
    const bud = new THREE.Mesh(budGeo, mats.goldBright);
    bud.position.set(bx, 0.062, bz);
    group.add(bud);
  }

  group.scale.setScalar(scale);
  return group;
}

function createWhiteLily(mats, scale = 1) {
  const group = new THREE.Group();
  const petalGeo = new THREE.ConeGeometry(0.03, 0.105, 5);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, mats.white);
    petal.scale.set(0.85, 1.0, 0.28);
    petal.position.set(Math.cos(a) * 0.034, 0.045, Math.sin(a) * 0.034);
    petal.rotation.z = -0.68;
    petal.rotation.y = -a;
    group.add(petal);
  }
  const stamen = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.055, 6), mats.gold);
  stamen.position.y = 0.048;
  group.add(stamen);
  group.scale.setScalar(scale);
  return group;
}

function createWhiteRose(mats, scale = 1) {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), mats.white);
  outer.scale.set(1.05, 0.72, 1.05);
  group.add(outer);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mats.cream);
  inner.position.y = 0.018;
  group.add(inner);
  group.scale.setScalar(scale);
  return group;
}

function createFloralPlanter(mats, { scale = 1, vaseStyle = 'pot' } = {}) {
  const group = new THREE.Group();

  // Pot/vas merah-emas atau putih-emas
  const potColor = vaseStyle === 'urn' ? mats.white : mats.red;
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.145, 0.24, 12),
    potColor
  );
  pot.position.y = 0.12;
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.022, 8, 16),
    mats.gold
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.24;
  group.add(rim);

  // Ranting cemara/holly sebagai alas karangan bunga
  const foliageGeo = new THREE.ConeGeometry(0.11, 0.22, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const twig = new THREE.Mesh(foliageGeo, i % 2 === 0 ? mats.green : mats.greenLight);
    twig.position.set(Math.cos(a) * 0.14, 0.27, Math.sin(a) * 0.14);
    twig.rotation.z = -Math.PI * 0.36;
    twig.rotation.y = -a;
    group.add(twig);
  }

  // Buah holly merah
  const berryGeo = new THREE.SphereGeometry(0.018, 6, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const b = new THREE.Mesh(berryGeo, mats.redBright);
    b.position.set(Math.cos(a) * 0.16, 0.29, Math.sin(a) * 0.16);
    group.add(b);
  }

  // Poinsettia utama + bunga lily & mawar putih
  const pCenter = createPoinsettiaCluster(mats, 1.15);
  pCenter.position.set(0, 0.31, 0.02);
  group.add(pCenter);

  const pSideA = createPoinsettiaCluster(mats, 0.85);
  pSideA.position.set(-0.11, 0.28, 0.09);
  pSideA.rotation.z = 0.25;
  group.add(pSideA);

  const pSideB = createPoinsettiaCluster(mats, 0.85);
  pSideB.position.set(0.11, 0.28, 0.09);
  pSideB.rotation.z = -0.25;
  group.add(pSideB);

  const lily = createWhiteLily(mats, 1.05);
  lily.position.set(-0.06, 0.35, -0.08);
  lily.rotation.x = -0.25;
  group.add(lily);

  const lily2 = createWhiteLily(mats, 0.92);
  lily2.position.set(0.09, 0.34, -0.06);
  lily2.rotation.x = -0.2;
  lily2.rotation.z = -0.2;
  group.add(lily2);

  for (const [rx, ry, rz] of [
    [0.02, 0.33, 0.14],
    [-0.13, 0.3, -0.02],
    [0.14, 0.3, -0.01],
  ]) {
    const rose = createWhiteRose(mats, 0.85);
    rose.position.set(rx, ry, rz);
    group.add(rose);
  }

  group.scale.setScalar(scale);
  return group;
}

function createFigure(
  mats,
  {
    robeMat,
    cloakMat = null,
    sashMat = null,
    skinMat,
    height = 0.72,
    headCloth = null,
    headbandMat = null,
    hairMat = null,
    beardMat = null,
    crown = false,
    crownGemMat = null,
    halo = false,
    pose = 'pray',
    staffSide = 1,
  } = {}
) {
  const fig = new THREE.Group();
  const h = height;

  // Jubah dalam meruncing halus + list kelim bawah & ikat pinggang/sash
  const robe = new THREE.Mesh(
    new THREE.CylinderGeometry(h * 0.125, h * 0.21, h * 0.72, 16),
    robeMat
  );
  robe.position.y = h * 0.36;
  robe.castShadow = true;
  robe.receiveShadow = true;
  fig.add(robe);

  const hemTrim = new THREE.Mesh(
    new THREE.TorusGeometry(h * 0.206, h * 0.014, 7, 18),
    sashMat || cloakMat || robeMat
  );
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = h * 0.025;
  fig.add(hemTrim);

  if (sashMat) {
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(h * 0.156, h * 0.018, 7, 18),
      sashMat
    );
    belt.rotation.x = Math.PI / 2;
    belt.position.y = h * 0.46;
    fig.add(belt);

    const sashTail = new THREE.Mesh(
      new THREE.BoxGeometry(h * 0.044, h * 0.24, h * 0.016),
      sashMat
    );
    sashTail.position.set(h * 0.032, h * 0.34, h * 0.168);
    sashTail.rotation.x = -0.14;
    sashTail.rotation.z = -0.06;
    fig.add(sashTail);
  }

  // Jubah luar / selendang terbungkus rapi di LUAR jubah (tanpa z-fighting di dada)
  if (cloakMat) {
    const shawl = new THREE.Mesh(
      new THREE.TorusGeometry(h * 0.135, h * 0.036, 8, 16),
      cloakMat
    );
    shawl.rotation.x = Math.PI / 2;
    shawl.position.set(0, h * 0.66, -h * 0.012);
    shawl.castShadow = true;
    fig.add(shawl);

    const capeMat = cloakMat.clone();
    capeMat.side = THREE.DoubleSide;
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(
        h * 0.148,
        h * 0.225,
        h * 0.64,
        14,
        1,
        true,
        Math.PI * 0.24,
        Math.PI * 1.52
      ),
      capeMat
    );
    cape.position.set(0, h * 0.36, -h * 0.012);
    cape.castShadow = true;
    fig.add(cape);
  }

  // Lengan & tangan berartikulasi (2 segmen terhubung langsung bahu -> siku -> tangan)
  const armMat = cloakMat || robeMat;
  const sleeveRadius = h * 0.038;
  const upAxis = new THREE.Vector3(0, 1, 0);
  const shoulderGeo = new THREE.SphereGeometry(sleeveRadius * 1.08, 10, 8);
  const elbowGeo = new THREE.SphereGeometry(sleeveRadius, 10, 8);
  const handGeo = new THREE.SphereGeometry(h * 0.038, 10, 8);

  const addLimbSegment = (start, end, radiusTop, radiusBottom) => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len <= 0.0001) return;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, len, 10),
      armMat
    );
    seg.position.copy(start).add(end).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    seg.castShadow = true;
    fig.add(seg);
  };

  const addArticulatedArm = (shoulderArr, elbowArr, handArr) => {
    const shoulder = new THREE.Vector3(shoulderArr[0], shoulderArr[1], shoulderArr[2]);
    const elbow = new THREE.Vector3(elbowArr[0], elbowArr[1], elbowArr[2]);
    const hand = new THREE.Vector3(handArr[0], handArr[1], handArr[2]);

    const shoulderCap = new THREE.Mesh(shoulderGeo, armMat);
    shoulderCap.position.copy(shoulder);
    shoulderCap.castShadow = true;
    fig.add(shoulderCap);

    addLimbSegment(shoulder, elbow, sleeveRadius * 1.05, sleeveRadius);

    const elbowJoint = new THREE.Mesh(elbowGeo, armMat);
    elbowJoint.position.copy(elbow);
    elbowJoint.castShadow = true;
    fig.add(elbowJoint);

    addLimbSegment(elbow, hand, sleeveRadius, sleeveRadius * 0.94);

    const handMesh = new THREE.Mesh(handGeo, skinMat);
    handMesh.position.copy(hand);
    handMesh.castShadow = true;
    fig.add(handMesh);
  };

  if (pose === 'staff') {
    const s = staffSide;
    // Tangan memegang tongkat di samping depan
    addArticulatedArm(
      [s * h * 0.132, h * 0.635, h * 0.005],
      [s * h * 0.185, h * 0.525, -h * 0.01],
      [s * h * 0.2, h * 0.545, h * 0.09]
    );
    // Lengan satunya terlipat lembut di dada
    addArticulatedArm(
      [-s * h * 0.132, h * 0.635, h * 0.005],
      [-s * h * 0.165, h * 0.525, h * 0.075],
      [-s * h * 0.035, h * 0.545, h * 0.175]
    );
  } else if (pose === 'gift') {
    for (const side of [-1, 1]) {
      addArticulatedArm(
        [side * h * 0.132, h * 0.635, h * 0.005],
        [side * h * 0.17, h * 0.525, h * 0.08],
        [side * h * 0.085, h * 0.525, h * 0.205]
      );
    }
  } else if (pose === 'point') {
    // Lengan kiri menyangga kotak hadiah emas
    addArticulatedArm(
      [-h * 0.132, h * 0.635, h * 0.005],
      [-h * 0.17, h * 0.525, h * 0.085],
      [-h * 0.075, h * 0.525, h * 0.205]
    );
    // Lengan kanan terangkat menunjuk ke arah Bintang & Goa Natal
    addArticulatedArm(
      [h * 0.132, h * 0.635, h * 0.005],
      [h * 0.175, h * 0.69, h * 0.105],
      [h * 0.205, h * 0.775, h * 0.23]
    );
  } else {
    // 'pray': kedua tangan tertangkup rapi di tengah dada
    for (const side of [-1, 1]) {
      addArticulatedArm(
        [side * h * 0.132, h * 0.635, h * 0.005],
        [side * h * 0.165, h * 0.525, h * 0.085],
        [side * h * 0.024, h * 0.545, h * 0.185]
      );
    }
  }

  // Leher & kepala bulat halus + detail wajah ekspresif
  const headR = h * 0.132;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(headR * 0.42, headR * 0.52, h * 0.08, 10),
    skinMat
  );
  neck.position.y = h * 0.73;
  fig.add(neck);

  const headY = h * 0.82;
  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 18, 14), skinMat);
  head.position.y = headY;
  head.castShadow = true;
  fig.add(head);

  // Mata mengilap + kilau putih, hidung mungil, pipi merona
  const eyeGeo = new THREE.SphereGeometry(headR * 0.11, 8, 8);
  const shineGeo = new THREE.SphereGeometry(headR * 0.042, 6, 6);
  const blushGeo = new THREE.SphereGeometry(headR * 0.14, 8, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, mats.eye);
    eye.position.set(side * headR * 0.36, headY + headR * 0.08, headR * 0.9);
    fig.add(eye);

    const shine = new THREE.Mesh(shineGeo, mats.eyeShine);
    shine.position.set(
      side * headR * 0.36 + headR * 0.04,
      headY + headR * 0.12,
      headR * 0.985
    );
    fig.add(shine);

    const blush = new THREE.Mesh(blushGeo, mats.blush);
    blush.scale.set(1.15, 0.65, 0.38);
    blush.position.set(side * headR * 0.54, headY - headR * 0.12, headR * 0.82);
    blush.rotation.y = side * 0.42;
    fig.add(blush);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.11, 8, 6), skinMat);
  nose.scale.set(0.9, 0.95, 1.15);
  nose.position.set(0, headY - headR * 0.04, headR * 0.98);
  fig.add(nose);

  // Rambut mengintip rapi di dahi/belakang
  if (hairMat) {
    const hairDome = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairDome.position.set(0, headY + headR * 0.06, -headR * 0.1);
    hairDome.rotation.x = -0.26;
    fig.add(hairDome);
  }

  // Janggut & kumis penuh untuk Yosep, gembala, & 3 Raja
  if (beardMat) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.72, 12, 10), beardMat);
    beard.scale.set(0.95, 1.05, 0.68);
    beard.position.set(0, headY - headR * 0.56, headR * 0.44);
    fig.add(beard);

    const mustache = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.36, 10, 8), beardMat);
    mustache.scale.set(1.45, 0.45, 0.65);
    mustache.position.set(0, headY - headR * 0.25, headR * 0.86);
    fig.add(mustache);
  }

  // Kerudung / keffiyeh alkitabiah rapi jatuh ke bahu tanpa menutupi wajah
  if (headCloth) {
    const veilTop = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.12, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      headCloth
    );
    veilTop.position.set(0, headY + headR * 0.05, -headR * 0.12);
    veilTop.rotation.x = -0.35;
    fig.add(veilTop);

    const veilBack = new THREE.Mesh(
      new THREE.CylinderGeometry(headR * 0.92, headR * 1.18, headR * 1.85, 12, 1, true, Math.PI * 0.35, Math.PI * 1.3),
      headCloth.clone()
    );
    veilBack.material.side = THREE.DoubleSide;
    veilBack.position.set(0, headY - headR * 0.78, -headR * 0.24);
    fig.add(veilBack);

    if (headbandMat) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(headR * 1.04, headR * 0.13, 8, 18),
        headbandMat
      );
      band.rotation.x = Math.PI / 2 - 0.18;
      band.position.set(0, headY + headR * 0.48, -headR * 0.04);
      fig.add(band);
    }
  }

  // Mahkota emas bergerigi 6 ujung + permata depan untuk 3 Raja
  if (crown) {
    const crownBase = new THREE.Mesh(
      new THREE.CylinderGeometry(headR * 0.88, headR * 0.78, headR * 0.58, 12),
      mats.gold
    );
    crownBase.position.y = headY + headR * 0.88;
    fig.add(crownBase);

    const spikeGeo = new THREE.ConeGeometry(headR * 0.2, headR * 0.46, 5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, mats.goldBright);
      spike.position.set(
        Math.cos(a) * headR * 0.78,
        headY + headR * 1.32,
        Math.sin(a) * headR * 0.78
      );
      fig.add(spike);
    }

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(headR * 0.2, 0),
      crownGemMat || mats.redBright
    );
    gem.position.set(0, headY + headR * 0.92, headR * 0.86);
    fig.add(gem);
  }

  // Halo emas tipis bercahaya di belakang kepala
  if (halo) {
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(headR * 1.38, h * 0.014, 8, 24),
      mats.goldBright
    );
    haloRing.position.set(0, headY + headR * 0.25, -headR * 0.62);
    fig.add(haloRing);
  }

  return fig;
}

function createTaperedTubeGeo(points, radiusStart, radiusEnd, tubularSegs = 14, radialSegs = 8) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const indices = [];
  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, pt);
    const radius = radiusStart + (radiusEnd - radiusStart) * u;
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    for (let j = 0; j < radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      positions.push(
        pt.x + radius * (cosT * n.x + sinT * b.x),
        pt.y + radius * (cosT * n.y + sinT * b.y),
        pt.z + radius * (cosT * n.z + sinT * b.z)
      );
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    const row0 = i * radialSegs;
    const row1 = (i + 1) * radialSegs;
    for (let j = 0; j < radialSegs; j++) {
      const nextJ = (j + 1) % radialSegs;
      const aIdx = row0 + j;
      const bIdx = row0 + nextJ;
      const cIdx = row1 + j;
      const dIdx = row1 + nextJ;
      indices.push(aIdx, bIdx, cIdx);
      indices.push(bIdx, dIdx, cIdx);
    }
  }

  // Tutup ujung belakang (i = 0) dan ujung depan (i = tubularSegs)
  if (radiusStart > 0.0005) {
    curve.getPointAt(0, pt);
    const startCenter = positions.length / 3;
    positions.push(pt.x, pt.y, pt.z);
    for (let j = 0; j < radialSegs; j++) {
      const nextJ = (j + 1) % radialSegs;
      indices.push(startCenter, nextJ, j);
    }
  }

  if (radiusEnd > 0.0005) {
    curve.getPointAt(1, pt);
    const endCenter = positions.length / 3;
    positions.push(pt.x, pt.y, pt.z);
    const lastRow = tubularSegs * radialSegs;
    for (let j = 0; j < radialSegs; j++) {
      const nextJ = (j + 1) % radialSegs;
      indices.push(endCenter, lastRow + j, lastRow + nextJ);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const _limbDown = new THREE.Vector3(0, -1, 0);
function addLimbSegment(parent, p0, p1, rTop, rBot, mat, segs = 9) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rBot, rTop, len, segs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(p0, p1).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_limbDown, dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function createSheep(mats, scale = 1, { headYaw = 0, headPitch = 0, hasBell = false } = {}) {
  const sheep = new THREE.Group();
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0x443e3a,
    roughness: 0.86,
    metalness: 0.02,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x2d2825,
    roughness: 0.88,
    metalness: 0.04,
  });
  const nosePadMat = new THREE.MeshStandardMaterial({
    color: 0x8c706a,
    roughness: 0.78,
    metalness: 0.02,
  });

  // Tubuh wol tebal berlapis (plush fleece)
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12), mats.wool);
  core.scale.set(0.95, 0.88, 1.24);
  core.position.set(0, 0.19, 0);
  core.castShadow = true;
  core.receiveShadow = true;
  sheep.add(core);

  const puffGeo = new THREE.SphereGeometry(0.082, 10, 8);
  const puffs = [
    [-0.086, 0.205, 0.05, 1.0],
    [0.086, 0.205, 0.05, 1.0],
    [-0.082, 0.208, -0.06, 0.96],
    [0.082, 0.208, -0.06, 0.96],
    [0, 0.262, 0.04, 1.04],
    [0, 0.258, -0.06, 0.98],
    [0, 0.205, 0.125, 0.92],
    [-0.06, 0.245, 0.095, 0.82],
    [0.06, 0.245, 0.095, 0.82],
    [0, 0.19, -0.14, 0.9],
    [0, 0.145, 0.02, 1.08],
  ];
  for (const [px, py, pz, ps] of puffs) {
    const puff = new THREE.Mesh(puffGeo, mats.wool);
    puff.scale.setScalar(ps);
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    sheep.add(puff);
  }

  // Ekor wol bulat menggemaskan
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), mats.wool);
  tail.scale.set(0.92, 0.95, 1.15);
  tail.position.set(0, 0.205, -0.2);
  sheep.add(tail);

  // 4 kaki kokoh cokelat-arang hangat + manset wol + kuku menapak y = 0
  const legGeo = new THREE.CylinderGeometry(0.024, 0.02, 0.115, 8);
  const hoofGeo = new THREE.CylinderGeometry(0.021, 0.024, 0.024, 8);
  const cuffGeo = new THREE.SphereGeometry(0.036, 8, 6);
  for (const [lx, lz] of [
    [-0.072, 0.092],
    [0.072, 0.092],
    [-0.072, -0.092],
    [0.072, -0.092],
  ]) {
    const cuff = new THREE.Mesh(cuffGeo, mats.wool);
    cuff.position.set(lx, 0.132, lz);
    sheep.add(cuff);

    const leg = new THREE.Mesh(legGeo, faceMat);
    leg.position.set(lx, 0.08, lz);
    leg.castShadow = true;
    sheep.add(leg);

    const hoof = new THREE.Mesh(hoofGeo, hoofMat);
    hoof.position.set(lx, 0.012, lz);
    sheep.add(hoof);
  }

  // Pita leher merah & lonceng emas kecil untuk domba pemimpin
  if (hasBell) {
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 7, 16), mats.red);
    ribbon.position.set(0, 0.208, 0.142);
    ribbon.rotation.x = Math.PI / 2 - 0.35;
    sheep.add(ribbon);

    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.019, 0.028, 8), mats.goldBright);
    bell.position.set(0, 0.155, 0.195);
    sheep.add(bell);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), mats.gold);
    clapper.position.set(0, 0.138, 0.195);
    sheep.add(clapper);
  }

  // Grup kepala berpose (bisa menoleh/merunduk merumput)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.228, 0.185);
  headGroup.rotation.set(headPitch, headYaw, 0);
  sheep.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), faceMat);
  head.scale.set(0.92, 0.96, 1.24);
  head.position.set(0, 0.0, 0.012);
  head.castShadow = true;
  headGroup.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), faceMat);
  snout.scale.set(0.88, 0.8, 1.18);
  snout.position.set(0, -0.016, 0.072);
  headGroup.add(snout);

  const nosePad = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), nosePadMat);
  nosePad.scale.set(1.2, 0.8, 0.65);
  nosePad.position.set(0, -0.01, 0.12);
  headGroup.add(nosePad);

  // Jambul wol keriting 3 gumpalan di atas kepala
  const crownGeo = new THREE.SphereGeometry(0.036, 8, 6);
  for (const [cx, cy, cz, cs] of [
    [0, 0.064, -0.008, 1.0],
    [-0.028, 0.056, -0.018, 0.78],
    [0.028, 0.056, -0.018, 0.78],
  ]) {
    const tuft = new THREE.Mesh(crownGeo, mats.wool);
    tuft.scale.set(cs * 1.1, cs * 0.78, cs);
    tuft.position.set(cx, cy, cz);
    headGroup.add(tuft);
  }

  const earGeo = new THREE.SphereGeometry(0.035, 8, 6);
  const innerEarGeo = new THREE.SphereGeometry(0.022, 7, 5);
  const eyeGeo = new THREE.SphereGeometry(0.012, 7, 7);
  const shineGeo = new THREE.SphereGeometry(0.005, 5, 5);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, faceMat);
    ear.scale.set(1.18, 0.42, 0.72);
    ear.position.set(side * 0.072, 0.005, -0.016);
    ear.rotation.z = side * -0.45;
    ear.rotation.y = side * -0.22;
    headGroup.add(ear);

    const inner = new THREE.Mesh(innerEarGeo, mats.innerEar);
    inner.scale.set(1.05, 0.32, 0.6);
    inner.position.set(side * 0.072, 0.002, -0.006);
    inner.rotation.z = side * -0.45;
    inner.rotation.y = side * -0.22;
    headGroup.add(inner);

    const eye = new THREE.Mesh(eyeGeo, mats.eye);
    eye.position.set(side * 0.039, 0.016, 0.068);
    headGroup.add(eye);

    const shine = new THREE.Mesh(shineGeo, mats.eyeShine);
    shine.position.set(side * 0.041, 0.021, 0.078);
    headGroup.add(shine);
  }

  sheep.scale.setScalar(scale);
  return sheep;
}

function createOx(mats, scale = 1) {
  const ox = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x8e5632,
    roughness: 0.84,
    metalness: 0.02,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xb68154,
    roughness: 0.86,
    metalness: 0.02,
  });
  const muzzleMat = new THREE.MeshStandardMaterial({
    color: 0xd9af8e,
    roughness: 0.8,
    metalness: 0.02,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x3d281c,
    roughness: 0.86,
    metalness: 0.04,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xf3ead8,
    roughness: 0.56,
    metalness: 0.04,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x5c3620,
    roughness: 0.78,
    metalness: 0.06,
  });

  // 4 kaki artikulasi (bahu/pinggul bulat -> lutut -> kuku terbelah menapak y = 0)
  const jointGeo = new THREE.SphereGeometry(0.048, 8, 7);
  const shoulderGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const hoofGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.048, 8);
  for (const side of [-1, 1]) {
    // Kaki depan
    const fHip = new THREE.Vector3(side * 0.145, 0.35, 0.21);
    const fKnee = new THREE.Vector3(side * 0.145, 0.165, 0.22);
    const fAnkle = new THREE.Vector3(side * 0.145, 0.048, 0.21);

    const shoulder = new THREE.Mesh(shoulderGeo, coatMat);
    shoulder.scale.set(0.82, 1.05, 1.02);
    shoulder.position.set(side * 0.14, 0.37, 0.21);
    ox.add(shoulder);

    addLimbSegment(ox, fHip, fKnee, 0.064, 0.046, coatMat);
    const fJoint = new THREE.Mesh(jointGeo, coatMat);
    fJoint.position.copy(fKnee);
    ox.add(fJoint);
    addLimbSegment(ox, fKnee, fAnkle, 0.044, 0.04, coatMat);
    const fHoof = new THREE.Mesh(hoofGeo, hoofMat);
    fHoof.position.set(fAnkle.x, 0.024, fAnkle.z);
    ox.add(fHoof);

    // Kaki belakang
    const bHip = new THREE.Vector3(side * 0.145, 0.35, -0.2);
    const bHock = new THREE.Vector3(side * 0.145, 0.165, -0.24);
    const bAnkle = new THREE.Vector3(side * 0.145, 0.048, -0.21);

    const haunch = new THREE.Mesh(shoulderGeo, coatMat);
    haunch.scale.set(0.86, 1.08, 1.1);
    haunch.position.set(side * 0.14, 0.37, -0.2);
    ox.add(haunch);

    addLimbSegment(ox, bHip, bHock, 0.072, 0.046, coatMat);
    const bJoint = new THREE.Mesh(jointGeo, coatMat);
    bJoint.position.copy(bHock);
    ox.add(bJoint);
    addLimbSegment(ox, bHock, bAnkle, 0.044, 0.04, coatMat);
    const bHoof = new THREE.Mesh(hoofGeo, hoofMat);
    bHoof.position.set(bAnkle.x, 0.024, bAnkle.z);
    ox.add(bHoof);
  }

  // Tubuh gagah, punuk bahu (withers), perut karamel hangat & gelambir dada (dewlap)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.208, 0.42, 12, 16), coatMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.06, 1.0, 0.98);
  body.position.set(0, 0.37, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  ox.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), bellyMat);
  belly.scale.set(0.95, 0.62, 1.48);
  belly.position.set(0, 0.258, 0);
  ox.add(belly);

  const withers = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), coatMat);
  withers.scale.set(0.95, 0.85, 1.15);
  withers.position.set(0, 0.455, 0.15);
  withers.castShadow = true;
  ox.add(withers);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), coatMat);
  chest.position.set(0, 0.355, 0.215);
  ox.add(chest);

  const dewlap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), bellyMat);
  dewlap.scale.set(0.55, 1.32, 1.05);
  dewlap.position.set(0, 0.285, 0.29);
  ox.add(dewlap);

  // Ekor melengkung halus + jumbai gelap
  const tailGeo = createTaperedTubeGeo(
    [
      new THREE.Vector3(0, 0.42, -0.34),
      new THREE.Vector3(0, 0.33, -0.42),
      new THREE.Vector3(0.02, 0.21, -0.44),
    ],
    0.02,
    0.011,
    10,
    7
  );
  const tail = new THREE.Mesh(tailGeo, coatMat);
  tail.castShadow = true;
  ox.add(tail);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), hoofMat);
  tailTuft.scale.set(0.85, 1.35, 0.85);
  tailTuft.position.set(0.02, 0.18, -0.445);
  ox.add(tailTuft);

  // Kalung kulit & lonceng kuningan lembut di leher lembu
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 8, 20), collarMat);
  collar.position.set(0, 0.405, 0.27);
  collar.rotation.x = Math.PI / 2 - 0.58;
  ox.add(collar);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.056, 10), mats.gold);
  bell.position.set(0, 0.262, 0.388);
  ox.add(bell);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), mats.goldBright);
  clapper.position.set(0, 0.228, 0.388);
  ox.add(clapper);

  // Kepala lebar ramah, jambul dahi keriting, tanda dahi pucat & moncong lembut
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), coatMat);
  head.scale.set(1.02, 0.96, 1.24);
  head.position.set(0, 0.47, 0.38);
  head.rotation.x = 0.18;
  head.castShadow = true;
  ox.add(head);

  const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bellyMat);
  blaze.scale.set(0.75, 1.3, 0.42);
  blaze.position.set(0, 0.51, 0.505);
  blaze.rotation.x = 0.18;
  ox.add(blaze);

  const foreTuftGeo = new THREE.SphereGeometry(0.044, 8, 6);
  for (const [fx, fy, fz, fs] of [
    [0, 0.605, 0.38, 1.05],
    [-0.042, 0.59, 0.37, 0.8],
    [0.042, 0.59, 0.37, 0.8],
  ]) {
    const tuft = new THREE.Mesh(foreTuftGeo, bellyMat);
    tuft.scale.set(fs, fs * 0.72, fs * 0.95);
    tuft.position.set(fx, fy, fz);
    ox.add(tuft);
  }

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), muzzleMat);
  snout.scale.set(1.14, 0.82, 0.95);
  snout.position.set(0, 0.412, 0.518);
  ox.add(snout);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.01, 0.02), hoofMat);
  mouth.position.set(0, 0.375, 0.585);
  ox.add(mouth);

  const nostrilGeo = new THREE.SphereGeometry(0.016, 7, 7);
  const eyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
  const shineGeo = new THREE.SphereGeometry(0.0085, 6, 6);
  const earGeo = new THREE.SphereGeometry(0.064, 10, 8);
  const innerEarGeo = new THREE.SphereGeometry(0.042, 8, 6);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(nostrilGeo, hoofMat);
    nostril.position.set(side * 0.042, 0.422, 0.602);
    ox.add(nostril);

    const eye = new THREE.Mesh(eyeGeo, mats.eye);
    eye.position.set(side * 0.096, 0.505, 0.474);
    ox.add(eye);
    const shine = new THREE.Mesh(shineGeo, mats.eyeShine);
    shine.position.set(side * 0.105, 0.514, 0.488);
    ox.add(shine);

    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.scale.set(1.38, 0.48, 0.72);
    ear.position.set(side * 0.18, 0.495, 0.335);
    ear.rotation.z = side * -0.32;
    ox.add(ear);

    const inner = new THREE.Mesh(innerEarGeo, mats.innerEar);
    inner.scale.set(1.22, 0.34, 0.56);
    inner.position.set(side * 0.182, 0.488, 0.352);
    inner.rotation.z = side * -0.32;
    ox.add(inner);

    // Tanduk sabit mulus meruncing (tanpa sambungan patah!)
    const hornGeo = createTaperedTubeGeo(
      [
        new THREE.Vector3(side * 0.085, 0.56, 0.35),
        new THREE.Vector3(side * 0.18, 0.575, 0.365),
        new THREE.Vector3(side * 0.24, 0.635, 0.41),
        new THREE.Vector3(side * 0.225, 0.715, 0.445),
      ],
      0.031,
      0.005,
      14,
      8
    );
    const horn = new THREE.Mesh(hornGeo, hornMat);
    horn.castShadow = true;
    ox.add(horn);
  }

  ox.scale.setScalar(scale);
  return ox;
}

function createDonkey(mats, scale = 1) {
  const donkey = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x8f8880,
    roughness: 0.86,
    metalness: 0.02,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xefe6d5,
    roughness: 0.88,
    metalness: 0.02,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0x3e3834,
    roughness: 0.9,
    metalness: 0.02,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xb99668,
    roughness: 0.9,
    metalness: 0.02,
  });

  // 4 kaki artikulasi (bahu/pinggul bulat -> lutut/hock -> kuku gelap menapak y = 0)
  const jointGeo = new THREE.SphereGeometry(0.036, 8, 7);
  const hipGeo = new THREE.SphereGeometry(0.088, 10, 8);
  const hoofGeo = new THREE.CylinderGeometry(0.033, 0.039, 0.044, 8);
  for (const side of [-1, 1]) {
    // Kaki depan
    const fHip = new THREE.Vector3(side * 0.1, 0.33, 0.17);
    const fKnee = new THREE.Vector3(side * 0.1, 0.165, 0.18);
    const fAnkle = new THREE.Vector3(side * 0.1, 0.044, 0.17);

    const shoulder = new THREE.Mesh(hipGeo, coatMat);
    shoulder.scale.set(0.76, 1.04, 1.0);
    shoulder.position.set(side * 0.095, 0.35, 0.17);
    donkey.add(shoulder);

    addLimbSegment(donkey, fHip, fKnee, 0.048, 0.034, coatMat);
    const fJoint = new THREE.Mesh(jointGeo, coatMat);
    fJoint.position.copy(fKnee);
    donkey.add(fJoint);
    addLimbSegment(donkey, fKnee, fAnkle, 0.033, 0.03, coatMat);
    const fHoof = new THREE.Mesh(hoofGeo, maneMat);
    fHoof.position.set(fAnkle.x, 0.022, fAnkle.z);
    donkey.add(fHoof);

    // Kaki belakang
    const bHip = new THREE.Vector3(side * 0.105, 0.34, -0.17);
    const bHock = new THREE.Vector3(side * 0.105, 0.175, -0.215);
    const bAnkle = new THREE.Vector3(side * 0.105, 0.044, -0.18);

    const haunch = new THREE.Mesh(hipGeo, coatMat);
    haunch.scale.set(0.8, 1.08, 1.08);
    haunch.position.set(side * 0.1, 0.36, -0.17);
    donkey.add(haunch);

    addLimbSegment(donkey, bHip, bHock, 0.056, 0.034, coatMat);
    const bJoint = new THREE.Mesh(jointGeo, coatMat);
    bJoint.position.copy(bHock);
    donkey.add(bJoint);
    addLimbSegment(donkey, bHock, bAnkle, 0.033, 0.03, coatMat);
    const bHoof = new THREE.Mesh(hoofGeo, maneMat);
    bHoof.position.set(bAnkle.x, 0.022, bAnkle.z);
    donkey.add(bHoof);
  }

  // Badan, perut krem, garis salib punggung tradisional & kain pelana tenun merah-emas
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.148, 0.35, 10, 14), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.345, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  donkey.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), bellyMat);
  belly.scale.set(0.88, 0.58, 1.48);
  belly.position.set(0, 0.252, 0);
  donkey.add(belly);

  const dorsalStripe = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.42), maneMat);
  dorsalStripe.position.set(0, 0.486, -0.02);
  donkey.add(dorsalStripe);

  const crossStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.032), maneMat);
  crossStripe.position.set(0, 0.478, 0.14);
  donkey.add(crossStripe);

  // Kain pelana melengkung merah-emas (saddlecloth) memeluk punggung
  const clothMat = mats.red.clone();
  clothMat.side = THREE.DoubleSide;
  const saddleClothGeo = new THREE.CylinderGeometry(
    0.158,
    0.158,
    0.26,
    16,
    1,
    true,
    Math.PI * 0.48,
    Math.PI * 1.04
  );
  saddleClothGeo.rotateX(Math.PI / 2);
  const saddleCloth = new THREE.Mesh(saddleClothGeo, clothMat);
  saddleCloth.position.set(0, 0.348, -0.02);
  donkey.add(saddleCloth);

  const trimMat = mats.gold.clone();
  trimMat.side = THREE.DoubleSide;
  const saddleTrimGeo = new THREE.CylinderGeometry(
    0.161,
    0.161,
    0.03,
    16,
    1,
    true,
    Math.PI * 0.46,
    Math.PI * 1.08
  );
  saddleTrimGeo.rotateX(Math.PI / 2);
  for (const tz of [-0.14, 0.1]) {
    const trim = new THREE.Mesh(saddleTrimGeo, trimMat);
    trim.position.set(0, 0.348, tz);
    donkey.add(trim);
  }

  // Ekor melengkung halus + jumbai gelap
  const tailGeo = createTaperedTubeGeo(
    [
      new THREE.Vector3(0, 0.38, -0.26),
      new THREE.Vector3(0, 0.28, -0.34),
      new THREE.Vector3(-0.01, 0.18, -0.365),
    ],
    0.016,
    0.01,
    10,
    7
  );
  const tail = new THREE.Mesh(tailGeo, coatMat);
  tail.castShadow = true;
  donkey.add(tail);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.03, 7, 6), maneMat);
  tailTuft.scale.set(0.85, 1.32, 0.85);
  tailTuft.position.set(-0.01, 0.155, -0.37);
  donkey.add(tailTuft);

  // Leher lengkung mulus meruncing + surai berlapis 5 jambul
  const neckGeo = createTaperedTubeGeo(
    [
      new THREE.Vector3(0, 0.36, 0.17),
      new THREE.Vector3(0, 0.47, 0.245),
      new THREE.Vector3(0, 0.57, 0.32),
    ],
    0.092,
    0.064,
    12,
    10
  );
  const neck = new THREE.Mesh(neckGeo, coatMat);
  neck.castShadow = true;
  donkey.add(neck);

  const maneTuftGeo = new THREE.SphereGeometry(0.028, 7, 6);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const tuft = new THREE.Mesh(maneTuftGeo, maneMat);
    tuft.scale.set(0.65, 1.25, 1.05);
    tuft.position.set(0, 0.45 + t * 0.18, 0.15 + t * 0.135);
    tuft.rotation.x = 0.55;
    donkey.add(tuft);
  }
  const forelock = new THREE.Mesh(maneTuftGeo, maneMat);
  forelock.scale.set(0.85, 0.85, 1.15);
  forelock.position.set(0, 0.655, 0.34);
  donkey.add(forelock);

  // Kepala membulat, pipi lembut, moncong krem & tali kekang tali rami
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.096, 14, 12), coatMat);
  head.scale.set(0.88, 0.92, 1.38);
  head.position.set(0, 0.58, 0.34);
  head.rotation.x = 0.22;
  head.castShadow = true;
  donkey.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), bellyMat);
  muzzle.scale.set(0.96, 0.86, 1.16);
  muzzle.position.set(0, 0.542, 0.455);
  donkey.add(muzzle);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.008, 0.016), maneMat);
  mouth.position.set(0, 0.512, 0.518);
  donkey.add(mouth);

  // Tali kekang rami (halter)
  const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 6, 16), ropeMat);
  noseband.position.set(0, 0.552, 0.422);
  noseband.rotation.x = 0.24;
  donkey.add(noseband);
  const headstall = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.008, 6, 16), ropeMat);
  headstall.position.set(0, 0.59, 0.312);
  headstall.rotation.x = -0.58;
  donkey.add(headstall);

  const nostrilGeo = new THREE.SphereGeometry(0.011, 6, 6);
  const eyeGeo = new THREE.SphereGeometry(0.017, 8, 8);
  const shineGeo = new THREE.SphereGeometry(0.007, 6, 6);
  const cheekGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const earGeo = new THREE.SphereGeometry(0.044, 10, 8);
  const innerEarGeo = new THREE.SphereGeometry(0.028, 8, 6);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, coatMat);
    cheek.position.set(side * 0.052, 0.562, 0.33);
    donkey.add(cheek);

    const nostril = new THREE.Mesh(nostrilGeo, maneMat);
    nostril.position.set(side * 0.026, 0.555, 0.518);
    donkey.add(nostril);

    const eye = new THREE.Mesh(eyeGeo, mats.eye);
    eye.position.set(side * 0.066, 0.606, 0.395);
    donkey.add(eye);
    const shine = new THREE.Mesh(shineGeo, mats.eyeShine);
    shine.position.set(side * 0.072, 0.613, 0.407);
    donkey.add(shine);

    // Telinga panjang daun melengkung khas keledai (menggantikan kerucut tajam!)
    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.scale.set(0.68, 2.55, 0.38);
    ear.position.set(side * 0.062, 0.72, 0.295);
    ear.rotation.z = side * -0.26;
    ear.rotation.x = -0.18;
    ear.castShadow = true;
    donkey.add(ear);

    const inner = new THREE.Mesh(innerEarGeo, mats.innerEar);
    inner.scale.set(0.55, 2.15, 0.28);
    inner.position.set(side * 0.06, 0.716, 0.308);
    inner.rotation.z = side * -0.26;
    inner.rotation.x = -0.18;
    donkey.add(inner);
  }

  donkey.scale.setScalar(scale);
  return donkey;
}

function createHayBale(mats, scale = 1) {
  const bale = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.28), mats.hay);
  block.position.y = 0.12;
  block.castShadow = true;
  block.receiveShadow = true;
  bale.add(block);

  const twineGeo = new THREE.BoxGeometry(0.022, 0.25, 0.29);
  for (const tx of [-0.12, 0.12]) {
    const twine = new THREE.Mesh(twineGeo, mats.woodWarm);
    twine.position.set(tx, 0.12, 0);
    bale.add(twine);
  }

  // Helai jerami tipis mencuat di sudut/ujung bal agar tidak tampak seperti kotak polos
  const wispGeo = new THREE.BoxGeometry(0.14, 0.02, 0.02);
  const wispSpecs = [
    [-0.25, 0.16, 0.08, 0.22, 0.35],
    [-0.24, 0.07, -0.09, -0.18, -0.25],
    [0.25, 0.18, -0.06, -0.24, 0.3],
    [0.24, 0.09, 0.1, 0.15, -0.35],
    [0.06, 0.245, 0.11, 0.08, 0.6],
    [-0.08, 0.242, -0.1, -0.12, -0.45],
    [0.02, 0.05, 0.145, 0.12, 1.35],
  ];
  wispSpecs.forEach(([wx, wy, wz, rz, ry], idx) => {
    const wisp = new THREE.Mesh(wispGeo, idx % 2 === 0 ? mats.hayLight : mats.hayDeep);
    wisp.position.set(wx, wy, wz);
    wisp.rotation.set(0, ry, rz);
    bale.add(wisp);
  });

  bale.scale.setScalar(scale);
  return bale;
}

function createHayStack(mats, scale = 1) {
  const stack = new THREE.Group();

  const baseMound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), mats.hayDeep);
  baseMound.scale.set(1.18, 0.56, 1.08);
  baseMound.position.set(0, 0.19, 0);
  baseMound.rotation.y = 0.4;
  baseMound.castShadow = true;
  baseMound.receiveShadow = true;
  stack.add(baseMound);

  const midMound = new THREE.Mesh(new THREE.ConeGeometry(0.39, 0.44, 9), mats.hay);
  midMound.position.set(0.02, 0.42, -0.01);
  midMound.rotation.set(0.06, 0.85, -0.05);
  midMound.castShadow = true;
  midMound.receiveShadow = true;
  stack.add(midMound);

  const topCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.hayLight);
  topCap.scale.set(1.05, 0.72, 1.0);
  topCap.position.set(-0.02, 0.55, 0.02);
  topCap.rotation.set(0.2, 0.6, 0.15);
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  stack.add(topCap);

  // Tali ikat rustic tipis di bagian tengah tumpukan jerami
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.014, 6, 18), mats.woodWarm);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.28;
  stack.add(band);

  // Helai jerami mencuat di sekeliling dasar dan puncak
  const stalkGeo = new THREE.BoxGeometry(0.2, 0.018, 0.022);
  const stalkCount = 12;
  for (let i = 0; i < stalkCount; i++) {
    const a = (i / stalkCount) * Math.PI * 2 + (i % 3) * 0.15;
    const isTop = i >= 8;
    const r = isTop ? 0.14 : 0.36;
    const sy = isTop ? 0.56 + (i % 2) * 0.04 : 0.06 + (i % 3) * 0.08;
    const stalk = new THREE.Mesh(
      stalkGeo,
      i % 3 === 0 ? mats.hayLight : i % 3 === 1 ? mats.hay : mats.hayDeep
    );
    stalk.position.set(Math.cos(a) * r, sy, Math.sin(a) * r);
    stalk.rotation.set(0, -a, isTop ? 0.65 : -0.22 + (i % 2) * 0.28);
    stack.add(stalk);
  }

  stack.scale.setScalar(scale);
  return stack;
}

function createLooseStrawPatch(mats, seed = 1, radius = 0.35) {
  const patch = new THREE.Group();
  let s = (Math.abs(Math.floor(seed * 9973)) + 17) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const count = 12;
  const strawMats = [mats.hay, mats.hayLight, mats.hayDeep];
  for (let i = 0; i < count; i++) {
    const len = 0.18 + rand() * 0.1;
    const geo = new THREE.BoxGeometry(len, 0.012, 0.024);
    const blade = new THREE.Mesh(geo, strawMats[i % strawMats.length]);
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * radius;
    blade.position.set(Math.cos(angle) * dist, 0.008 + (i % 3) * 0.004, Math.sin(angle) * dist);
    blade.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI, (rand() - 0.5) * 0.08);
    blade.receiveShadow = true;
    patch.add(blade);
  }

  return patch;
}

function createWoodenCrate(mats, scale = 1) {
  const crate = new THREE.Group();
  const s = 0.36;

  const core = new THREE.Mesh(new THREE.BoxGeometry(s - 0.04, s - 0.04, s - 0.04), mats.woodDark);
  core.position.y = s / 2;
  core.castShadow = true;
  core.receiveShadow = true;
  crate.add(core);

  // Rangka bilah sisi & sudut
  const beamGeo = new THREE.BoxGeometry(s, 0.045, 0.032);
  const diagGeo = new THREE.BoxGeometry(s * 1.12, 0.036, 0.024);
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.position.y = s / 2;
    face.rotation.y = (side * Math.PI) / 2;

    const zOff = s / 2 - 0.012;
    const topBar = new THREE.Mesh(beamGeo, mats.woodLight);
    topBar.position.set(0, s / 2 - 0.022, zOff);
    face.add(topBar);

    const botBar = new THREE.Mesh(beamGeo, mats.woodLight);
    botBar.position.set(0, -s / 2 + 0.022, zOff);
    face.add(botBar);

    const diag = new THREE.Mesh(diagGeo, mats.woodWarm);
    diag.position.set(0, 0, zOff - 0.003);
    diag.rotation.z = side % 2 === 0 ? 0.78 : -0.78;
    face.add(diag);

    crate.add(face);
  }

  const lid = new THREE.Mesh(new THREE.BoxGeometry(s + 0.01, 0.028, s + 0.01), mats.woodLight);
  lid.position.y = s - 0.014;
  lid.castShadow = true;
  lid.receiveShadow = true;
  crate.add(lid);

  crate.scale.setScalar(scale);
  return crate;
}

function createWoodenBarrel(mats, scale = 1) {
  const barrel = new THREE.Group();

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.135, 0.22, 12), mats.woodWarm);
  lower.position.y = 0.11;
  lower.castShadow = true;
  lower.receiveShadow = true;
  barrel.add(lower);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.165, 0.22, 12), mats.woodWarm);
  upper.position.y = 0.33;
  upper.castShadow = true;
  upper.receiveShadow = true;
  barrel.add(upper);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 12), mats.woodDark);
  lid.position.y = 0.43;
  lid.receiveShadow = true;
  barrel.add(lid);

  for (const [hy, hr] of [
    [0.09, 0.148],
    [0.35, 0.148],
  ]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.012, 6, 16), mats.iron);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    barrel.add(hoop);
  }

  barrel.scale.setScalar(scale);
  return barrel;
}

function createWaterTrough(mats, scale = 1) {
  const trough = new THREE.Group();

  // Kaki silang pendek
  const legGeo = new THREE.BoxGeometry(0.036, 0.2, 0.036);
  for (const lx of [-0.24, 0.24]) {
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, mats.woodDark);
      leg.position.set(lx, 0.09, side * 0.04);
      leg.rotation.x = side * 0.42;
      leg.castShadow = true;
      trough.add(leg);
    }
  }

  // Bak palungan kayu persegi panjang
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.26), mats.woodWarm);
  body.position.y = 0.19;
  body.castShadow = true;
  body.receiveShadow = true;
  trough.add(body);

  // Dinding bibir atas agar tampak berongga
  const wallLongGeo = new THREE.BoxGeometry(0.64, 0.055, 0.032);
  for (const sz of [-0.12, 0.12]) {
    const wall = new THREE.Mesh(wallLongGeo, mats.woodLight);
    wall.position.set(0, 0.26, sz);
    wall.castShadow = true;
    trough.add(wall);
  }
  const wallShortGeo = new THREE.BoxGeometry(0.032, 0.055, 0.27);
  for (const sx of [-0.305, 0.305]) {
    const wall = new THREE.Mesh(wallShortGeo, mats.woodLight);
    wall.position.set(sx, 0.26, 0);
    wall.castShadow = true;
    trough.add(wall);
  }

  // Permukaan air tenang
  const waterSurface = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.02, 0.2), mats.water);
  waterSurface.position.y = 0.258;
  waterSurface.receiveShadow = true;
  trough.add(waterSurface);

  trough.scale.setScalar(scale);
  return trough;
}

function createFirewoodStack(mats, scale = 1) {
  const stack = new THREE.Group();
  const logLen = 0.46;
  const logR = 0.055;
  const barkGeo = new THREE.CylinderGeometry(logR, logR * 1.04, logLen, 8);
  const cutGeo = new THREE.CylinderGeometry(logR * 0.9, logR * 0.9, logLen + 0.012, 8);
  barkGeo.rotateX(Math.PI / 2);
  cutGeo.rotateX(Math.PI / 2);

  const rows = [
    { count: 4, y: logR },
    { count: 3, y: logR * 2.7 },
    { count: 2, y: logR * 4.4 },
  ];
  rows.forEach((row, rIdx) => {
    const spacing = logR * 2.05;
    for (let i = 0; i < row.count; i++) {
      const lx = (i - (row.count - 1) / 2) * spacing;
      const log = new THREE.Mesh(barkGeo, rIdx % 2 === 0 ? mats.woodDark : mats.woodWarm);
      log.position.set(lx, row.y, 0);
      log.rotation.y = (i % 2 === 0 ? 0.03 : -0.03);
      log.castShadow = true;
      log.receiveShadow = true;
      stack.add(log);

      const cutEnd = new THREE.Mesh(cutGeo, mats.woodCut);
      cutEnd.position.set(lx, row.y, 0);
      stack.add(cutEnd);
    }
  });

  // Lapisan salju tipis di puncak tumpukan kayu bakar
  const snowCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.038, logLen * 0.88), mats.snow);
  snowCap.position.set(0, logR * 5.25, 0);
  snowCap.receiveShadow = true;
  stack.add(snowCap);

  stack.scale.setScalar(scale);
  return stack;
}

function createClayAmphora(mats, scale = 1) {
  const amphora = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mats.terracotta);
  body.scale.set(0.92, 1.25, 0.92);
  body.position.y = 0.135;
  body.castShadow = true;
  body.receiveShadow = true;
  amphora.add(body);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.04, 10), mats.terracottaDark);
  foot.position.y = 0.02;
  amphora.add(foot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.11, 10), mats.terracotta);
  neck.position.y = 0.28;
  neck.castShadow = true;
  amphora.add(neck);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.011, 7, 14), mats.terracottaDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.335;
  amphora.add(rim);

  const handleGeo = new THREE.TorusGeometry(0.052, 0.01, 6, 12, Math.PI * 1.1);
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(handleGeo, mats.terracottaDark);
    handle.position.set(side * 0.078, 0.245, 0);
    handle.rotation.z = side * -Math.PI * 0.5;
    amphora.add(handle);
  }

  amphora.scale.setScalar(scale);
  return amphora;
}

function createGroundLantern(mats, flames, phase = 0, scale = 1) {
  const lantern = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.045, 6), mats.iron);
  base.position.y = 0.0225;
  base.castShadow = true;
  base.receiveShadow = true;
  lantern.add(base);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffb84d,
    emissiveIntensity: 1.5,
    roughness: 0.22,
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.17, 6), glassMat);
  glass.position.y = 0.13;
  lantern.add(glass);

  const strutGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(strutGeo, mats.iron);
    strut.position.set(Math.cos(a) * 0.074, 0.13, Math.sin(a) * 0.074);
    lantern.add(strut);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.095, 6), mats.iron);
  roof.position.y = 0.255;
  roof.castShadow = true;
  lantern.add(roof);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 12), mats.gold);
  ring.position.y = 0.315;
  lantern.add(ring);

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb042,
    emissiveIntensity: 2.25,
    roughness: 0.2,
  });
  const flameMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 7), flameMat);
  flameMesh.scale.set(0.76, 1.4, 0.76);
  flameMesh.position.y = 0.13;
  lantern.add(flameMesh);

  flames.push({ mesh: flameMesh, mat: flameMat, phase, baseIntensity: 2.25 });
  lantern.scale.setScalar(scale);
  return lantern;
}

function createSnowShrub(mats, scale = 1) {
  const shrub = new THREE.Group();
  const puffs = [
    [0, 0.12, 0, 0.18, 0.26, mats.green],
    [-0.12, 0.09, 0.06, 0.14, 0.2, mats.greenDeep],
    [0.13, 0.1, -0.04, 0.15, 0.21, mats.greenDeep],
    [0.02, 0.08, 0.11, 0.12, 0.17, mats.greenLight],
  ];
  for (const [px, py, pz, r, h, mat] of puffs) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
    tuft.position.set(px, py, pz);
    tuft.castShadow = true;
    tuft.receiveShadow = true;
    shrub.add(tuft);

    const snowCap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.56, 0), mats.snow);
    snowCap.scale.set(1.05, 0.45, 1.05);
    snowCap.position.set(px, py + h * 0.36, pz);
    snowCap.receiveShadow = true;
    shrub.add(snowCap);
  }
  shrub.scale.setScalar(scale);
  return shrub;
}

function createSculptedMountainGeo({
  baseRadius = 6,
  topRadius = 0,
  height = 5,
  radialSegs = 28,
  heightSegs = 12,
  seed = 0,
  snowLine = 0.02,
  ridgeAmp = 0.07,
  slopePower = 1.45,
  edgeSink = 0.05,
  rockTint = 0x8798ad,
  worldTransform = null,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const colors = [];
  const uvs = [];
  const uv2s = [];
  const indices = [];

  // Warna salju diselaraskan persis dengan warna medan salju (0xdbe8f5)
  const snowLight = new THREE.Color(0xe9f2fb);
  const snowGround = new THREE.Color(0xdbe8f5);
  const rockDark = new THREE.Color(rockTint);
  const rockLight = new THREE.Color(0xa6b6c8);
  const tmpColor = new THREE.Color();

  const hasPlateau = topRadius > 0;
  const rings = [];

  // Ring 0: puncak atau pusat plateau
  rings.push({ r: 0, isPlateau: hasPlateau, t: 0 });
  if (hasPlateau) {
    rings.push({ r: topRadius, isPlateau: true, t: 0 });
  }

  for (let hi = 1; hi <= heightSegs; hi++) {
    const t = hi / heightSegs; // 0 = puncak, 1 = tepi luar kaki bukit
    const curveR = hasPlateau
      ? topRadius + (baseRadius - topRadius) * t
      : baseRadius * t;
    rings.push({ r: curveR, isPlateau: false, t });
  }

  const hasWorld = Boolean(worldTransform);
  const wx = hasWorld ? worldTransform.wx : 0;
  const wy = hasWorld ? worldTransform.wy : 0;
  const wz = hasWorld ? worldTransform.wz : 0;
  const rotY = hasWorld ? worldTransform.rotY ?? 0 : 0;
  const scale = hasWorld ? worldTransform.scale ?? 1 : 1;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const peakWorldY = wy + height * scale;

  const invUvTile = 1 / 5.5;
  const invBaseDiam = 1 / Math.max(1, baseRadius * 2);

  positions.push(0, height, 0);
  colors.push(snowLight.r, snowLight.g, snowLight.b);
  uvs.push(0, 0);
  uv2s.push(0.5, 0.5);

  for (let ri = 1; ri < rings.length; ri++) {
    const ring = rings[ri];
    const t = ring.isPlateau ? 0 : ring.t;
    const blend = ring.isPlateau
      ? 1
      : Math.pow(0.5 * (1 + Math.cos(Math.PI * t)), slopePower);

    for (let si = 0; si < radialSegs; si++) {
      const a = (si / radialSegs) * Math.PI * 2;
      const harmonic =
        Math.sin(a * 3 + seed) * 0.52 +
        Math.cos(a * 5 - seed * 1.3) * 0.3 +
        Math.sin(a * 7 + seed * 0.7) * 0.18;

      const radJitter = ring.isPlateau
        ? 1 + harmonic * ridgeAmp * 0.16
        : 1 + harmonic * ridgeAmp * (0.24 + 0.76 * Math.sin(t * Math.PI * 0.85));

      const r = ring.r * radJitter;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;

      let y;
      let normY;
      if (hasWorld) {
        const worldX = wx + (x * cosR + z * sinR) * scale;
        const worldZ = wz + (-x * sinR + z * cosR) * scale;
        const groundWorldY = getGroundHeight(worldX, worldZ);
        const baseWorldY = groundWorldY - edgeSink * (1 - blend);
        const ridgeDetail = Math.sin(a * 9 + seed * 1.7 + t * 5.0) * 0.012;
        const yJitterWorld = ring.isPlateau
          ? 0
          : (harmonic * 0.036 + ridgeDetail) * height * scale * Math.sin(t * Math.PI);
        const worldY =
          baseWorldY + Math.max(0, peakWorldY - baseWorldY) * blend + yJitterWorld;
        y = (worldY - wy) / scale;
        normY = Math.max(
          0,
          Math.min(1, (worldY - groundWorldY) / Math.max(0.01, peakWorldY - groundWorldY))
        );
      } else {
        const ridgeDetail = Math.sin(a * 9 + seed * 1.7 + t * 5.0) * 0.012;
        const yJitter = ring.isPlateau
          ? 0
          : (harmonic * 0.036 + ridgeDetail) * height * Math.sin(t * Math.PI);
        y = -edgeSink * (1 - blend) + (height + edgeSink * (1 - blend)) * blend + yJitter;
        normY = Math.max(0, Math.min(1, y / Math.max(0.01, height)));
      }
      positions.push(x, y, z);
      uvs.push(x * scale * invUvTile, z * scale * invUvTile);
      uv2s.push((x + baseRadius) * invBaseDiam, (z + baseRadius) * invBaseDiam);

      // Gradasi salju halus tanpa garis batu gelap keras
      if (snowLine <= 0.05) {
        tmpColor.copy(snowGround).lerp(snowLight, Math.min(1, blend * 0.72));
      } else {
        const ridgeCrest = Math.max(0, harmonic) * 0.1;
        const snowThreshold = snowLine - ridgeCrest;

        if (ring.isPlateau || normY >= snowThreshold + 0.14) {
          tmpColor.copy(snowGround).lerp(snowLight, Math.min(1, 0.25 + normY * 0.75));
        } else if (t >= 0.62 || normY < 0.22) {
          tmpColor.copy(snowGround);
        } else {
          const slopeBand = Math.max(
            0,
            Math.min(1, (normY - 0.22) / Math.max(0.08, snowThreshold + 0.14 - 0.22))
          );
          const rockMix = 0.5 + 0.5 * Math.sin(a * 4 + seed + t * 2.0);
          tmpColor.copy(rockDark).lerp(rockLight, rockMix);
          tmpColor.lerp(snowGround, 0.45);
          if (slopeBand > 0.6) {
            tmpColor.lerp(snowLight, (slopeBand - 0.6) / 0.4);
          } else if (slopeBand < 0.38) {
            tmpColor.lerp(snowGround, (0.38 - slopeBand) / 0.38);
          }
        }
      }
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let si = 0; si < radialSegs; si++) {
    const nextSi = (si + 1) % radialSegs;
    indices.push(0, 1 + nextSi, 1 + si);
  }

  for (let ri = 1; ri < rings.length - 1; ri++) {
    const r0 = 1 + (ri - 1) * radialSegs;
    const r1 = 1 + ri * radialSegs;
    for (let si = 0; si < radialSegs; si++) {
      const nextSi = (si + 1) % radialSegs;
      const p00 = r0 + si;
      const p01 = r0 + nextSi;
      const p10 = r1 + si;
      const p11 = r1 + nextSi;
      indices.push(p00, p01, p10);
      indices.push(p01, p11, p10);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uv2s, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function evaluateSculptedHillHeight(wx, wz, hill) {
  let dx = wx - hill.wx;
  let dz = wz - hill.wz;
  if (hill.rotY) {
    const cos = Math.cos(-hill.rotY);
    const sin = Math.sin(-hill.rotY);
    const rx = dx * cos + dz * sin;
    const rz = -dx * sin + dz * cos;
    dx = rx;
    dz = rz;
  }
  const scale = hill.scale ?? 1;
  const lx = dx / scale;
  const lz = dz / scale;
  const d = Math.hypot(lx, lz);
  const {
    baseRadius,
    topRadius = 0,
    height,
    seed = 0,
    ridgeAmp = 0.07,
    slopePower = 1.45,
    edgeSink = 0.05,
  } = hill;

  if (d > baseRadius * (1 + ridgeAmp) * 1.04) return -Infinity;

  const a = Math.atan2(lz, lx);
  const harmonic =
    Math.sin(a * 3 + seed) * 0.52 +
    Math.cos(a * 5 - seed * 1.3) * 0.3 +
    Math.sin(a * 7 + seed * 0.7) * 0.18;

  const effTop = topRadius > 0 ? topRadius * (1 + harmonic * ridgeAmp * 0.16) : 0;
  const peakWorldY = hill.wy + height * scale;

  if (topRadius > 0 && d <= effTop) {
    return peakWorldY;
  }

  let t = (d - effTop) / Math.max(0.01, baseRadius - effTop);
  t = Math.max(0, Math.min(1, t));
  const effBase =
    baseRadius * (1 + harmonic * ridgeAmp * (0.24 + 0.76 * Math.sin(t * Math.PI * 0.85)));
  t = (d - effTop) / Math.max(0.01, effBase - effTop);
  if (t >= 1) return -Infinity;
  t = Math.max(0, t);

  const blend = Math.pow(0.5 * (1 + Math.cos(Math.PI * t)), slopePower);
  const groundWorldY = getGroundHeight(wx, wz);
  const baseWorldY = groundWorldY - edgeSink * (1 - blend);
  const yJitterWorld = harmonic * height * scale * 0.02 * Math.sin(t * Math.PI);

  return baseWorldY + Math.max(0, peakWorldY - baseWorldY) * blend + yJitterWorld;
}

function createOrganicCaveDomeGeo(radius, heightScale, depthScale, seed = 1.7) {
  const geo = new THREE.IcosahedronGeometry(radius, 3);
  const pos = geo.attributes.position;
  const colors = [];
  const rockA = new THREE.Color(0x3e4450);
  const rockB = new THREE.Color(0x4e5664);
  const snowBase = new THREE.Color(0xe4eef9);
  const snowCrown = new THREE.Color(0xf0f6fd);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (y < 0) y *= 0.18;
    const angle = Math.atan2(z, x);
    const bumpy =
      1 +
      Math.sin(angle * 3 + seed) * 0.08 +
      Math.cos(y * 1.9 + x * 1.1) * 0.06;
    const outX = x * bumpy;
    const outY = y * heightScale * bumpy;
    const outZ = z * depthScale * bumpy;
    pos.setXYZ(i, outX, outY, outZ);

    const yNorm = Math.max(0, Math.min(1, outY / Math.max(0.01, radius * heightScale)));
    const snowLine =
      0.34 + Math.sin(angle * 4 + seed) * 0.06 + Math.cos(angle * 7 - seed) * 0.03;
    const rockMix = 0.5 + 0.5 * Math.sin(angle * 5 + seed + outY);
    if (yNorm <= snowLine - 0.06) {
      tmpColor.copy(rockA).lerp(rockB, rockMix);
    } else if (yNorm >= snowLine + 0.06) {
      const crownMix = Math.max(0, Math.min(1, (yNorm - snowLine) / 0.5));
      tmpColor.copy(snowBase).lerp(snowCrown, crownMix);
    } else {
      const blend = (yNorm - (snowLine - 0.06)) / 0.12;
      tmpColor.copy(rockA).lerp(rockB, rockMix).lerp(snowBase, blend);
    }
    colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildNativityCreche(mats, mountainMat, flames, stars, registerHill, textures = null) {
  const root = new THREE.Group();
  root.name = 'nativity-creche';

  // Elevasi teras rendah alami agar tidak seperti panggung tinggi, namun lantai jerami tetap bersih dari salju
  const crecheScale = 2.05;
  const crecheRotY = NATIVITY_SCENE_SPEC.rotationY;
  const cosC = Math.cos(crecheRotY);
  const sinC = Math.sin(crecheRotY);
  const centerGroundY = getGroundHeight(NATIVITY_SCENE_SPEC.x, NATIVITY_SCENE_SPEC.z);
  let maxRearGroundY = centerGroundY;
  for (const [ox, oz] of [
    [-3.5, -2.5],
    [0, -3.5],
    [3.5, -2.5],
  ]) {
    const wx = NATIVITY_SCENE_SPEC.x + ox * cosC + oz * sinC;
    const wz = NATIVITY_SCENE_SPEC.z - ox * sinC + oz * cosC;
    maxRearGroundY = Math.max(maxRearGroundY, getGroundHeight(wx, wz));
  }
  const crecheY = Math.max(centerGroundY + 0.36, maxRearGroundY + 0.08);

  // Material batu alam hangat-dingin untuk Goa Natal & sekelilingnya
  const rockDarkMat = new THREE.MeshStandardMaterial({
    color: 0x3e4450,
    roughness: 0.94,
    metalness: 0.04,
    flatShading: true,
  });
  const rockMidMat = new THREE.MeshStandardMaterial({
    color: 0x565e6b,
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
  });
  const rockWarmMat = new THREE.MeshStandardMaterial({
    color: 0x6b6054,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });
  const rockMats = [rockDarkMat, rockMidMat, rockWarmMat];
  for (const rm of rockMats) {
    applyRockDisplacement(rm, textures, { scale: 0.055, bias: -0.015 });
    applyEdgeWear(rm, { edgeColor: 0xcad6e3, wearStrength: 0.36, wearSharpness: 2.4 });
  }
  const boulderGeo = new THREE.DodecahedronGeometry(1, 0);

  // Batu bersalju menyatu lewat vertex color (tanpa topi terpisah agar tidak pernah mengambang/tembus)
  const snowBoulderGeo = new THREE.DodecahedronGeometry(1, 1);
  {
    const sbPos = snowBoulderGeo.attributes.position;
    const sbColors = [];
    const sbRock = new THREE.Color(0x4d5562);
    const sbSnow = new THREE.Color(0xe4eef9);
    const sbTmp = new THREE.Color();
    for (let i = 0; i < sbPos.count; i++) {
      const sy = sbPos.getY(i);
      if (sy > 0.34) {
        sbTmp.copy(sbSnow);
      } else if (sy < 0.14) {
        sbTmp.copy(sbRock);
      } else {
        sbTmp.copy(sbRock).lerp(sbSnow, (sy - 0.14) / 0.2);
      }
      sbColors.push(sbTmp.r, sbTmp.g, sbTmp.b);
    }
    snowBoulderGeo.setAttribute('color', new THREE.Float32BufferAttribute(sbColors, 3));
  }
  const snowBoulderMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
  });

  const addBoulder = (x, y, z, sx, sy, sz, rotX, rotY, rotZ, matIdx = 0, withSnow = false) => {
    const rock = withSnow
      ? new THREE.Mesh(snowBoulderGeo, snowBoulderMat)
      : new THREE.Mesh(boulderGeo, rockMats[matIdx % rockMats.length]);
    rock.scale.set(sx, sy, sz);
    rock.position.set(x, y, z);
    rock.rotation.set(withSnow ? rotX * 0.15 : rotX, rotY, withSnow ? rotZ * 0.15 : rotZ);
    rock.castShadow = true;
    rock.receiveShadow = true;
    root.add(rock);
    return rock;
  };

  // Gundukan teras salju alami melandai di bawah kandang (menggantikan panggung kotak hitam!)
  const terraceHillSpec = {
    wx: NATIVITY_SCENE_SPEC.x,
    wy: crecheY - 0.6 * crecheScale,
    wz: NATIVITY_SCENE_SPEC.z,
    rotY: crecheRotY,
    scale: crecheScale,
    baseRadius: 5.6,
    topRadius: 2.75,
    height: 0.62,
    seed: 2.1,
    ridgeAmp: 0.06,
    slopePower: 1.4,
    edgeSink: 0.05,
  };
  const terraceGeo = createSculptedMountainGeo({
    baseRadius: terraceHillSpec.baseRadius,
    topRadius: terraceHillSpec.topRadius,
    height: terraceHillSpec.height,
    radialSegs: 32,
    heightSegs: 12,
    seed: terraceHillSpec.seed,
    snowLine: 0.02,
    ridgeAmp: terraceHillSpec.ridgeAmp,
    slopePower: terraceHillSpec.slopePower,
    edgeSink: terraceHillSpec.edgeSink,
    worldTransform: terraceHillSpec,
  });
  const terraceMesh = new THREE.Mesh(terraceGeo, mountainMat);
  terraceMesh.position.set(0, -0.6, 0);
  terraceMesh.receiveShadow = true;
  root.add(terraceMesh);
  registerHill(terraceHillSpec);

  // List/curb batu rendah rustic membingkai hamparan jerami kandang
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.2, 2.85), rockMidMat);
  foundation.position.set(0, 0.03, 0.05);
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  root.add(foundation);

  const hayBed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 2.55), mats.hay);
  hayBed.position.set(0, 0.135, 0.06);
  hayBed.receiveShadow = true;
  root.add(hayBed);

  // 3 anak tangga batu rustic lebar turun dari lantai kandang menuju lereng salju
  for (const [sz, sy, sw] of [
    [1.56, 0.05, 1.85],
    [1.9, -0.02, 2.1],
    [2.24, -0.09, 2.35],
  ]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.14, 0.36), rockMidMat);
    step.position.set(0, sy, sz);
    step.receiveShadow = true;
    step.castShadow = true;
    root.add(step);
  }

  // Batu tepi (curb) rustic mengapit kiri-kanan 3 anak tangga agar menyatu dengan lereng salju
  for (const side of [-1, 1]) {
    const curbSpecs = [
      [1.06, 1.56, 0.03, 0.18, 0.16, 0.22, 0.12],
      [1.18, 1.9, -0.04, 0.2, 0.15, 0.23, -0.18],
      [1.28, 2.24, -0.11, 0.22, 0.14, 0.24, 0.24],
    ];
    for (const [cx, cz, cy, sx, sy, sz, rotY] of curbSpecs) {
      addBoulder(side * cx, cy, cz, sx, sy, sz, 0.04, side * rotY, 0.04, 1, false);
    }
  }

  // Dinding batu tebing belakang rapi membingkai dalam goa
  const backBoulders = [
    [-2.05, 1.05, -1.32, 0.92, 1.12, 0.64, 0.16, 0.35, 0.08, 0],
    [-1.02, 1.18, -1.42, 0.98, 1.25, 0.68, 0.25, -0.22, 0.1, 1],
    [0.02, 1.22, -1.46, 1.04, 1.28, 0.7, -0.14, 0.28, -0.08, 2],
    [1.06, 1.16, -1.4, 0.98, 1.22, 0.66, 0.18, -0.3, 0.1, 1],
    [2.05, 1.02, -1.3, 0.92, 1.1, 0.64, 0.2, -0.35, -0.12, 0],
    [-1.25, 2.08, -1.26, 0.9, 0.78, 0.64, 0.22, 0.15, 0.12, 1],
    [0.0, 2.25, -1.3, 1.05, 0.85, 0.68, -0.15, 0.4, 0.06, 2],
    [1.22, 2.06, -1.24, 0.9, 0.76, 0.64, 0.14, -0.28, -0.12, 1],
  ];
  for (const b of backBoulders) addBoulder(...b, false);

  // Helper mengonversi koordinat lokal ke permukaan tertinggi antara tanah asli & teras salju kandang
  const localGroundY = (lx, lz) => {
    const wx = NATIVITY_SCENE_SPEC.x + (lx * cosC + lz * sinC) * crecheScale;
    const wz = NATIVITY_SCENE_SPEC.z + (-lx * sinC + lz * cosC) * crecheScale;
    const worldY = Math.max(
      getGroundHeight(wx, wz),
      evaluateSculptedHillHeight(wx, wz, terraceHillSpec)
    );
    return (worldY - crecheY) / crecheScale;
  };

  // Pegunungan salju lembut tepat DI BELAKANG dinding goa (local z = -8.2..-9.8 agar tidak bocor ke lantai kandang!)
  const backdropSpecs = [
    { x: -6.0, z: -8.4, baseRadius: 5.6, height: 2.3, seed: 1.2, snowLine: 0.38 },
    { x: -3.0, z: -9.2, baseRadius: 6.2, height: 2.9, seed: 2.4, snowLine: 0.38 },
    { x: 0.4, z: -9.8, baseRadius: 7.0, height: 3.8, seed: 3.1, snowLine: 0.38 },
    { x: 3.6, z: -9.0, baseRadius: 6.4, height: 3.4, seed: 4.5, snowLine: 0.38 },
    { x: 6.6, z: -8.2, baseRadius: 5.6, height: 2.6, seed: 5.7, snowLine: 0.38 },
  ];
  for (const sp of backdropSpecs) {
    const hillSpec = {
      wx: NATIVITY_SCENE_SPEC.x + (sp.x * cosC + sp.z * sinC) * crecheScale,
      wy: crecheY,
      wz: NATIVITY_SCENE_SPEC.z + (-sp.x * sinC + sp.z * cosC) * crecheScale,
      rotY: crecheRotY,
      scale: crecheScale,
      baseRadius: sp.baseRadius,
      topRadius: 0,
      height: sp.height,
      seed: sp.seed,
      ridgeAmp: 0.13,
      slopePower: 1.22,
      edgeSink: 0.05,
    };
    const peakGeo = createSculptedMountainGeo({
      baseRadius: hillSpec.baseRadius,
      topRadius: 0,
      height: hillSpec.height,
      radialSegs: 28,
      heightSegs: 12,
      seed: hillSpec.seed,
      snowLine: sp.snowLine,
      ridgeAmp: hillSpec.ridgeAmp,
      slopePower: hillSpec.slopePower,
      edgeSink: hillSpec.edgeSink,
      worldTransform: hillSpec,
    });
    const peak = new THREE.Mesh(peakGeo, mountainMat);
    peak.position.set(sp.x, 0, sp.z);
    peak.castShadow = true;
    peak.receiveShadow = true;
    root.add(peak);

    registerHill(hillSpec);
  }

  // Dinding samping batu rapi mengapit bagian belakang & tengah kandang
  const sideBoulders = [
    [-2.35, 0.72, -0.78, 0.72, 0.88, 0.76, 0.1, 0.5, 0.06, 1],
    [-2.4, 0.62, -0.05, 0.62, 0.72, 0.66, -0.14, 0.25, -0.1, 2],
    [-2.25, 1.52, -0.58, 0.66, 0.7, 0.68, 0.2, -0.18, 0.12, 0],
    [2.35, 0.72, -0.78, 0.72, 0.88, 0.76, -0.1, -0.48, -0.06, 1],
    [2.4, 0.62, -0.05, 0.62, 0.72, 0.66, 0.16, -0.25, 0.1, 2],
    [2.25, 1.52, -0.58, 0.66, 0.7, 0.68, -0.18, 0.2, -0.12, 0],
  ];
  for (const b of sideBoulders) addBoulder(...b, false);

  // Atap lengkung batu goa di bagian belakang-tengah (z = -1.45..+0.25)
  const archCount = 9;
  for (let i = 0; i < archCount; i++) {
    const t = i / (archCount - 1);
    const angle = Math.PI * (0.08 + t * 0.84);
    const ax = Math.cos(angle) * 2.15;
    const ay = 1.2 + Math.sin(angle) * 1.28;
    addBoulder(
      ax,
      ay,
      -0.62,
      0.72,
      0.38,
      0.92,
      0.06 * (i % 2 === 0 ? 1 : -1),
      0.12 * t,
      angle - Math.PI / 2,
      i % 3,
      false
    );
  }

  // Kubah batu-salju tunggal menyatu lewat vertex color (tanpa lapisan terpisah yang mengambang/tembus)
  const caveDomeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.03,
    flatShading: false,
  });
  const caveDome = new THREE.Mesh(
    createOrganicCaveDomeGeo(2.68, 0.72, 0.62, 1.7),
    caveDomeMat
  );
  caveDome.position.set(0, 2.02, -0.82);
  caveDome.receiveShadow = true;
  caveDome.castShadow = true;
  root.add(caveDome);

  // Banyak batu alam & bongkahan rapi di sisi luar kiri, kanan & belakang kandang (menempel ke elevasi tanah sebenarnya)
  const scatteredRocks = [
    [-3.18, 0.34, -0.15, 0.66, 0.52, 0.6, 0.12, 0.4, 0.08, 1, true],
    [-3.58, 0.22, 0.72, 0.48, 0.34, 0.44, -0.08, 0.9, 0.06, 2, false],
    [-3.02, 0.2, 1.22, 0.42, 0.3, 0.4, 0.16, 1.1, -0.1, 0, false],
    [-3.82, 0.44, -0.82, 0.74, 0.58, 0.68, 0.1, -0.3, 0.08, 0, true],
    [-3.32, 0.26, -1.62, 0.6, 0.44, 0.56, 0.14, 0.2, -0.08, 1, false],
    [3.18, 0.36, -0.12, 0.68, 0.54, 0.62, -0.1, -0.48, -0.06, 1, true],
    [3.58, 0.24, 0.74, 0.5, 0.36, 0.44, 0.12, -0.8, 0.08, 2, false],
    [3.04, 0.22, 1.24, 0.44, 0.32, 0.4, -0.14, -1.0, 0.08, 0, false],
    [3.84, 0.46, -0.8, 0.76, 0.6, 0.7, -0.12, 0.32, -0.1, 0, true],
    [3.34, 0.28, -1.6, 0.62, 0.46, 0.56, -0.14, -0.22, 0.1, 1, false],
    [-2.78, 0.12, 1.98, 0.34, 0.22, 0.3, 0.06, 0.5, 0.04, 1, false],
    [2.82, 0.12, 2.02, 0.36, 0.24, 0.32, 0.08, -0.4, -0.04, 1, false],
  ];
  for (const [rx, ryOff, rz, sx, sy, sz, rotX, rotY, rotZ, matIdx, withSnow] of scatteredRocks) {
    addBoulder(rx, localGroundY(rx, rz) + ryOff, rz, sx, sy, sz, rotX, rotY, rotZ, matIdx, withSnow);
  }

  // Hamparan flagstone penyambut (landing apron) menyambung mulus dari anak tangga ke-3 ke jalur setapak
  const landingFlags = [
    [-0.72, 2.52, 0.22, 0.15, 0.14, 0],
    [-0.24, 2.54, 0.24, 0.16, -0.08, 1],
    [0.24, 2.52, 0.23, 0.15, 0.1, 2],
    [0.72, 2.54, 0.21, 0.14, -0.14, 0],
    [-0.5, 2.74, 0.21, 0.14, -0.12, 2],
    [0.0, 2.76, 0.24, 0.17, 0.06, 1],
    [0.48, 2.75, 0.22, 0.15, -0.1, 0],
    [-0.28, 2.94, 0.19, 0.13, 0.18, 1],
    [0.2, 2.96, 0.2, 0.14, -0.15, 2],
    [-0.04, 3.06, 0.17, 0.12, 0.08, 0],
  ];
  for (const [sx, sz, srx, srz, rotY, matIdx] of landingFlags) {
    const stone = new THREE.Mesh(boulderGeo, rockMats[matIdx % rockMats.length]);
    stone.scale.set(srx, 0.036, srz);
    stone.position.set(sx, localGroundY(sx, sz) + 0.015, sz);
    stone.rotation.y = rotY;
    stone.receiveShadow = true;
    root.add(stone);
  }

  // 2 lentera penyambut di kiri-kanan kaki tangga di atas batu rendah
  for (const side of [-1, 1]) {
    const lx = side * 1.28;
    const lz = 2.48;
    const lgY = localGroundY(lx, lz);
    const plinth = new THREE.Mesh(boulderGeo, rockDarkMat);
    plinth.scale.set(0.18, 0.06, 0.18);
    plinth.position.set(lx, lgY + 0.02, lz);
    plinth.receiveShadow = true;
    root.add(plinth);

    const gLantern = createGroundLantern(mats, flames, side > 0 ? 2.4 : 1.1, 0.95);
    gLantern.position.set(lx, lgY + 0.075, lz);
    root.add(gLantern);
  }

  // Struktur Kandang Kayu Alkitabiah rapi di bagian depan (z = +0.25..+1.55)
  const postGeo = new THREE.BoxGeometry(0.14, 1.98, 0.14);
  for (const [px, pz] of [
    [-1.85, 1.25],
    [1.85, 1.25],
    [-1.85, 0.25],
    [1.85, 0.25],
  ]) {
    const post = new THREE.Mesh(postGeo, mats.woodWarm);
    post.position.set(px, 1.07, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);
  }

  const frontLintel = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.15, 0.16), mats.woodWarm);
  frontLintel.position.set(0, 2.06, 1.25);
  frontLintel.castShadow = true;
  root.add(frontLintel);

  const midLintel = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 0.15), mats.woodDark);
  midLintel.position.set(0, 2.06, 0.25);
  root.add(midLintel);

  const braceGeo = new THREE.BoxGeometry(0.09, 0.56, 0.09);
  for (const side of [-1, 1]) {
    const brace = new THREE.Mesh(braceGeo, mats.woodDark);
    brace.position.set(side * 1.62, 1.84, 1.25);
    brace.rotation.z = side * 0.78;
    root.add(brace);

    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.12), mats.woodWarm);
    sideBeam.position.set(side * 1.85, 2.06, 0.75);
    root.add(sideBeam);
  }

  // Atap kanopi kayu depan rapi dengan kasau kayu (rafters) & 1 lempeng salju mulus rata
  const roofOverhang = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.1, 1.48), mats.woodDark);
  roofOverhang.position.set(0, 2.24, 0.85);
  roofOverhang.rotation.x = 0.2;
  roofOverhang.castShadow = true;
  roofOverhang.receiveShadow = true;
  root.add(roofOverhang);

  const rafterGeo = new THREE.BoxGeometry(0.08, 0.08, 1.62);
  for (let i = 0; i < 6; i++) {
    const rx = -1.75 + (i / 5) * 3.5;
    const rafter = new THREE.Mesh(rafterGeo, mats.woodWarm);
    rafter.position.set(rx, 2.16, 0.86);
    rafter.rotation.x = 0.2;
    root.add(rafter);
  }

  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.09, 1.44), mats.snow);
  roofSnow.position.set(0, 2.33, 0.85);
  roofSnow.rotation.x = 0.2;
  roofSnow.receiveShadow = true;
  root.add(roofSnow);

  // Pagar kayu paddock (corral) merentang di sisi kiri & kanan depan untuk domba & gembala di luar
  const fencePostGeo = new THREE.CylinderGeometry(0.048, 0.056, 1.15, 6);
  const railGeo = new THREE.BoxGeometry(0.92, 0.06, 0.05);
  for (const side of [-1, 1]) {
    const px = side * 2.7;
    const pz = 1.32;
    const fGround = localGroundY(px, pz);
    const fp = new THREE.Mesh(fencePostGeo, mats.woodWarm);
    fp.position.set(px, fGround + 0.32, pz);
    fp.castShadow = true;
    root.add(fp);

    for (const ry of [0.28, 0.52]) {
      const rail = new THREE.Mesh(railGeo, mats.woodLight);
      rail.position.set(side * 2.28, Math.max(fGround + ry, 0.08 + ry * 0.6), pz);
      rail.castShadow = true;
      root.add(rail);
    }
  }

  // Ranting cemara menghiasi balok depan kandang
  const boughGeo = new THREE.ConeGeometry(0.14, 0.38, 6);
  for (let i = 0; i < 7; i++) {
    const bx = -1.52 + (i / 6) * 3.04;
    const bough = new THREE.Mesh(boughGeo, i % 2 === 0 ? mats.green : mats.greenLight);
    bough.position.set(bx, 1.98, 1.34);
    bough.rotation.z = Math.PI / 2 + (i % 2 === 0 ? 0.18 : -0.18);
    bough.rotation.x = 0.18;
    root.add(bough);
  }

  // Lentera kayu-emas tergantung di bawah balok depan kandang
  const lanternGroup = new THREE.Group();
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), mats.gold);
  chain.position.y = -0.12;
  lanternGroup.add(chain);
  const lanternFrame = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.2, 0.17), mats.gold);
  lanternFrame.position.y = -0.32;
  lanternGroup.add(lanternFrame);
  const lanternFlame = createCandleAssembly(mats, flames, {
    height: 0.11,
    radius: 0.038,
    holderHeight: 0.02,
    phase: 0.9,
  });
  lanternFlame.position.y = -0.38;
  lanternGroup.add(lanternFlame);
  lanternGroup.position.set(0, 2.02, 1.22);
  root.add(lanternGroup);

  // Bintang Betlehem tinggi di langit berbintang
  const bethStar = createBethlehemStar(1.45);
  bethStar.group.position.set(0.35, 6.45, 0.25);
  root.add(bethStar.group);
  stars.push({ material: bethStar.material, phase: 0.4, baseIntensity: 1.72 });

  // --- DI DALAM KANDANG: rapi & lapang (Yesus, Maria, Yosep, Keledai, Lembu, bal jerami, Malaikat) ---
  const manger = new THREE.Group();
  manger.position.set(0, 0.12, 0.25);
  const legBarGeo = new THREE.BoxGeometry(0.045, 0.28, 0.045);
  for (const lz of [-0.12, 0.12]) {
    for (const side of [-1, 1]) {
      const xLeg = new THREE.Mesh(legBarGeo, mats.woodDark);
      xLeg.position.set(0, 0.11, lz);
      xLeg.rotation.z = side * 0.58;
      manger.add(xLeg);
    }
  }
  const mangerBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.3), mats.woodLight);
  mangerBase.position.y = 0.16;
  mangerBase.castShadow = true;
  manger.add(mangerBase);
  const mangerHay = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.26), mats.hay);
  mangerHay.position.y = 0.235;
  manger.add(mangerHay);

  // Bayi Yesus terbungkus kain bedong rapi berlilit + wajah imut berkilau + halo emas
  const babyWrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 8, 12), mats.white);
  babyWrap.rotation.z = Math.PI / 2;
  babyWrap.position.set(0.025, 0.3, 0);
  manger.add(babyWrap);

  const wrapBandGeo = new THREE.TorusGeometry(0.071, 0.009, 6, 14);
  for (const [bx, rz] of [
    [-0.02, 0.22],
    [0.03, -0.22],
    [0.08, 0.22],
  ]) {
    const band = new THREE.Mesh(wrapBandGeo, mats.cream);
    band.position.set(bx, 0.3, 0);
    band.rotation.y = Math.PI / 2;
    band.rotation.z = rz;
    manger.add(band);
  }

  const babyHead = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), mats.skin);
  babyHead.position.set(-0.095, 0.325, 0);
  manger.add(babyHead);

  const babyCurl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), mats.beardBrown);
  babyCurl.position.set(-0.145, 0.365, 0);
  manger.add(babyCurl);

  for (const side of [-1, 1]) {
    const bEye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), mats.eye);
    bEye.position.set(-0.095, 0.348, side * 0.026);
    manger.add(bEye);
    const bBlush = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), mats.blush);
    bBlush.scale.set(1, 0.55, 0.4);
    bBlush.position.set(-0.078, 0.328, side * 0.044);
    manger.add(bBlush);
  }

  const babyHalo = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.012, 8, 22), mats.goldBright);
  babyHalo.position.set(-0.1, 0.34, -0.062);
  manger.add(babyHalo);
  root.add(manger);

  const mary = createFigure(mats, {
    robeMat: mats.white,
    cloakMat: mats.maryBlue,
    sashMat: mats.gold,
    skinMat: mats.skin,
    height: 0.82,
    headCloth: mats.maryBlue,
    headbandMat: mats.gold,
    hairMat: mats.hairDark,
    halo: true,
    pose: 'pray',
  });
  mary.position.set(-0.58, 0.12, 0.05);
  mary.rotation.y = 0.38;
  root.add(mary);

  const joseph = createFigure(mats, {
    robeMat: mats.woodWarm,
    cloakMat: mats.cream,
    sashMat: mats.gold,
    skinMat: mats.skinWarm,
    height: 0.92,
    headCloth: mats.cream,
    headbandMat: mats.woodDark,
    beardMat: mats.beardBrown,
    pose: 'staff',
    staffSide: 1,
  });
  const josephStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.0, 8), mats.woodDark);
  josephStaff.position.set(0.185, 0.5, 0.082);
  joseph.add(josephStaff);
  joseph.position.set(0.58, 0.12, 0.02);
  joseph.rotation.y = -0.38;
  root.add(joseph);

  const donkey = createDonkey(mats, 1.08);
  donkey.position.set(-1.22, 0.12, -0.25);
  donkey.rotation.y = 0.72;
  root.add(donkey);

  const ox = createOx(mats, 1.08);
  ox.position.set(1.22, 0.12, -0.22);
  ox.rotation.y = -0.78;
  root.add(ox);

  for (const [hx, hy, hz, hRot] of [
    [-1.58, 0.165, -0.72, 0.25],
    [-1.46, 0.405, -0.76, 0.1],
    [-1.72, 0.165, -0.32, 1.15],
    [-1.12, 0.165, -0.88, -0.22],
    [1.56, 0.165, -0.72, -0.3],
    [1.48, 0.405, -0.76, -0.08],
    [1.55, 0.165, 0.72, 0.42],
  ]) {
    const bale = createHayBale(mats, 1.0);
    bale.position.set(hx, hy, hz);
    bale.rotation.y = hRot;
    root.add(bale);
  }

  // Hamparan jerami tipis berserakan di lantai kandang agar tidak tampak polos rata
  const indoorStrawPatches = [
    [-0.02, 0.28, 1.1, 0.42],
    [-0.86, 0.45, 2.3, 0.36],
    [0.86, 0.5, 3.7, 0.36],
    [-1.24, -0.18, 4.9, 0.4],
    [1.22, -0.16, 6.2, 0.4],
    [-1.42, 0.78, 7.5, 0.34],
    [1.34, 0.84, 8.8, 0.32],
    [0.08, -0.58, 10.1, 0.38],
  ];
  for (const [px, pz, seed, radius] of indoorStrawPatches) {
    const patch = createLooseStrawPatch(mats, seed, radius);
    patch.position.set(px, 0.166, pz);
    root.add(patch);
  }

  // Palungan minum dekat keledai, peti & tong kayu, serta kendi tanah liat di dalam kandang
  const indoorTrough = createWaterTrough(mats, 0.62);
  indoorTrough.position.set(-1.42, 0.165, 0.42);
  indoorTrough.rotation.y = 0.38;
  root.add(indoorTrough);

  const indoorCrate = createWoodenCrate(mats, 0.65);
  indoorCrate.position.set(1.74, 0.165, -0.22);
  indoorCrate.rotation.y = -0.28;
  root.add(indoorCrate);

  const indoorBarrel = createWoodenBarrel(mats, 0.65);
  indoorBarrel.position.set(1.76, 0.165, 0.24);
  root.add(indoorBarrel);

  const indoorAmphora1 = createClayAmphora(mats, 0.72);
  indoorAmphora1.position.set(1.24, 0.165, 0.88);
  root.add(indoorAmphora1);

  const indoorAmphora2 = createClayAmphora(mats, 0.56);
  indoorAmphora2.position.set(1.42, 0.165, 0.96);
  root.add(indoorAmphora2);

  // Malaikat melayang di bawah balok lengkung kandang dengan sayap bulu berlapis & halo bersinar
  const angel = new THREE.Group();
  const angelBody = createFigure(mats, {
    robeMat: mats.whiteGlow,
    sashMat: mats.gold,
    skinMat: mats.skin,
    height: 0.58,
    hairMat: mats.hairGold,
    halo: true,
    pose: 'pray',
  });
  angel.add(angelBody);
  const featherGeo = new THREE.ConeGeometry(0.075, 0.32, 6);
  const shoulderWingGeo = new THREE.SphereGeometry(0.078, 8, 6);
  for (const side of [-1, 1]) {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(side * 0.08, 0.39, -0.065);
    const base = new THREE.Mesh(shoulderWingGeo, mats.whiteGlow);
    base.scale.set(1.2, 0.72, 0.45);
    wingGroup.add(base);
    for (const [fLen, fX, fY, fRotZ] of [
      [1.15, 0.14, 0.09, -1.02],
      [0.98, 0.13, 0.01, -1.32],
      [0.78, 0.1, -0.06, -1.62],
    ]) {
      const feather = new THREE.Mesh(featherGeo, mats.goldBright);
      feather.scale.set(0.45, fLen, 0.32);
      feather.position.set(side * fX, fY, -0.01);
      feather.rotation.z = side * fRotZ;
      wingGroup.add(feather);
    }
    angel.add(wingGroup);
  }
  angel.position.set(0, 1.66, -0.32);
  root.add(angel);

  // --- DI LUAR KANDANG: 2 Gembala dengan tampilan jelas berbeda dari Yosep + 5 domba ---
  // Gembala kiri: Gembala Muda (tanpa janggut, tanpa keffiyeh, lebih pendek, tunik hijau + rompi wol putih, menggendong anak domba!)
  const youngShepherd = createFigure(mats, {
    robeMat: mats.green,
    cloakMat: mats.wool,
    sashMat: mats.woodWarm,
    skinMat: mats.skin,
    height: 0.7,
    hairMat: mats.beardBrown,
    pose: 'gift',
  });
  const babyLamb = createSheep(mats, 0.42, { headYaw: -0.2, headPitch: -0.08 });
  babyLamb.position.set(0, 0.31, 0.17);
  babyLamb.rotation.y = Math.PI / 2;
  youngShepherd.add(babyLamb);
  const youngCrookStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.82, 8), mats.woodDark);
  youngCrookStem.position.set(-0.16, 0.41, 0.02);
  youngShepherd.add(youngCrookStem);
  const youngCrookHook = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 7, 14, Math.PI), mats.woodDark);
  youngCrookHook.position.set(-0.208, 0.82, 0.02);
  youngShepherd.add(youngCrookHook);
  youngShepherd.position.set(-1.85, localGroundY(-1.85, 2.02), 2.02);
  youngShepherd.rotation.y = 0.92;
  root.add(youngShepherd);

  // Gembala kanan: Gembala Tua (tunik oranye-cokelat hangat, mantel wol putih, janggut abu-abu perak, penutup kepala hijau tua)
  const elderRobeMat = new THREE.MeshStandardMaterial({
    color: 0xb06c38,
    roughness: 0.84,
    metalness: 0.02,
  });
  const elderShepherd = createFigure(mats, {
    robeMat: elderRobeMat,
    cloakMat: mats.wool,
    sashMat: mats.hay,
    skinMat: mats.skinWarm,
    height: 0.82,
    headCloth: mats.greenDeep,
    headbandMat: mats.hay,
    beardMat: mats.beardGrey,
    pose: 'staff',
    staffSide: 1,
  });
  const elderCrookStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.94, 8), mats.woodDark);
  elderCrookStem.position.set(0.165, 0.47, 0.075);
  elderShepherd.add(elderCrookStem);
  const elderCrookHook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 7, 14, Math.PI), mats.woodDark);
  elderCrookHook.position.set(0.22, 0.94, 0.075);
  elderShepherd.add(elderCrookHook);
  elderShepherd.position.set(1.92, localGroundY(1.92, 2.05), 2.05);
  elderShepherd.rotation.y = -0.96;
  root.add(elderShepherd);

  const sheepSpecs = [
    { x: -1.35, z: 2.28, rotY: 1.15, s: 0.92, headYaw: -0.22, headPitch: -0.06, hasBell: true },
    { x: -2.28, z: 2.38, rotY: 0.78, s: 0.8, headYaw: 0.16, headPitch: 0.32, hasBell: false },
    { x: -1.55, z: 2.75, rotY: 1.38, s: 0.74, headYaw: 0.3, headPitch: -0.14, hasBell: false },
    { x: -2.55, z: 2.28, rotY: 0.42, s: 0.58, headYaw: -0.25, headPitch: 0.12, hasBell: false },
    { x: -1.96, z: 2.94, rotY: -0.68, s: 0.76, headYaw: 0.12, headPitch: 0.36, hasBell: false },
    { x: 1.38, z: 2.26, rotY: -1.12, s: 0.9, headYaw: 0.2, headPitch: -0.05, hasBell: true },
    { x: 2.22, z: 2.42, rotY: -0.82, s: 0.78, headYaw: -0.18, headPitch: 0.28, hasBell: false },
    { x: 2.45, z: 2.58, rotY: -1.25, s: 0.56, headYaw: 0.22, headPitch: -0.08, hasBell: false },
  ];
  for (const sp of sheepSpecs) {
    const sheep = createSheep(mats, sp.s, {
      headYaw: sp.headYaw,
      headPitch: sp.headPitch,
      hasBell: sp.hasBell,
    });
    sheep.position.set(sp.x, localGroundY(sp.x, sp.z), sp.z);
    sheep.rotation.y = sp.rotY;
    root.add(sheep);
  }

  // --- PROPERI LUAR KANDANG: tumpukan jerami, kayu bakar, palungan air, peti/tong & semak bersalju ---
  // Sisi kiri (sekitar gembala muda & pagar kiri)
  const leftHayStack = createHayStack(mats, 0.95);
  leftHayStack.position.set(-2.72, localGroundY(-2.72, 1.78), 1.78);
  root.add(leftHayStack);

  for (const [bx, bz, rotY] of [
    [-2.42, 1.48, 0.65],
    [-2.96, 2.08, -0.45],
  ]) {
    const bale = createHayBale(mats, 0.85);
    bale.position.set(bx, localGroundY(bx, bz), bz);
    bale.rotation.y = rotY;
    root.add(bale);
  }
  for (const [px, pz, seed, rad] of [
    [-2.58, 2.02, 12.4, 0.44],
    [-2.98, 1.72, 15.7, 0.36],
  ]) {
    const patch = createLooseStrawPatch(mats, seed, rad);
    patch.position.set(px, localGroundY(px, pz) + 0.015, pz);
    root.add(patch);
  }

  const firewoodLeft = createFirewoodStack(mats, 0.82);
  firewoodLeft.position.set(-3.05, localGroundY(-3.05, 1.28), 1.28);
  firewoodLeft.rotation.y = 0.58;
  root.add(firewoodLeft);

  const outerTrough = createWaterTrough(mats, 0.72);
  outerTrough.position.set(-2.28, localGroundY(-2.28, 2.75), 2.75);
  outerTrough.rotation.y = 0.42;
  root.add(outerTrough);

  // Sisi kanan (sekitar gembala tua & pagar kanan)
  const rightHayStack = createHayStack(mats, 0.9);
  rightHayStack.position.set(2.76, localGroundY(2.76, 1.75), 1.75);
  root.add(rightHayStack);

  const rightBale = createHayBale(mats, 0.84);
  rightBale.position.set(2.44, localGroundY(2.44, 1.98), 1.98);
  rightBale.rotation.y = -0.52;
  root.add(rightBale);

  const rightStrawPatch = createLooseStrawPatch(mats, 19.3, 0.42);
  rightStrawPatch.position.set(2.62, localGroundY(2.62, 2.06) + 0.015, 2.06);
  root.add(rightStrawPatch);

  const rightBarrel = createWoodenBarrel(mats, 0.76);
  rightBarrel.position.set(2.58, localGroundY(2.58, 1.38), 1.38);
  root.add(rightBarrel);

  const rightCrate = createWoodenCrate(mats, 0.72);
  rightCrate.position.set(2.88, localGroundY(2.88, 1.34), 1.34);
  rightCrate.rotation.y = 0.34;
  root.add(rightCrate);

  const rightAmphora1 = createClayAmphora(mats, 0.74);
  rightAmphora1.position.set(2.48, localGroundY(2.48, 2.18), 2.18);
  root.add(rightAmphora1);

  const rightAmphora2 = createClayAmphora(mats, 0.56);
  rightAmphora2.position.set(2.72, localGroundY(2.72, 2.22), 2.22);
  root.add(rightAmphora2);

  // Semak cemara kecil bersalju di dekat batu-batu kiri & kanan
  for (const [sx, sz, sc, rotY] of [
    [-3.38, 1.05, 0.88, 0.4],
    [-3.52, 2.02, 0.72, 1.8],
    [3.36, 1.08, 0.86, 2.2],
    [3.48, 2.05, 0.74, 0.9],
  ]) {
    const shrub = createSnowShrub(mats, sc);
    shrub.position.set(sx, localGroundY(sx, sz), sz);
    shrub.rotation.y = rotY;
    root.add(shrub);
  }

  // Pot Poinsettia & Lilin besar mengapit pintu kandang Natal
  for (const side of [-1, 1]) {
    const planterX = side * 2.15;
    const planterZ = 1.56;
    const planter = createFloralPlanter(mats, { scale: 0.96, vaseStyle: 'pot' });
    planter.position.set(planterX, localGroundY(planterX, planterZ), planterZ);
    root.add(planter);

    const candle = createCandleAssembly(mats, flames, {
      height: 0.44,
      radius: 0.05,
      holderHeight: 0.085,
      phase: side > 0 ? 1.4 : 0.2,
    });
    candle.position.set(side * 1.58, 0.12, 1.24);
    root.add(candle);
  }

  // 1 PointLight hangat seimbang (tidak menyilaukan putih!) agar Yesus, Maria, Yosep, Keledai & Lembu jelas terlihat
  const crecheLight = new THREE.PointLight(0xffbe6b, 16, 24, 1.4);
  crecheLight.position.set(0, 1.55, 0.55);
  root.add(crecheLight);

  root.position.set(NATIVITY_SCENE_SPEC.x, crecheY, NATIVITY_SCENE_SPEC.z);
  root.rotation.y = crecheRotY;
  root.scale.setScalar(crecheScale);

  return { root, angel, crecheLight };
}

function createCamel(
  mats,
  scale = 1,
  {
    coatColor = 0xd2a467,
    blanketMat = mats.red,
    accentMat = mats.gold,
    headTurn = 0,
    headNod = 0,
  } = {}
) {
  const camel = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.86,
    metalness: 0.02,
  });
  const muzzleMat = new THREE.MeshStandardMaterial({
    color: 0xe6d4b8,
    roughness: 0.84,
    metalness: 0.02,
  });
  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0x7b5634,
    roughness: 0.92,
    metalness: 0.0,
  });
  const footMat = new THREE.MeshStandardMaterial({
    color: 0x5c422a,
    roughness: 0.9,
    metalness: 0.02,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5e3820,
    roughness: 0.78,
    metalness: 0.05,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xc8a46c,
    roughness: 0.88,
    metalness: 0.02,
  });

  // 4 kaki jenjang unta berartikulasi (bahu/pinggul -> lutut/hock -> telapak bantalan gurun)
  const kneeGeo = new THREE.SphereGeometry(0.062, 9, 8);
  const hipMassGeo = new THREE.SphereGeometry(0.145, 10, 8);
  const padGeo = new THREE.SphereGeometry(0.072, 10, 8);
  const toeCleftGeo = new THREE.BoxGeometry(0.016, 0.03, 0.06);
  for (const side of [-1, 1]) {
    // Kaki depan
    const fShoulder = new THREE.Mesh(hipMassGeo, coatMat);
    fShoulder.scale.set(0.72, 1.05, 0.95);
    fShoulder.position.set(side * 0.165, 0.72, 0.3);
    camel.add(fShoulder);

    const fHip = new THREE.Vector3(side * 0.175, 0.7, 0.32);
    const fKnee = new THREE.Vector3(side * 0.175, 0.38, 0.34);
    const fAnkle = new THREE.Vector3(side * 0.175, 0.06, 0.32);

    addLimbSegment(camel, fHip, fKnee, 0.066, 0.044, coatMat);
    const fKneePad = new THREE.Mesh(kneeGeo, coatMat);
    fKneePad.position.copy(fKnee);
    camel.add(fKneePad);
    const fCallus = new THREE.Mesh(new THREE.SphereGeometry(0.038, 7, 6), footMat);
    fCallus.scale.set(0.85, 1.0, 0.65);
    fCallus.position.set(side * 0.175, 0.38, 0.385);
    camel.add(fCallus);
    addLimbSegment(camel, fKnee, fAnkle, 0.044, 0.038, coatMat);

    const fFoot = new THREE.Mesh(padGeo, footMat);
    fFoot.scale.set(1.05, 0.44, 1.32);
    fFoot.position.set(side * 0.175, 0.03, 0.335);
    fFoot.castShadow = true;
    camel.add(fFoot);
    const fCleft = new THREE.Mesh(toeCleftGeo, leatherMat);
    fCleft.position.set(side * 0.175, 0.025, 0.408);
    camel.add(fCleft);

    // Kaki belakang
    const bHaunch = new THREE.Mesh(hipMassGeo, coatMat);
    bHaunch.scale.set(0.76, 1.08, 1.06);
    bHaunch.position.set(side * 0.165, 0.74, -0.28);
    camel.add(bHaunch);

    const bHip = new THREE.Vector3(side * 0.18, 0.7, -0.28);
    const bHock = new THREE.Vector3(side * 0.18, 0.4, -0.37);
    const bAnkle = new THREE.Vector3(side * 0.18, 0.06, -0.31);

    addLimbSegment(camel, bHip, bHock, 0.072, 0.044, coatMat);
    const bHockPad = new THREE.Mesh(kneeGeo, coatMat);
    bHockPad.position.copy(bHock);
    camel.add(bHockPad);
    addLimbSegment(camel, bHock, bAnkle, 0.044, 0.038, coatMat);

    const bFoot = new THREE.Mesh(padGeo, footMat);
    bFoot.scale.set(1.05, 0.44, 1.32);
    bFoot.position.set(side * 0.18, 0.03, -0.295);
    bFoot.castShadow = true;
    camel.add(bFoot);
    const bCleft = new THREE.Mesh(toeCleftGeo, leatherMat);
    bCleft.position.set(side * 0.18, 0.025, -0.222);
    camel.add(bCleft);
  }

  // Badan, dada bidang berkapal, pinggul bulat & punuk dromedary gagah berjambul wol
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.58, 12, 16), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.74, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  camel.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), coatMat);
  chest.scale.set(0.96, 1.08, 0.96);
  chest.position.set(0, 0.72, 0.3);
  camel.add(chest);

  const brisket = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), footMat);
  brisket.scale.set(1.05, 0.75, 0.7);
  brisket.position.set(0, 0.54, 0.38);
  camel.add(brisket);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), coatMat);
  rump.scale.set(0.95, 1.02, 0.98);
  rump.position.set(0, 0.76, -0.32);
  camel.add(rump);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), coatMat);
  hump.scale.set(0.88, 1.24, 1.16);
  hump.position.set(0, 1.02, -0.04);
  hump.castShadow = true;
  camel.add(hump);

  // Jambul wol di puncak punuk
  for (const [tx, ty, tz, ts] of [
    [0, 1.28, -0.04, 1.0],
    [0, 1.255, 0.055, 0.8],
    [0, 1.25, -0.13, 0.82],
  ]) {
    const hTuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), tuftMat);
    hTuft.scale.set(ts * 0.78, ts * 0.85, ts * 1.1);
    hTuft.position.set(tx, ty, tz);
    camel.add(hTuft);
  }

  // Kain pelana kerajaan melengkung (caparison) memeluk rusuk + lis emas & pommel pelana
  const clothMat = blanketMat.clone();
  clothMat.side = THREE.DoubleSide;
  const trimMat = accentMat.clone();
  trimMat.side = THREE.DoubleSide;

  const blanketGeo = new THREE.CylinderGeometry(
    0.268,
    0.278,
    0.58,
    20,
    1,
    true,
    Math.PI * 0.44,
    Math.PI * 1.12
  );
  blanketGeo.rotateX(Math.PI / 2);
  const blanket = new THREE.Mesh(blanketGeo, clothMat);
  blanket.position.set(0, 0.75, -0.04);
  blanket.castShadow = true;
  camel.add(blanket);

  const edgeTrimGeo = new THREE.CylinderGeometry(
    0.274,
    0.284,
    0.042,
    20,
    1,
    true,
    Math.PI * 0.42,
    Math.PI * 1.16
  );
  edgeTrimGeo.rotateX(Math.PI / 2);
  for (const ez of [-0.31, 0.23]) {
    const edgeTrim = new THREE.Mesh(edgeTrimGeo, trimMat);
    edgeTrim.position.set(0, 0.75, ez);
    camel.add(edgeTrim);
  }

  const tasselGeo = new THREE.SphereGeometry(0.028, 7, 6);
  for (const side of [-1, 1]) {
    const bottomHem = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.6), accentMat);
    bottomHem.position.set(side * 0.272, 0.68, -0.04);
    camel.add(bottomHem);

    for (const tz of [-0.26, -0.11, 0.04, 0.19]) {
      const tassel = new THREE.Mesh(tasselGeo, accentMat);
      tassel.position.set(side * 0.28, 0.642, tz);
      camel.add(tassel);
    }
  }

  // Busur pelana kayu & emas di depan dan belakang punuk
  const pommelGeo = new THREE.TorusGeometry(0.14, 0.024, 7, 16, Math.PI);
  for (const [pz, pRot] of [
    [0.19, 0.28],
    [-0.27, -0.28],
  ]) {
    const pommel = new THREE.Mesh(pommelGeo, accentMat);
    pommel.position.set(0, 0.96, pz);
    pommel.rotation.x = pRot;
    camel.add(pommel);
  }

  // Tas beban kafilah (kiri: tas rempah kulit berikat emas, kanan: karpet gulung & guci emas)
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.19, 0.24), leatherMat);
  satchel.position.set(-0.295, 0.8, -0.04);
  satchel.rotation.z = 0.14;
  satchel.castShadow = true;
  camel.add(satchel);
  const satchelStrap = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.032, 0.25), accentMat);
  satchelStrap.position.set(-0.295, 0.825, -0.04);
  satchelStrap.rotation.z = 0.14;
  camel.add(satchelStrap);

  const rolledRug = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.34, 12), blanketMat);
  rolledRug.rotation.x = Math.PI / 2;
  rolledRug.position.set(0.285, 0.82, -0.04);
  rolledRug.castShadow = true;
  camel.add(rolledRug);
  for (const rz of [-0.14, 0.06]) {
    const rugBand = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 6, 14), accentMat);
    rugBand.position.set(0.285, 0.82, rz);
    camel.add(rugBand);
  }
  const jar = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.goldBright);
  jar.scale.set(0.9, 1.18, 0.9);
  jar.position.set(0.275, 0.72, 0.11);
  camel.add(jar);

  // Ekor melengkung halus berjumbai gelap
  const tailGeo = createTaperedTubeGeo(
    [
      new THREE.Vector3(0, 0.74, -0.49),
      new THREE.Vector3(0, 0.62, -0.56),
      new THREE.Vector3(0.02, 0.46, -0.58),
    ],
    0.024,
    0.014,
    10,
    7
  );
  const tail = new THREE.Mesh(tailGeo, coatMat);
  tail.castShadow = true;
  camel.add(tail);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), tuftMat);
  tailTuft.scale.set(0.85, 1.38, 0.85);
  tailTuft.position.set(0.02, 0.43, -0.585);
  camel.add(tailTuft);

  // Leher lengkung S mulus berkesinambungan + jumbai bulu tenggorokan
  const neckGeo = createTaperedTubeGeo(
    [
      new THREE.Vector3(0, 0.74, 0.34),
      new THREE.Vector3(0, 0.69, 0.52),
      new THREE.Vector3(0, 0.82, 0.66),
      new THREE.Vector3(0, 1.06, 0.73),
      new THREE.Vector3(0, 1.27, 0.78),
    ],
    0.145,
    0.088,
    18,
    12
  );
  const neck = new THREE.Mesh(neckGeo, coatMat);
  neck.castShadow = true;
  camel.add(neck);

  for (const [ry, rz, rs] of [
    [0.64, 0.56, 1.0],
    [0.72, 0.69, 0.88],
    [0.86, 0.75, 0.78],
  ]) {
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), tuftMat);
    ruff.scale.set(rs * 0.68, rs * 1.15, rs * 0.95);
    ruff.position.set(0, ry, rz);
    camel.add(ruff);
  }

  // Kepala bangsawan unta di dalam headGroup agar bisa menoleh alami
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.27, 0.78);
  headGroup.rotation.set(headNod, headTurn, 0);
  camel.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.114, 14, 12), coatMat);
  head.scale.set(0.84, 0.86, 1.48);
  head.position.set(0, 0.02, 0.06);
  head.castShadow = true;
  headGroup.add(head);

  const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), coatMat);
  noseBridge.scale.set(0.82, 0.72, 1.45);
  noseBridge.position.set(0, 0.036, 0.16);
  noseBridge.rotation.x = 0.2;
  headGroup.add(noseBridge);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), muzzleMat);
  snout.scale.set(0.92, 0.84, 1.22);
  snout.position.set(0, -0.025, 0.218);
  headGroup.add(snout);

  const lipCleft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.024), footMat);
  lipCleft.position.set(0, -0.048, 0.296);
  headGroup.add(lipCleft);

  // Kekang merah-emas berhias roset & jumbai dagu
  const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.011, 7, 16), blanketMat);
  noseband.position.set(0, -0.01, 0.168);
  noseband.rotation.x = 0.18;
  headGroup.add(noseband);

  const browband = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.01, 7, 16), accentMat);
  browband.position.set(0, 0.042, 0.025);
  browband.rotation.x = -0.45;
  headGroup.add(browband);

  const chinTassel = new THREE.Mesh(new THREE.SphereGeometry(0.026, 7, 6), accentMat);
  chinTassel.scale.set(0.82, 1.38, 0.82);
  chinTassel.position.set(0, -0.105, 0.155);
  headGroup.add(chinTassel);

  const browGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const earGeo = new THREE.SphereGeometry(0.036, 8, 7);
  const innerEarGeo = new THREE.SphereGeometry(0.022, 6, 5);
  const eyeGeo = new THREE.SphereGeometry(0.019, 8, 8);
  const shineGeo = new THREE.SphereGeometry(0.008, 6, 6);
  const nostrilGeo = new THREE.SphereGeometry(0.013, 6, 6);
  const rosetteGeo = new THREE.SphereGeometry(0.02, 7, 6);

  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(browGeo, coatMat);
    brow.scale.set(0.8, 0.56, 1.25);
    brow.position.set(side * 0.068, 0.076, 0.1);
    headGroup.add(brow);

    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.scale.set(0.82, 1.05, 0.62);
    ear.position.set(side * 0.082, 0.096, -0.01);
    ear.rotation.z = side * -0.3;
    headGroup.add(ear);
    const inner = new THREE.Mesh(innerEarGeo, mats.innerEar);
    inner.scale.set(0.7, 0.9, 0.45);
    inner.position.set(side * 0.082, 0.096, 0.002);
    inner.rotation.z = side * -0.3;
    headGroup.add(inner);

    const eye = new THREE.Mesh(eyeGeo, mats.eye);
    eye.position.set(side * 0.076, 0.048, 0.105);
    headGroup.add(eye);
    const shine = new THREE.Mesh(shineGeo, mats.eyeShine);
    shine.position.set(side * 0.083, 0.056, 0.119);
    headGroup.add(shine);

    const nostril = new THREE.Mesh(nostrilGeo, footMat);
    nostril.position.set(side * 0.032, -0.008, 0.292);
    headGroup.add(nostril);

    const rosette = new THREE.Mesh(rosetteGeo, accentMat);
    rosette.position.set(side * 0.082, -0.006, 0.158);
    headGroup.add(rosette);
  }

  // Tali tuntun menjuntai lembut dari dagu menuju pelana/dada
  const leadRopeGeo = createTaperedTubeGeo(
    [
      new THREE.Vector3(0, 1.18, 0.92),
      new THREE.Vector3(0.08, 0.86, 0.72),
      new THREE.Vector3(0.16, 0.72, 0.42),
      new THREE.Vector3(0.2, 0.86, 0.18),
    ],
    0.012,
    0.012,
    14,
    6
  );
  const leadRope = new THREE.Mesh(leadRopeGeo, ropeMat);
  camel.add(leadRope);

  camel.scale.setScalar(scale);
  return camel;
}

function buildWiseMenMound(mats, mountainMat, flames, registerHill) {
  const root = new THREE.Group();
  root.name = 'wise-men-mound';

  const moundY = getGroundHeight(WISE_MEN_MOUND_SPEC.x, WISE_MEN_MOUND_SPEC.z);
  const moundRotY = WISE_MEN_MOUND_SPEC.rotationY;
  const plateauY = 3.1;

  // Bukit salju lebar & landai agar dapat dilalui 3 Raja & kafilah unta (baseRadius 17.2 menjaga jarak bersih dari pohon liar)
  const mainHillSpec = {
    wx: WISE_MEN_MOUND_SPEC.x,
    wy: moundY,
    wz: WISE_MEN_MOUND_SPEC.z,
    rotY: moundRotY,
    scale: 1,
    baseRadius: 17.2,
    topRadius: 4.1,
    height: plateauY,
    seed: 4.2,
    ridgeAmp: 0.06,
    slopePower: 1.25,
    edgeSink: 0.05,
  };
  const mainGeo = createSculptedMountainGeo({
    baseRadius: mainHillSpec.baseRadius,
    topRadius: mainHillSpec.topRadius,
    height: mainHillSpec.height,
    radialSegs: 36,
    heightSegs: 14,
    seed: mainHillSpec.seed,
    snowLine: 0.02,
    ridgeAmp: mainHillSpec.ridgeAmp,
    slopePower: mainHillSpec.slopePower,
    edgeSink: mainHillSpec.edgeSink,
    worldTransform: mainHillSpec,
  });
  const mainMountain = new THREE.Mesh(mainGeo, mountainMat);
  mainMountain.castShadow = true;
  mainMountain.receiveShadow = true;
  root.add(mainMountain);

  registerHill(mainHillSpec);

  // 3 bukit bahu salju lembut mengapit sisi belakang & samping agar membentuk rangkaian bukit menyatu
  const cosM = Math.cos(moundRotY);
  const sinM = Math.sin(moundRotY);
  const buttressSpecs = [
    { x: -9.5, z: -4.4, baseRadius: 12.2, height: 2.0, seed: 6.1, snowLine: 0.02 },
    { x: 9.5, z: -4.2, baseRadius: 13.0, height: 2.2, seed: 7.4, snowLine: 0.02 },
    { x: 0.4, z: -9.0, baseRadius: 12.6, height: 1.9, seed: 8.8, snowLine: 0.02 },
  ];
  for (const bs of buttressSpecs) {
    const bHillSpec = {
      wx: WISE_MEN_MOUND_SPEC.x + bs.x * cosM + bs.z * sinM,
      wy: moundY,
      wz: WISE_MEN_MOUND_SPEC.z - bs.x * sinM + bs.z * cosM,
      rotY: moundRotY,
      scale: 1,
      baseRadius: bs.baseRadius,
      topRadius: 0,
      height: bs.height,
      seed: bs.seed,
      ridgeAmp: 0.06,
      slopePower: 1.3,
      edgeSink: 0.05,
    };
    const bGeo = createSculptedMountainGeo({
      baseRadius: bHillSpec.baseRadius,
      topRadius: 0,
      height: bHillSpec.height,
      radialSegs: 28,
      heightSegs: 12,
      seed: bHillSpec.seed,
      snowLine: bs.snowLine,
      ridgeAmp: bHillSpec.ridgeAmp,
      slopePower: bHillSpec.slopePower,
      edgeSink: bHillSpec.edgeSink,
      worldTransform: bHillSpec,
    });
    const bMesh = new THREE.Mesh(bGeo, mountainMat);
    bMesh.position.set(bs.x, 0, bs.z);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    root.add(bMesh);

    registerHill(bHillSpec);
  }

  // Material jubah & emas sedikit bercahaya lembut agar 3 Raja terbaca megah menembus kabut malam
  const kingGoldMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.gold,
    emissive: 0xc9961e,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.78,
  });
  const kingRedMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.red,
    emissive: 0x6b1019,
    emissiveIntensity: 0.32,
    roughness: 0.56,
    metalness: 0.08,
  });
  const kingEmeraldMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.emerald,
    emissive: 0x0f402a,
    emissiveIntensity: 0.32,
    roughness: 0.58,
    metalness: 0.08,
  });
  const kingCreamMat = new THREE.MeshStandardMaterial({
    color: LITURGICAL.cream,
    emissive: 0x6e5f45,
    emissiveIntensity: 0.28,
    roughness: 0.65,
    metalness: 0.04,
  });

  // 3 Raja dari Timur berdiri gagah di puncak gunung menghadap +Z (langsung ke arah Goa Natal!)
  const wiseMenSpecs = [
    {
      // Melchior (tengah): jubah merah tua, janggut perak, menunjuk bintang sambil membawa peti emas
      x: 0.0,
      z: 1.45,
      rotY: 0,
      robe: kingRedMat,
      skin: mats.skin,
      beard: mats.beardGrey,
      gem: mats.redBright,
      giftKind: 'chest',
      pose: 'point',
    },
    {
      // Caspar (kiri): jubah hijau zamrud, janggut cokelat, membawa pedupaan kemenyan emas
      x: -1.62,
      z: 0.35,
      rotY: 0.14,
      robe: kingEmeraldMat,
      skin: mats.skinWarm,
      beard: mats.beardBrown,
      gem: mats.goldBright,
      giftKind: 'censer',
      pose: 'gift',
    },
    {
      // Balthazar (kanan): jubah krem-gading, janggut gelap, membawa guci mur emas
      x: 1.66,
      z: 0.28,
      rotY: -0.16,
      robe: kingCreamMat,
      skin: mats.skinDeep,
      beard: mats.hairDark,
      gem: mats.maryBlue,
      giftKind: 'urn',
      pose: 'gift',
    },
  ];
  for (const w of wiseMenSpecs) {
    const king = createFigure(mats, {
      robeMat: w.robe,
      cloakMat: kingGoldMat,
      sashMat: kingGoldMat,
      skinMat: w.skin,
      height: 0.96,
      beardMat: w.beard,
      crown: true,
      crownGemMat: w.gem,
      pose: w.pose,
    });

    if (w.giftKind === 'chest') {
      const chest = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.11), mats.goldBright);
      chest.add(box);
      const lidRim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.024, 0.12), kingGoldMat);
      lidRim.position.y = 0.048;
      chest.add(lidRim);
      chest.position.set(-0.075, 0.52, 0.215);
      king.add(chest);
    } else if (w.giftKind === 'censer') {
      const censer = new THREE.Group();
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.04, 10), kingGoldMat);
      censer.add(foot);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.goldBright);
      bowl.position.y = 0.068;
      censer.add(bowl);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.08, 8), kingGoldMat);
      spire.position.y = 0.145;
      censer.add(spire);
      censer.position.set(0, 0.49, 0.215);
      king.add(censer);
    } else {
      const urn = new THREE.Group();
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.goldBright);
      belly.scale.set(0.92, 1.18, 0.92);
      urn.add(belly);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.06, 8), kingGoldMat);
      neck.position.y = 0.078;
      urn.add(neck);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), kingGoldMat);
      cap.position.y = 0.115;
      urn.add(cap);
      urn.position.set(0, 0.51, 0.215);
      king.add(urn);
    }

    king.position.set(w.x, plateauY, w.z);
    king.rotation.y = w.rotY;
    king.scale.setScalar(2.35);
    root.add(king);
  }

  // 3 Unta kafilah berdiri rapi di atas plateau belakang bukit menghadap ke arah Goa Natal (+Z)
  const camelSpecs = [
    {
      x: -1.75,
      y: plateauY - 0.01,
      z: -1.35,
      rotY: 0.12,
      scale: 1.64,
      coatColor: 0xd8ad72,
      blanketMat: kingEmeraldMat,
      accentMat: kingGoldMat,
      headTurn: 0.14,
      headNod: -0.04,
    },
    {
      x: 0.05,
      y: plateauY - 0.01,
      z: -1.85,
      rotY: 0.0,
      scale: 1.6,
      coatColor: 0xc28a52,
      blanketMat: kingRedMat,
      accentMat: kingGoldMat,
      headTurn: -0.06,
      headNod: -0.02,
    },
    {
      x: 1.82,
      y: plateauY - 0.01,
      z: -1.42,
      rotY: -0.15,
      scale: 1.64,
      coatColor: 0xe0be8c,
      blanketMat: kingCreamMat,
      accentMat: kingGoldMat,
      headTurn: -0.16,
      headNod: 0.03,
    },
  ];
  for (const cs of camelSpecs) {
    const camel = createCamel(mats, cs.scale, {
      coatColor: cs.coatColor,
      blanketMat: cs.blanketMat,
      accentMat: cs.accentMat,
      headTurn: cs.headTurn,
      headNod: cs.headNod,
    });
    camel.position.set(cs.x, cs.y, cs.z);
    camel.rotation.y = cs.rotY;
    root.add(camel);
  }

  // 2 Obor kuningan tinggi berkobar hangat mengapit Tiga Raja di puncak bukit
  for (const [tx, tz, phase] of [
    [-1.12, 1.38, 2.1],
    [1.15, 1.32, 0.8],
  ]) {
    const torchStand = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 1.85, 8), kingGoldMat);
    pole.position.y = 0.925;
    pole.castShadow = true;
    torchStand.add(pole);

    const lanternCandle = createCandleAssembly(mats, flames, {
      height: 0.42,
      radius: 0.088,
      holderHeight: 0.14,
      phase,
    });
    lanternCandle.position.y = 1.82;
    torchStand.add(lanternCandle);
    torchStand.position.set(tx, plateauY - 0.02, tz);
    root.add(torchStand);
  }

  // 1 PointLight emas hangat kuat menerangi 3 Raja & puncak bukit dari balik kabut malam
  const moundLight = new THREE.PointLight(0xffcb78, 52, 32, 1.25);
  moundLight.position.set(0, plateauY + 2.1, 1.4);
  root.add(moundLight);

  root.position.set(WISE_MEN_MOUND_SPEC.x, moundY, WISE_MEN_MOUND_SPEC.z);
  root.rotation.y = moundRotY;

  return { root, moundLight };
}


const WISE_MEN_TRAIL_WAYPOINTS = [
  new THREE.Vector3(16.7, 0, 20.2),
  new THREE.Vector3(16.2, 0, 16.0),
  new THREE.Vector3(16.0, 0, 11.4),
  new THREE.Vector3(18.0, 0, 6.6),
  new THREE.Vector3(18.8, 0, 2.4),
  new THREE.Vector3(15.4, 0, -0.8),
  new THREE.Vector3(13.65, 0, -3.75),
  new THREE.Vector3(14.05, 0, -4.72),
  new THREE.Vector3(15.05, 0, -5.42),
];

const WISE_MEN_TRAIL_CURVE = new THREE.CatmullRomCurve3(WISE_MEN_TRAIL_WAYPOINTS);
const WISE_MEN_TRAIL_SAMPLES = WISE_MEN_TRAIL_CURVE.getPoints(48);

function isNearWiseMenTrail(x, z, clearance) {
  const cSq = clearance * clearance;
  for (let i = 0; i < WISE_MEN_TRAIL_SAMPLES.length; i++) {
    const p = WISE_MEN_TRAIL_SAMPLES[i];
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz < cSq) return true;
  }
  return false;
}

function buildWiseMenTrail(mats, flames, getSurfaceHeightAt) {
  const root = new THREE.Group();
  root.name = 'wise-men-caravan-trail';

  // 1. Pita bekas jalan setapak terinjak salju dengan tanggul salju di kiri-kanan
  const segCount = 120;
  const crossU = [-1.0, -0.72, -0.46, 0.0, 0.46, 0.72, 1.0];
  const crossY = [-0.08, 0.085, 0.055, 0.062, 0.055, 0.085, -0.08];
  const cols = crossU.length;

  const snowGround = new THREE.Color(0xdbe8f5);
  const snowRim = new THREE.Color(0xe8f1fa);
  const frostEdge = new THREE.Color(0xb4bcc8);
  const earthCore = new THREE.Color(0x8d8276);
  const earthAlt = new THREE.Color(0x7c7268);
  const tmpColor = new THREE.Color();

  const positions = [];
  const colors = [];
  const uvs = [];
  const uv2s = [];
  const indices = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  for (let i = 0; i <= segCount; i++) {
    const t = i / segCount;
    WISE_MEN_TRAIL_CURVE.getPointAt(t, pt);
    WISE_MEN_TRAIL_CURVE.getTangentAt(t, tan);

    const tLen = Math.hypot(tan.x, tan.z) || 1;
    const tx = tan.x / tLen;
    const tz = tan.z / tLen;
    const px = -tz;
    const pz = tx;

    const startFlare = t < 0.08 ? (1 - t / 0.08) * 0.16 : 0;
    const endFlare = t > 0.84 ? ((t - 0.84) / 0.16) * 0.42 : 0;
    const halfWidth = 0.92 + Math.sin(t * Math.PI * 5.0) * 0.08 + startFlare + endFlare;
    const startFade = Math.min(1, t / 0.05);
    const endFade = t > 0.96 ? Math.max(0.35, (1 - t) / 0.04) : 1;
    const endMask = Math.min(startFade, endFade);

    for (let k = 0; k < cols; k++) {
      const u = crossU[k];
      const wx = pt.x + px * u * halfWidth;
      const wz = pt.z + pz * u * halfWidth;
      const wy = getSurfaceHeightAt(wx, wz) + crossY[k];
      positions.push(wx, wy, wz);

      if (Math.abs(u) >= 0.99) {
        tmpColor.copy(snowGround);
      } else if (Math.abs(u) >= 0.7) {
        tmpColor.copy(snowRim);
      } else if (Math.abs(u) >= 0.44) {
        tmpColor.copy(frostEdge);
      } else {
        const mottle = 0.5 + 0.5 * Math.sin(i * 1.13 + k * 2.1);
        tmpColor.copy(earthCore).lerp(earthAlt, mottle * 0.45);
      }
      if (Math.abs(u) < 0.99) {
        tmpColor.lerp(snowGround, 1 - endMask);
      }
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let i = 0; i < segCount; i++) {
    const row0 = i * cols;
    const row1 = (i + 1) * cols;
    for (let k = 0; k < cols - 1; k++) {
      const a = row0 + k;
      const b = row0 + k + 1;
      const c = row1 + k;
      const d = row1 + k + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  ribbonGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ribbonGeo.setIndex(indices);
  ribbonGeo.computeVertexNormals();

  const ribbonMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: false,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.receiveShadow = true;
  root.add(ribbonMesh);

  // 2. 34 batu pijakan usang mengikuti kemiringan lereng bukit sepanjang jalur (lebih rapat di dekat tangga)
  const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
  const stoneMats = [
    new THREE.MeshStandardMaterial({ color: 0x626973, roughness: 0.94, metalness: 0.02, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x736b62, roughness: 0.94, metalness: 0.02, flatShading: true }),
  ];
  const upVec = new THREE.Vector3(0, 1, 0);
  const slopeNormal = new THREE.Vector3();
  const slopeQuat = new THREE.Quaternion();
  const yawQuat = new THREE.Quaternion();
  const eps = 0.25;
  const stoneCount = 34;

  const placeTrailStone = (sx, sz, tx, tz, srx, srz, sry, yawOffset, matIdx) => {
    const sy = getSurfaceHeightAt(sx, sz) + 0.048;
    const hX1 = getSurfaceHeightAt(sx + eps, sz);
    const hX0 = getSurfaceHeightAt(sx - eps, sz);
    const hZ1 = getSurfaceHeightAt(sx, sz + eps);
    const hZ0 = getSurfaceHeightAt(sx, sz - eps);
    slopeNormal.set(-(hX1 - hX0) / (2 * eps), 1, -(hZ1 - hZ0) / (2 * eps)).normalize();

    const stone = new THREE.Mesh(stoneGeo, stoneMats[matIdx % stoneMats.length]);
    stone.scale.set(srx, sry, srz);
    stone.position.set(sx, sy, sz);
    slopeQuat.setFromUnitVectors(upVec, slopeNormal);
    yawQuat.setFromAxisAngle(upVec, Math.atan2(tx, tz) + yawOffset);
    stone.quaternion.copy(slopeQuat).multiply(yawQuat);
    stone.receiveShadow = true;
    root.add(stone);
  };

  for (let i = 0; i < stoneCount; i++) {
    const t = 0.05 + (i / (stoneCount - 1)) * 0.91;
    WISE_MEN_TRAIL_CURVE.getPointAt(t, pt);
    WISE_MEN_TRAIL_CURVE.getTangentAt(t, tan);

    const tLen = Math.hypot(tan.x, tan.z) || 1;
    const tx = tan.x / tLen;
    const tz = tan.z / tLen;
    const px = -tz;
    const pz = tx;

    const srx = 0.28 + ((i * 37) % 15) * 0.01;
    const srz = 0.2 + ((i * 53) % 11) * 0.01;
    if (t > 0.86) {
      // Berpasangan lebih rapat agar menyambung mulus dengan flagstone apron di depan tangga
      for (const side of [-1, 1]) {
        const pairOff = side * (0.28 + (i % 2) * 0.14);
        placeTrailStone(
          pt.x + px * pairOff,
          pt.z + pz * pairOff,
          tx,
          tz,
          srx * 1.05,
          srz * 1.05,
          0.068,
          Math.sin(i * 2.1 + side) * 0.22,
          i + (side > 0 ? 1 : 0)
        );
      }
    } else {
      const sideOff = (i % 2 === 0 ? 1 : -1) * (0.12 + 0.14 * Math.abs(Math.sin(i * 1.9)));
      placeTrailStone(
        pt.x + px * sideOff,
        pt.z + pz * sideOff,
        tx,
        tz,
        srx,
        srz,
        0.065,
        Math.sin(i * 2.7) * 0.25,
        i
      );
    }
  }

  // Kerikil tepi kecil tersebar alami di pinggir kiri-kanan jalur (terutama tikungan menuju kandang)
  const pebbleCount = 18;
  for (let i = 0; i < pebbleCount; i++) {
    const t = i < 12 ? 0.65 + (i / 11) * 0.3 : 0.2 + ((i - 12) / 5) * 0.42;
    WISE_MEN_TRAIL_CURVE.getPointAt(t, pt);
    WISE_MEN_TRAIL_CURVE.getTangentAt(t, tan);

    const tLen = Math.hypot(tan.x, tan.z) || 1;
    const tx = tan.x / tLen;
    const tz = tan.z / tLen;
    const px = -tz;
    const pz = tx;

    const endFlare = t > 0.84 ? ((t - 0.84) / 0.16) * 0.42 : 0;
    const halfWidth = 0.92 + Math.sin(t * Math.PI * 5.0) * 0.08 + endFlare;
    const side = i % 2 === 0 ? -1 : 1;
    const radialFactor = 0.72 + ((i * 29) % 24) * 0.01;
    const offset = side * halfWidth * radialFactor;
    placeTrailStone(
      pt.x + px * offset,
      pt.z + pz * offset,
      tx,
      tz,
      0.11 + (i % 3) * 0.03,
      0.09 + ((i + 1) % 3) * 0.025,
      0.055,
      i * 0.7,
      i + 1
    );
  }

  // 3. 3 tiang lentera kayu kokoh tinggi (sebanding dengan 3 Raja & unta, tertanam dalam di lereng)
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x383c44,
    roughness: 0.65,
    metalness: 0.55,
  });
  const lanternPosts = [
    { t: 0.24, side: -1, phase: 0.7 },
    { t: 0.54, side: 1, phase: 1.9 },
    { t: 0.84, side: -1, phase: 3.1 },
  ];
  for (const lp of lanternPosts) {
    WISE_MEN_TRAIL_CURVE.getPointAt(lp.t, pt);
    WISE_MEN_TRAIL_CURVE.getTangentAt(lp.t, tan);

    const tLen = Math.hypot(tan.x, tan.z) || 1;
    const tx = tan.x / tLen;
    const tz = tan.z / tLen;
    const px = -tz;
    const pz = tx;

    const lx = pt.x + px * lp.side * 1.38;
    const lz = pt.z + pz * lp.side * 1.38;
    const ly = getSurfaceHeightAt(lx, lz);

    const postGroup = new THREE.Group();

    // Pondasi batu rustic tertanam dalam ke lereng supaya tiang tidak pernah melayang
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8), stoneMats[0]);
    plinth.position.y = -0.05;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    postGroup.add(plinth);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 2.95, 9), mats.woodDark);
    post.position.y = 1.25;
    post.castShadow = true;
    postGroup.add(post);

    const finialCap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mats.woodWarm);
    finialCap.scale.set(1.0, 0.65, 1.0);
    finialCap.position.y = 2.76;
    postGroup.add(finialCap);

    const armDir = -lp.side;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.105, 0.105), mats.woodWarm);
    arm.position.set(armDir * 0.34, 2.56, 0);
    arm.castShadow = true;
    postGroup.add(arm);

    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.075), mats.woodDark);
    brace.position.set(armDir * 0.2, 2.36, 0);
    brace.rotation.z = armDir * 0.78;
    brace.castShadow = true;
    postGroup.add(brace);

    const lanternX = armDir * 0.64;
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 6), ironMat);
    hook.position.set(lanternX, 2.42, 0);
    postGroup.add(hook);

    const roofRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), mats.gold);
    roofRing.position.set(lanternX, 2.38, 0);
    postGroup.add(roofRing);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), ironMat);
    cap.position.set(lanternX, 2.28, 0);
    cap.castShadow = true;
    postGroup.add(cap);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffc864,
      emissiveIntensity: 1.65,
      roughness: 0.22,
    });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.34, 6), glassMat);
    glass.position.set(lanternX, 2.04, 0);
    postGroup.add(glass);

    // 4 rangka besi vertikal membingkai kaca lentera
    const strutGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.36, 5);
    for (let si = 0; si < 4; si++) {
      const a = (si / 4) * Math.PI * 2 + Math.PI / 4;
      const strut = new THREE.Mesh(strutGeo, ironMat);
      strut.position.set(lanternX + Math.cos(a) * 0.145, 2.04, Math.sin(a) * 0.145);
      postGroup.add(strut);
    }

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.185, 0.075, 6), ironMat);
    base.position.set(lanternX, 1.85, 0);
    postGroup.add(base);

    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffb84d,
      emissiveIntensity: 2.35,
      roughness: 0.2,
    });
    const flameMesh = new THREE.Mesh(new THREE.SphereGeometry(0.064, 7, 7), flameMat);
    flameMesh.scale.set(0.78, 1.45, 0.78);
    flameMesh.position.set(lanternX, 2.05, 0);
    postGroup.add(flameMesh);
    flames.push({ mesh: flameMesh, mat: flameMat, baseIntensity: 2.35, phase: lp.phase });

    postGroup.position.set(lx, ly, lz);
    // Menghadapkan lengan lentera ke arah tengah jalur (+X lokal searah perp)
    postGroup.rotation.y = Math.atan2(-pz, px);
    root.add(postGroup);
  }

  // 4. Klaster properti tepi jalan (wayside props) di tikungan menuju kandang Natal (world scale = 1.0)
  const placeAlongTrail = (t, sideOffset, obj, rotY = 0) => {
    WISE_MEN_TRAIL_CURVE.getPointAt(t, pt);
    WISE_MEN_TRAIL_CURVE.getTangentAt(t, tan);
    const tLen = Math.hypot(tan.x, tan.z) || 1;
    const px = -tan.z / tLen;
    const pz = tan.x / tLen;
    const wx = pt.x + px * sideOffset;
    const wz = pt.z + pz * sideOffset;
    obj.position.set(wx, getSurfaceHeightAt(wx, wz), wz);
    obj.rotation.y = rotY;
    root.add(obj);
  };

  placeAlongTrail(0.79, 1.95, createHayStack(mats, 1.55), 0.3);
  placeAlongTrail(0.76, 1.68, createHayBale(mats, 1.65), 0.65);
  placeAlongTrail(0.81, 1.65, createHayBale(mats, 1.55), -0.4);
  placeAlongTrail(0.79, 1.62, createLooseStrawPatch(mats, 31.2, 0.75), 0);

  placeAlongTrail(0.82, -1.9, createWoodenBarrel(mats, 1.45), 0.2);
  placeAlongTrail(0.84, -1.98, createWoodenCrate(mats, 1.4), -0.35);

  placeAlongTrail(0.75, -1.85, createSnowShrub(mats, 1.65), 0.8);
  placeAlongTrail(0.83, 2.15, createSnowShrub(mats, 1.45), 2.1);
  placeAlongTrail(0.86, -2.05, createSnowShrub(mats, 1.75), 1.4);

  return root;
}

function alpineHash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function alpineValueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = alpineHash2D(ix, iz);
  const b = alpineHash2D(ix + 1, iz);
  const c = alpineHash2D(ix, iz + 1);
  const d = alpineHash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function alpineRidgedFbm2D(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = alpineValueNoise2D(x * freq, z * freq);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += ridge * ridge * amp;
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

function alpineSmoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

function alpineAngleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

const ALPINE_RING_MIN_R = 17.5;
const ALPINE_RING_MAX_R = 46.5;

function distanceToWiseMenTrail(wx, wz) {
  let minSq = Infinity;
  for (let i = 0; i < WISE_MEN_TRAIL_SAMPLES.length; i++) {
    const p = WISE_MEN_TRAIL_SAMPLES[i];
    const dx = wx - p.x;
    const dz = wz - p.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

function evaluateAlpineRingHeight(wx, wz) {
  const r = Math.hypot(wx, wz);
  if (r < ALPINE_RING_MIN_R || r > ALPINE_RING_MAX_R) {
    return -Infinity;
  }
  const t = (r - ALPINE_RING_MIN_R) / (ALPINE_RING_MAX_R - ALPINE_RING_MIN_R);
  // Profil radial lebih landai & ditanam sedikit di kaki dalam (t=0) agar menyatu tanpa garis potong
  const innerBlend = alpineSmoothstep(0.0, 0.34, t);
  const outerBlend = 1 - alpineSmoothstep(0.72, 1.0, t);
  const radialEnvelope = innerBlend * outerBlend;

  // Domain warping agar siluet puncak berlekuk organik, tidak pernah berbentuk piramida segitiga
  const warpX = (alpineValueNoise2D(wx * 0.042 + 1.9, wz * 0.042 - 3.4) - 0.5) * 9.5;
  const warpZ = (alpineValueNoise2D(wx * 0.042 - 5.1, wz * 0.042 + 2.7) - 0.5) * 9.5;
  const qx = wx + warpX;
  const qz = wz + warpZ;

  const ridged = alpineRidgedFbm2D(qx * 0.052 + 3.1, qz * 0.052 - 2.4, 5);
  const spurs = alpineRidgedFbm2D(qx * 0.115 - 7.3, qz * 0.115 + 5.2, 3);
  const gullies = alpineValueNoise2D(qx * 0.18 + 9.2, qz * 0.18 - 4.8);
  const foothillNoise = alpineValueNoise2D(wx * 0.07 - 2.1, wz * 0.07 + 6.3);
  const macroPasses = 0.5 + 0.5 * Math.sin(Math.atan2(wz, wx) * 4.0 + 1.1);

  let peakHeight =
    2.6 +
    (ridged * 8.4 + spurs * 2.9) * (0.58 + 0.42 * macroPasses) -
    (1 - gullies) * 0.9 * alpineSmoothstep(0.18, 0.65, t) +
    foothillNoise * 1.15 * (1 - t);

  // Satu celah lembah alpin lebar & lembut di utara (antara Bulan & "Merry Christmas")
  // agar tidak muncul tonjolan segitiga tunggal di antara dua redaman sempit
  const angle = Math.atan2(wz, wx);
  const northValley = 1 - alpineSmoothstep(0.25, 0.95, alpineAngleDiff(angle, -1.85));
  peakHeight *= 1 - northValley * 0.42;

  // Buka celah lembah alami di sekitar Kandang Natal, Bukit 3 Raja, dan jalan setapak Tiga Raja
  const natDist = Math.hypot(wx - NATIVITY_SCENE_SPEC.x, wz - NATIVITY_SCENE_SPEC.z);
  const moundDist = Math.hypot(wx - WISE_MEN_MOUND_SPEC.x, wz - WISE_MEN_MOUND_SPEC.z);
  const trailDist = distanceToWiseMenTrail(wx, wz);
  const natMask = alpineSmoothstep(9.0, 16.0, natDist);
  const moundMask = alpineSmoothstep(10.5, 18.5, moundDist);
  const trailMask = alpineSmoothstep(3.6, 9.5, trailDist);
  peakHeight *= Math.min(natMask, moundMask, trailMask);

  // Di t=0 tertanam sedikit di bawah getGroundHeight(wx, wz) agar menyatu mulus tanpa seam
  const baseY = getGroundHeight(wx, wz) - 0.28 * (1 - innerBlend);
  return baseY + Math.max(0, peakHeight) * radialEnvelope;
}

function createAlpineRangeRingGeo({ angularSegs = 220, radialSegs = 22 } = {}) {
  const positions = [];
  const uvs = [];
  const uv2s = [];
  const indices = [];

  const invUvTile = 1 / 6.0;
  const invDiam = 1 / (ALPINE_RING_MAX_R * 2);

  for (let ai = 0; ai < angularSegs; ai++) {
    const angle = (ai / angularSegs) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    for (let ri = 0; ri <= radialSegs; ri++) {
      const t = ri / radialSegs;
      const r = ALPINE_RING_MIN_R + t * (ALPINE_RING_MAX_R - ALPINE_RING_MIN_R);
      const wx = cosA * r;
      const wz = sinA * r;
      const wy = evaluateAlpineRingHeight(wx, wz);
      positions.push(wx, Number.isFinite(wy) ? wy : getGroundHeight(wx, wz), wz);
      uvs.push(wx * invUvTile, wz * invUvTile);
      uv2s.push((wx + ALPINE_RING_MAX_R) * invDiam, (wz + ALPINE_RING_MAX_R) * invDiam);
    }
  }

  const rowLen = radialSegs + 1;
  for (let ai = 0; ai < angularSegs; ai++) {
    const nextAi = (ai + 1) % angularSegs;
    for (let ri = 0; ri < radialSegs; ri++) {
      const a = ai * rowLen + ri;
      const b = nextAi * rowLen + ri;
      const c = ai * rowLen + (ri + 1);
      const d = nextAi * rowLen + (ri + 1);
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uv2s, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Pewarnaan fisik 3-lapis: kaki salju terrain -> tebing granit/slate berstrata -> alur & punggungan salju
  const normAttr = geo.attributes.normal;
  const posAttr = geo.attributes.position;
  const colors = [];
  const terrainSnow = new THREE.Color(0xe4edf7);
  const snowMid = new THREE.Color(0xe2eef9);
  const snowPeak = new THREE.Color(0xf2f8ff);
  const rockDark = new THREE.Color(0x2f3c50);
  const rockMid = new THREE.Color(0x485870);
  const rockLight = new THREE.Color(0x607188);
  const tmpColor = new THREE.Color();
  const rockCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const ny = Math.max(0, normAttr.getY(i));
    const r = Math.hypot(vx, vz);
    const t = Math.max(0, Math.min(1, (r - ALPINE_RING_MIN_R) / (ALPINE_RING_MAX_R - ALPINE_RING_MIN_R)));

    // Kaki gunung menyatu 100% dengan warna salju terrain tanpa garis sambungan
    const footBlend = alpineSmoothstep(0.0, 0.22, t);
    const rockNoise = alpineValueNoise2D(vx * 0.14 + 4.7, vz * 0.14 - 3.1);
    const strataWave = 0.5 + 0.5 * Math.sin(vy * 0.9 + rockNoise * 3.8);
    const gullySnow = alpineSmoothstep(0.46, 0.72, alpineValueNoise2D(vx * 0.19 - 2.3, vz * 0.19 + 7.1));

    const snowHeightMix = alpineSmoothstep(1.5, 9.0, vy);
    tmpColor.copy(snowMid).lerp(snowPeak, snowHeightMix * 0.75);

    const cliffMask =
      (1 - alpineSmoothstep(0.54, 0.78, ny)) *
      alpineSmoothstep(0.18, 0.36, t) *
      (1 - gullySnow * 0.55);

    if (cliffMask > 0.01) {
      rockCol.copy(rockDark).lerp(rockMid, strataWave).lerp(rockLight, rockNoise * 0.38);
      tmpColor.lerp(rockCol, cliffMask * 0.88);
    }

    // Blend akhir ke salju terrain di kaki gunung
    tmpColor.lerp(terrainSnow, 1 - footBlend);
    colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

function buildSurroundingLandscape(mats, mountainMat, registerHill, getSurfaceHeightAt, textures = null) {
  const root = new THREE.Group();
  root.name = 'surrounding-alpine-landscape';

  const natAngle = Math.atan2(NATIVITY_SCENE_SPEC.z, NATIVITY_SCENE_SPEC.x); // ~ -0.40
  const moundAngle = Math.atan2(WISE_MEN_MOUND_SPEC.z, WISE_MEN_MOUND_SPEC.x); // ~ 0.94

  function angleGap(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  function isInSkyTextCorridor(angle) {
    // Teks "Merry Christmas" (~ -1.57) dan Bulan (~ -2.20)
    return angleGap(angle, -1.57) < 0.42 || angleGap(angle, -2.2) < 0.24;
  }

  function seededRand(i, salt = 0) {
    const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
    return s - Math.floor(s);
  }

  // 1. Perbukitan kaki sangat lembut sebagai transisi akrab menuju pegunungan alpin
  const hillCount = 6;
  for (let i = 0; i < hillCount; i++) {
    const angle = -Math.PI + (i / hillCount) * Math.PI * 2 + (seededRand(i, 1) - 0.5) * 0.2;
    if (angleGap(angle, natAngle) < 0.34 || angleGap(angle, moundAngle) < 0.36) continue;

    const r = 16.5 + seededRand(i, 2) * 4.0;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const baseRadius = 9.0 + seededRand(i, 4) * 3.5;
    if (
      Math.hypot(x - NATIVITY_SCENE_SPEC.x, z - NATIVITY_SCENE_SPEC.z) < baseRadius + 9.0 ||
      Math.hypot(x - WISE_MEN_MOUND_SPEC.x, z - WISE_MEN_MOUND_SPEC.z) < baseRadius + 12.5 ||
      isNearWiseMenTrail(x, z, baseRadius + 1.5)
    ) {
      continue;
    }

    const y = getGroundHeight(x, z);
    const inCorridor = isInSkyTextCorridor(angle);
    const height = inCorridor ? 0.45 + seededRand(i, 3) * 0.25 : 0.55 + seededRand(i, 3) * 0.4;
    const seed = 10 + i * 1.7;

    const hillSpec = {
      wx: x,
      wy: y,
      wz: z,
      rotY: 0,
      scale: 1,
      baseRadius,
      topRadius: 0,
      height,
      seed,
      ridgeAmp: 0.08,
      slopePower: 1.85,
      edgeSink: 0.05,
    };
    const hillGeo = createSculptedMountainGeo({
      baseRadius: hillSpec.baseRadius,
      topRadius: 0,
      height: hillSpec.height,
      radialSegs: 28,
      heightSegs: 10,
      seed: hillSpec.seed,
      snowLine: 0.02,
      ridgeAmp: hillSpec.ridgeAmp,
      slopePower: hillSpec.slopePower,
      edgeSink: hillSpec.edgeSink,
      worldTransform: hillSpec,
    });
    const hill = new THREE.Mesh(hillGeo, mountainMat);
    hill.position.set(x, y, z);
    hill.receiveShadow = true;
    root.add(hill);

    registerHill(hillSpec);
  }

  // 2. Rangkaian pegunungan alpin 360° kontinu dengan triplanar snow-grain agar lereng curam tidak stretch
  const alpineRangeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    flatShading: false,
    map: textures?.snowAlbedo || null,
    normalMap: textures?.snowNormal || null,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures?.snowRoughness || null,
  });
  if (textures?.snowAlbedo) {
    alpineRangeMat.customProgramCacheKey = () => 'alpine-triplanar-v1';
    alpineRangeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uAlpineSnowTex = { value: textures.snowAlbedo };
      shader.uniforms.uAlpineTurbTex = { value: textures.turbulence || textures.snowAlbedo };
      shader.uniforms.uAlpineScale = { value: 1 / 6.0 };

      if (
        shader.vertexShader.includes('#include <common>') &&
        shader.vertexShader.includes('#include <worldpos_vertex>') &&
        !shader.vertexShader.includes('vAlpineWorldPos')
      ) {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',
          `#include <common>
varying vec3 vAlpineWorldPos;
varying vec3 vAlpineWorldNormal;`
        );
        shader.vertexShader = shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
vAlpineWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vAlpineWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      }

      if (
        shader.fragmentShader.includes('#include <common>') &&
        shader.fragmentShader.includes('#include <color_fragment>') &&
        !shader.fragmentShader.includes('alpineTriplanarBlock')
      ) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          `#include <common>
uniform sampler2D uAlpineSnowTex;
uniform sampler2D uAlpineTurbTex;
uniform float uAlpineScale;
varying vec3 vAlpineWorldPos;
varying vec3 vAlpineWorldNormal;`
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
// alpineTriplanarBlock
{
  vec3 apW = pow(abs(normalize(vAlpineWorldNormal)), vec3(4.0));
  apW /= max(apW.x + apW.y + apW.z, 0.0001);
  vec2 apUvX = vAlpineWorldPos.zy * uAlpineScale;
  vec2 apUvY = vAlpineWorldPos.xz * uAlpineScale;
  vec2 apUvZ = vAlpineWorldPos.xy * uAlpineScale;
  vec3 apCol = texture2D(uAlpineSnowTex, apUvX).rgb * apW.x
             + texture2D(uAlpineSnowTex, apUvY).rgb * apW.y
             + texture2D(uAlpineSnowTex, apUvZ).rgb * apW.z;
  float apTurb = texture2D(uAlpineTurbTex, apUvY * 0.55).r * apW.y
               + texture2D(uAlpineTurbTex, apUvX * 0.55).r * apW.x
               + texture2D(uAlpineTurbTex, apUvZ * 0.55).r * apW.z;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.86 + 0.24 * apCol) * (0.92 + 0.14 * apTurb), 0.72);
}`
        );
      }
    };
  }
  applySubsurfaceScattering(alpineRangeMat, {
    sssColor: 0xbfdcf7,
    distortion: 0.2,
    power: 2.8,
    scale: 0.22,
  });

  const alpineRingGeo = createAlpineRangeRingGeo({ angularSegs: 144, radialSegs: 16 });
  const alpineRingMesh = new THREE.Mesh(alpineRingGeo, alpineRangeMat);
  alpineRingMesh.name = 'alpine-mountain-ring';
  alpineRingMesh.receiveShadow = true;
  root.add(alpineRingMesh);

  // 3. Pohon pinus kaki bukit (r = 20.5..28.5, duduk di permukaan bukit/kaki pegunungan)
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.1, 6);
  const tier1Geo = new THREE.ConeGeometry(1.05, 1.65, 7);
  const tier2Geo = new THREE.ConeGeometry(0.8, 1.35, 7);
  const tier3Geo = new THREE.ConeGeometry(0.54, 1.05, 7);
  const snowTipGeo = new THREE.ConeGeometry(0.32, 0.55, 7);
  const pineTrunkMat = mats.woodDark;
  const pineLeafMat = new THREE.MeshStandardMaterial({
    color: 0x163928,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true,
  });

  const pineCount = 26;
  let spawned = 0;
  for (let i = 0; i < pineCount * 2 && spawned < pineCount; i++) {
    const angle = -Math.PI + (i / (pineCount * 2)) * Math.PI * 2 + (seededRand(i, 9) - 0.5) * 0.14;
    if (
      angleGap(angle, natAngle) < 0.3 ||
      angleGap(angle, moundAngle) < 0.34 ||
      isInSkyTextCorridor(angle)
    ) {
      continue;
    }

    const r = 17.0 + seededRand(i, 10) * 7.5;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    if (
      Math.hypot(x - WISE_MEN_MOUND_SPEC.x, z - WISE_MEN_MOUND_SPEC.z) < 14.5 ||
      Math.hypot(x - NATIVITY_SCENE_SPEC.x, z - NATIVITY_SCENE_SPEC.z) < 12.0 ||
      isNearWiseMenTrail(x, z, 2.8)
    ) {
      continue;
    }
    const ringH = evaluateAlpineRingHeight(x, z);
    if (Number.isFinite(ringH) && ringH > getGroundHeight(x, z) + 0.4) {
      continue;
    }
    const groundY = getSurfaceHeightAt(x, z);

    const scale = 0.85 + seededRand(i, 11) * 0.65;
    const pine = new THREE.Group();

    const trunk = new THREE.Mesh(trunkGeo, pineTrunkMat);
    trunk.position.y = 0.45;
    pine.add(trunk);

    const t1 = new THREE.Mesh(tier1Geo, pineLeafMat);
    t1.position.y = 1.4;
    pine.add(t1);

    const t2 = new THREE.Mesh(tier2Geo, pineLeafMat);
    t2.position.y = 2.25;
    pine.add(t2);

    const t3 = new THREE.Mesh(tier3Geo, pineLeafMat);
    t3.position.y = 3.0;
    pine.add(t3);

    const cap = new THREE.Mesh(snowTipGeo, mats.snow);
    cap.position.y = 3.28;
    pine.add(cap);

    pine.position.set(x, groundY - 0.45, z);
    pine.rotation.y = seededRand(i, 12) * Math.PI * 2;
    pine.scale.setScalar(scale);
    root.add(pine);
    spawned++;
  }

  return root;
}

export function createChurchDecor(scene, textures = null) {
  const group = new THREE.Group();
  group.name = 'church-christmas-decor';

  const hillDescriptors = [];
  const registerHill = (descriptor) => {
    hillDescriptors.push(descriptor);
  };
  const getSurfaceHeightAt = (wx, wz) => {
    let y = getGroundHeight(wx, wz);
    for (let i = 0; i < hillDescriptors.length; i++) {
      const hy = evaluateSculptedHillHeight(wx, wz, hillDescriptors[i]);
      if (hy > y) y = hy;
    }
    const ringY = evaluateAlpineRingHeight(wx, wz);
    if (Number.isFinite(ringY) && ringY > y) y = ringY;
    return y;
  };

  const mats = createSharedMats(textures);
  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    flatShading: false,
    map: textures?.snowAlbedo || null,
    normalMap: textures?.snowNormal || null,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures?.snowRoughness || null,
    aoMap: textures?.aoNoise || null,
    aoMapIntensity: textures?.aoNoise ? 0.32 : 0,
    displacementMap: textures?.snowDisplacement || null,
    displacementScale: textures?.snowDisplacement ? 0.06 : 0,
    displacementBias: textures?.snowDisplacement ? -0.02 : 0,
  });
  applySubsurfaceScattering(mountainMat, {
    sssColor: 0xbfdcf7,
    distortion: 0.22,
    power: 2.6,
    scale: 0.28,
  });
  const flames = [];
  const stars = [];

  const creche = buildNativityCreche(mats, mountainMat, flames, stars, registerHill, textures);
  group.add(creche.root);

  const wiseMenMound = buildWiseMenMound(mats, mountainMat, flames, registerHill);
  group.add(wiseMenMound.root);

  const landscape = buildSurroundingLandscape(mats, mountainMat, registerHill, getSurfaceHeightAt, textures);
  group.add(landscape);

  const wiseMenTrail = buildWiseMenTrail(mats, flames, getSurfaceHeightAt);
  group.add(wiseMenTrail);

  scene.add(group);

  function update(_dt, elapsedTime) {
    // Kedip lembut api lilin Goa Natal & lentera Tiga Raja
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      const wave = Math.sin(elapsedTime * 6.5 + f.phase) * 0.14 + Math.cos(elapsedTime * 11.2 + f.phase * 1.3) * 0.06;
      f.mesh.scale.set(1 + wave * 0.45, 1 + wave * 1.1, 1 + wave * 0.45);
      f.mat.emissiveIntensity = f.baseIntensity + wave * 1.4;
    }

    // Denyut cahaya lembut Bintang Betlehem
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.material.emissiveIntensity = s.baseIntensity + Math.sin(elapsedTime * 1.8 + s.phase) * 0.25;
    }

    // Malaikat melayang lembut di bawah balok lengkung kandang Natal
    creche.angel.position.y = 1.66 + Math.sin(elapsedTime * 1.55) * 0.06;
    creche.crecheLight.intensity = 15.5 + Math.sin(elapsedTime * 4.2) * 1.2;
    wiseMenMound.moundLight.intensity = 50.0 + Math.sin(elapsedTime * 3.6 + 1.1) * 2.8;
  }

  return { group, getSurfaceHeightAt, isNearWiseMenTrail, update };
}
