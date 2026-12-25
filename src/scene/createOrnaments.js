import * as THREE from 'three';
import { BULLETIN_BOARD_SPEC, SNOWMAN_NOSE_LOCAL_OFFSET } from './placementLayout.js';

const geometryCache = new Map();
const materialCache = new Map();

function getGoldMaterial() {
  const key = '__gold__';
  if (!materialCache.has(key)) {
    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color: 0xe6be5c,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
  }
  return materialCache.get(key);
}

function getWhiteMaterial() {
  const key = '__white__';
  if (!materialCache.has(key)) {
    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color: 0xf8f9fa,
        roughness: 0.35,
        metalness: 0.1,
      })
    );
  }
  return materialCache.get(key);
}

function getColorMaterial(colorHex, options = {}) {
  const key = `${colorHex}|${options.metalness ?? 0.35}|${options.roughness ?? 0.28}|${options.emissive ?? 0}`;
  if (!materialCache.has(key)) {
    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: options.roughness ?? 0.28,
        metalness: options.metalness ?? 0.35,
        emissive: options.emissive ? colorHex : 0x000000,
        emissiveIntensity: options.emissive ?? 0,
      })
    );
  }
  return materialCache.get(key);
}

function getCandyStripeMaterial(colorHex) {
  const key = `__candy_stripe__|${colorHex}`;
  if (!materialCache.has(key)) {
    if (typeof document === 'undefined') {
      materialCache.set(key, getColorMaterial(colorHex, { roughness: 0.16, metalness: 0.08 }));
      return materialCache.get(key);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext?.('2d');

    if (!ctx) {
      materialCache.set(key, getColorMaterial(colorHex, { roughness: 0.16, metalness: 0.08 }));
      return materialCache.get(key);
    }

    // Warm peppermint white base
    ctx.fillStyle = '#fafbfc';
    ctx.fillRect(0, 0, 128, 128);

    // Tileable diagonal peppermint stripes (slope 1, period 64 divides 128 cleanly)
    const drawBand = (offset, width, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + width, 0);
      ctx.lineTo(offset + width + 128, 128);
      ctx.lineTo(offset + 128, 128);
      ctx.closePath();
      ctx.fill();
    };

    for (let offset = -192; offset <= 192; offset += 64) {
      drawBand(offset, 26, colorHex);
      drawBand(offset + 38, 6, colorHex);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3.5, 1);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.16,
        metalness: 0.08,
      })
    );
  }
  return materialCache.get(key);
}

function createRibbonBow(material, scale = 1) {
  const bow = new THREE.Group();
  const loopGeo = getSharedGeometry('bow-loop', () => new THREE.TorusGeometry(0.038, 0.012, 8, 16));
  const knotGeo = getSharedGeometry('bow-knot', () => new THREE.SphereGeometry(0.02, 10, 8));
  const tailGeo = getSharedGeometry('bow-tail', () => new THREE.BoxGeometry(0.022, 0.068, 0.01));

  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, material);
    loop.scale.set(1.15, 0.72, 0.75);
    loop.position.set(side * 0.036, 0.014, 0);
    loop.rotation.z = side * -0.45;
    loop.rotation.y = side * 0.25;
    bow.add(loop);

    const tail = new THREE.Mesh(tailGeo, material);
    tail.position.set(side * 0.022, -0.034, 0.004);
    tail.rotation.z = side * 0.35;
    bow.add(tail);
  }

  const knot = new THREE.Mesh(knotGeo, material);
  bow.add(knot);

  bow.scale.setScalar(scale);
  return bow;
}

function addEyeShine(visual, x, y, z, radius = 0.0055) {
  const shineGeo = getSharedGeometry(`eye-shine-${radius}`, () => new THREE.SphereGeometry(radius, 6, 6));
  const shineMat = getColorMaterial('#ffffff', { roughness: 0.08, metalness: 0.0, emissive: 0.55 });
  const shine = new THREE.Mesh(shineGeo, shineMat);
  shine.position.set(x, y, z);
  visual.add(shine);
}

class SemicircleArc3D extends THREE.Curve {
  constructor(cx, cy, radius) {
    super();
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
  }

  getPoint(t, optionalTarget = new THREE.Vector3()) {
    const angle = t * Math.PI;
    return optionalTarget.set(
      this.cx + Math.cos(angle) * this.radius,
      this.cy + Math.sin(angle) * this.radius,
      0
    );
  }
}

function getSharedGeometry(key, factory) {
  if (!geometryCache.has(key)) {
    geometryCache.set(key, factory());
  }
  return geometryCache.get(key);
}

