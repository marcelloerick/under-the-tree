import * as THREE from 'three';
import { CAMPFIRE_LOG_SEATS } from './placementLayout.js';

function createSoftGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 244, 200, 1)');
  grad.addColorStop(0.35, 'rgba(255, 168, 60, 0.85)');
  grad.addColorStop(1, 'rgba(255, 80, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createNoteTexture(glyph) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.font = 'bold 88px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 208, 92, 0.95)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff5cc';
  ctx.fillText(glyph, size / 2, size / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFlameGeometry(height, radius) {
  const profile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(radius * 0.82, height * 0.14),
    new THREE.Vector2(radius, height * 0.34),
    new THREE.Vector2(radius * 0.68, height * 0.62),
    new THREE.Vector2(radius * 0.25, height * 0.86),
    new THREE.Vector2(0.002, height),
  ];
  return new THREE.LatheGeometry(profile, 8);
}

function createMeltedEarthPatch(radius) {
  const patch = new THREE.Group();

  // Cincin luar salju kotor/lumpur transisi mencair
  const slushGeo = new THREE.CircleGeometry(radius * 1.18, 28);
  slushGeo.rotateX(-Math.PI / 2);
  const sPos = slushGeo.attributes.position;
  for (let i = 1; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    const a = Math.atan2(z, x);
    const jitter = 1 + Math.sin(a * 5 + 0.4) * 0.09 + Math.cos(a * 9 - 0.7) * 0.05;
    sPos.setX(i, x * jitter);
    sPos.setZ(i, z * jitter);
  }
  slushGeo.computeVertexNormals();
  const slushMesh = new THREE.Mesh(
    slushGeo,
    new THREE.MeshStandardMaterial({
      color: 0x6b5c50,
      roughness: 0.96,
      metalness: 0.02,
      transparent: true,
      opacity: 0.78,
    })
  );
  slushMesh.position.y = 0.008;
  slushMesh.receiveShadow = true;
  patch.add(slushMesh);

  // Tanah hangat gelap di bawah api unggun yang sudah mencair bersih
  const dirtGeo = new THREE.CircleGeometry(radius * 0.92, 24);
  dirtGeo.rotateX(-Math.PI / 2);
  const dPos = dirtGeo.attributes.position;
  for (let i = 1; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const z = dPos.getZ(i);
    const a = Math.atan2(z, x);
    const jitter = 1 + Math.sin(a * 4 - 0.8) * 0.08 + Math.cos(a * 7 + 1.1) * 0.05;
    dPos.setX(i, x * jitter);
    dPos.setZ(i, z * jitter);
  }
  dirtGeo.computeVertexNormals();
  const dirtMesh = new THREE.Mesh(
    dirtGeo,
    new THREE.MeshStandardMaterial({
      color: 0x3a2b20,
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  dirtMesh.position.y = 0.012;
  dirtMesh.receiveShadow = true;
  patch.add(dirtMesh);

  return patch;
}

function createLogSeat(logSpec) {
  const seatGroup = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x4d3221,
    roughness: 0.94,
    metalness: 0.02,
  });
  const cutWoodMat = new THREE.MeshStandardMaterial({
    color: 0x9c6e46,
    roughness: 0.84,
    metalness: 0.02,
  });

  // 2 tunggul kaki kayu pendek bertumpu di tanah
  const stumpGeo = new THREE.CylinderGeometry(0.11, 0.13, logSpec.seatY - 0.06, 9);
  for (const sx of [-logSpec.width * 0.34, logSpec.width * 0.34]) {
    const stump = new THREE.Mesh(stumpGeo, barkMat);
    stump.position.set(sx, (logSpec.seatY - 0.06) / 2, 0);
    stump.castShadow = true;
    stump.receiveShadow = true;
    seatGroup.add(stump);
  }

  // Batang kayu duduk horizontal
  const beamGeo = new THREE.CylinderGeometry(0.14, 0.145, logSpec.width, 10);
  beamGeo.rotateZ(Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, barkMat);
  beam.position.y = logSpec.seatY - 0.11;
  beam.castShadow = true;
  beam.receiveShadow = true;
  seatGroup.add(beam);

  // Permukaan papan potong rata berwarna kayu terang di atas batang (seatY)
  const topPlank = new THREE.Mesh(
    new THREE.BoxGeometry(logSpec.width * 0.98, 0.045, logSpec.depth * 0.86),
    cutWoodMat
  );
  topPlank.position.y = logSpec.seatY - 0.022;
  topPlank.castShadow = true;
  topPlank.receiveShadow = true;
  seatGroup.add(topPlank);

  // Penutup ujung serat kayu kiri/kanan
  const capGeo = new THREE.CircleGeometry(0.135, 10);
  const leftCap = new THREE.Mesh(capGeo, cutWoodMat);
  leftCap.position.set(-logSpec.width / 2 - 0.002, logSpec.seatY - 0.11, 0);
  leftCap.rotation.y = -Math.PI / 2;
  seatGroup.add(leftCap);
  const rightCap = new THREE.Mesh(capGeo, cutWoodMat);
  rightCap.position.set(logSpec.width / 2 + 0.002, logSpec.seatY - 0.11, 0);
  rightCap.rotation.y = Math.PI / 2;
  seatGroup.add(rightCap);

  // Collider dudukan kayu agar ornamen bisa ikut ditaruh di bangku kayu api unggun
  const colliderGeo = new THREE.PlaneGeometry(logSpec.width - 0.18, logSpec.depth - 0.08);
  colliderGeo.rotateX(-Math.PI / 2);
  const colliderMesh = new THREE.Mesh(
    colliderGeo,
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  colliderMesh.position.y = logSpec.seatY;
  colliderMesh.name = `campfire-log-collider-${logSpec.id}`;
  colliderMesh.userData = {
    placementZone: 'bench',
    surfaceY: logSpec.seatY,
    benchId: logSpec.id,
    rotationY: logSpec.rotationY,
  };
  seatGroup.add(colliderMesh);

  seatGroup.position.set(logSpec.x, 0, logSpec.z);
  seatGroup.rotation.y = logSpec.rotationY;

  return { group: seatGroup, colliderMesh };
}

export function createStoneCampfire(spec) {
  const rootGroup = new THREE.Group();
  const group = new THREE.Group();
  const baseY = spec.surfaceY ?? 0.01;

  // Tanah mencair tepat di bawah api unggun (tanpa jalan batu!)
  const meltedPatch = createMeltedEarthPatch(1.55);
  meltedPatch.position.set(spec.x, 0, spec.z);
  rootGroup.add(meltedPatch);

  // 2 tempat duduk dari batang kayu di sekeliling api unggun
  const seatColliders = [];
  for (const logSpec of CAMPFIRE_LOG_SEATS) {
    const seat = createLogSeat(logSpec);
    rootGroup.add(seat.group);
    seatColliders.push(seat.colliderMesh);
  }

  rootGroup.add(group);

  // 1. Lingkaran 10 batu alam (fieldstones)
  const stonePalette = [0x4c535e, 0x5d646f, 0x3f454e, 0x6a6c70, 0x534f4c];
  const stoneMats = stonePalette.map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.92,
        metalness: 0.04,
        flatShading: true,
      })
  );
  const stoneCount = 10;
  const ringR = 0.56;
  const stoneGeo = new THREE.DodecahedronGeometry(0.155, 0);

  for (let i = 0; i < stoneCount; i++) {
    const angle = (i / stoneCount) * Math.PI * 2;
    const stone = new THREE.Mesh(stoneGeo, stoneMats[i % stoneMats.length]);
    const sx = 1.05 + Math.sin(i * 2.3) * 0.18;
    const sy = 0.72 + Math.cos(i * 3.1) * 0.14;
    const sz = 0.95 + Math.sin(i * 1.7) * 0.16;
    stone.scale.set(sx, sy, sz);
    stone.position.set(
      Math.cos(angle) * ringR,
      0.155 * sy * 0.65,
      Math.sin(angle) * ringR
    );
    stone.rotation.set(i * 0.4, angle + i * 0.7, i * 0.25);
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // 2. Hamparan bara api merah-oranye menyala
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x331914,
    emissive: 0xff4510,
    emissiveIntensity: 1.8,
    roughness: 0.9,
    metalness: 0.02,
  });
  const emberBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.48, 0.07, 12),
    emberMat
  );
  emberBed.position.y = 0.035;
  group.add(emberBed);

  // 3. Kayu bakar bertumpu rapi di atas bara (2 alas mendatar + 5 teepee miring ke tengah)
  const logMat = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.95,
    metalness: 0.02,
  });
  const upAxis = new THREE.Vector3(0, 1, 0);

  function addLogBetween(start, end, radiusTop = 0.044, radiusBottom = 0.058) {
    const dir = new THREE.Vector3().subVectors(end, start);
    const length = dir.length();
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 7),
      logMat
    );
    log.position.copy(start).add(end).multiplyScalar(0.5);
    log.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    log.castShadow = true;
    log.receiveShadow = true;
    group.add(log);
  }

  // 2 kayu alas mendatar di atas hamparan bara
  addLogBetween(new THREE.Vector3(-0.32, 0.08, -0.08), new THREE.Vector3(0.32, 0.08, 0.08), 0.048, 0.052);
  addLogBetween(new THREE.Vector3(-0.08, 0.085, 0.32), new THREE.Vector3(0.08, 0.085, -0.32), 0.048, 0.052);

  // 5 kayu teepee: ujung bawah menancap rapi di dalam cincin batu, ujung atas condong ke pusat api
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.25;
    const start = new THREE.Vector3(Math.cos(angle) * 0.34, 0.05, Math.sin(angle) * 0.34);
    const end = new THREE.Vector3(Math.cos(angle) * -0.05, 0.36, Math.sin(angle) * -0.05);
    addLogBetween(start, end, 0.04, 0.056);
  }

  // 4. 7 lidah api 3D berlapis yang bergoyang & berkobar hidup
  const flameSpecs = [
    { x: 0, z: 0, h: 0.86, r: 0.18, color: 0xff7a1a, emissive: 0xff6a00, intensity: 2.35, speed: 5.4, phase: 0.0 },
    { x: 0.01, z: 0.01, h: 0.56, r: 0.115, color: 0xfff08a, emissive: 0xffdd57, intensity: 2.55, speed: 6.8, phase: 1.2 },
    { x: -0.14, z: 0.08, h: 0.6, r: 0.125, color: 0xff3b0a, emissive: 0xff3b0a, intensity: 2.0, speed: 4.9, phase: 2.4 },
    { x: 0.15, z: -0.06, h: 0.62, r: 0.125, color: 0xff6212, emissive: 0xff5208, intensity: 2.15, speed: 5.8, phase: 3.1 },
    { x: 0.08, z: 0.14, h: 0.5, r: 0.11, color: 0xffa629, emissive: 0xff8c1a, intensity: 2.25, speed: 6.2, phase: 4.3 },
    { x: -0.1, z: -0.13, h: 0.54, r: 0.115, color: 0xff4c0d, emissive: 0xff4105, intensity: 1.95, speed: 4.6, phase: 5.1 },
    { x: 0.02, z: -0.04, h: 0.42, r: 0.09, color: 0xfff6b8, emissive: 0xffe47a, intensity: 2.4, speed: 7.4, phase: 0.7 },
  ];

  const flames = flameSpecs.map((f) => {
    const geo = createFlameGeometry(f.h, f.r);
    const mat = new THREE.MeshStandardMaterial({
      color: f.color,
      emissive: f.emissive,
      emissiveIntensity: f.intensity,
      roughness: 0.3,
      metalness: 0.0,
      transparent: true,
      opacity: 0.92,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(f.x, 0.1, f.z);
    group.add(mesh);
    return { mesh, mat, base: f };
  });

  // 5. Percikan bara api (sparks) naik perlahan ke langit
  const sparkCount = 18;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkSpeeds = new Float32Array(sparkCount);
  const sparkPhases = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    const angle = (i / sparkCount) * Math.PI * 2;
    const rad = Math.random() * 0.25;
    sparkPositions[i * 3] = Math.cos(angle) * rad;
    sparkPositions[i * 3 + 1] = 0.25 + Math.random() * 1.4;
    sparkPositions[i * 3 + 2] = Math.sin(angle) * rad;
    sparkSpeeds[i] = 0.42 + Math.random() * 0.55;
    sparkPhases[i] = Math.random() * Math.PI * 2;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.11,
    map: createSoftGlowTexture(),
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffb84d,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparks);

  // 6. Cahaya api unggun hangat berkedip menerangi batu & pohon sekitar
  const fireLight = new THREE.PointLight(0xff7d2b, 15, 13, 1.6);
  fireLight.position.set(0, 0.85, 0);
  group.add(fireLight);

  group.position.set(spec.x, baseY, spec.z);

  function update(dt, elapsedTime) {
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      const waveA = Math.sin(elapsedTime * f.base.speed + f.base.phase);
      const waveB = Math.cos(elapsedTime * (f.base.speed * 1.37) + f.base.phase * 1.7);
      f.mesh.scale.set(
        1 + waveB * 0.12,
        1 + waveA * 0.22 + waveB * 0.08,
        1 - waveB * 0.12
      );
      f.mesh.rotation.z = waveA * 0.16;
      f.mesh.rotation.x = waveB * 0.14;
      f.mat.emissiveIntensity = f.base.intensity + waveA * 0.35;
    }

    emberMat.emissiveIntensity = 1.65 + Math.sin(elapsedTime * 3.8) * 0.28;
    fireLight.intensity =
      14.5 +
      Math.sin(elapsedTime * 7.2) * 2.4 +
      Math.cos(elapsedTime * 11.7) * 1.1;

    const pos = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      const idx = i * 3;
      pos[idx + 1] += sparkSpeeds[i] * dt;
      pos[idx] += Math.sin(elapsedTime * 2.4 + sparkPhases[i]) * 0.18 * dt;
      pos[idx + 2] += Math.cos(elapsedTime * 2.1 + sparkPhases[i]) * 0.18 * dt;

      if (pos[idx + 1] > 1.95) {
        const angle = Math.random() * Math.PI * 2;
        const rad = Math.random() * 0.22;
        pos[idx] = Math.cos(angle) * rad;
        pos[idx + 1] = 0.28;
        pos[idx + 2] = Math.sin(angle) * rad;
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }

  return { group: rootGroup, seatColliders, update };
}

