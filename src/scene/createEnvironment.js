import * as THREE from 'three';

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

function createBackgroundPine(height, radius) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0d211d,
    roughness: 0.95,
    metalness: 0.0,
  });

  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius * (1 - t * 0.28), height * (0.48 - t * 0.06), 7),
      mat
    );
    cone.position.y = height * (0.28 + t * 0.24);
    group.add(cone);
  }
  return group;
}

export function createEnvironment(scene) {
  scene.background = new THREE.Color(0x060e1c);
  scene.fog = new THREE.FogExp2(0x060e1c, 0.032);

  // Pencahayaan malam yang hangat & lembut
  const hemiLight = new THREE.HemisphereLight(0x5b7db1, 0x1e2d45, 0.72);
  hemiLight.position.set(0, 20, 0);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0xcde0ff, 1.05);
  moonLight.position.set(-9, 14, -10);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 36;
  const shadowSize = 8;
  moonLight.shadow.camera.left = -shadowSize;
  moonLight.shadow.camera.right = shadowSize;
  moonLight.shadow.camera.top = shadowSize;
  moonLight.shadow.camera.bottom = -shadowSize;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  const warmFill = new THREE.PointLight(0xffb56b, 14, 18, 1.6);
  warmFill.position.set(3.8, 3.2, 4.4);
  scene.add(warmFill);

  const warmBack = new THREE.PointLight(0xffc98b, 8, 16, 1.7);
  warmBack.position.set(-3.6, 2.4, -3.6);
  scene.add(warmBack);

  // Bulan sabit/penuh lembut di kejauhan
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xf4f0dc })
  );
  moonMesh.position.set(-16, 15, -24);
  scene.add(moonMesh);

  // Kubah bintang
  const starCount = 550;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.88);
    const radius = 28 + Math.random() * 14;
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

  // Tanah bersalju dengan kontur lembut
  const groundGeo = new THREE.CircleGeometry(30, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 3.2) {
      const wave =
        Math.sin(x * 0.35) * 0.14 +
        Math.cos(z * 0.31) * 0.14 +
        Math.min(1.4, (dist - 3.2) * 0.045);
      posAttr.setY(i, wave);
    }
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xdbe8f5,
    roughness: 0.88,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // Siluet pohon pinus di kejauhan
  const distantTrees = [
    [-11, -10, 4.6, 1.5],
    [-8.5, -13, 5.4, 1.7],
    [10, -11, 4.8, 1.6],
    [13, -8.5, 4.2, 1.4],
    [-14, 3, 4.0, 1.3],
    [14.5, 4, 4.4, 1.4],
    [3.5, -15, 5.0, 1.6],
    [-3.8, -16, 4.2, 1.35],
  ];
  for (const [x, z, h, r] of distantTrees) {
    const pine = createBackgroundPine(h, r);
    pine.position.set(x, 0.15, z);
    scene.add(pine);
  }

  // Kado-kado dekoratif di bawah pohon
  const giftSpecs = [
    { pos: [1.45, 0, 1.15], rot: 0.35, size: [0.68, 0.52, 0.62], box: 0xc93b4b, ribbon: 0xf4c430 },
    { pos: [-1.35, 0, 1.25], rot: -0.4, size: [0.74, 0.44, 0.58], box: 0x265f82, ribbon: 0xf8f9fa },
    { pos: [0.25, 0, 1.72], rot: 0.15, size: [0.54, 0.48, 0.54], box: 0xd9a441, ribbon: 0xb83232 },
    { pos: [-0.45, 0, -1.62], rot: 0.8, size: [0.72, 0.56, 0.65], box: 0x2c6e49, ribbon: 0xe63946 },
    { pos: [1.62, 0, -0.78], rot: -0.65, size: [0.58, 0.42, 0.58], box: 0x7b4c96, ribbon: 0xf4c430 },
    { pos: [-1.72, 0, -0.42], rot: 0.2, size: [0.62, 0.5, 0.52], box: 0xd46a4e, ribbon: 0xfff5e4 },
    { pos: [1.05, 0, 1.62], rot: -0.25, size: [0.42, 0.34, 0.42], box: 0x2ec4b6, ribbon: 0xf8f9fa },
  ];
  for (const spec of giftSpecs) {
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
  const snowCount = 900;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowDrifts = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 28;
    snowPositions[i * 3 + 1] = Math.random() * 14 + 0.2;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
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

  function update(dt, elapsedTime) {
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      pos[idx + 1] -= snowSpeeds[i] * dt;
      pos[idx] += Math.sin(elapsedTime * 0.7 + snowDrifts[i]) * 0.22 * dt;
      pos[idx + 2] += Math.cos(elapsedTime * 0.55 + snowDrifts[i]) * 0.18 * dt;

      if (pos[idx + 1] < 0) {
        pos[idx + 1] = 13.5 + Math.random() * 1.5;
        pos[idx] = (Math.random() - 0.5) * 28;
        pos[idx + 2] = (Math.random() - 0.5) * 28;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // Sedikit kerlip halus pada bintang langit
    starMat.opacity = 0.78 + Math.sin(elapsedTime * 0.9) * 0.12;
  }

  return { update };
}