function enableShadows(object) {
  object.traverse((child) => {
    if (child.isMesh && child.material?.visible !== false) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createFacetedStarGeo() {
  const outerR = 0.2;
  const innerR = 0.088;
  const depth = 0.072;
  const spikes = 5;

  const perimeter = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = Math.PI / 2 + (i * Math.PI) / spikes;
    perimeter.push([Math.cos(angle) * r, Math.sin(angle) * r, 0]);
  }

  const positions = [];
  const frontApex = [0, 0, depth];
  const backApex = [0, 0, -depth];

  for (let i = 0; i < perimeter.length; i++) {
    const curr = perimeter[i];
    const next = perimeter[(i + 1) % perimeter.length];

    // Front face (CCW outward)
    positions.push(...frontApex, ...curr, ...next);
    // Back face (reversed winding for outward normals)
    positions.push(...backApex, ...next, ...curr);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createBellGeo() {
  const points = [
    new THREE.Vector2(0.004, 0.145),
    new THREE.Vector2(0.048, 0.135),
    new THREE.Vector2(0.072, 0.1),
    new THREE.Vector2(0.086, 0.055),
    new THREE.Vector2(0.098, -0.005),
    new THREE.Vector2(0.118, -0.06),
    new THREE.Vector2(0.156, -0.11),
    new THREE.Vector2(0.172, -0.128),
    new THREE.Vector2(0.164, -0.14),
    new THREE.Vector2(0.138, -0.135),
    new THREE.Vector2(0.11, -0.105),
    new THREE.Vector2(0.075, -0.06),
    new THREE.Vector2(0.01, -0.04),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createCandyCaneGeo() {
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(new THREE.Vector3(0, -0.17, 0), new THREE.Vector3(0, 0.065, 0)));
  path.add(new SemicircleArc3D(-0.065, 0.065, 0.065));
  path.add(new THREE.LineCurve3(new THREE.Vector3(-0.13, 0.065, 0), new THREE.Vector3(-0.13, 0.015, 0)));
  return new THREE.TubeGeometry(path, 44, 0.036, 14, false);
}

function createCarrotGeo() {
  const points = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.048, 0.005),
    new THREE.Vector2(0.062, 0.025),
    new THREE.Vector2(0.058, 0.06),
    new THREE.Vector2(0.049, 0.105),
    new THREE.Vector2(0.037, 0.155),
    new THREE.Vector2(0.023, 0.205),
    new THREE.Vector2(0.01, 0.242),
    new THREE.Vector2(0.002, 0.262),
  ];
  const geo = new THREE.LatheGeometry(points, 20);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function buildSnowmanVisual(color) {
  const visual = new THREE.Group();
  const snowMat = getColorMaterial('#f2f6fb', { roughness: 0.78, metalness: 0.02 });
  const coalMat = getColorMaterial('#1e2228', { roughness: 0.7, metalness: 0.08 });
  const cheekMat = getColorMaterial('#f29ca3', { roughness: 0.8, metalness: 0.0 });
  const twigMat = getColorMaterial('#5b3b24', { roughness: 0.9, metalness: 0.0 });
  const accentMat = getColorMaterial(color, { roughness: 0.62, metalness: 0.05 });

  // Tubuh bawah (alas tepat di y = 0)
  const lower = new THREE.Mesh(
    getSharedGeometry('sm-lower', () => new THREE.SphereGeometry(0.19, 20, 16)),
    snowMat
  );
  lower.scale.set(1.06, 0.88, 1.04);
  lower.position.y = 0.165;
  visual.add(lower);

  // Perut tengah
  const middle = new THREE.Mesh(
    getSharedGeometry('sm-mid', () => new THREE.SphereGeometry(0.145, 20, 16)),
    snowMat
  );
  middle.position.y = 0.34;
  visual.add(middle);

  // Kepala bulat (tanpa hidung wortel bawaan agar pengunjung bisa pasang wortel!)
  const head = new THREE.Mesh(
    getSharedGeometry('sm-head', () => new THREE.SphereGeometry(0.122, 20, 16)),
    snowMat
  );
  head.position.y = SNOWMAN_NOSE_LOCAL_OFFSET.y + 0.015;
  visual.add(head);

  // Kancing batu bara di perut
  const btnGeo = getSharedGeometry('sm-btn', () => new THREE.SphereGeometry(0.018, 10, 8));
  for (const [y, z] of [
    [0.37, 0.135],
    [0.31, 0.14],
    [0.24, 0.165],
  ]) {
    const btn = new THREE.Mesh(btnGeo, coalMat);
    btn.position.set(0, y, z);
    visual.add(btn);
  }

  // Mata batu bara + kilau putih + pipi merona
  const eyeGeo = getSharedGeometry('sm-eye', () => new THREE.SphereGeometry(0.0155, 10, 8));
  const cheekGeo = getSharedGeometry('sm-cheek', () => new THREE.SphereGeometry(0.022, 10, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(side * 0.042, SNOWMAN_NOSE_LOCAL_OFFSET.y + 0.045, 0.105);
    visual.add(eye);
    addEyeShine(visual, side * 0.042 + 0.005, SNOWMAN_NOSE_LOCAL_OFFSET.y + 0.05, 0.117, 0.0048);

    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.scale.set(1.2, 0.72, 0.45);
    cheek.position.set(side * 0.068, SNOWMAN_NOSE_LOCAL_OFFSET.y + 0.012, 0.095);
    cheek.rotation.y = side * 0.42;
    visual.add(cheek);
  }

  // Senyum titik-titik kecil
  const smileGeo = getSharedGeometry('sm-smile', () => new THREE.SphereGeometry(0.01, 8, 6));
  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(smileGeo, coalMat);
    dot.position.set(
      i * 0.02,
      SNOWMAN_NOSE_LOCAL_OFFSET.y - 0.022 + Math.abs(i) * 0.006,
      0.11 - Math.abs(i) * 0.008
    );
    visual.add(dot);
  }

  // Syal melingkar, simpul & ujung menjuntai sesuai warna pilihan
  const scarf = new THREE.Mesh(
    getSharedGeometry('sm-scarf', () => new THREE.TorusGeometry(0.115, 0.028, 10, 20)),
    accentMat
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.4;
  visual.add(scarf);

  const scarfKnot = new THREE.Mesh(
    getSharedGeometry('sm-scarf-knot', () => new THREE.SphereGeometry(0.032, 10, 8)),
    accentMat
  );
  scarfKnot.scale.set(1.1, 0.9, 0.85);
  scarfKnot.position.set(0.055, 0.398, 0.118);
  visual.add(scarfKnot);

  const scarfTail = new THREE.Mesh(
    getSharedGeometry('sm-scarf-tail', () => new THREE.BoxGeometry(0.054, 0.14, 0.024)),
    accentMat
  );
  scarfTail.position.set(0.068, 0.335, 0.118);
  scarfTail.rotation.z = -0.22;
  scarfTail.rotation.x = -0.22;
  visual.add(scarfTail);

  // Topi beanie rajut + pom-pom
  const hatBrim = new THREE.Mesh(
    getSharedGeometry('sm-hat-brim', () => new THREE.TorusGeometry(0.102, 0.025, 10, 20)),
    getWhiteMaterial()
  );
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 0.56;
  visual.add(hatBrim);

  const hatDome = new THREE.Mesh(
    getSharedGeometry('sm-hat-dome', () => new THREE.SphereGeometry(0.104, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    accentMat
  );
  hatDome.position.y = 0.56;
  visual.add(hatDome);

  const pom = new THREE.Mesh(
    getSharedGeometry('sm-pom', () => new THREE.SphereGeometry(0.032, 12, 10)),
    getWhiteMaterial()
  );
  pom.position.y = 0.675;
  visual.add(pom);

  // Lengan ranting kiri & kanan dengan jari ranting bercabang
  const armGeo = getSharedGeometry('sm-arm', () => new THREE.CylinderGeometry(0.011, 0.015, 0.2, 6));
  const fingerGeo = getSharedGeometry('sm-finger', () => new THREE.CylinderGeometry(0.005, 0.008, 0.062, 5));
  for (const side of [-1, 1]) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.125, 0.325, 0.02);
    armGroup.rotation.z = side * -1.05;

    const arm = new THREE.Mesh(armGeo, twigMat);
    arm.position.y = 0.095;
    armGroup.add(arm);

    for (const [fAngle, fOff] of [
      [0.52, -0.018],
      [-0.48, 0.018],
    ]) {
      const finger = new THREE.Mesh(fingerGeo, twigMat);
      finger.position.set(fOff, 0.205, 0);
      finger.rotation.z = side * fAngle;
      armGroup.add(finger);
    }

    visual.add(armGroup);
  }

  return {
    visual,
    hangerY: 0.72,
    treeYOffset: -0.31,
    groundYOffset: 0,
    visualCenterY: 0.34,
    hitRadius: 0.32,
  };
}

function buildCarrotVisual(color) {
  const visual = new THREE.Group();
  const orangeMat = getColorMaterial('#f2741f', { roughness: 0.45, metalness: 0.04 });
  const grooveMat = getColorMaterial('#e06818', { roughness: 0.58, metalness: 0.02 });
  const leafDarkMat = getColorMaterial('#3a9b4f', { roughness: 0.62, metalness: 0.02 });
  const leafLightMat = getColorMaterial('#4cb963', { roughness: 0.58, metalness: 0.02 });
  const ribbonMat = getColorMaterial(color, { roughness: 0.38, metalness: 0.15 });

  // Wrap inside pivot agar mudah diputar saat menempel di hidung snowman
  const body = new THREE.Group();
  body.name = 'carrot-body';

  // Pangkal wortel di z = 0, ujung runcing mengarah ke +Z saat mode hidung
  const carrotMesh = new THREE.Mesh(getSharedGeometry('carrot-lathe', createCarrotGeo), orangeMat);
  body.add(carrotMesh);

  // Garis alur halus pada tubuh wortel
  const ridgeGeo = getSharedGeometry('carrot-ridge-fine', () => new THREE.TorusGeometry(0.048, 0.0035, 6, 18));
  for (const [z, scale] of [
    [0.055, 1.18],
    [0.105, 1.0],
    [0.155, 0.76],
    [0.2, 0.5],
  ]) {
    const ridge = new THREE.Mesh(ridgeGeo, grooveMat);
    ridge.position.z = z;
    ridge.scale.setScalar(scale);
    body.add(ridge);
  }

  // Pita aksen + mini bow di pangkal wortel (mengikuti warna pilihan)
  const ribbon = new THREE.Mesh(
    getSharedGeometry('carrot-ribbon', () => new THREE.TorusGeometry(0.057, 0.01, 8, 18)),
    ribbonMat
  );
  ribbon.position.z = 0.014;
  body.add(ribbon);

  const bow = createRibbonBow(ribbonMat, 0.55);
  bow.position.set(0, 0.058, 0.014);
  body.add(bow);

  // Daun hijau rimbun 6 helai two-tone di belakang pangkal wortel (-Z)
  const leafGroup = new THREE.Group();
  leafGroup.name = 'carrot-leaves';
  const leafGeo = getSharedGeometry('carrot-leaf-lush', () => new THREE.ConeGeometry(0.019, 0.1, 7));
  for (let i = 0; i < 6; i++) {
    const mat = i % 2 === 0 ? leafDarkMat : leafLightMat;
    const leaf = new THREE.Mesh(leafGeo, mat);
    const angle = (i / 6) * Math.PI * 2;
    const spread = i % 2 === 0 ? 0.022 : 0.015;
    leaf.position.set(Math.cos(angle) * spread, Math.sin(angle) * spread, -0.048);
    leaf.rotation.x = -Math.PI / 2 + Math.sin(angle) * (i % 2 === 0 ? 0.5 : 0.28);
    leaf.rotation.z = -Math.cos(angle) * (i % 2 === 0 ? 0.5 : 0.28);
    leafGroup.add(leaf);
  }
  body.add(leafGroup);

  visual.add(body);

  return {
    visual,
    hangerY: 0.2,
    treeYOffset: 0,
    groundYOffset: 0.06,
    visualCenterY: 0.09,
    hitRadius: 0.24,
  };
}

function buildReindeerVisual(color) {
  const visual = new THREE.Group();
  const furMat = getColorMaterial('#8b5a36', { roughness: 0.82, metalness: 0.02 });
  const darkFurMat = getColorMaterial('#52321d', { roughness: 0.86, metalness: 0.02 });
  const bellyMat = getColorMaterial('#d6b28e', { roughness: 0.82, metalness: 0.02 });
  const innerEarMat = getColorMaterial('#e6b0a6', { roughness: 0.78, metalness: 0.0 });
  const antlerMat = getColorMaterial('#c9ad8d', { roughness: 0.76, metalness: 0.04 });
  const goldMat = getGoldMaterial();
  const accentMat = getColorMaterial(color, { roughness: 0.3, metalness: 0.25, emissive: 0.16 });

  // 4 kaki gempal dengan paha/bahu & kuku membulat (alas tepat di y = 0)
  const haunchGeo = getSharedGeometry('deer-haunch', () => new THREE.SphereGeometry(0.052, 10, 8));
  const legGeo = getSharedGeometry('deer-leg', () => new THREE.CylinderGeometry(0.036, 0.032, 0.115, 10));
  const hoofGeo = getSharedGeometry('deer-hoof', () => new THREE.CylinderGeometry(0.036, 0.038, 0.032, 10));
  for (const [lx, lz] of [
    [-0.085, 0.11],
    [0.085, 0.11],
    [-0.085, -0.11],
    [0.085, -0.11],
  ]) {
    const haunch = new THREE.Mesh(haunchGeo, furMat);
    haunch.scale.set(0.92, 1.05, 1.08);
    haunch.position.set(lx, 0.135, lz);
    visual.add(haunch);

    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 0.072, lz);
    visual.add(leg);

    const hoof = new THREE.Mesh(hoofGeo, darkFurMat);
    hoof.position.set(lx, 0.016, lz);
    visual.add(hoof);
  }

  // Badan chubby mini rusa
  const body = new THREE.Mesh(
    getSharedGeometry('deer-body', () => new THREE.SphereGeometry(0.16, 18, 14)),
    furMat
  );
  body.scale.set(0.95, 0.85, 1.32);
  body.position.set(0, 0.2, 0);
  visual.add(body);

  // Perut terang kecil
  const chest = new THREE.Mesh(
    getSharedGeometry('deer-chest', () => new THREE.SphereGeometry(0.095, 12, 10)),
    bellyMat
  );
  chest.position.set(0, 0.21, 0.145);
  visual.add(chest);

  // Ekor mungil putih/krem
  const tail = new THREE.Mesh(
    getSharedGeometry('deer-tail', () => new THREE.SphereGeometry(0.05, 10, 8)),
    bellyMat
  );
  tail.position.set(0, 0.24, -0.21);
  visual.add(tail);

  // Syal rapat di leher + ujung menjuntai + lonceng emas kecil
  const scarf = new THREE.Mesh(
    getSharedGeometry('deer-scarf', () => new THREE.TorusGeometry(0.092, 0.023, 10, 18)),
    accentMat
  );
  scarf.rotation.x = Math.PI / 2 - 0.34;
  scarf.position.set(0, 0.292, 0.135);
  visual.add(scarf);

  const scarfTail = new THREE.Mesh(
    getSharedGeometry('deer-scarf-tail', () => new THREE.BoxGeometry(0.044, 0.105, 0.02)),
    accentMat
  );
  scarfTail.position.set(0.048, 0.232, 0.212);
  scarfTail.rotation.z = -0.24;
  scarfTail.rotation.x = -0.22;
  visual.add(scarfTail);

  const bellTag = new THREE.Mesh(
    getSharedGeometry('deer-bell', () => new THREE.SphereGeometry(0.022, 10, 8)),
    goldMat
  );
  bellTag.position.set(0, 0.24, 0.23);
  visual.add(bellTag);

  // Kepala bulat menggemaskan
  const head = new THREE.Mesh(
    getSharedGeometry('deer-head', () => new THREE.SphereGeometry(0.125, 18, 14)),
    furMat
  );
  head.position.set(0, 0.39, 0.17);
  visual.add(head);

  // Moncong krem
  const snout = new THREE.Mesh(
    getSharedGeometry('deer-snout', () => new THREE.SphereGeometry(0.068, 14, 12)),
    bellyMat
  );
  snout.scale.set(1.1, 0.85, 1.0);
  snout.position.set(0, 0.365, 0.27);
  visual.add(snout);

  // Hidung mengilap mengikuti warna pilihan
  const nose = new THREE.Mesh(
    getSharedGeometry('deer-nose', () => new THREE.SphereGeometry(0.032, 12, 10)),
    accentMat
  );
  nose.position.set(0, 0.382, 0.33);
  visual.add(nose);

  // Mata + kilau putih
  const eyeGeo = getSharedGeometry('deer-eye', () => new THREE.SphereGeometry(0.0175, 10, 8));
  const eyeMat = getColorMaterial('#181b20', { roughness: 0.18, metalness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.056, 0.418, 0.268);
    visual.add(eye);
    addEyeShine(visual, side * 0.056 + 0.005, 0.424, 0.281, 0.0052);
  }

  // Telinga mungil dengan bagian dalam pink & tanduk 2 cabang berujung bulat
  const earGeo = getSharedGeometry('deer-ear', () => new THREE.ConeGeometry(0.036, 0.09, 8));
  const innerEarGeo = getSharedGeometry('deer-ear-in', () => new THREE.ConeGeometry(0.02, 0.06, 7));
  const antlerMainGeo = getSharedGeometry('deer-antler-main', () => new THREE.CylinderGeometry(0.012, 0.016, 0.16, 8));
  const antlerTwigGeo = getSharedGeometry('deer-antler-twig', () => new THREE.CylinderGeometry(0.0085, 0.012, 0.08, 7));
  const antlerTipGeo = getSharedGeometry('deer-antler-tip', () => new THREE.SphereGeometry(0.012, 8, 6));

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(side * 0.115, 0.46, 0.14);
    ear.rotation.z = side * -1.1;
    visual.add(ear);

    const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
    innerEar.position.set(side * 0.113, 0.456, 0.155);
    innerEar.rotation.z = side * -1.1;
    visual.add(innerEar);

    const antler = new THREE.Mesh(antlerMainGeo, antlerMat);
    antler.position.set(side * 0.068, 0.54, 0.16);
    antler.rotation.z = side * -0.35;
    visual.add(antler);

    const mainTip = new THREE.Mesh(antlerTipGeo, antlerMat);
    mainTip.position.set(side * 0.096, 0.614, 0.16);
    visual.add(mainTip);

    const twig = new THREE.Mesh(antlerTwigGeo, antlerMat);
    twig.position.set(side * 0.104, 0.556, 0.174);
    twig.rotation.z = side * -0.95;
    visual.add(twig);

    const twigTip = new THREE.Mesh(antlerTipGeo, antlerMat);
    twigTip.scale.setScalar(0.8);
    twigTip.position.set(side * 0.136, 0.578, 0.174);
    visual.add(twigTip);

    const backTwig = new THREE.Mesh(antlerTwigGeo, antlerMat);
    backTwig.scale.setScalar(0.75);
    backTwig.position.set(side * 0.088, 0.585, 0.15);
    backTwig.rotation.z = side * -0.78;
    backTwig.rotation.x = -0.35;
    visual.add(backTwig);

    const backTip = new THREE.Mesh(antlerTipGeo, antlerMat);
    backTip.scale.setScalar(0.72);
    backTip.position.set(side * 0.108, 0.605, 0.14);
    visual.add(backTip);
  }

  return {
    visual,
    hangerY: 0.62,
    treeYOffset: -0.26,
    groundYOffset: 0,
    visualCenterY: 0.26,
    hitRadius: 0.3,
  };
}

function buildPenguinVisual(color) {
  const visual = new THREE.Group();
  const blackMat = getColorMaterial('#1f2630', { roughness: 0.62, metalness: 0.06 });
  const bellyMat = getColorMaterial('#f4f7fb', { roughness: 0.72, metalness: 0.02 });
  const orangeMat = getColorMaterial('#f39c2b', { roughness: 0.45, metalness: 0.05 });
  const cheekBlushMat = getColorMaterial('#f29ca3', { roughness: 0.8, metalness: 0.0 });
  const accentMat = getColorMaterial(color, { roughness: 0.58, metalness: 0.08 });

  // Kaki berselaput membulat oranye (alas tepat di y = 0)
  const footBaseGeo = getSharedGeometry('pg-foot-base', () => new THREE.SphereGeometry(0.052, 12, 10));
  const toeGeo = getSharedGeometry('pg-toe', () => new THREE.SphereGeometry(0.024, 8, 6));
  for (const side of [-1, 1]) {
    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.075, 0.02, 0.045);
    footGroup.rotation.y = side * -0.24;

    const foot = new THREE.Mesh(footBaseGeo, orangeMat);
    foot.scale.set(0.92, 0.38, 1.32);
    footGroup.add(foot);

    for (const tx of [-0.022, 0, 0.022]) {
      const toe = new THREE.Mesh(toeGeo, orangeMat);
      toe.scale.set(0.82, 0.55, 1.25);
      toe.position.set(tx, -0.004, 0.056 - Math.abs(tx) * 0.25);
      footGroup.add(toe);
    }

    visual.add(footGroup);
  }

  // Badan gempal pendek
  const body = new THREE.Mesh(
    getSharedGeometry('pg-body', () => new THREE.SphereGeometry(0.165, 20, 16)),
    blackMat
  );
  body.scale.set(1.0, 1.18, 0.96);
  body.position.set(0, 0.21, 0);
  visual.add(body);

  // Perut putih
  const belly = new THREE.Mesh(
    getSharedGeometry('pg-belly', () => new THREE.SphereGeometry(0.132, 16, 14)),
    bellyMat
  );
  belly.scale.set(0.95, 1.15, 0.65);
  belly.position.set(0, 0.195, 0.082);
  visual.add(belly);

  // Kepala menyatu bulat
  const head = new THREE.Mesh(
    getSharedGeometry('pg-head', () => new THREE.SphereGeometry(0.126, 18, 14)),
    blackMat
  );
  head.position.set(0, 0.4, 0.01);
  visual.add(head);

  // Pipi putih lembut & rona pipi pink
  const cheekGeo = getSharedGeometry('pg-cheek', () => new THREE.SphereGeometry(0.058, 12, 10));
  const blushGeo = getSharedGeometry('pg-blush', () => new THREE.SphereGeometry(0.018, 8, 6));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, bellyMat);
    cheek.position.set(side * 0.048, 0.39, 0.088);
    visual.add(cheek);

    const blush = new THREE.Mesh(blushGeo, cheekBlushMat);
    blush.scale.set(1.2, 0.72, 0.42);
    blush.position.set(side * 0.072, 0.382, 0.118);
    blush.rotation.y = side * 0.45;
    visual.add(blush);
  }

  // Paruh mungil
  const beak = new THREE.Mesh(
    getSharedGeometry('pg-beak', () => new THREE.ConeGeometry(0.036, 0.075, 10)),
    orangeMat
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.382, 0.145);
  visual.add(beak);

  // Mata + kilau putih
  const eyeGeo = getSharedGeometry('pg-eye', () => new THREE.SphereGeometry(0.0165, 10, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, blackMat);
    eye.position.set(side * 0.05, 0.415, 0.126);
    visual.add(eye);
    addEyeShine(visual, side * 0.05 + 0.005, 0.421, 0.139, 0.0048);
  }

  // Sayap mungil (flippers)
  const wingGeo = getSharedGeometry('pg-wing', () => new THREE.SphereGeometry(0.055, 12, 10));
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, blackMat);
    wing.scale.set(0.45, 1.85, 0.95);
    wing.position.set(side * 0.165, 0.23, 0.01);
    wing.rotation.z = side * 0.32;
    visual.add(wing);
  }

  // Syal & ujung menjuntai sesuai warna pilihan
  const scarf = new THREE.Mesh(
    getSharedGeometry('pg-scarf', () => new THREE.TorusGeometry(0.118, 0.025, 10, 18)),
    accentMat
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.335, 0.01);
  visual.add(scarf);

  const scarfTail = new THREE.Mesh(
    getSharedGeometry('pg-scarf-tail', () => new THREE.BoxGeometry(0.046, 0.11, 0.02)),
    accentMat
  );
  scarfTail.position.set(0.068, 0.275, 0.122);
  scarfTail.rotation.z = -0.22;
  scarfTail.rotation.x = -0.2;
  visual.add(scarfTail);

  // Topi beanie rajut dengan cuff putih lembut & pom-pom
  const beanieCuff = new THREE.Mesh(
    getSharedGeometry('pg-beanie-cuff', () => new THREE.TorusGeometry(0.106, 0.022, 8, 18)),
    getWhiteMaterial()
  );
  beanieCuff.rotation.x = Math.PI / 2;
  beanieCuff.position.set(0, 0.468, 0.005);
  visual.add(beanieCuff);

  const beanie = new THREE.Mesh(
    getSharedGeometry('pg-beanie', () => new THREE.SphereGeometry(0.106, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    accentMat
  );
  beanie.position.set(0, 0.468, 0.005);
  visual.add(beanie);

  const pom = new THREE.Mesh(
    getSharedGeometry('pg-pom', () => new THREE.SphereGeometry(0.032, 10, 8)),
    getWhiteMaterial()
  );
  pom.position.set(0, 0.585, 0.005);
  visual.add(pom);

  return {
    visual,
    hangerY: 0.63,
    treeYOffset: -0.26,
    groundYOffset: 0,
    visualCenterY: 0.27,
    hitRadius: 0.29,
  };
}

function buildCorgiVisual(color) {
  const visual = new THREE.Group();
  const caramelMat = getColorMaterial('#d98b3c', { roughness: 0.78, metalness: 0.02 });
  const creamMat = getColorMaterial('#f7f0e4', { roughness: 0.82, metalness: 0.02 });
  const noseMat = getColorMaterial('#221f1c', { roughness: 0.25, metalness: 0.12 });
  const tongueMat = getColorMaterial('#f28b9c', { roughness: 0.55, metalness: 0.02 });
  const innerEarMat = getColorMaterial('#f2c6c2', { roughness: 0.78, metalness: 0.0 });
  const goldMat = getGoldMaterial();
  const accentMat = getColorMaterial(color, { roughness: 0.52, metalness: 0.08 });

  // 4 kaki jelas dengan bahu/paha karamel, tungkai krem meruncing, dan telapak kaki bulat di y = 0
  const haunchGeo = getSharedGeometry('cg-haunch', () => new THREE.SphereGeometry(0.052, 10, 8));
  const legGeo = getSharedGeometry('cg-leg-taper', () => new THREE.CylinderGeometry(0.034, 0.027, 0.095, 10));
  const pawGeo = getSharedGeometry('cg-paw', () => new THREE.SphereGeometry(0.036, 10, 8));
  for (const [lx, lz, pawZ] of [
    [-0.082, 0.13, 0.152],
    [0.082, 0.13, 0.152],
    [-0.082, -0.13, -0.108],
    [0.082, -0.13, -0.108],
  ]) {
    const haunch = new THREE.Mesh(haunchGeo, caramelMat);
    haunch.position.set(lx, 0.115, lz * (0.128 / 0.13));
    visual.add(haunch);

    const leg = new THREE.Mesh(legGeo, creamMat);
    leg.position.set(lx, 0.058, lz);
    visual.add(leg);

    const paw = new THREE.Mesh(pawGeo, creamMat);
    paw.scale.set(1.05, 0.54, 1.38);
    paw.position.set(lx, 0.019, pawZ);
    visual.add(paw);
  }

  // Badan loaf panjang & gempal
  const body = new THREE.Mesh(
    getSharedGeometry('cg-body', () => new THREE.CapsuleGeometry(0.128, 0.22, 10, 16)),
    caramelMat
  );
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.175, -0.01);
  visual.add(body);

  // Bercak perut krem di bagian bawah badan
  const bellyPatch = new THREE.Mesh(
    getSharedGeometry('cg-belly-patch', () => new THREE.SphereGeometry(0.105, 12, 10)),
    creamMat
  );
  bellyPatch.scale.set(0.95, 0.45, 1.45);
  bellyPatch.position.set(0, 0.088, 0.01);
  visual.add(bellyPatch);

  // Dada berbulu putih
  const chest = new THREE.Mesh(
    getSharedGeometry('cg-chest', () => new THREE.SphereGeometry(0.118, 14, 12)),
    creamMat
  );
  chest.position.set(0, 0.175, 0.155);
  visual.add(chest);

  // Bercak pantat krem lembut & ekor bundar lucu khas corgi
  const rump = new THREE.Mesh(
    getSharedGeometry('cg-rump', () => new THREE.SphereGeometry(0.108, 12, 10)),
    creamMat
  );
  rump.scale.set(1.02, 0.9, 0.55);
  rump.position.set(0, 0.175, -0.195);
  visual.add(rump);

  const stub = new THREE.Mesh(
    getSharedGeometry('cg-stub', () => new THREE.SphereGeometry(0.056, 12, 10)),
    creamMat
  );
  stub.position.set(0, 0.215, -0.235);
  visual.add(stub);

  // Kerah syal terpasang rapat di leher + lonceng emas kecil
  const collar = new THREE.Mesh(
    getSharedGeometry('cg-collar-snug', () => new THREE.TorusGeometry(0.102, 0.022, 10, 18)),
    accentMat
  );
  collar.rotation.x = Math.PI / 2 - 0.42;
  collar.position.set(0, 0.242, 0.138);
  visual.add(collar);

  const tag = new THREE.Mesh(
    getSharedGeometry('cg-tag', () => new THREE.SphereGeometry(0.022, 10, 8)),
    goldMat
  );
  tag.position.set(0, 0.195, 0.232);
  visual.add(tag);

  // Kepala bulat
  const head = new THREE.Mesh(
    getSharedGeometry('cg-head', () => new THREE.SphereGeometry(0.132, 18, 14)),
    caramelMat
  );
  head.position.set(0, 0.33, 0.185);
  visual.add(head);

  // Garis putih di dahi (blaze) khas corgi
  const blaze = new THREE.Mesh(
    getSharedGeometry('cg-blaze', () => new THREE.SphereGeometry(0.044, 10, 8)),
    creamMat
  );
  blaze.scale.set(0.68, 1.55, 0.42);
  blaze.position.set(0, 0.37, 0.292);
  blaze.rotation.x = -0.35;
  visual.add(blaze);

  // Pipi krem lembut
  const cheekGeo = getSharedGeometry('cg-cheek', () => new THREE.SphereGeometry(0.062, 10, 8));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, creamMat);
    cheek.scale.set(0.95, 0.8, 0.9);
    cheek.position.set(side * 0.068, 0.292, 0.248);
    visual.add(cheek);
  }

  // Moncong putih
  const snout = new THREE.Mesh(
    getSharedGeometry('cg-snout', () => new THREE.SphereGeometry(0.068, 12, 10)),
    creamMat
  );
  snout.scale.set(1.15, 0.86, 1.08);
  snout.position.set(0, 0.295, 0.29);
  visual.add(snout);

  // Lidah pink mungil mengintip di bawah moncong
  const tongue = new THREE.Mesh(
    getSharedGeometry('cg-tongue', () => new THREE.SphereGeometry(0.02, 8, 6)),
    tongueMat
  );
  tongue.scale.set(0.9, 0.48, 1.25);
  tongue.position.set(0, 0.256, 0.328);
  tongue.rotation.x = 0.28;
  visual.add(tongue);

  // Hidung hitam
  const nose = new THREE.Mesh(
    getSharedGeometry('cg-nose', () => new THREE.SphereGeometry(0.024, 10, 8)),
    noseMat
  );
  nose.position.set(0, 0.312, 0.358);
  visual.add(nose);

  // Mata + kilau putih
  const eyeGeo = getSharedGeometry('cg-eye', () => new THREE.SphereGeometry(0.0175, 10, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, noseMat);
    eye.position.set(side * 0.056, 0.352, 0.295);
    visual.add(eye);
    addEyeShine(visual, side * 0.056 + 0.005, 0.358, 0.308, 0.0052);
  }

  // Telinga segitiga membulat tegak khas corgi + bagian dalam pink
  const earGeo = getSharedGeometry('cg-ear-full', () => new THREE.ConeGeometry(0.058, 0.148, 12));
  const innerEarGeo = getSharedGeometry('cg-ear-in-full', () => new THREE.ConeGeometry(0.032, 0.1, 10));
  const earTipGeo = getSharedGeometry('cg-ear-tip', () => new THREE.SphereGeometry(0.012, 8, 6));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, caramelMat);
    ear.scale.set(1.0, 1.0, 0.62);
    ear.position.set(side * 0.095, 0.46, 0.165);
    ear.rotation.z = side * -0.28;
    visual.add(ear);

    const earTip = new THREE.Mesh(earTipGeo, caramelMat);
    earTip.scale.set(1.0, 0.9, 0.65);
    earTip.position.set(side * 0.115, 0.525, 0.165);
    visual.add(earTip);

    const inner = new THREE.Mesh(innerEarGeo, innerEarMat);
    inner.scale.set(1.0, 1.0, 0.52);
    inner.position.set(side * 0.093, 0.453, 0.184);
    inner.rotation.z = side * -0.28;
    visual.add(inner);
  }

  return {
    visual,
    hangerY: 0.52,
    treeYOffset: -0.22,
    groundYOffset: 0,
    visualCenterY: 0.22,
    hitRadius: 0.29,
  };
}

