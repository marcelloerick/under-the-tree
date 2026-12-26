import * as THREE from 'three';

const VOLUMETRIC_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const VOLUMETRIC_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;
  uniform float uEdgePower;
  uniform float uSpeed;
  uniform float uHasTurbulence;
  uniform sampler2D uTurbulence;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    // Fresnel-like edge softness so cone silhouettes melt smoothly into the air
    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float edgeFade = pow(clamp(ndotv, 0.0, 1.0), uEdgePower);

    // Smooth longitudinal fade: soft at source (vUv.y == 1) and fading out near ground (vUv.y == 0)
    float bottomFade = smoothstep(0.0, 0.35, vUv.y);
    float topFade = smoothstep(1.0, 0.80, vUv.y);
    float heightFade = bottomFade * topFade;

    // Optional animated turbulence modulation
    float turb = 1.0;
    if (uHasTurbulence > 0.5) {
      vec2 uv1 = vec2(vUv.x * 1.5 + uTime * uSpeed * 0.03, vUv.y * 1.2 - uTime * uSpeed * 0.07);
      vec2 uv2 = vec2(vUv.x * 0.8 - uTime * uSpeed * 0.02, vUv.y * 2.0 - uTime * uSpeed * 0.04);
      float n1 = texture2D(uTurbulence, uv1).r;
      float n2 = texture2D(uTurbulence, uv2).r;
      turb = mix(0.68, 1.18, 0.5 * (n1 + n2));
    } else {
      float wave = 0.5 + 0.5 * sin(vUv.y * 9.0 - uTime * uSpeed * 0.8 + vUv.x * 6.28318);
      turb = mix(0.86, 1.08, wave);
    }

    float alpha = edgeFade * heightFade * uIntensity * turb;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/**
 * Fallback 1x1 white DataTexture used when no turbulence texture is supplied.
 */
