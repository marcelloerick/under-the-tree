import * as THREE from 'three';
import { TREE_BOUNDS } from '../config/constants.js';
import { getTreeRadiusAtY } from './treeMath.js';

function createStarTopperGeometry() {
  const shape = new THREE.Shape();
  const spikes = 5;
  const outerR = 0.48;
  const innerR = 0.2;

  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createFoliageCone(radius, height, radialSegments, colorHex, seed) {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, 4);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.08) {
      const angle = Math.atan2(z, x);
      const ridge =
        Math.sin(angle * 7 + seed) * 0.09 +
        Math.cos(angle * 13 - seed * 1.7) * 0.05;
      const factor = 1 + ridge;
      const droop = y < -height * 0.3 ? Math.sin(angle * 7 + seed) * 0.06 : 0;
      pos.setXYZ(i, x * factor, y + droop, z * factor);
    }
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.82,
    metalness: 0.04,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSnowRimRing(radius, yPos) {
  const geo = new THREE.TorusGeometry(radius * 0.94, 0.055, 6, 20);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    pos.setY(i, pos.getY(i) + Math.sin(angle * 7) * 0.04);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fb,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.65,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yPos;
  return mesh;
}

export function createTree(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // Batang pohon kayu hangat
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4e3322,
    roughness: 0.92,
    metalness: 0.0,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 14), trunkMat);
  trunk.position.y = 0.675;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Lapisan daun pinus bertingkat (5 tingkat)
  const tiers = [
    { radius: 2.38, height: 1.9, y: 1.82, color: 0x133a27, segs: 16, seed: 0.2 },
    { radius: 2.02, height: 1.75, y: 2.68, color: 0x16442e, segs: 15, seed: 1.1 },
    { radius: 1.62, height: 1.58, y: 3.55, color: 0x194b33, segs: 14, seed: 2.3 },
    { radius: 1.2, height: 1.38, y: 4.38, color: 0x1c5237, segs: 13, seed: 3.5 },
    { radius: 0.78, height: 1.22, y: 5.18, color: 0x205b3e, segs: 12, seed: 4.7 },
  ];

  for (const tier of tiers) {
    const cone = createFoliageCone(tier.radius, tier.height, tier.segs, tier.color, tier.seed);
    cone.position.y = tier.y;
    group.add(cone);

    const snowRim = createSnowRimRing(tier.radius * 0.88, tier.y - tier.height * 0.42);
    group.add(snowRim);
  }

  // Bintang puncak bercahaya
  const starGeo = createStarTopperGeometry();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffd76a,
    emissive: 0xffb32c,
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.78,
  });
  const starTopper = new THREE.Mesh(starGeo, starMat);
  starTopper.position.y = 6.22;
  starTopper.rotation.z = Math.PI;
  group.add(starTopper);

  const starLight = new THREE.PointLight(0xffcf6e, 10, 9, 1.8);
  starLight.position.set(0, 6.25, 0);
  group.add(starLight);

  // Untaian lampu hangat (fairy lights) spiral di sekeliling pohon
  const lightCount = 120;
  const lightColors = [0xffe194, 0xffc86b, 0xfff3c9, 0xff9f68, 0xa8e6cf];
  const lightGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const lights = [];

  for (let i = 0; i < lightCount; i++) {
    const t = i / (lightCount - 1);
    const y = TREE_BOUNDS.minY + 0.05 + t * (TREE_BOUNDS.maxY - TREE_BOUNDS.minY - 0.15);
    const angle = t * Math.PI * 16;
    const radius = getTreeRadiusAtY(y) + 0.05;
    const color = lightColors[i % lightColors.length];

    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(lightGeo, mat);
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    group.add(bulb);
    lights.push({
      mat,
      phase: i * 0.73,
      speed: 1.8 + (i % 5) * 0.35,
    });
  }

  // Mesh kerucut tak terlihat untuk raycasting saat menggeser ornamen
  const colliderHeight = TREE_BOUNDS.maxY - TREE_BOUNDS.minY;
  const colliderGeo = new THREE.CylinderGeometry(
    TREE_BOUNDS.topRadius + TREE_BOUNDS.surfaceOffset,
    TREE_BOUNDS.baseRadius + TREE_BOUNDS.surfaceOffset,
    colliderHeight,
    32,
    1,
    false
  );
  const colliderMat = new THREE.MeshBasicMaterial({
    visible: false,
    transparent: true,
    opacity: 0,
  });
  const colliderMesh = new THREE.Mesh(colliderGeo, colliderMat);
  colliderMesh.position.y = TREE_BOUNDS.minY + colliderHeight / 2;
  colliderMesh.name = 'tree-collider';
  group.add(colliderMesh);

  function update(elapsedTime) {
    // Rotasi dan naik-turun lembut bintang puncak
    starTopper.rotation.y = elapsedTime * 0.45;
    starTopper.position.y = 6.22 + Math.sin(elapsedTime * 1.6) * 0.04;
    starMat.emissiveIntensity = 1.15 + Math.sin(elapsedTime * 2.2) * 0.22;
    starLight.intensity = 9.5 + Math.sin(elapsedTime * 2.2) * 1.8;

    // Kerlip lampu hangat
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      l.mat.emissiveIntensity = 0.72 + (Math.sin(elapsedTime * l.speed + l.phase) * 0.5 + 0.5) * 0.95;
    }
  }

  return { group, colliderMesh, update };
}