function wrapPaperMessage(text, maxChars = 16, maxLines = 5) {
  const cleaned = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
  const source = cleaned || 'Merry\nChristmas!';
  const rawLines = source.split('\n');
  const lines = [];

  for (const rawLine of rawLines) {
    const words = rawLine.trim().split(' ').filter(Boolean);
    if (words.length === 0) continue;
    let current = '';
    for (const word of words) {
      if (!current) {
        current = word.length > maxChars ? word.slice(0, maxChars - 1) + '…' : word;
      } else if (current.length + 1 + word.length <= maxChars) {
        current += ' ' + word;
      } else {
        lines.push(current);
        if (lines.length >= maxLines) return lines;
        current = word.length > maxChars ? word.slice(0, maxChars - 1) + '…' : word;
      }
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }

  return lines.slice(0, maxLines);
}

function createPaperNoteTexture(color, message) {
  const w = 256;
  const h = 280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Campurkan warna pilihan ke krem hangat agar kertas tetap terbaca lembut
  const baseColor = new THREE.Color(color || '#f4c430');
  const creamColor = new THREE.Color('#fffaf0');
  const paperColor = baseColor.clone().lerp(creamColor, 0.8);
  const accentHex = '#' + baseColor.getHexString();
  const paperHex = '#' + paperColor.getHexString();

  ctx.fillStyle = paperHex;
  ctx.fillRect(0, 0, w, h);

  // Garis tepi tipis & strip header atas berwarna cerah (tanpa strokeRect)
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 28);
  ctx.fillRect(0, h - 6, w, 6);

  // Garis buku catatan lembut
  ctx.fillStyle = 'rgba(110, 92, 74, 0.14)';
  for (let ly = 82; ly <= 236; ly += 36) {
    ctx.fillRect(22, ly, w - 44, 2);
  }

  // Tulisan pesan (tanpa measureText agar kompatibel dengan mock canvas)
  const lines = wrapPaperMessage(message, 16, 5);
  ctx.fillStyle = '#332920';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineHeight = 36;
  const startY = 148 - ((lines.length - 1) * lineHeight) / 2;
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], w / 2, startY + i * lineHeight);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCurledPaperGeo() {
  const geo = new THREE.PlaneGeometry(0.28, 0.3, 6, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Tepi bawah sedikit melengkung ke depan seperti kertas ditempel pin
    const tDown = Math.max(0, (0.15 - y) / 0.3);
    const curlZ = tDown * tDown * 0.018 + Math.abs(x / 0.14) * tDown * 0.006;
    pos.setZ(i, curlZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPaperVisual(color, message = '') {
  const visual = new THREE.Group();
  const goldMat = getGoldMaterial();

  const paperGeo = getSharedGeometry('paper-curled', createCurledPaperGeo);
  const paperTex = createPaperNoteTexture(color, message);
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const sheet = new THREE.Mesh(paperGeo, paperMat);
  visual.add(sheet);

  // Paku payung (push-pin) 3D mengilap di bagian tengah atas kertas
  const pinShaft = new THREE.Mesh(
    getSharedGeometry('paper-pin-shaft', () => new THREE.CylinderGeometry(0.005, 0.005, 0.022, 6)),
    goldMat
  );
  pinShaft.rotation.x = Math.PI / 2;
  pinShaft.position.set(0, 0.118, 0.006);
  visual.add(pinShaft);

  const pinHead = new THREE.Mesh(
    getSharedGeometry('paper-pin-head', () => new THREE.SphereGeometry(0.021, 12, 10)),
    getColorMaterial(color, { roughness: 0.22, metalness: 0.25, emissive: 0.14 })
  );
  pinHead.scale.set(1.0, 1.0, 0.72);
  pinHead.position.set(0, 0.118, 0.016);
  visual.add(pinHead);

  const pinRim = new THREE.Mesh(
    getSharedGeometry('paper-pin-rim', () => new THREE.TorusGeometry(0.019, 0.004, 6, 14)),
    goldMat
  );
  pinRim.position.set(0, 0.118, 0.012);
  visual.add(pinRim);

  return {
    visual,
    hangerY: 0.175,
    treeYOffset: 0,
    groundYOffset: 0.02,
    visualCenterY: 0,
    hitRadius: 0.24,
  };
}

export function buildOrnamentVisual(type, color, message = '') {
  if (type === 'snowman') return buildSnowmanVisual(color);
  if (type === 'carrot') return buildCarrotVisual(color);
  if (type === 'reindeer') return buildReindeerVisual(color);
  if (type === 'penguin') return buildPenguinVisual(color);
  if (type === 'corgi') return buildCorgiVisual(color);
  if (type === 'paper') return buildPaperVisual(color, message);

  const visual = new THREE.Group();
  const goldMat = getGoldMaterial();

  if (type === 'star') {
    const starGeo = getSharedGeometry('star-faceted', createFacetedStarGeo);
    const star = new THREE.Mesh(
      starGeo,
      getColorMaterial(color, { roughness: 0.2, metalness: 0.68, emissive: 0.26 })
    );
    visual.add(star);

    const tipCap = new THREE.Mesh(
      getSharedGeometry('star-cap', () => new THREE.CylinderGeometry(0.022, 0.028, 0.026, 10)),
      goldMat
    );
    tipCap.position.y = 0.195;
    visual.add(tipCap);

    return {
      visual,
      hangerY: 0.22,
      treeYOffset: 0,
      groundYOffset: 0.19,
      visualCenterY: 0,
      hitRadius: 0.24,
    };
  }

  if (type === 'candy') {
    const caneGroup = new THREE.Group();
    caneGroup.position.set(0.055, 0.01, 0);
    caneGroup.rotation.z = -0.12;

    const stripeMat = getCandyStripeMaterial(color);
    const tubeGeo = getSharedGeometry('candy-tube', createCandyCaneGeo);
    const tube = new THREE.Mesh(tubeGeo, stripeMat);
    caneGroup.add(tube);

    const endCapGeo = getSharedGeometry('candy-end-cap', () => new THREE.SphereGeometry(0.036, 12, 10));
    const bottomCap = new THREE.Mesh(endCapGeo, getColorMaterial(color, { roughness: 0.16, metalness: 0.08 }));
    bottomCap.position.set(0, -0.17, 0);
    caneGroup.add(bottomCap);

    const tipCap = new THREE.Mesh(endCapGeo, getWhiteMaterial());
    tipCap.position.set(-0.13, 0.015, 0);
    caneGroup.add(tipCap);

    const bow = createRibbonBow(goldMat, 0.72);
    bow.position.set(0, 0.02, 0.032);
    caneGroup.add(bow);

    visual.add(caneGroup);

    return {
      visual,
      hangerY: 0.195,
      treeYOffset: 0,
      groundYOffset: 0.16,
      visualCenterY: 0,
      hitRadius: 0.24,
    };
  }

  if (type === 'bell') {
    const bellGeo = getSharedGeometry('bell-smooth', createBellGeo);
    const bell = new THREE.Mesh(
      bellGeo,
      getColorMaterial(color, { roughness: 0.22, metalness: 0.72, emissive: 0.12 })
    );
    visual.add(bell);

    // Pita & ring trim emas pada leher serta tepi bawah lonceng
    const lowerTrim = new THREE.Mesh(
      getSharedGeometry('bell-lower-trim', () => new THREE.TorusGeometry(0.156, 0.01, 8, 28)),
      goldMat
    );
    lowerTrim.rotation.x = Math.PI / 2;
    lowerTrim.position.y = -0.11;
    visual.add(lowerTrim);

    const upperTrim = new THREE.Mesh(
      getSharedGeometry('bell-upper-trim', () => new THREE.TorusGeometry(0.078, 0.009, 8, 24)),
      goldMat
    );
    upperTrim.rotation.x = Math.PI / 2;
    upperTrim.position.y = 0.095;
    visual.add(upperTrim);

    const clapperGeo = getSharedGeometry('bell-clapper', () => new THREE.SphereGeometry(0.04, 12, 10));
    const clapper = new THREE.Mesh(clapperGeo, goldMat);
    clapper.position.y = -0.125;
    visual.add(clapper);

    const bow = createRibbonBow(goldMat, 0.78);
    bow.position.set(0, 0.135, 0.032);
    visual.add(bow);

    return {
      visual,
      hangerY: 0.185,
      treeYOffset: 0,
      groundYOffset: 0.16,
      visualCenterY: 0,
      hitRadius: 0.24,
    };
  }

  if (type === 'gift') {
    const boxMat = getColorMaterial(color, { roughness: 0.32, metalness: 0.12 });

    // Badan kotak hadiah
    const body = new THREE.Mesh(
      getSharedGeometry('gift-body', () => new THREE.BoxGeometry(0.236, 0.21, 0.236)),
      boxMat
    );
    body.position.y = -0.015;
    visual.add(body);

    // Tutup kotak sedikit lebih lebar menjorok keluar
    const lid = new THREE.Mesh(
      getSharedGeometry('gift-lid', () => new THREE.BoxGeometry(0.256, 0.058, 0.256)),
      boxMat
    );
    lid.position.y = 0.095;
    visual.add(lid);

    // Pita emas membungkus badan & tutup
    const bodyRibbonX = new THREE.Mesh(
      getSharedGeometry('gift-body-rx', () => new THREE.BoxGeometry(0.246, 0.214, 0.046)),
      goldMat
    );
    bodyRibbonX.position.y = -0.015;
    visual.add(bodyRibbonX);

    const bodyRibbonZ = new THREE.Mesh(
      getSharedGeometry('gift-body-rz', () => new THREE.BoxGeometry(0.046, 0.214, 0.246)),
      goldMat
    );
    bodyRibbonZ.position.y = -0.015;
    visual.add(bodyRibbonZ);

    const lidRibbonX = new THREE.Mesh(
      getSharedGeometry('gift-lid-rx', () => new THREE.BoxGeometry(0.266, 0.064, 0.05)),
      goldMat
    );
    lidRibbonX.position.y = 0.095;
    visual.add(lidRibbonX);

    const lidRibbonZ = new THREE.Mesh(
      getSharedGeometry('gift-lid-rz', () => new THREE.BoxGeometry(0.05, 0.064, 0.266)),
      goldMat
    );
    lidRibbonZ.position.y = 0.095;
    visual.add(lidRibbonZ);

    // Pita kupu-kupu 3D emas di atas tutup hadiah
    const bow = createRibbonBow(goldMat, 1.0);
    bow.position.set(0, 0.135, 0);
    visual.add(bow);

    return {
      visual,
      hangerY: 0.195,
      treeYOffset: 0,
      groundYOffset: 0.12,
      visualCenterY: 0.01,
      hitRadius: 0.25,
    };
  }

  // default: bauble
  const sphereGeo = getSharedGeometry('bauble-hi', () => new THREE.SphereGeometry(0.155, 28, 22));
  const sphere = new THREE.Mesh(
    sphereGeo,
    getColorMaterial(color, { roughness: 0.14, metalness: 0.46, emissive: 0.18 })
  );
  visual.add(sphere);

  // Sabuk trim emas tipis di ekuator bola
  const belt = new THREE.Mesh(
    getSharedGeometry('bauble-belt', () => new THREE.TorusGeometry(0.156, 0.0085, 8, 32)),
    goldMat
  );
  belt.rotation.x = Math.PI / 2;
  visual.add(belt);

  // Mahkota tutup emas bertingkat + eyelet atas
  const capRing = new THREE.Mesh(
    getSharedGeometry('bauble-cap-ring', () => new THREE.TorusGeometry(0.053, 0.009, 8, 20)),
    goldMat
  );
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = 0.135;
  visual.add(capRing);

  const capGeo = getSharedGeometry('bauble-cap-hi', () => new THREE.CylinderGeometry(0.044, 0.054, 0.052, 16));
  const cap = new THREE.Mesh(capGeo, goldMat);
  cap.position.y = 0.154;
  visual.add(cap);

  const eyelet = new THREE.Mesh(
    getSharedGeometry('bauble-eyelet', () => new THREE.TorusGeometry(0.018, 0.0055, 6, 14)),
    goldMat
  );
  eyelet.position.y = 0.188;
  visual.add(eyelet);

  // Aksen pita emas kecil di bawah tutup
  const bow = createRibbonBow(goldMat, 0.56);
  bow.position.set(0, 0.142, 0.048);
  visual.add(bow);

  return {
    visual,
    hangerY: 0.205,
    treeYOffset: 0,
    groundYOffset: 0.155,
    visualCenterY: 0,
    hitRadius: 0.24,
  };
}

export function applyOrnamentPlacementPose(
  group,
  coords,
  { zone = 'tree', bench = null, snowmanNoseTarget = null } = {}
) {
  const meta = group.userData.visualMeta;
  const visualHolder = group.userData.visualHolder;
  const hanger = group.userData.hangerMesh;
  const hitMesh = group.userData.hitMesh;
  const type = group.userData.ornamentType;

  group.position.set(coords.x, coords.y, coords.z);

  if (zone === 'snowman_nose' && type === 'carrot' && snowmanNoseTarget) {
    if (hanger) hanger.visible = false;
    visualHolder.position.set(0, 0, 0);
    visualHolder.rotation.set(0, 0, 0);

    const origin = snowmanNoseTarget.origin || new THREE.Vector3(coords.x, coords.y, coords.z);
    const forward = snowmanNoseTarget.forwardDir || new THREE.Vector3(0, 0, 1);
    group.position.copy(origin);
    group.lookAt(origin.x + forward.x, origin.y + forward.y, origin.z + forward.z);

    if (hitMesh) {
      hitMesh.position.set(0, 0, 0.12);
    }
    group.userData.visualCenterLocal.set(0, 0, 0.12);
    group.userData.activeZone = 'snowman_nose';
    return;
  }

  if (zone === 'board') {
    if (hanger) hanger.visible = false;
    visualHolder.position.set(0, 0, 0);
    const tilt = Math.sin(coords.x * 9.3 + coords.y * 7.1) * 0.07;
    visualHolder.rotation.set(0, 0, tilt);
    group.rotation.set(0, BULLETIN_BOARD_SPEC.rotationY, 0);

    if (hitMesh) {
      hitMesh.position.set(0, 0, 0.03);
    }
    group.userData.visualCenterLocal.set(0, 0, 0.03);
    group.userData.activeZone = 'board';
    return;
  }

  const isTree = zone === 'tree';
  if (hanger) {
    hanger.visible = isTree;
  }

  const yOffset = isTree ? meta.treeYOffset : meta.groundYOffset;
  visualHolder.position.set(0, yOffset, 0);

  if (type === 'carrot') {
    if (isTree) {
      // Menggantung vertikal ke bawah di dahan pohon
      visualHolder.rotation.set(Math.PI / 2, 0, 0);
    } else {
      // Berbaring santai di papan kayu / bench / salju
      visualHolder.rotation.set(0, 0.35, 0);
    }
  } else if (type === 'paper' && !isTree) {
    // Berbaring datar rapi di papan kayu / bench / salju
    visualHolder.rotation.set(-Math.PI / 2, 0, 0.18);
  } else {
    visualHolder.rotation.set(0, 0, 0);
  }

  if (isTree || zone === 'tree_base') {
    // Di pohon maupun di salju bawah pohon menghadap keluar ke arah pengunjung
    group.lookAt(coords.x * 2, coords.y, coords.z * 2);
  } else if (zone === 'bench' && bench) {
    group.rotation.set(0, bench.rotationY, 0);
  } else {
    // Menghadap ke arah pohon utama
    group.lookAt(0, coords.y, 0);
  }

  const centerLocalY =
    type === 'carrot' && isTree ? 0 : meta.visualCenterY + yOffset;
  if (hitMesh) {
    hitMesh.position.set(0, centerLocalY, 0);
  }
  group.userData.visualCenterLocal.set(0, centerLocalY, 0);
  group.userData.activeZone = zone;
}

export function createOrnamentMesh(ornament) {
  const group = new THREE.Group();
  const built = buildOrnamentVisual(ornament.ornament_type, ornament.color, ornament.message);
  enableShadows(built.visual);

  const visualHolder = new THREE.Group();
  visualHolder.add(built.visual);

  const hangerGeo = getSharedGeometry('hanger', () => new THREE.TorusGeometry(0.036, 0.009, 6, 12));
  const hangerMesh = new THREE.Mesh(hangerGeo, getGoldMaterial());
  hangerMesh.position.y = built.hangerY;
  visualHolder.add(hangerMesh);

  group.add(visualHolder);

  // Hit sphere tak terlihat agar mudah diklik/digeser di semua posisi
  const hitGeo = getSharedGeometry(`hit-sphere-${built.hitRadius}`, () => new THREE.SphereGeometry(built.hitRadius, 8, 8));
  const hitMat = getSharedGeometry('hit-mat', () => new THREE.MeshBasicMaterial({ visible: false }));
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  group.add(hitMesh);

  // Target wajah khusus snowman untuk menempelkan hidung wortel
  let snowmanFaceCollider = null;
  if (ornament.ornament_type === 'snowman') {
    const faceGeo = getSharedGeometry('snowman-face-hit', () => new THREE.SphereGeometry(0.18, 10, 10));
    const faceMat = getSharedGeometry('snowman-face-mat', () => new THREE.MeshBasicMaterial({ visible: false }));
    snowmanFaceCollider = new THREE.Mesh(faceGeo, faceMat);
    snowmanFaceCollider.position.set(
      SNOWMAN_NOSE_LOCAL_OFFSET.x,
      SNOWMAN_NOSE_LOCAL_OFFSET.y,
      SNOWMAN_NOSE_LOCAL_OFFSET.z - 0.02
    );
    snowmanFaceCollider.userData = {
      isSnowmanFaceCollider: true,
      snowmanOrnamentId: ornament.id,
    };
    visualHolder.add(snowmanFaceCollider);
  }

  group.userData.ornamentId = ornament.id;
  group.userData.ornamentType = ornament.ornament_type;
  group.userData.visualHolder = visualHolder;
  group.userData.hangerMesh = hangerMesh;
  group.userData.hitMesh = hitMesh;
  group.userData.visualMeta = {
    treeYOffset: built.treeYOffset,
    groundYOffset: built.groundYOffset,
    visualCenterY: built.visualCenterY,
  };
  group.userData.snowmanFaceCollider = snowmanFaceCollider;
  group.userData.visualCenterLocal = new THREE.Vector3(0, built.visualCenterY, 0);

  group.traverse((child) => {
    if (child.isMesh && !child.userData?.isSnowmanFaceCollider) {
      child.userData.ornamentId = ornament.id;
    }
  });

  applyOrnamentPlacementPose(group, ornament, { zone: 'tree' });

  return group;
}

export function createSelectionHalo() {
  const geo = new THREE.TorusGeometry(0.32, 0.024, 10, 28);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffdf73,
    transparent: true,
    opacity: 0.9,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.visible = false;
  return ring;
}

function buildActionMedallion({ action, bgColor, emissiveColor }) {
  const btn = new THREE.Group();

  // Ring border 3D emas hangat yang tegas mengelilingi koin tombol
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xd9a838,
    emissiveIntensity: 0.42,
    roughness: 0.26,
    metalness: 0.6,
    fog: false,
  });
  const border = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.036, 12, 28),
    borderMat
  );
  btn.add(border);

  // Badan koin 3D bulat tebal
  const faceMat = new THREE.MeshStandardMaterial({
    color: bgColor,
    emissive: emissiveColor,
    emissiveIntensity: 0.48,
    roughness: 0.32,
    metalness: 0.15,
    fog: false,
  });
  const discGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.068, 24);
  discGeo.rotateX(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, faceMat);
  btn.add(disc);

  // Ikon 3D timbul putih di sisi depan (+Z menghadap kamera saat billboard)
  const iconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.05,
    fog: false,
  });

  if (action === 'save') {
    // Tanda checklist ✓ 3D dari dua batang bersudut rapi
    const shortBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.052, 0.042),
      iconMat
    );
    shortBar.position.set(-0.065, -0.025, 0.042);
    shortBar.rotation.z = -Math.PI / 4;
    btn.add(shortBar);

    const longBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.215, 0.052, 0.042),
      iconMat
    );
    longBar.position.set(0.042, 0.015, 0.042);
    longBar.rotation.z = Math.PI / 4;
    btn.add(longBar);
  } else {
    // Tanda silang ✕ 3D
    const barGeo = new THREE.BoxGeometry(0.22, 0.052, 0.042);
    const barA = new THREE.Mesh(barGeo, iconMat);
    barA.position.set(0, 0, 0.042);
    barA.rotation.z = Math.PI / 4;
    btn.add(barA);

    const barB = new THREE.Mesh(barGeo, iconMat);
    barB.position.set(0, 0, 0.042);
    barB.rotation.z = -Math.PI / 4;
    btn.add(barB);
  }

  // Hit sphere tak terlihat agak besar agar tombol 3D mudah diklik dari jauh
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  btn.add(hitMesh);

  btn.traverse((child) => {
    if (child.isMesh) {
      child.userData.dragAction = action;
    }
  });

  return { group: btn, borderMat, faceMat };
}

