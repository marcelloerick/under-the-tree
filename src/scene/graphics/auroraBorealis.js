import * as THREE from 'three';

const AURORA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveSpeed;
  uniform float uWaveAmp;
  uniform float uPhase;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(pos.x * 0.12 + pos.z * 0.08 + uTime * uWaveSpeed + uPhase) * uWaveAmp
               + cos(pos.x * 0.21 - pos.z * 0.14 - uTime * uWaveSpeed * 0.65 + uPhase * 1.4) * (uWaveAmp * 0.45);
    pos.z += wave;
    pos.x += sin(pos.z * 0.11 + uTime * uWaveSpeed * 0.5 + uPhase) * (uWaveAmp * 0.4);
    pos.y += sin(pos.x * 0.08 + uTime * uWaveSpeed * 0.45 + uPhase) * 0.9 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPhase;
  uniform float uHasTurbulence;
  uniform float uWrapX;
  uniform sampler2D uTurbulence;
  uniform vec3 uColorLow;
  uniform vec3 uColorMid;
  uniform vec3 uColorHigh;

  varying vec2 vUv;

  float auroraHash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float auroraNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = auroraHash(i);
    float b = auroraHash(i + vec2(1.0, 0.0));
    float c = auroraHash(i + vec2(0.0, 1.0));
    float d = auroraHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // Open ribbons feather at both ends; 360-degree crown ring wraps seamlessly with organic breaks
    float hMask = uWrapX > 0.5
      ? (0.55 + 0.45 * sin(vUv.x * 6.28318 * 2.0 + uTime * 0.12 + uPhase))
      : smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

    // Vertical curtain shape: crisp brighter base, airy fading top
    float vMask = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.28, vUv.y);

    float flowA = uTime * 0.032 + uPhase;
    float flowB = -uTime * 0.021 + uPhase * 0.7;
    float freq = uWrapX > 0.5 ? 6.0 : 3.4;
    float streak1 = 0.0;
    float streak2 = 0.0;

    if (uHasTurbulence > 0.5) {
      streak1 = texture2D(uTurbulence, vec2(vUv.x * freq + flowA, vUv.y * 0.42 - uTime * 0.015)).r;
      streak2 = texture2D(uTurbulence, vec2(vUv.x * freq * 1.8 + flowB, vUv.y * 0.28 + uTime * 0.01)).r;
    } else {
      streak1 = auroraNoise(vec2(vUv.x * freq * 4.0 + flowA * 3.0, vUv.y * 1.6));
      streak2 = auroraNoise(vec2(vUv.x * freq * 7.2 + flowB * 4.0, vUv.y * 1.1));
    }

    float rays = pow(clamp(mix(streak1, streak2, 0.48) * 1.25, 0.0, 1.0), 1.3);
    float shimmer = 0.78 + 0.22 * sin(vUv.x * 32.0 - uTime * 1.1 + uPhase * 2.0);

    vec3 col = mix(uColorLow, uColorMid, smoothstep(0.12, 0.52, vUv.y));
    col = mix(col, uColorHigh, smoothstep(0.48, 0.92, vUv.y));

    float alpha = hMask * vMask * rays * shimmer * uIntensity;
    gl_FragColor = vec4(col * alpha * 1.45, alpha);
  }
