import * as THREE from 'three';
import { SNOWMAN_NOSE_LOCAL_OFFSET } from './placementLayout.js';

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

function createStarShapeGeo() {
  const shape = new THREE.Shape();
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 0.19 : 0.085;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

function createBellGeo() {
  const points = [
    new THREE.Vector2(0.005, 0.14),
    new THREE.Vector2(0.055, 0.12),
    new THREE.Vector2(0.085, 0.06),
    new THREE.Vector2(0.11, -0.04),
    new THREE.Vector2(0.155, -0.12),
    new THREE.Vector2(0.14, -0.135),
    new THREE.Vector2(0.09, -0.1),
  ];
  return new THREE.LatheGeometry(points, 16);
}

function buildSnowmanVisual(color) {
  const visual = new THREE.Group();
  const snowMat = getColorMaterial('#f2f6fb', { roughness: 0.78, metalness: 0.02 });
  const coalMat = getColorMaterial('#1e2228', { roughness: 0.7, metalness: 0.08 });
  const twigMat = getColorMaterial('#5b3b24', { roughness: 0.9, metalness: 0.0 });
  const accentMat = getColorMaterial(color, { roughness: 0.65, metalness: 0.05 });

  // Tubuh bawah (alas tepat di y = 0)
  const lower = new THREE.Mesh(
    getSharedGeometry('sm-lower', () => new THREE.SphereGeometry(0.19, 16, 14)),
    snowMat
  );
  lower.scale.set(1.06, 0.88, 1.04);
  lower.position.y = 0.165;
  visual.add(lower);

  // Perut tengah
  const middle = new THREE.Mesh(
    getSharedGeometry('sm-mid', () => new THREE.SphereGeometry(0.145, 16, 14)),
    snowMat
  );
  middle.position.y = 0.34;
  visual.add(middle);

  // Kepala bulat (tanpa hidung wortel bawaan agar pengunjung bisa pasang wortel!)
  const head = new THREE.Mesh(
    getSharedGeometry('sm-head', () => new THREE.SphereGeometry(0.122, 16, 14)),
    snowMat
  );
  head.position.y = SNOWMAN_NOSE_LOCAL_OFFSET.y + 0.015;
  visual.add(head);

  // Kancing batu bara di perut
  const btnGeo = getSharedGeometry('sm-btn', () => new THREE.SphereGeometry(0.018, 8, 8));
  for (const [y, z] of [
    [0.37, 0.135],
    [0.31, 0.14],
    [0.24, 0.165],
  ]) {
    const btn = new THREE.Mesh(btnGeo, coalMat);
    btn.position.set(0, y, z);
    visual.add(btn);
  }

  // Mata batu bara
  const eyeGeo = getSharedGeometry('sm-eye', () => new THREE.SphereGeometry(0.015, 8, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(side * 0.042, SNOWMAN_NOSE_LOCAL_OFFSET.y + 0.045, 0.105);
    visual.add(eye);
  }

  // Senyum titik-titik kecil
  const smileGeo = getSharedGeometry('sm-smile', () => new THREE.SphereGeometry(0.01, 6, 6));
  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(smileGeo, coalMat);
    dot.position.set(
      i * 0.02,
      SNOWMAN_NOSE_LOCAL_OFFSET.y - 0.022 + Math.abs(i) * 0.006,
      0.11 - Math.abs(i) * 0.008
    );
    visual.add(dot);
  }

  // Syal melingkar & ujung menjuntai sesuai warna pilihan
  const scarf = new THREE.Mesh(
    getSharedGeometry('sm-scarf', () => new THREE.TorusGeometry(0.115, 0.028, 8, 18)),
    accentMat
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.4;
  visual.add(scarf);

  const scarfTail = new THREE.Mesh(
    getSharedGeometry('sm-scarf-tail', () => new THREE.BoxGeometry(0.055, 0.14, 0.026)),
    accentMat
  );
  scarfTail.position.set(0.068, 0.34, 0.115);
  scarfTail.rotation.z = -0.22;
  scarfTail.rotation.x = -0.25;
  visual.add(scarfTail);

  // Topi beanie rajut + pom-pom
  const hatBrim = new THREE.Mesh(
    getSharedGeometry('sm-hat-brim', () => new THREE.TorusGeometry(0.102, 0.025, 8, 16)),
    getWhiteMaterial()
  );
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 0.56;
  visual.add(hatBrim);

  const hatDome = new THREE.Mesh(
    getSharedGeometry('sm-hat-dome', () => new THREE.SphereGeometry(0.104, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    accentMat
  );
  hatDome.position.y = 0.56;
  visual.add(hatDome);

  const pom = new THREE.Mesh(
    getSharedGeometry('sm-pom', () => new THREE.SphereGeometry(0.032, 10, 10)),
    getWhiteMaterial()
  );
  pom.position.y = 0.675;
  visual.add(pom);

  // Lengan ranting kiri & kanan
  const armGeo = getSharedGeometry('sm-arm', () => new THREE.CylinderGeometry(0.011, 0.015, 0.2, 6));
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, twigMat);
    arm.position.set(side * 0.2, 0.35, 0.02);
    arm.rotation.z = side * -1.05;
    visual.add(arm);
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
  const orangeMat = getColorMaterial('#f2741f', { roughness: 0.5, metalness: 0.04 });
  const leafMat = getColorMaterial('#3a9b4f', { roughness: 0.65, metalness: 0.02 });
  const ribbonMat = getColorMaterial(color, { roughness: 0.4, metalness: 0.15 });

  // Wrap inside pivot agar mudah diputar saat menempel di hidung snowman
  const body = new THREE.Group();
  body.name = 'carrot-body';

  // Pangkal wortel di z = 0, ujung runcing mengarah ke +Z saat mode hidung
  const coneGeo = getSharedGeometry('carrot-cone', () => {
    const g = new THREE.ConeGeometry(0.058, 0.26, 12, 3);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.13);
    return g;
  });
  const cone = new THREE.Mesh(coneGeo, orangeMat);
  body.add(cone);

  // Garis cincin tekstur wortel
  const ridgeGeo = getSharedGeometry('carrot-ridge', () => new THREE.TorusGeometry(0.042, 0.006, 5, 12));
  for (const [z, scale] of [
    [0.05, 1.05],
    [0.11, 0.84],
    [0.17, 0.56],
  ]) {
    const ridge = new THREE.Mesh(ridgeGeo, getColorMaterial('#d96114', { roughness: 0.6, metalness: 0.02 }));
    ridge.position.z = z;
    ridge.scale.setScalar(scale);
    body.add(ridge);
  }

  // Pita aksen kecil di pangkal wortel (mengikuti warna pilihan)
  const ribbon = new THREE.Mesh(
    getSharedGeometry('carrot-ribbon', () => new THREE.TorusGeometry(0.056, 0.011, 6, 14)),
    ribbonMat
  );
  ribbon.position.z = 0.012;
  body.add(ribbon);

  // Daun hijau di belakang pangkal wortel (-Z)
  const leafGroup = new THREE.Group();
  leafGroup.name = 'carrot-leaves';
  const leafGeo = getSharedGeometry('carrot-leaf', () => new THREE.ConeGeometry(0.022, 0.095, 6));
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const angle = (i / 4) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.02, Math.sin(angle) * 0.02, -0.045);
    leaf.rotation.x = -Math.PI / 2 + Math.sin(angle) * 0.45;
    leaf.rotation.z = -Math.cos(angle) * 0.45;
    leafGroup.add(leaf);
  }
  body.add(leafGroup);

  visual.add(body);

  return {
    visual,
    hangerY: 0.2,
    treeYOffset: 0,
    groundYOffset: 0.058,
    visualCenterY: 0.09,
    hitRadius: 0.24,
  };
}