export function createDragActionButtons3D() {
  const group = new THREE.Group();
  group.visible = false;

  const cancelBtn = buildActionMedallion({
    action: 'cancel',
    bgColor: 0xc93b4b,
    emissiveColor: 0x992535,
  });
  cancelBtn.group.position.set(-0.34, 0, 0);
  group.add(cancelBtn.group);

  const saveBtn = buildActionMedallion({
    action: 'save',
    bgColor: 0x249c68,
    emissiveColor: 0x1a784e,
  });
  saveBtn.group.position.set(0.34, 0, 0);
  group.add(saveBtn.group);

  let hoveredAction = null;
  let saving = false;

  function setHover(action) {
    hoveredAction = action;
  }

  function setSaving(isSaving) {
    saving = Boolean(isSaving);
  }

  function update(elapsedTime) {
    const bob = Math.sin(elapsedTime * 3.0) * 0.02;

    const cancelTargetScale = hoveredAction === 'cancel' ? 1.14 : 1.0;
    cancelBtn.group.scale.setScalar(
      THREE.MathUtils.lerp(cancelBtn.group.scale.x, cancelTargetScale, 0.22)
    );
    cancelBtn.group.position.y = bob;
    cancelBtn.borderMat.emissiveIntensity = hoveredAction === 'cancel' ? 0.85 : 0.42;
    cancelBtn.faceMat.emissiveIntensity = hoveredAction === 'cancel' ? 0.72 : 0.45;

    const savePulse = saving ? 1.04 + Math.sin(elapsedTime * 10) * 0.06 : 1.0;
    const saveTargetScale = (hoveredAction === 'save' ? 1.14 : 1.0) * savePulse;
    saveBtn.group.scale.setScalar(
      THREE.MathUtils.lerp(saveBtn.group.scale.x, saveTargetScale, 0.22)
    );
    saveBtn.group.position.y = bob;
    saveBtn.borderMat.emissiveIntensity =
      saving || hoveredAction === 'save' ? 0.9 : 0.42;
    saveBtn.faceMat.emissiveIntensity =
      saving || hoveredAction === 'save' ? 0.82 : 0.48;
  }

  return { group, setHover, setSaving, update };
}