export function createGramophone(spec) {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0x6f4a2e,
    roughness: 0.86,
    metalness: 0.04,
  });
  const mahoganyMat = new THREE.MeshStandardMaterial({
    color: 0x4c2118,
    roughness: 0.45,
    metalness: 0.12,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe8bc4f,
    emissive: 0x9c6e14,
    emissiveIntensity: 0.22,
    roughness: 0.24,
    metalness: 0.86,
  });
  const vinylMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.28,
    metalness: 0.35,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xc93b4b,
    roughness: 0.4,
    metalness: 0.1,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fb,
    roughness: 0.92,
    metalness: 0.0,
  });

  // 1. Meja / kotak kayu oak sederhana sebagai alas
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.62), oakMat);
  crate.position.y = 0.28;
  crate.castShadow = true;
  crate.receiveShadow = true;
  visual.add(crate);

  const crateTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.68), oakMat);
  crateTop.position.y = 0.58;
  crateTop.castShadow = true;
  crateTop.receiveShadow = true;
  visual.add(crateTop);

  // Sedikit salju di sudut peti
  const snowPatch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), snowMat);
  snowPatch.scale.set(1.2, 0.26, 0.95);
  snowPatch.position.set(-0.22, 0.61, 0.22);
  visual.add(snowPatch);

  // 2. Bodi kayu mahoni gramafon antik
  const baseY = 0.61;
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.46), mahoganyMat);
  cabinet.position.y = baseY + 0.1;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  visual.add(cabinet);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.028, 0.49), brassMat);
  trim.position.y = baseY + 0.014;
  visual.add(trim);

  // Engkol samping kuningan
  const crankArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), brassMat);
  crankArm.rotation.z = Math.PI / 2;
  crankArm.position.set(0.29, baseY + 0.11, 0);
  visual.add(crankArm);
  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.065, 8), mahoganyMat);
  crankKnob.rotation.x = Math.PI / 2;
  crankKnob.position.set(0.36, baseY + 0.11, 0.03);
  visual.add(crankKnob);

  // 3. Piringan hitam (vinyl) yang berputar
  const platterPivot = new THREE.Group();
  platterPivot.position.set(0, baseY + 0.215, 0);
  visual.add(platterPivot);

  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.022, 24), vinylMat);
  platter.castShadow = true;
  platterPivot.add(platter);

  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.026, 16), labelMat);
  platterPivot.add(label);

  // Garis kecil pada label agar putaran piringan jelas terlihat
  const spinMark = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.01), brassMat);
  spinMark.position.x = 0.032;
  platterPivot.add(spinMark);

  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.048, 8), brassMat);
  spindle.position.y = 0.018;
  platterPivot.add(spindle);

  // 4. Lengan jarum (tonearm) yang terangkat saat mute
  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(-0.18, baseY + 0.25, -0.17);
  visual.add(tonearmPivot);

  const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.12, 10), brassMat);
  armPost.position.y = -0.02;
  tonearmPivot.add(armPost);

  const armRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 8), brassMat);
  armRod.rotation.z = Math.PI / 2;
  armRod.position.set(0.11, 0.02, 0.08);
  armRod.rotation.y = -0.58;
  tonearmPivot.add(armRod);

  // 5. Corong kuningan besar (flared horn)
  const hornNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, baseY + 0.22, -0.17),
    new THREE.Vector3(-0.22, baseY + 0.42, -0.22),
    new THREE.Vector3(-0.12, baseY + 0.64, -0.12),
    new THREE.Vector3(0.04, baseY + 0.72, 0.02),
  ]);
  const hornNeck = new THREE.Mesh(
    new THREE.TubeGeometry(hornNeckCurve, 18, 0.028, 10, false),
    brassMat
  );
  hornNeck.castShadow = true;
  visual.add(hornNeck);

  const hornProfile = [
    new THREE.Vector2(0.03, 0.0),
    new THREE.Vector2(0.055, 0.12),
    new THREE.Vector2(0.12, 0.26),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.32, 0.44),
  ];
  const hornBellGeo = new THREE.LatheGeometry(hornProfile, 22);
  const hornBellMat = new THREE.MeshStandardMaterial({
    color: 0xf4ca54,
    emissive: 0xa87616,
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const hornBell = new THREE.Mesh(hornBellGeo, hornBellMat);
  hornBell.position.set(0.04, baseY + 0.72, 0.02);
  hornBell.rotation.order = 'YXZ';
  hornBell.rotation.y = 0.2;
  hornBell.rotation.x = 1.15;
  hornBell.castShadow = true;
  visual.add(hornBell);

  // 6. Not balok musik (♪, ♫) mengapung keluar dari corong saat tidak mute
  const noteTextures = [createNoteTexture('♪'), createNoteTexture('♫')];
  const notesGroup = new THREE.Group();
  notesGroup.position.set(0.1, baseY + 0.96, 0.34);
  visual.add(notesGroup);

  const notes = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.SpriteMaterial({
      map: noteTextures[i % noteTextures.length],
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      color: i % 2 === 0 ? 0xffe896 : 0xffd166,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.setScalar(0.34);
    notesGroup.add(sprite);
    notes.push({
      sprite,
      mat,
      offset: i / 6,
      driftPhase: i * 1.4,
      sideSign: i % 2 === 0 ? 1 : -1,
    });
  }

  // Hit target tak terlihat yang lega agar mudah diklik
  const hitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.55, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitTarget.position.y = 0.82;
  hitTarget.userData = { interactiveProp: 'gramophone' };
  group.add(hitTarget);

  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.rotationY;

  let isMuted = false;
  let isHovered = false;

  function setMuted(muted) {
    isMuted = Boolean(muted);
    notesGroup.visible = !isMuted;
  }

  function setHovered(hovered) {
    isHovered = Boolean(hovered);
  }

  function update(dt, elapsedTime) {
    const targetScale = isHovered ? 1.07 : 1.0;
    visual.scale.setScalar(THREE.MathUtils.lerp(visual.scale.x, targetScale, 0.18));

    brassMat.emissiveIntensity = isHovered ? 0.55 : isMuted ? 0.1 : 0.24;
    hornBellMat.emissiveIntensity = isHovered ? 0.62 : isMuted ? 0.08 : 0.28;

    const targetArmPitch = isMuted ? 0.34 : 0.0;
    tonearmPivot.rotation.z = THREE.MathUtils.lerp(
      tonearmPivot.rotation.z,
      targetArmPitch,
      0.14
    );

    if (!isMuted) {
      platterPivot.rotation.y -= dt * 2.2;
      const pulse = 1 + Math.sin(elapsedTime * 5.2) * 0.032;
      hornBell.scale.setScalar(pulse);

      notesGroup.visible = true;
      for (const n of notes) {
        const cycle = (elapsedTime * 0.34 + n.offset) % 1;
        n.sprite.position.set(
          Math.sin(cycle * Math.PI * 2 + n.driftPhase) * 0.28 + n.sideSign * cycle * 0.18,
          cycle * 1.45,
          Math.cos(cycle * Math.PI + n.driftPhase) * 0.16
        );
        const fade = cycle < 0.2 ? cycle / 0.2 : cycle > 0.72 ? (1 - cycle) / 0.28 : 1;
        n.mat.opacity = Math.max(0, fade * 0.92);
        const sc = 0.24 + cycle * 0.2;
        n.sprite.scale.set(sc, sc, 1);
      }
    } else {
      hornBell.scale.setScalar(THREE.MathUtils.lerp(hornBell.scale.x, 1, 0.15));
      notesGroup.visible = false;
    }
  }

  return { group, hitTarget, setMuted, setHovered, update };
}

function createBigReindeer(isRudolph = false) {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x8a5634,
    roughness: 0.84,
    metalness: 0.02,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x452a1b,
    roughness: 0.88,
    metalness: 0.04,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xe3ccb0,
    roughness: 0.86,
    metalness: 0.02,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xc2a27c,
    roughness: 0.78,
    metalness: 0.05,
  });
  const harnessMat = new THREE.MeshStandardMaterial({
    color: 0xb82936,
    roughness: 0.52,
    metalness: 0.12,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.26,
    metalness: 0.82,
  });

  // 4 kaki jenjang ramping (tinggi bahu ~0.95)
  const legUpperGeo = new THREE.CylinderGeometry(0.068, 0.052, 0.42, 8);
  const legLowerGeo = new THREE.CylinderGeometry(0.046, 0.038, 0.36, 8);
  const hoofGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.075, 8);

  const legOffsets = [
    [-0.17, 0.38],
    [0.17, 0.38],
    [-0.17, -0.38],
    [0.17, -0.38],
  ];
  for (const [lx, lz] of legOffsets) {
    const upper = new THREE.Mesh(legUpperGeo, coatMat);
    upper.position.set(lx, 0.58, lz);
    upper.castShadow = true;
    group.add(upper);

    const lower = new THREE.Mesh(legLowerGeo, coatMat);
    lower.position.set(lx, 0.22, lz);
    lower.castShadow = true;
    group.add(lower);

    const hoof = new THREE.Mesh(hoofGeo, darkMat);
    hoof.position.set(lx, 0.038, lz);
    hoof.castShadow = true;
    group.add(hoof);
  }

  // Badan rusa besar gagah
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.62, 8, 14), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.82, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), creamMat);
  belly.scale.set(0.95, 0.72, 1.55);
  belly.position.set(0, 0.74, 0.02);
  group.add(belly);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), creamMat);
  rump.position.set(0, 0.84, -0.44);
  group.add(rump);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 7), creamMat);
  tail.rotation.x = -0.9;
  tail.position.set(0, 0.94, -0.52);
  group.add(tail);

  // Harness merah & lonceng emas di dada
  const chestStrap = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 8, 18), harnessMat);
  chestStrap.position.set(0, 0.88, 0.28);
  chestStrap.rotation.x = 0.3;
  group.add(chestStrap);

  const bellGeo = new THREE.SphereGeometry(0.042, 8, 8);
  for (const bx of [-0.14, 0, 0.14]) {
    const bell = new THREE.Mesh(bellGeo, goldMat);
    bell.position.set(bx, 0.73, 0.44);
    group.add(bell);
  }

  // Leher & kepala pivot (untuk animasi angguk halus)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.92, 0.36);
  group.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.18, 0.46, 10), coatMat);
  neck.position.set(0, 0.2, 0.1);
  neck.rotation.x = 0.42;
  neck.castShadow = true;
  headPivot.add(neck);

  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), creamMat);
  mane.scale.set(0.85, 1.35, 0.85);
  mane.position.set(0, 0.15, 0.2);
  headPivot.add(mane);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), coatMat);
  head.scale.set(0.9, 0.95, 1.28);
  head.position.set(0, 0.44, 0.24);
  head.castShadow = true;
  headPivot.add(head);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.1, 0.22, 10), creamMat);
  snout.rotation.x = Math.PI / 2 + 0.1;
  snout.position.set(0, 0.39, 0.42);
  headPivot.add(snout);

  const noseMat = isRudolph
    ? new THREE.MeshStandardMaterial({
        color: 0xff3b3b,
        emissive: 0xff1f1f,
        emissiveIntensity: 1.55,
        roughness: 0.2,
      })
    : darkMat;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), noseMat);
  nose.position.set(0, 0.41, 0.53);
  headPivot.add(nose);

  // Mata hitam mengilap menonjol jelas di permukaan kepala rusa + kilau cahaya putih
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.12,
    metalness: 0.25,
  });
  const glintMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
    roughness: 0.1,
  });
  const eyeGeo = new THREE.SphereGeometry(0.032, 10, 10);
  const glintGeo = new THREE.SphereGeometry(0.011, 8, 8);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.118, 0.485, 0.345);
    headPivot.add(eye);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(side * 0.132, 0.498, 0.368);
    headPivot.add(glint);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 7), coatMat);
    ear.position.set(side * 0.14, 0.54, 0.16);
    ear.rotation.z = side * -1.05;
    headPivot.add(ear);

    // Tanduk besar bercabang gagah
    const antlerMain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.42, 6), antlerMat);
    antlerMain.position.set(side * 0.12, 0.72, 0.18);
    antlerMain.rotation.z = side * -0.45;
    antlerMain.rotation.x = -0.15;
    antlerMain.castShadow = true;
    headPivot.add(antlerMain);

    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.22, 6), antlerMat);
    branch1.position.set(side * 0.21, 0.76, 0.23);
    branch1.rotation.z = side * -0.95;
    branch1.rotation.x = 0.25;
    headPivot.add(branch1);

    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.18, 6), antlerMat);
    branch2.position.set(side * 0.2, 0.88, 0.13);
    branch2.rotation.z = side * -0.25;
    branch2.rotation.x = -0.55;
    headPivot.add(branch2);
  }

  return { group, headPivot, body };
}