function buildReindeerVisual(color) {
  const visual = new THREE.Group();
  const furMat = getColorMaterial('#8b5a36', { roughness: 0.82, metalness: 0.02 });
  const darkFurMat = getColorMaterial('#5c3921', { roughness: 0.88, metalness: 0.02 });
  const bellyMat = getColorMaterial('#d6b28e', { roughness: 0.82, metalness: 0.02 });
  const antlerMat = getColorMaterial('#c9ad8d', { roughness: 0.78, metalness: 0.04 });
  const accentMat = getColorMaterial(color, { roughness: 0.3, metalness: 0.25, emissive: 0.16 });

  // 4 kaki pendek gempal (alas tepat di y = 0)
  const legGeo = getSharedGeometry('deer-leg', () => new THREE.CylinderGeometry(0.036, 0.032, 0.12, 8));
  const hoofGeo = getSharedGeometry('deer-hoof', () => new THREE.CylinderGeometry(0.034, 0.035, 0.028, 8));
  for (const [lx, lz] of [
    [-0.085, 0.11],
    [0.085, 0.11],
    [-0.085, -0.11],
    [0.085, -0.11],
  ]) {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 0.068, lz);
    visual.add(leg);
    const hoof = new THREE.Mesh(hoofGeo, darkFurMat);
    hoof.position.set(lx, 0.014, lz);
    visual.add(hoof);
  }

  // Badan chubby mini rusa
  const body = new THREE.Mesh(
    getSharedGeometry('deer-body', () => new THREE.SphereGeometry(0.16, 14, 12)),
    furMat
  );
  body.scale.set(0.95, 0.85, 1.32);
  body.position.set(0, 0.2, 0);
  visual.add(body);

  // Perut terang kecil
  const chest = new THREE.Mesh(
    getSharedGeometry('deer-chest', () => new THREE.SphereGeometry(0.095, 10, 10)),
    bellyMat
  );
  chest.position.set(0, 0.21, 0.145);
  visual.add(chest);

  // Ekor mungil putih/krem
  const tail = new THREE.Mesh(
    getSharedGeometry('deer-tail', () => new THREE.SphereGeometry(0.048, 8, 8)),
    bellyMat
  );
  tail.position.set(0, 0.24, -0.21);
  visual.add(tail);

  // Syal kecil warna pilihan
  const scarf = new THREE.Mesh(
    getSharedGeometry('deer-scarf', () => new THREE.TorusGeometry(0.095, 0.025, 8, 16)),
    accentMat
  );
  scarf.rotation.x = Math.PI / 2 - 0.3;
  scarf.position.set(0, 0.29, 0.13);
  visual.add(scarf);

  // Kepala bulat menggemaskan
  const head = new THREE.Mesh(
    getSharedGeometry('deer-head', () => new THREE.SphereGeometry(0.125, 14, 12)),
    furMat
  );
  head.position.set(0, 0.39, 0.17);
  visual.add(head);

  // Moncong krem
  const snout = new THREE.Mesh(
    getSharedGeometry('deer-snout', () => new THREE.SphereGeometry(0.068, 12, 10)),
    bellyMat
  );
  snout.scale.set(1.1, 0.85, 1.0);
  snout.position.set(0, 0.365, 0.27);
  visual.add(snout);

  // Hidung mengilap mengikuti warna pilihan
  const nose = new THREE.Mesh(
    getSharedGeometry('deer-nose', () => new THREE.SphereGeometry(0.032, 10, 10)),
    accentMat
  );
  nose.position.set(0, 0.382, 0.33);
  visual.add(nose);

  // Mata
  const eyeGeo = getSharedGeometry('deer-eye', () => new THREE.SphereGeometry(0.017, 8, 8));
  const eyeMat = getColorMaterial('#181b20', { roughness: 0.2, metalness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.056, 0.418, 0.268);
    visual.add(eye);
  }

  // Telinga mungil & tanduk kecil bercabang
  const earGeo = getSharedGeometry('deer-ear', () => new THREE.ConeGeometry(0.034, 0.085, 7));
  const antlerMainGeo = getSharedGeometry('deer-antler-main', () => new THREE.CylinderGeometry(0.012, 0.016, 0.15, 6));
  const antlerTwigGeo = getSharedGeometry('deer-antler-twig', () => new THREE.CylinderGeometry(0.008, 0.011, 0.075, 6));

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(side * 0.115, 0.46, 0.14);
    ear.rotation.z = side * -1.1;
    visual.add(ear);

    const antler = new THREE.Mesh(antlerMainGeo, antlerMat);
    antler.position.set(side * 0.068, 0.54, 0.16);
    antler.rotation.z = side * -0.35;
    visual.add(antler);

    const twig = new THREE.Mesh(antlerTwigGeo, antlerMat);
    twig.position.set(side * 0.1, 0.555, 0.175);
    twig.rotation.z = side * -0.95;
    visual.add(twig);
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
  const orangeMat = getColorMaterial('#f39c2b', { roughness: 0.48, metalness: 0.05 });
  const accentMat = getColorMaterial(color, { roughness: 0.58, metalness: 0.08 });

  // Kaki pendek berselaput oranye (alas di y = 0)
  const footGeo = getSharedGeometry('pg-foot', () => new THREE.BoxGeometry(0.085, 0.036, 0.125));
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(footGeo, orangeMat);
    foot.position.set(side * 0.075, 0.018, 0.045);
    foot.rotation.y = side * -0.22;
    visual.add(foot);
  }

  // Badan gempal pendek
  const body = new THREE.Mesh(
    getSharedGeometry('pg-body', () => new THREE.SphereGeometry(0.165, 16, 14)),
    blackMat
  );
  body.scale.set(1.0, 1.18, 0.96);
  body.position.set(0, 0.21, 0);
  visual.add(body);

  // Perut putih
  const belly = new THREE.Mesh(
    getSharedGeometry('pg-belly', () => new THREE.SphereGeometry(0.132, 14, 12)),
    bellyMat
  );
  belly.scale.set(0.95, 1.15, 0.65);
  belly.position.set(0, 0.195, 0.082);
  visual.add(belly);

  // Kepala menyatu bulat
  const head = new THREE.Mesh(
    getSharedGeometry('pg-head', () => new THREE.SphereGeometry(0.126, 14, 12)),
    blackMat
  );
  head.position.set(0, 0.4, 0.01);
  visual.add(head);

  // Pipi putih lembut
  const cheekGeo = getSharedGeometry('pg-cheek', () => new THREE.SphereGeometry(0.058, 10, 10));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, bellyMat);
    cheek.position.set(side * 0.048, 0.39, 0.088);
    visual.add(cheek);
  }

  // Paruh mungil
  const beak = new THREE.Mesh(
    getSharedGeometry('pg-beak', () => new THREE.ConeGeometry(0.036, 0.075, 8)),
    orangeMat
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.382, 0.145);
  visual.add(beak);

  // Mata
  const eyeGeo = getSharedGeometry('pg-eye', () => new THREE.SphereGeometry(0.016, 8, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, blackMat);
    eye.position.set(side * 0.05, 0.415, 0.126);
    visual.add(eye);
  }

  // Sayap mungil (flippers)
  const wingGeo = getSharedGeometry('pg-wing', () => new THREE.SphereGeometry(0.055, 10, 8));
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, blackMat);
    wing.scale.set(0.45, 1.85, 0.95);
    wing.position.set(side * 0.165, 0.23, 0.01);
    wing.rotation.z = side * 0.32;
    visual.add(wing);
  }

  // Syal & topi beanie sesuai warna pilihan
  const scarf = new THREE.Mesh(
    getSharedGeometry('pg-scarf', () => new THREE.TorusGeometry(0.118, 0.025, 8, 16)),
    accentMat
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.335, 0.01);
  visual.add(scarf);

  const beanie = new THREE.Mesh(
    getSharedGeometry('pg-beanie', () => new THREE.SphereGeometry(0.106, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    accentMat
  );
  beanie.position.set(0, 0.468, 0.005);
  visual.add(beanie);

  const pom = new THREE.Mesh(
    getSharedGeometry('pg-pom', () => new THREE.SphereGeometry(0.032, 8, 8)),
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
  const noseMat = getColorMaterial('#221f1c', { roughness: 0.3, metalness: 0.1 });
  const accentMat = getColorMaterial(color, { roughness: 0.55, metalness: 0.08 });

  // 4 kaki super pendek ala corgi (alas tepat di y = 0)
  const legGeo = getSharedGeometry('cg-leg', () => new THREE.CylinderGeometry(0.036, 0.034, 0.095, 8));
  for (const [lx, lz] of [
    [-0.088, 0.135],
    [0.088, 0.135],
    [-0.088, -0.135],
    [0.088, -0.135],
  ]) {
    const leg = new THREE.Mesh(legGeo, creamMat);
    leg.position.set(lx, 0.048, lz);
    visual.add(leg);
  }

  // Badan loaf panjang & gempal
  const body = new THREE.Mesh(
    getSharedGeometry('cg-body', () => new THREE.CapsuleGeometry(0.128, 0.22, 8, 14)),
    caramelMat
  );
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.175, -0.01);
  visual.add(body);

  // Dada berbulu putih
  const chest = new THREE.Mesh(
    getSharedGeometry('cg-chest', () => new THREE.SphereGeometry(0.118, 12, 10)),
    creamMat
  );
  chest.position.set(0, 0.175, 0.155);
  visual.add(chest);

  // Pantat/ekor bundar lucu khas corgi
  const stub = new THREE.Mesh(
    getSharedGeometry('cg-stub', () => new THREE.SphereGeometry(0.056, 10, 8)),
    creamMat
  );
  stub.position.set(0, 0.21, -0.23);
  visual.add(stub);

  // Syal kerah warna pilihan
  const collar = new THREE.Mesh(
    getSharedGeometry('cg-collar', () => new THREE.TorusGeometry(0.112, 0.025, 8, 16)),
    accentMat
  );
  collar.rotation.x = Math.PI / 2 - 0.35;
  collar.position.set(0, 0.25, 0.145);
  visual.add(collar);

  // Kepala bulat
  const head = new THREE.Mesh(
    getSharedGeometry('cg-head', () => new THREE.SphereGeometry(0.132, 14, 12)),
    caramelMat
  );
  head.position.set(0, 0.33, 0.185);
  visual.add(head);

  // Moncong putih
  const snout = new THREE.Mesh(
    getSharedGeometry('cg-snout', () => new THREE.SphereGeometry(0.068, 10, 10)),
    creamMat
  );
  snout.scale.set(1.15, 0.86, 1.08);
  snout.position.set(0, 0.295, 0.29);
  visual.add(snout);

  // Hidung hitam
  const nose = new THREE.Mesh(
    getSharedGeometry('cg-nose', () => new THREE.SphereGeometry(0.024, 8, 8)),
    noseMat
  );
  nose.position.set(0, 0.312, 0.358);
  visual.add(nose);

  // Mata
  const eyeGeo = getSharedGeometry('cg-eye', () => new THREE.SphereGeometry(0.017, 8, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, noseMat);
    eye.position.set(side * 0.056, 0.352, 0.295);
    visual.add(eye);
  }

  // Telinga segitiga besar tegak khas corgi
  const earGeo = getSharedGeometry('cg-ear', () => new THREE.ConeGeometry(0.052, 0.145, 7));
  const innerEarGeo = getSharedGeometry('cg-ear-in', () => new THREE.ConeGeometry(0.028, 0.095, 6));
  const innerEarMat = getColorMaterial('#f2c6c2', { roughness: 0.78, metalness: 0.0 });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, caramelMat);
    ear.position.set(side * 0.095, 0.46, 0.165);
    ear.rotation.z = side * -0.28;
    visual.add(ear);

    const inner = new THREE.Mesh(innerEarGeo, innerEarMat);
    inner.position.set(side * 0.092, 0.452, 0.185);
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

export function buildOrnamentVisual(type, color) {
  if (type === 'snowman') return buildSnowmanVisual(color);
  if (type === 'carrot') return buildCarrotVisual(color);
  if (type === 'reindeer') return buildReindeerVisual(color);
  if (type === 'penguin') return buildPenguinVisual(color);
  if (type === 'corgi') return buildCorgiVisual(color);

  const visual = new THREE.Group();
  const goldMat = getGoldMaterial();
  const whiteMat = getWhiteMaterial();

  if (type === 'star') {
    const starGeo = getSharedGeometry('star', createStarShapeGeo);
    const star = new THREE.Mesh(
      starGeo,
      getColorMaterial(color, { roughness: 0.22, metalness: 0.65, emissive: 0.25 })
    );
    star.rotation.z = Math.PI;
    visual.add(star);
    return {
      visual,
      hangerY: 0.18,
      treeYOffset: 0,
      groundYOffset: 0.18,
      visualCenterY: 0,
      hitRadius: 0.24,
    };
  }

  if (type === 'candy') {
    const stickGeo = getSharedGeometry('candy-stick', () => new THREE.CylinderGeometry(0.048, 0.048, 0.25, 12));
    const stick = new THREE.Mesh(stickGeo, getColorMaterial(color, { roughness: 0.25, metalness: 0.08 }));
    stick.rotation.z = 0.32;
    visual.add(stick);

    const stripeGeo = getSharedGeometry('candy-stripe', () => new THREE.TorusGeometry(0.051, 0.011, 6, 14));
    for (const offset of [-0.06, 0, 0.06]) {
      const stripe = new THREE.Mesh(stripeGeo, whiteMat);
      stripe.position.set(offset * -0.32, offset, 0);
      stripe.rotation.x = Math.PI / 2;
      stripe.rotation.y = 0.35;
      visual.add(stripe);
    }

    const hookGeo = getSharedGeometry(
      'candy-hook',
      () => new THREE.TorusGeometry(0.065, 0.036, 8, 12, Math.PI)
    );
    const hook = new THREE.Mesh(hookGeo, getColorMaterial(color, { roughness: 0.25, metalness: 0.08 }));
    hook.position.set(-0.095, 0.11, 0);
    hook.rotation.z = 0.35;
    visual.add(hook);

    return {
      visual,
      hangerY: 0.18,
      treeYOffset: 0,
      groundYOffset: 0.14,
      visualCenterY: 0,
      hitRadius: 0.24,
    };
  }

  if (type === 'bell') {
    const bellGeo = getSharedGeometry('bell', createBellGeo);
    const bell = new THREE.Mesh(
      bellGeo,
      getColorMaterial(color, { roughness: 0.24, metalness: 0.72, emissive: 0.12 })
    );
    visual.add(bell);

    const clapperGeo = getSharedGeometry('bell-clapper', () => new THREE.SphereGeometry(0.038, 10, 10));
    const clapper = new THREE.Mesh(clapperGeo, goldMat);
    clapper.position.y = -0.125;
    visual.add(clapper);

    return {
      visual,
      hangerY: 0.18,
      treeYOffset: 0,
      groundYOffset: 0.16,
      visualCenterY: 0,
      hitRadius: 0.24,
    };
  }

  if (type === 'gift') {
    const boxGeo = getSharedGeometry('gift-box', () => new THREE.BoxGeometry(0.24, 0.24, 0.24));
    const box = new THREE.Mesh(boxGeo, getColorMaterial(color, { roughness: 0.35, metalness: 0.12 }));
    visual.add(box);

    const ribbonXGeo = getSharedGeometry('gift-rx', () => new THREE.BoxGeometry(0.252, 0.252, 0.052));
    const ribbonZGeo = getSharedGeometry('gift-rz', () => new THREE.BoxGeometry(0.052, 0.252, 0.252));
    visual.add(new THREE.Mesh(ribbonXGeo, goldMat));
    visual.add(new THREE.Mesh(ribbonZGeo, goldMat));

    return {
      visual,
      hangerY: 0.18,
      treeYOffset: 0,
      groundYOffset: 0.12,
      visualCenterY: 0,
      hitRadius: 0.25,
    };
  }

  // default: bauble
  const sphereGeo = getSharedGeometry('bauble', () => new THREE.SphereGeometry(0.155, 18, 18));
  const sphere = new THREE.Mesh(
    sphereGeo,
    getColorMaterial(color, { roughness: 0.18, metalness: 0.52, emissive: 0.18 })
  );
  visual.add(sphere);

  const capGeo = getSharedGeometry('bauble-cap', () => new THREE.CylinderGeometry(0.046, 0.055, 0.055, 12));
  const cap = new THREE.Mesh(capGeo, goldMat);
  cap.position.y = 0.145;
  visual.add(cap);

  return {
    visual,
    hangerY: 0.18,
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
  const built = buildOrnamentVisual(ornament.ornament_type, ornament.color);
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