export function createGrabHandle3D() {
  const group = new THREE.Group();
  group.visible = false;

  const btn = new THREE.Group();

  // Ring border 3D emas hangat senada dengan tombol 3D ✕ / ✓
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xd9a838,
    emissiveIntensity: 0.45,
    roughness: 0.26,
    metalness: 0.6,
    fog: false,
  });
  const border = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.036, 12, 28),
    borderMat
  );
  btn.add(border);

  // Badan koin 3D bulat biru-slate lembut
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0x36558f,
    emissive: 0x243b66,
    emissiveIntensity: 0.45,
    roughness: 0.34,
    metalness: 0.16,
    fog: false,
  });
  const discGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.068, 24);
  discGeo.rotateX(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, faceMat);
  btn.add(disc);

  // Ikon tangan "grab" 3D putih timbul di sisi depan (+Z)
  const handMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.05,
    fog: false,
  });
  const handGroup = new THREE.Group();
  handGroup.position.set(0.01, -0.015, 0.042);

  // Telapak tangan membulat
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.115, 0.04), handMat);
  palm.position.set(0.01, -0.025, 0);
  handGroup.add(palm);

  const palmBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.04, 14),
    handMat
  );
  palmBase.rotation.x = Math.PI / 2;
  palmBase.scale.set(1.0, 1.0, 0.58);
  palmBase.position.set(0.01, -0.072, 0);
  handGroup.add(palmBase);

  // 4 jari di atas telapak tangan (sedikit melengkung seperti pose menggenggam)
  const fingerSpecs = [
    { x: -0.046, y: 0.046, h: 0.068 },
    { x: -0.008, y: 0.06, h: 0.082 },
    { x: 0.03, y: 0.057, h: 0.078 },
    { x: 0.068, y: 0.04, h: 0.062 },
  ];
  for (const f of fingerSpecs) {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, f.h - 0.032, 6, 8),
      handMat
    );
    finger.position.set(f.x, f.y, 0.004);
    handGroup.add(finger);
  }

  // Jempol miring di sisi kiri
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.018, 0.045, 6, 8),
    handMat
  );
  thumb.position.set(-0.08, -0.018, 0.004);
  thumb.rotation.z = 0.65;
  handGroup.add(thumb);

  btn.add(handGroup);

  // Hit sphere tak terlihat lega agar mudah langsung ditekan & diseret
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  btn.add(hitMesh);

  btn.traverse((child) => {
    if (child.isMesh) {
      child.userData.isGrabHandle = true;
    }
  });

  group.add(btn);

  let hovered = false;

  function setHover(isHovered) {
    hovered = Boolean(isHovered);
  }

  function update(elapsedTime) {
    const targetScale = hovered ? 1.14 : 1.0;
    btn.scale.setScalar(THREE.MathUtils.lerp(btn.scale.x, targetScale, 0.22));
    btn.position.y = Math.sin(elapsedTime * 3.0) * 0.022;
    borderMat.emissiveIntensity = hovered ? 0.92 : 0.45;
    faceMat.emissiveIntensity = hovered ? 0.78 : 0.45;
  }

  return { group, setHover, update };
}