function createSantaHat() {
  const hat = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xd42c3b,
    roughness: 0.72,
    metalness: 0.02,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf5f8fc,
    roughness: 0.9,
    metalness: 0.0,
  });

  // Pinggiran bulu putih konsentris rapat tanpa celah
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.062, 12, 24), whiteMat);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.062;
  brim.castShadow = true;
  hat.add(brim);

  // Penutup bagian dalam pangkal topi agar tidak pernah terlihat berlubang dari sudut mana pun
  const basePlug = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.05, 20), redMat);
  basePlug.position.y = 0.055;
  hat.add(basePlug);

  // Kerucut topi merah dilengkungkan halus di bagian atas sementara pangkalnya tetap rapat di dalam brim putih
  const coneGeo = new THREE.ConeGeometry(0.215, 0.5, 20, 12);
  coneGeo.translate(0, 0.25, 0);
  const pos = coneGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, y / 0.5);
    pos.setX(i, x + t * t * 0.22);
    pos.setY(i, y - t * t * 0.1);
  }
  coneGeo.computeVertexNormals();

  const cone = new THREE.Mesh(coneGeo, redMat);
  cone.position.y = 0.06;
  cone.castShadow = true;
  hat.add(cone);

  // Bola pom-pom putih tepat di ujung lengkungan topi (0.22, 0.06 + 0.5 - 0.1 = 0.46, 0)
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), whiteMat);
  pom.position.set(0.22, 0.46, 0);
  pom.castShadow = true;
  hat.add(pom);

  return hat;
}

