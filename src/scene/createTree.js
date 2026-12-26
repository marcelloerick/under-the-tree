import * as THREE from 'three';
import { TREE_BOUNDS, TREE_TIERS } from '../config/constants.js';
import { getTreeRadiusAtY } from './treeMath.js';
import { applySubsurfaceScattering } from './graphics/materialEnhancements.js';
import { ensureUv2ForAO } from './graphics/lightingAndGI.js';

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

function createFoliageCone(radius, height, radialSegments, colorHex, seed, textures = null) {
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
  ensureUv2ForAO(geo);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.82,
    metalness: 0.04,
    flatShading: true,
    aoMap: textures?.aoNoise || null,
    aoMapIntensity: textures?.aoNoise ? 0.25 : 0,
  });
  applySubsurfaceScattering(mat, {
    sssColor: 0x3b8f55,
    distortion: 0.24,
    power: 2.3,
    scale: 0.35,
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

export function createTree(scene, textures = null) {
  const group = new THREE.Group();
  scene.add(group);

  // Batang pohon kayu hangat dengan tekstur kulit kayu prosedural
  const trunkMat = new THREE.MeshStandardMaterial({
    color: textures?.barkAlbedo ? 0xffffff : 0x4e3322,
    map: textures?.barkAlbedo || null,
    normalMap: textures?.barkNormal || null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.0,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 14), trunkMat);
  trunk.position.y = 0.675;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const foliageMeshes = [];
  const treeHighlightGroup = new THREE.Group();
  treeHighlightGroup.visible = false;
  const treeHighlightMat = new THREE.MeshBasicMaterial({
    color: 0xffeab8,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const frondGeo = textures?.foliageAlpha ? new THREE.PlaneGeometry(0.62, 0.56) : null;
  const frondMat = textures?.foliageAlpha
    ? new THREE.MeshStandardMaterial({
        color: 0x1d5836,
        alphaMap: textures.foliageAlpha,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.84,
        metalness: 0.02,
      })
    : null;
  if (frondMat) {
    applySubsurfaceScattering(frondMat, {
      sssColor: 0x4ea86a,
      distortion: 0.28,
      power: 2.0,
      scale: 0.42,
    });
  }

  for (const tier of TREE_TIERS) {
    const cone = createFoliageCone(
      tier.radius,
      tier.height,
      tier.segs,
      tier.color,
      tier.seed,
      textures
    );
    cone.position.y = tier.y;
    group.add(cone);
    foliageMeshes.push(cone);

    // Ranting jarum alpha-masked dekoratif di tepian tiap tingkat daun
    if (frondGeo && frondMat) {
      const frondCount = Math.max(6, Math.round(tier.radius * 4.5));
      for (let f = 0; f < frondCount; f++) {
        const angle = (f / frondCount) * Math.PI * 2 + tier.seed * 0.4;
        const r = tier.radius * 0.86;
        const card = new THREE.Mesh(frondGeo, frondMat);
        card.position.set(
          Math.cos(angle) * r,
          tier.y - tier.height * 0.4,
          Math.sin(angle) * r
        );
        card.rotation.set(0.75, -angle + Math.PI * 0.5, (f % 2 === 0 ? 1 : -1) * 0.14);
        card.scale.setScalar(0.75 + tier.radius * 0.18);
        card.castShadow = true;
        group.add(card);
      }
    }

    // Shell highlight transparan sangat lembut saat mode geser aktif
    const shell = new THREE.Mesh(cone.geometry, treeHighlightMat);
    shell.position.copy(cone.position);
    shell.scale.setScalar(1.018);
    treeHighlightGroup.add(shell);

    const snowRim = createSnowRimRing(tier.radius * 0.88, tier.y - tier.height * 0.42);
    group.add(snowRim);
  }
  group.add(treeHighlightGroup);

  // Pastikan matrix world terbaru agar raycasting permukaan daun akurat
  group.updateMatrixWorld(true);

  const surfaceRaycaster = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3();
  const rayDir = new THREE.Vector3();

  function sampleFoliageSurface(y, angle, outwardOffset = 0.018) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    rayOrigin.set(cos * 4.5, y, sin * 4.5);
    rayDir.set(-cos, 0, -sin);
    surfaceRaycaster.set(rayOrigin, rayDir);

    const hits = surfaceRaycaster.intersectObjects(foliageMeshes, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      return new THREE.Vector3(pt.x + cos * outwardOffset, pt.y, pt.z + sin * outwardOffset);
    }

    const fallbackR = getTreeRadiusAtY(y) + outwardOffset;
    return new THREE.Vector3(cos * fallbackR, y, sin * fallbackR);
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

  // Untaian kabel lampu hijau gelap menempel persis mengikuti kontur daun pinus
  const wireSampleCount = 240;
  const startY = 1.02;
  const endY = 5.52;
  const turns = 8.5;
  const wirePoints = [];

  for (let i = 0; i < wireSampleCount; i++) {
    const t = i / (wireSampleCount - 1);
    const angle = t * Math.PI * 2 * turns;
    const swag = -Math.abs(Math.sin(angle * 3.5)) * 0.055;
    const y = Math.max(0.98, startY + t * (endY - startY) + swag);
    wirePoints.push(sampleFoliageSurface(y, angle, 0.02));
  }

  const wireCurve = new THREE.CatmullRomCurve3(wirePoints);
  const wireGeo = new THREE.TubeGeometry(wireCurve, 260, 0.013, 5, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x10291b,
    roughness: 0.85,
    metalness: 0.08,
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  group.add(wireMesh);

  // Soket & bohlam mini berbentuk tetesan air (teardrop) yang menempel pada kabel
  const socketGeo = new THREE.CylinderGeometry(0.014, 0.017, 0.032, 6);
  const socketMat = new THREE.MeshStandardMaterial({
    color: 0x13301f,
    roughness: 0.78,
    metalness: 0.06,
  });

  const bulbProfile = [
    new THREE.Vector2(0.012, 0.0),
    new THREE.Vector2(0.019, 0.012),
    new THREE.Vector2(0.028, 0.028),
    new THREE.Vector2(0.025, 0.044),
    new THREE.Vector2(0.015, 0.058),
    new THREE.Vector2(0.004, 0.066),
    new THREE.Vector2(0.0, 0.068),
  ];
  const bulbGeo = new THREE.LatheGeometry(bulbProfile, 10);

  const lightPalette = [0xffe19c, 0xfff3cf, 0xffc168, 0xffd27d, 0xff8c69, 0xffe9b5];
  const bulbMaterialPool = [];
  for (let p = 0; p < 15; p++) {
    const color = lightPalette[p % lightPalette.length];
    bulbMaterialPool.push({
      mat: new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.4,
        roughness: 0.16,
        metalness: 0.05,
      }),
      phase: p * 1.37,
      speed: 1.55 + (p % 5) * 0.32,
    });
  }

  const bulbCount = 138;
  const upAxis = new THREE.Vector3(0, 1, 0);
  const bulbDir = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpPos = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();

  const socketInstanced = new THREE.InstancedMesh(socketGeo, socketMat, bulbCount);
  socketInstanced.name = 'treeLightSockets';
  const bulbMatricesByPool = bulbMaterialPool.map(() => []);

  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.5) / bulbCount;
    const wirePos = wireCurve.getPointAt(u);

    const outLen = Math.hypot(wirePos.x, wirePos.z) || 1;
    const outX = wirePos.x / outLen;
    const outZ = wirePos.z / outLen;
    const droop = -0.45 + Math.sin(i * 2.13) * 0.14;
    const sway = Math.cos(i * 3.17) * 0.18;
    bulbDir
      .set(outX - outZ * sway, droop, outZ + outX * sway)
      .normalize();

    tmpQuat.setFromUnitVectors(upAxis, bulbDir);

    tmpPos.copy(wirePos).addScaledVector(bulbDir, 0.012);
    tmpMat.compose(tmpPos, tmpQuat, tmpScale);
    socketInstanced.setMatrixAt(i, tmpMat);

    tmpPos.copy(wirePos).addScaledVector(bulbDir, 0.026);
    tmpMat.compose(tmpPos, tmpQuat, tmpScale);
    bulbMatricesByPool[i % bulbMaterialPool.length].push(tmpMat.clone());
  }
  socketInstanced.instanceMatrix.needsUpdate = true;
  group.add(socketInstanced);

  bulbMaterialPool.forEach((entry, p) => {
    const mats = bulbMatricesByPool[p];
    if (!mats.length) return;
    const inst = new THREE.InstancedMesh(bulbGeo, entry.mat, mats.length);
    inst.name = `treeLightBulbs_${p}`;
    for (let j = 0; j < mats.length; j++) {
      inst.setMatrixAt(j, mats[j]);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });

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

    // Kerlip hangat & lembut pada pool bohlam mini (menembus ambang HDR bloom 1.25 secara alami)
    for (let i = 0; i < bulbMaterialPool.length; i++) {
      const entry = bulbMaterialPool[i];
      entry.mat.emissiveIntensity =
        0.85 + (Math.sin(elapsedTime * entry.speed + entry.phase) * 0.5 + 0.5) * 1.1;
    }

    if (treeHighlightGroup.visible) {
      treeHighlightMat.opacity = 0.075 + Math.sin(elapsedTime * 2.2) * 0.02;
    }
  }

  function setPlacementHighlight(visible) {
    treeHighlightGroup.visible = Boolean(visible);
  }

  return { group, colliderMesh, foliageMeshes, setPlacementHighlight, update };
}