export function createTrashHandle3D() {
  const group = new THREE.Group();
  group.visible = false;

  const btn = new THREE.Group();

  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xd9a838,
    emissiveIntensity: 0.45,
    roughness: 0.26,
    metalness: 0.6,
    fog: false,
  });
  const border = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.036, 12, 28),
    borderMat
  );
  btn.add(border);

  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xc93b4b,
    emissive: 0x992535,
    emissiveIntensity: 0.45,
    roughness: 0.34,
    metalness: 0.16,
    fog: false,
  });
  const discGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.068, 24);
  discGeo.rotateX(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, faceMat);
  btn.add(disc);

  // Ikon tempat sampah 3D putih timbul di sisi depan (+Z)
  const iconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.05,
    fog: false,
  });
  const trashGroup = new THREE.Group();
  trashGroup.position.set(0, 0, 0.042);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.04), iconMat);
  lid.position.set(0, 0.075, 0);
  trashGroup.add(lid);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.032, 0.04), iconMat);
  grip.position.set(0, 0.105, 0);
  trashGroup.add(grip);

  const bodyGeo = new THREE.CylinderGeometry(0.066, 0.052, 0.145, 12);
  bodyGeo.scale(1, 1, 0.55);
  const body = new THREE.Mesh(bodyGeo, iconMat);
  body.position.set(0, -0.018, 0);
  trashGroup.add(body);

  // Celah vertikal merah agar bentuk tempat sampah lebih terbaca
  for (const x of [-0.024, 0.024]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.1, 0.02), faceMat);
    rib.position.set(x, -0.02, 0.025);
    trashGroup.add(rib);
  }

  btn.add(trashGroup);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  btn.add(hitMesh);

  btn.traverse((child) => {
    if (child.isMesh) {
      child.userData.isTrashHandle = true;
    }
  });

  group.add(btn);

  let hovered = false;

  function setHover(isHovered) {
    hovered = Boolean(isHovered);
  }

  function update(elapsedTime) {
    const targetScale = hovered ? 1.14 : 1.0;
    btn.scale.setScalar(THREE.MathUtils.lerp(btn.scale.x, targetScale, 0.22));
    btn.position.y = Math.sin(elapsedTime * 3.0) * 0.022;
    borderMat.emissiveIntensity = hovered ? 0.92 : 0.45;
    faceMat.emissiveIntensity = hovered ? 0.78 : 0.45;
  }

  return { group, setHover, update };
}