function createSculptedSnowDrift(radius, scale, seed, snowMat) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ridge =
      1 +
      Math.sin(x * 2.7 + seed) * 0.14 +
      Math.cos(z * 2.9 - seed * 1.3) * 0.14 +
      Math.sin(y * 3.1 + seed * 0.7) * 0.08;
    const flatBase = y < -0.15 ? 0.55 : 1.0;
    pos.setXYZ(i, x * ridge, y * flatBase * ridge, z * ridge);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, snowMat);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

export function createSantaSleighScene() {
  const group = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb82936,
    roughness: 0.34,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.26,
    metalness: 0.82,
  });
  const greenSeatMat = new THREE.MeshStandardMaterial({
    color: 0x1c5939,
    roughness: 0.78,
    metalness: 0.02,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe8f1fa,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true,
  });
  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x8f6239,
    roughness: 0.88,
    metalness: 0.02,
  });
  const reinMat = new THREE.MeshStandardMaterial({
    color: 0x8c242c,
    roughness: 0.55,
    metalness: 0.15,
  });

  // 1. Tumpukan salju bervariasi (sculpted low-poly drifts: tinggi, sedang & gumpalan kecil)
  const snowbank = new THREE.Group();
  const driftSpecs = [
    { pos: [-7.95, 0.02, -2.05], scale: [1.65, 0.95, 1.4], seed: 0.3 },
    { pos: [-8.75, -0.02, -1.65], scale: [1.15, 0.72, 1.05], seed: 1.7 },
    { pos: [-7.05, 0.0, -2.35], scale: [1.3, 0.68, 1.05], seed: 2.8 },
    // Gundukan landai depan-kanan tempat topi Santa mendarat
    { pos: [-6.25, -0.02, -1.32], scale: [0.95, 0.74, 0.85], seed: 4.1 },
    { pos: [-7.25, -0.06, -0.78], scale: [0.88, 0.42, 0.72], seed: 5.3 },
    // Gumpalan salju terlempar di sekitar titik jatuh
    { pos: [-8.35, -0.04, -0.68], scale: [0.58, 0.34, 0.52], seed: 6.4 },
    { pos: [-5.88, -0.04, -1.92], scale: [0.54, 0.38, 0.48], seed: 7.2 },
    { pos: [-6.75, -0.05, -0.62], scale: [0.42, 0.24, 0.36], seed: 8.5 },
  ];
  for (const d of driftSpecs) {
    const mound = createSculptedSnowDrift(1.0, d.scale, d.seed, snowMat);
    mound.position.set(d.pos[0], d.pos[1], d.pos[2]);
    snowbank.add(mound);
  }
  group.add(snowbank);

  // 2. Topi Natal Santa tergeletak jelas di atas tumpukan salju di sebelah sleigh
  const santaHat = createSantaHat();
  santaHat.scale.setScalar(1.35);
  santaHat.position.set(-6.25, 0.72, -1.32);
  santaHat.rotation.set(0.18, 0.72, -0.22);
  group.add(santaHat);

  // 3. Kereta luncur Santa (sleigh) terperosok miring ke dalam salju
  const sleigh = new THREE.Group();

  // Sepasang runner emas melengkung
  for (const side of [-1, 1]) {
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.48, 0.06, -0.95),
      new THREE.Vector3(side * 0.48, 0.05, 0.65),
      new THREE.Vector3(side * 0.48, 0.22, 0.95),
      new THREE.Vector3(side * 0.48, 0.45, 0.82),
    ]);
    const runner = new THREE.Mesh(
      new THREE.TubeGeometry(runnerCurve, 20, 0.045, 8, false),
      goldMat
    );
    runner.castShadow = true;
    sleigh.add(runner);

    for (const sz of [-0.55, 0.35]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6), goldMat);
      strut.position.set(side * 0.46, 0.18, sz);
      sleigh.add(strut);
    }
  }

  // Dek bawah & dinding sleigh merah dengan lis emas
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 1.72), redMat);
  deck.position.set(0, 0.34, -0.08);
  deck.castShadow = true;
  deck.receiveShadow = true;
  sleigh.add(deck);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 1.56), redMat);
    sideWall.position.set(side * 0.48, 0.6, -0.1);
    sideWall.castShadow = true;
    sleigh.add(sideWall);

    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.06, 1.62), goldMat);
    sideTrim.position.set(side * 0.48, 0.84, -0.1);
    sleigh.add(sideTrim);
  }

  // Sandaran belakang tinggi melengkung
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.12), redMat);
  backrest.position.set(0, 0.72, -0.84);
  backrest.rotation.x = -0.2;
  backrest.castShadow = true;
  sleigh.add(backrest);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.15), goldMat);
  backTrim.position.set(0, 1.07, -0.9);
  sleigh.add(backTrim);

  // Dashboard depan
  const frontDash = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.46, 0.12), redMat);
  frontDash.position.set(0, 0.56, 0.68);
  frontDash.rotation.x = 0.28;
  frontDash.castShadow = true;
  sleigh.add(frontDash);

  // Jok hijau empuk
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.56), greenSeatMat);
  seat.position.set(0, 0.5, -0.35);
  sleigh.add(seat);

  // Karung kado terguling di samping sleigh di salju
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), sackMat);
  sack.scale.set(1.08, 1.15, 0.95);
  sack.position.set(-6.68, 0.34, -1.78);
  sack.rotation.set(0.55, 0.4, -0.6);
  sack.castShadow = true;
  group.add(sack);

  // Sleigh terguling/kebalik miring di atas tumpukan salju (runner emas mencuat ke atas!)
  sleigh.position.set(-7.55, 0.62, -1.62);
  sleigh.rotation.set(0.32, 0.35, -2.05);
  group.add(sleigh);

  // 4. Empat rusa besar yang aman & gagah berdiri tegak di depan sleigh
  const reindeerSpecs = [
    { x: -7.9, z: 0.45, rotY: 0.22, rudolph: false, phase: 0.0 },
    { x: -6.55, z: 0.4, rotY: 0.1, rudolph: false, phase: 1.5 },
    { x: -7.75, z: 1.95, rotY: 0.38, rudolph: false, phase: 2.8 },
    { x: -6.4, z: 1.85, rotY: 0.3, rudolph: true, phase: 4.1 },
  ];

  const hitchOrigin = new THREE.Vector3(-7.35, 0.42, -0.95);
  const reindeers = reindeerSpecs.map((spec) => {
    const r = createBigReindeer(spec.rudolph);
    r.group.position.set(spec.x, 0, spec.z);
    r.group.rotation.y = spec.rotY;
    group.add(r.group);

    // Tali kendali (rein) melengkung kendor ke tanah dari sleigh ke harness rusa
    const targetChest = new THREE.Vector3(
      spec.x + Math.sin(spec.rotY) * 0.25,
      0.86,
      spec.z + Math.cos(spec.rotY) * 0.25
    );
    const mid = hitchOrigin.clone().lerp(targetChest, 0.5);
    mid.y = Math.min(mid.y, 0.38);
    const reinCurve = new THREE.CatmullRomCurve3([hitchOrigin.clone(), mid, targetChest]);
    const rein = new THREE.Mesh(
      new THREE.TubeGeometry(reinCurve, 14, 0.018, 6, false),
      reinMat
    );
    rein.castShadow = true;
    group.add(rein);

    return { ...r, phase: spec.phase };
  });

  function update(elapsedTime) {
    for (const r of reindeers) {
      r.headPivot.rotation.x = Math.sin(elapsedTime * 1.1 + r.phase) * 0.06;
      r.headPivot.rotation.y = Math.cos(elapsedTime * 0.7 + r.phase) * 0.1;
      r.body.scale.y = 1 + Math.sin(elapsedTime * 1.6 + r.phase) * 0.015;
    }
  }

  return { group, update };
}
