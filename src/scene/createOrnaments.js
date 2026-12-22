import * as THREE from 'three';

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

function buildOrnamentVisual(type, color) {
  const visual = new THREE.Group();
  const goldMat = getGoldMaterial();
  const whiteMat = getWhiteMaterial();

  const hangerGeo = getSharedGeometry('hanger', () => new THREE.TorusGeometry(0.036, 0.009, 6, 12));
  const hanger = new THREE.Mesh(hangerGeo, goldMat);
  hanger.position.y = 0.18;
  visual.add(hanger);

  if (type === 'star') {
    const starGeo = getSharedGeometry('star', createStarShapeGeo);
    const star = new THREE.Mesh(
      starGeo,
      getColorMaterial(color, { roughness: 0.22, metalness: 0.65, emissive: 0.25 })
    );
    star.rotation.z = Math.PI;
    visual.add(star);
  } else if (type === 'candy') {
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
  } else if (type === 'bell') {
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
  } else if (type === 'gift') {
    const boxGeo = getSharedGeometry('gift-box', () => new THREE.BoxGeometry(0.22, 0.22, 0.22));
    const box = new THREE.Mesh(boxGeo, getColorMaterial(color, { roughness: 0.35, metalness: 0.12 }));
    visual.add(box);

    const ribbonXGeo = getSharedGeometry('gift-rx', () => new THREE.BoxGeometry(0.232, 0.232, 0.048));
    const ribbonZGeo = getSharedGeometry('gift-rz', () => new THREE.BoxGeometry(0.048, 0.232, 0.232));
    visual.add(new THREE.Mesh(ribbonXGeo, goldMat));
    visual.add(new THREE.Mesh(ribbonZGeo, goldMat));
  } else {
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
  }

  return visual;
}

export function createOrnamentMesh(ornament) {
  const group = new THREE.Group();
  const visual = buildOrnamentVisual(ornament.ornament_type, ornament.color);
  group.add(visual);

  // Invisible slightly larger hit sphere agar mudah diklik/digeser
  const hitGeo = getSharedGeometry('hit-sphere', () => new THREE.SphereGeometry(0.24, 8, 8));
  const hitMat = getSharedGeometry('hit-mat', () => new THREE.MeshBasicMaterial({ visible: false }));
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  group.add(hitMesh);

  group.position.set(ornament.x, ornament.y, ornament.z);
  group.lookAt(ornament.x * 2, ornament.y, ornament.z * 2);

  group.userData.ornamentId = ornament.id;
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.ornamentId = ornament.id;
    }
  });

  return group;
}

export function createSelectionHalo() {
  const geo = new THREE.TorusGeometry(0.29, 0.024, 10, 28);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffdf73,
    transparent: true,
    opacity: 0.9,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.visible = false;
  return ring;
}