function createFallbackWhiteTexture() {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createVolumetricMaterial({ color, intensity, edgePower, speed, turbulenceTex, hasTurbulence }) {
  return new THREE.ShaderMaterial({
    vertexShader: VOLUMETRIC_VERTEX_SHADER,
    fragmentShader: VOLUMETRIC_FRAGMENT_SHADER,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uTime: { value: 0 },
      uEdgePower: { value: edgePower },
      uSpeed: { value: speed },
      uHasTurbulence: { value: hasTurbulence ? 1.0 : 0.0 },
      uTurbulence: { value: turbulenceTex },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

function orientConeAlongSegment(mesh, fromVec, toVec) {
  const midpoint = new THREE.Vector3().addVectors(fromVec, toVec).multiplyScalar(0.5);
  mesh.position.copy(midpoint);
  const direction = new THREE.Vector3().subVectors(toVec, fromVec).normalize();
  // Cylinder default axis is +Y pointing toward topRadius; point +Y from target back to source
  const up = new THREE.Vector3(0, 1, 0);
  const sourceDir = direction.clone().negate();
  mesh.quaternion.setFromUnitVectors(up, sourceDir);
}

/**
 * Create atmospheric volumetric light shafts and star halo cones.
 */
export function createVolumetricLights(
  scene,
  textures = null,
  {
    nativityPos = { x: 19.2, y: 0.4, z: -8.2 },
    moonPos = { x: -17.5, y: 13.5, z: -24 },
    treeTopPos = { x: 0, y: 6.25, z: 0 },
  } = {},
) {
  const group = new THREE.Group();
  group.name = 'volumetricLights';

  const hasTurbulence = Boolean(textures && textures.turbulence);
  const fallbackTex = hasTurbulence ? null : createFallbackWhiteTexture();
  const turbulenceTex = hasTurbulence ? textures.turbulence : fallbackTex;

  const materials = [];
  const geometries = [];

  // 1. Warm golden beam descending from the Bethlehem star onto the Nativity crèche
  const bethlehemSource = new THREE.Vector3(nativityPos.x, nativityPos.y + 8.6, nativityPos.z);
  const bethlehemTarget = new THREE.Vector3(nativityPos.x, nativityPos.y, nativityPos.z);
  const bethlehemLen = bethlehemSource.distanceTo(bethlehemTarget);
  const bethlehemGeo = new THREE.CylinderGeometry(0.18, 2.35, bethlehemLen, 24, 1, true);
  const bethlehemMat = createVolumetricMaterial({
    color: 0xffd584,
    intensity: 0.26,
    edgePower: 1.85,
    speed: 1.0,
    turbulenceTex,
    hasTurbulence,
  });
  const bethlehemShaft = new THREE.Mesh(bethlehemGeo, bethlehemMat);
  bethlehemShaft.name = 'bethlehemVolumetricShaft';
  orientConeAlongSegment(bethlehemShaft, bethlehemSource, bethlehemTarget);
  bethlehemShaft.renderOrder = 5;
  group.add(bethlehemShaft);
  geometries.push(bethlehemGeo);
  materials.push(bethlehemMat);

  // 2. Soft cool-blue moonlight shaft sweeping diagonally across the clearing
  const moonSource = new THREE.Vector3(moonPos.x, moonPos.y, moonPos.z);
  const moonTarget = new THREE.Vector3(0.5, 0.25, 0.5);
  const moonLen = moonSource.distanceTo(moonTarget);
  const moonGeo = new THREE.CylinderGeometry(0.9, 6.2, moonLen, 24, 1, true);
  const moonMat = createVolumetricMaterial({
    color: 0x8bb6ff,
    intensity: 0.14,
    edgePower: 2.1,
    speed: 0.55,
    turbulenceTex,
    hasTurbulence,
  });
  const moonShaft = new THREE.Mesh(moonGeo, moonMat);
  moonShaft.name = 'moonlightVolumetricShaft';
  orientConeAlongSegment(moonShaft, moonSource, moonTarget);
  moonShaft.renderOrder = 4;
  group.add(moonShaft);
  geometries.push(moonGeo);
  materials.push(moonMat);

  // 3. Subtle warm golden volumetric halo cone around the main Christmas tree topper star
  const treeTop = new THREE.Vector3(treeTopPos.x, treeTopPos.y, treeTopPos.z);
  const haloGeo = new THREE.CylinderGeometry(0.12, 1.85, 3.1, 24, 1, true);
  const haloMat = createVolumetricMaterial({
    color: 0xffe2a3,
    intensity: 0.24,
    edgePower: 1.7,
    speed: 1.25,
    turbulenceTex,
    hasTurbulence,
  });
  const treeTopHalo = new THREE.Mesh(haloGeo, haloMat);
  treeTopHalo.name = 'treeTopVolumetricHalo';
  treeTopHalo.position.set(treeTop.x, treeTop.y - 1.15, treeTop.z);
  treeTopHalo.renderOrder = 6;
  group.add(treeTopHalo);
  geometries.push(haloGeo);
  materials.push(haloMat);

  if (scene && typeof scene.add === 'function') {
    scene.add(group);
  }

  return {
    group,
    update(elapsedTime = 0) {
      for (let i = 0; i < materials.length; i += 1) {
        materials[i].uniforms.uTime.value = elapsedTime;
      }
      // Subtle breathing pulse on the Bethlehem star and topper halos
      bethlehemMat.uniforms.uIntensity.value = 0.25 + Math.sin(elapsedTime * 1.1) * 0.03;
      treeTopHalo.material.uniforms.uIntensity.value = 0.22 + Math.sin(elapsedTime * 1.7 + 0.8) * 0.035;
    },
    dispose() {
      if (scene && typeof scene.remove === 'function') {
        scene.remove(group);
      }
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
      if (fallbackTex) {
        fallbackTex.dispose();
      }
    },
  };
}