`;

function createFallbackWhiteTexture() {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildOverheadSCurveGeometry(width, height, sCurveAmp = 7.5, segX = 56, segY = 6) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / halfW; // -1..1
    const zCurve = Math.sin(nx * Math.PI * 1.15) * sCurveAmp;
    const domeY = Math.cos(nx * Math.PI * 0.5) * 4.2;
    pos.setXYZ(i, x, y + domeY, zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCrownRingGeometry(radius, height, radialSegs = 72, heightSegs = 5) {
  const geo = new THREE.CylinderGeometry(radius, radius * 1.06, height, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const rWave = 1 + Math.sin(angle * 3.0 + 0.5) * 0.08 + Math.cos(angle * 5.0 - 0.8) * 0.04;
    const yWave = Math.sin(angle * 2.0 + 0.7) * 1.8;
    pos.setXYZ(i, x * rWave, y + yWave, z * rWave);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Centered 360-degree Aurora Borealis spanning overhead and around the night sky dome.
 */
export function createAuroraBorealis(scene, textures = null) {
  const group = new THREE.Group();
  group.name = 'auroraBorealis';

  const hasTurbulence = Boolean(textures && textures.turbulence);
  const fallbackTex = hasTurbulence ? null : createFallbackWhiteTexture();
  const turbulenceTex = hasTurbulence ? textures.turbulence : fallbackTex;

  const ribbonSpecs = [
    {
      name: 'auroraRibbonCrownRing',
      type: 'ring',
      radius: 40,
      height: 12.5,
      y: 14.5,
      z: 0,
      rotY: 0,
      intensity: 0.44,
      waveSpeed: 0.24,
      waveAmp: 1.8,
      phase: 0.0,
      wrapX: 1.0,
      colorLow: 0x2ef2a0,
      colorMid: 0x28b8e8,
      colorHigh: 0x8a4fff,
    },
    {
      name: 'auroraRibbonInnerWave',
      type: 'ring',
      radius: 34,
      height: 10.5,
      y: 15.8,
      z: 0,
      rotY: 1.2,
      intensity: 0.34,
      waveSpeed: -0.26,
      waveAmp: 1.6,
      phase: 2.1,
      wrapX: 1.0,
      colorLow: 0x35e8b2,
      colorMid: 0x3b9eff,
      colorHigh: 0x9b5cff,
    },
    {
      name: 'auroraRibbonZenithArc',
      type: 'scurve',
      width: 74,
      height: 11.5,
      sCurveAmp: 7.5,
      y: 19.0,
      z: -18,
      rotY: 0.12,
      intensity: 0.32,
      waveSpeed: 0.32,
      waveAmp: 2.0,
      phase: 4.3,
      wrapX: 0.0,
      colorLow: 0x42ffa8,
      colorMid: 0x2ec4e8,
      colorHigh: 0x7c54f5,
    },
  ];

  const geometries = [];
  const materials = [];

  for (const spec of ribbonSpecs) {
    const geo =
      spec.type === 'ring'
        ? buildCrownRingGeometry(spec.radius, spec.height, 72, 5)
        : buildOverheadSCurveGeometry(spec.width, spec.height, spec.sCurveAmp, 56, 6);

    const mat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERTEX_SHADER,
      fragmentShader: AURORA_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: spec.intensity },
        uPhase: { value: spec.phase },
        uWaveSpeed: { value: spec.waveSpeed },
        uWaveAmp: { value: spec.waveAmp },
        uHasTurbulence: { value: hasTurbulence ? 1.0 : 0.0 },
        uWrapX: { value: spec.wrapX },
        uTurbulence: { value: turbulenceTex },
        uColorLow: { value: new THREE.Color(spec.colorLow) },
        uColorMid: { value: new THREE.Color(spec.colorMid) },
        uColorHigh: { value: new THREE.Color(spec.colorHigh) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = spec.name;
    mesh.position.set(0, spec.y, spec.z);
    mesh.rotation.y = spec.rotY;
    mesh.renderOrder = -1;
    group.add(mesh);

    geometries.push(geo);
    materials.push(mat);
  }

  if (scene && typeof scene.add === 'function') {
    scene.add(group);
  }

  return {
    group,
    update(elapsedTime = 0) {
      for (let i = 0; i < materials.length; i += 1) {
        materials[i].uniforms.uTime.value = elapsedTime;
        const base = ribbonSpecs[i].intensity;
        materials[i].uniforms.uIntensity.value =
          base * (0.88 + Math.sin(elapsedTime * 0.45 + ribbonSpecs[i].phase) * 0.14);
      }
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
