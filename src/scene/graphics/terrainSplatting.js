import * as THREE from 'three';

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x, z, octaves = 3) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise2D(x * frequency, z * frequency);
    norm += amplitude;
    frequency *= 2.02;
    amplitude *= 0.5;
  }
  return norm > 0 ? value / norm : 0;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

function defaultGroundHeight(x, z, flatClearingRadius = 10.5) {
  const dist = Math.hypot(x, z);
  if (dist <= flatClearingRadius + 1e-4) {
    return 0;
  }
  const excess = dist - flatClearingRadius;
  const blend = Math.min(1, excess / 2.2);
  return (
    blend *
    (Math.sin(x * 0.32) * 0.16 +
      Math.cos(z * 0.29) * 0.16 +
      Math.min(1.6, excess * 0.055))
  );
}

/**
 * Generates an RGBA splat map DataTexture covering [-maxRadius, maxRadius] XZ.
 * - R: deep snow
 * - G: packed icy snow (walkway & clearing edges)
 * - B: warm earth / ash (near campfire & pond rim)
 * - A: exposed alpine rock (outer slopes)
 */
export function createSplatMapTexture(
  size = 128,
  {
    campfirePos = { x: -3.85, z: 3.85 },
    walkwayInnerR = 3.6,
    walkwayOuterR = 5.1,
    pondPos = { x: 7.4, z: -8.2 },
    pondRadius = 2.35,
    maxRadius = 58,
  } = {}
) {
  const safeSize = Math.max(4, Math.floor(size));
  const data = new Uint8Array(safeSize * safeSize * 4);
  const invDenom = safeSize > 1 ? 1 / (safeSize - 1) : 0;
  const walkwayMid = (walkwayInnerR + walkwayOuterR) * 0.5;
  const walkwayHalf = Math.max(0.5, (walkwayOuterR - walkwayInnerR) * 0.5 + 0.6);

  for (let iy = 0; iy < safeSize; iy++) {
    const v = iy * invDenom;
    const z = (v * 2 - 1) * maxRadius;
    for (let ix = 0; ix < safeSize; ix++) {
      const u = ix * invDenom;
      const x = (u * 2 - 1) * maxRadius;

      const r = Math.hypot(x, z);
      const n = fbm2D(x * 0.12 + 11.3, z * 0.12 - 7.1, 3);
      const nFine = fbm2D(x * 0.28 - 3.7, z * 0.28 + 5.9, 2);

      // G: packed icy snow on walkway ring and outer clearing edge transition
      const walkwayDist = Math.abs(r - walkwayMid);
      const walkwayWeight = 1 - smoothstep(walkwayHalf * 0.45, walkwayHalf * 1.45, walkwayDist);
      const clearingEdgeWeight =
        smoothstep(7.2, 9.8, r) * (1 - smoothstep(10.8, 16.0, r)) * (0.45 + 0.55 * n);
      let wPacked = Math.max(walkwayWeight * 0.88, clearingEdgeWeight * 0.52);

      // B: warm earth / ash near campfire and wet bank around pond rim
      const fireDist = Math.hypot(x - campfirePos.x, z - campfirePos.z);
      const fireWeight = (1 - smoothstep(0.5, 2.25, fireDist)) * (0.72 + 0.28 * nFine);
      const pondDist = Math.hypot(x - pondPos.x, z - pondPos.z);
      const pondRimDist = Math.abs(pondDist - (pondRadius + 0.2));
      const pondRimWeight =
        (1 - smoothstep(0.25, 1.85, pondRimDist)) * (0.58 + 0.42 * nFine);
      let wEarth = Math.max(fireWeight * 0.92, pondRimWeight * 0.72);

      // A: exposed alpine rock on outer slopes modulated by organic noise
      const slopeFactor = smoothstep(18.0, 44.0, r);
      const rockRidge = smoothstep(0.32, 0.76, n * 0.72 + nFine * 0.28);
      let wRock = slopeFactor * rockRidge * 0.85;

      // R: deep snow fills the remainder
      const otherSum = wPacked + wEarth + wRock;
      let wSnow = Math.max(0.08, 1.0 - otherSum * 0.92);

      // Normalize weights so RGBA sums cleanly to 255
      const total = wSnow + wPacked + wEarth + wRock;
      const invTotal = total > 1e-6 ? 255 / total : 0;

      const idx = (iy * safeSize + ix) * 4;
      data[idx] = Math.min(255, Math.max(0, Math.round(wSnow * invTotal)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(wPacked * invTotal)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(wEarth * invTotal)));
      data[idx + 3] = Math.min(255, Math.max(0, Math.round(wRock * invTotal)));
    }
  }

  const texture = new THREE.DataTexture(data, safeSize, safeSize, THREE.RGBAFormat);
  texture.type = THREE.UnsignedByteType;
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Safely attaches 4-layer terrain texture splatting to a MeshStandardMaterial.
 * Chains with any existing material.onBeforeCompile handler without duplicating varyings.
 */
export function applyTerrainTextureSplatting(material, textures = null, opts = {}) {
  if (!material) return material;

  const {
    maxRadius = 58,
    splatMap = null,
    splatSize = 128,
    deepSnowColor = 0xe8eff8,
    packedSnowColor = 0xc5d5e8,
    earthAshColor = 0x5c4a3c,
    alpineRockColor = 0x4b5563,
    turbulenceStrength = 0.22,
    tilingScale = 0.14,
  } = opts;

  const resolvedSplat = splatMap || createSplatMapTexture(splatSize, { ...opts, maxRadius });
  const turbulenceTex = textures?.turbulence || null;

  const uniforms = {
    uTerrainSplatMap: { value: resolvedSplat },
    uTerrainMaxRadius: { value: maxRadius },
    uTerrainTilingScale: { value: tilingScale },
    uTerrainDeepSnow: { value: new THREE.Color(deepSnowColor) },
    uTerrainPackedSnow: { value: new THREE.Color(packedSnowColor) },
    uTerrainEarthAsh: { value: new THREE.Color(earthAshColor) },
    uTerrainAlpineRock: { value: new THREE.Color(alpineRockColor) },
    uTerrainTurbStrength: { value: turbulenceStrength },
    uTerrainHasTurbulence: { value: turbulenceTex ? 1.0 : 0.0 },
    uTerrainTurbulence: { value: turbulenceTex },
  };

  material.userData = material.userData || {};
  material.userData.terrainSplatUniforms = uniforms;
  material.userData.terrainSplatMap = resolvedSplat;

  const previousCompile = material.onBeforeCompile;
  const previousCacheKey = material.customProgramCacheKey;

  material.customProgramCacheKey = function customProgramCacheKey() {
    const baseKey = typeof previousCacheKey === 'function' ? previousCacheKey.call(this) : '';
    return `${baseKey}|terrain-splat-v1-${turbulenceTex ? 'turb' : 'proc'}`;
  };

  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    if (typeof previousCompile === 'function') {
      previousCompile.call(this, shader, renderer);
    }

    Object.assign(shader.uniforms, uniforms);

    // Vertex shader: compute world position XZ for normalized splat coordinates
    if (!shader.vertexShader.includes('vTerrainWorldPos')) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
varying vec3 vTerrainWorldPos;
varying vec2 vTerrainSplatUv;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 terrainWp = modelMatrix * vec4( transformed, 1.0 );
vTerrainWorldPos = terrainWp.xyz;
vTerrainSplatUv = clamp( ( terrainWp.xz + uTerrainMaxRadius ) / ( 2.0 * uTerrainMaxRadius ), 0.0, 1.0 );`
      );
      shader.vertexShader = shader.vertexShader.replace(
        'varying vec2 vTerrainSplatUv;',
        `varying vec2 vTerrainSplatUv;
uniform float uTerrainMaxRadius;`
      );
    }

    // Fragment shader: blend 4 surface layers modulated by turbulence
    if (!shader.fragmentShader.includes('uTerrainSplatMap')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uTerrainSplatMap;
uniform float uTerrainTilingScale;
uniform vec3 uTerrainDeepSnow;
uniform vec3 uTerrainPackedSnow;
uniform vec3 uTerrainEarthAsh;
uniform vec3 uTerrainAlpineRock;
uniform float uTerrainTurbStrength;
uniform float uTerrainHasTurbulence;
uniform sampler2D uTerrainTurbulence;
varying vec3 vTerrainWorldPos;
varying vec2 vTerrainSplatUv;

float terrainHash21( vec2 p ) {
  p = fract( p * vec2( 123.34, 456.21 ) );
  p += dot( p, p + 45.32 );
  return fract( p.x * p.y );
}

float terrainValueNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = terrainHash21( i );
  float b = terrainHash21( i + vec2( 1.0, 0.0 ) );
  float c = terrainHash21( i + vec2( 0.0, 1.0 ) );
  float d = terrainHash21( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
}`
      );
    }

    if (
      shader.fragmentShader.includes('#include <color_fragment>') &&
      !shader.fragmentShader.includes('terrainSplatColorBlock')
    ) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
// terrainSplatColorBlock
{
  vec4 splatW = texture2D( uTerrainSplatMap, vTerrainSplatUv );
  vec2 detailCoord = vTerrainWorldPos.xz * uTerrainTilingScale;
  float turbSample = uTerrainHasTurbulence > 0.5
    ? texture2D( uTerrainTurbulence, detailCoord ).r
    : terrainValueNoise( detailCoord * 3.0 );
  float detailMod = ( turbSample - 0.5 ) * uTerrainTurbStrength;

  vec3 layerWeights = vec3( splatW.r, splatW.g, splatW.b );
  float rockWeight = splatW.a;
  float wSum = max( layerWeights.x + layerWeights.y + layerWeights.z + rockWeight, 0.0001 );
  layerWeights /= wSum;
  rockWeight /= wSum;

  vec3 deepSnow = uTerrainDeepSnow * ( 1.0 + detailMod * 0.45 );
  vec3 packedSnow = uTerrainPackedSnow * ( 1.0 + detailMod * 0.65 );
  vec3 earthAsh = uTerrainEarthAsh * ( 1.0 + detailMod * 0.9 );
  vec3 alpineRock = uTerrainAlpineRock * ( 1.0 + detailMod * 1.1 );

  vec3 splatColor = deepSnow * layerWeights.x
    + packedSnow * layerWeights.y
    + earthAsh * layerWeights.z
    + alpineRock * rockWeight;

  diffuseColor.rgb = mix( diffuseColor.rgb, splatColor, 0.86 );
}`
      );
    }

    if (
      shader.fragmentShader.includes('#include <roughnessmap_fragment>') &&
      !shader.fragmentShader.includes('terrainSplatRoughBlock')
    ) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
// terrainSplatRoughBlock
{
  vec4 splatRoughW = texture2D( uTerrainSplatMap, vTerrainSplatUv );
  float roughSum = max( splatRoughW.r + splatRoughW.g + splatRoughW.b + splatRoughW.a, 0.0001 );
  float targetRough = (
    0.88 * splatRoughW.r +
    0.54 * splatRoughW.g +
    0.94 * splatRoughW.b +
    0.82 * splatRoughW.a
  ) / roughSum;
  roughnessFactor = clamp( mix( roughnessFactor, targetRough, 0.72 ), 0.08, 1.0 );
}`
      );
    }
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Safely applies rock displacement & normal maps if present in the texture bundle.
 */
export function applyRockDisplacement(
  material,
  textures = null,
  { scale = 0.08, bias = -0.02 } = {}
) {
  if (!material) return material;

  const dispTex = textures?.snowDisplacement || null;
  const normalTex = textures?.stoneNormal || null;

  if (dispTex) {
    material.displacementMap = dispTex;
    material.displacementScale = scale;
    material.displacementBias = bias;
  }

  if (normalTex) {
    material.normalMap = normalTex;
    if (material.normalScale) {
      material.normalScale.set(0.85, 0.85);
    } else {
      material.normalScale = new THREE.Vector2(0.85, 0.85);
    }
  }

  material.needsUpdate = true;
  return material;
}

/**
 * Creates a multi-ring snow terrain BufferGeometry with dense rings, tiling uv,
 * normalized uv2 (mapping -maxRadius..maxRadius to [0,1]), and aDispMask vertex attribute
 * that zeroes out displacement inside r <= 5.5 so clearing ornaments never sink.
 */
export function createDisplacedSnowTerrain(
  textures = null,
  {
    getGroundHeight = (x, z) => defaultGroundHeight(x, z, flatClearingRadius),
    flatClearingRadius = 10.5,
    maxRadius = 58,
    segments = 96,
    displacementScale = 0.14,
    displacementBias = -0.04,
    splatOpts = {},
  } = {}
) {
  const radii = [
    0,
    1.5,
    2.5,
    3.6,
    4.5,
    5.5,
    6.8,
    7.9,
    8.8,
    9.7,
    flatClearingRadius,
    11.4,
    12.5,
    14.0,
    15.8,
    17.8,
    20.2,
    23.0,
    26.2,
    29.8,
    33.8,
    38.2,
    43.0,
    48.0,
    53.0,
    maxRadius,
  ].filter((r, i, arr) => r <= maxRadius && (i === 0 || r > arr[i - 1]));

  const positions = [];
  const uvs = [];
  const uv2s = [];
  const dispMasks = [];
  const indices = [];

  const uvTileScale = 1 / 6;
  const invDiameter = 1 / (2 * maxRadius);

  const pondPos = splatOpts?.pondPos || null;
  const pondClearR = (splatOpts?.pondRadius || 2.0) + 0.8;
  const pondBaseY = pondPos ? getGroundHeight(pondPos.x, pondPos.z) : 0;

  const pushVertex = (x, z) => {
    const r = Math.hypot(x, z);
    let y = getGroundHeight(x, z);
    let inPond = false;
    if (pondPos) {
      const pondDist = Math.hypot(x - pondPos.x, z - pondPos.z);
      if (pondDist < pondClearR) {
        inPond = true;
        y = pondBaseY;
      } else if (pondDist < pondClearR + 1.2) {
        const blend = smoothstep(pondClearR, pondClearR + 1.2, pondDist);
        y = pondBaseY + (y - pondBaseY) * blend;
      }
    }
    positions.push(x, y, z);
    uvs.push(x * uvTileScale, z * uvTileScale);
    uv2s.push((x + maxRadius) * invDiameter, (z + maxRadius) * invDiameter);
    // Keep clearing, walkway, and pond basin flat (zero displacement inside r <= 5.5 or under pond)
    dispMasks.push(r <= 5.5 + 1e-4 || inPond ? 0 : smoothstep(5.5, 10.5, r));
  };

  // Center vertex
  pushVertex(0, 0);

  // Rings 1..radii.length-1
  for (let ri = 1; ri < radii.length; ri++) {
    const r = radii[ri];
    for (let si = 0; si < segments; si++) {
      const angle = (si / segments) * Math.PI * 2;
      pushVertex(Math.cos(angle) * r, Math.sin(angle) * r);
    }
  }

  // Inner fan (+Y normal winding)
  for (let si = 0; si < segments; si++) {
    const nextSi = (si + 1) % segments;
    indices.push(0, 1 + nextSi, 1 + si);
  }

  // Quad strips between consecutive rings (+Y normal winding)
  for (let ri = 1; ri < radii.length - 1; ri++) {
    const ringStart = 1 + (ri - 1) * segments;
    const nextRingStart = 1 + ri * segments;
    for (let si = 0; si < segments; si++) {
      const nextSi = (si + 1) % segments;
      const p00 = ringStart + si;
      const p01 = ringStart + nextSi;
      const p10 = nextRingStart + si;
      const p11 = nextRingStart + nextSi;
      indices.push(p00, p01, p10);
      indices.push(p01, p11, p10);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('uv2', new THREE.Float32BufferAttribute(uv2s, 2));
  geometry.setAttribute('aDispMask', new THREE.Float32BufferAttribute(dispMasks, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    roughness: 0.86,
    metalness: 0.02,
    map: textures?.snowAlbedo || null,
    normalMap: textures?.snowNormal || null,
    roughnessMap: textures?.snowRoughness || null,
    displacementMap: textures?.snowDisplacement || null,
    displacementScale,
    displacementBias,
  });

  // Mask vertex displacement cleanly to 0 inside r <= 5.5 via aDispMask
  material.customProgramCacheKey = () => 'snow-terrain-disp-mask-v1';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
attribute float aDispMask;`
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <displacementmap_vertex>',
      `#ifdef USE_DISPLACEMENTMAP
  transformed += normalize( objectNormal ) * ( ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias ) * aDispMask );
#endif`
    );
  };

  applyTerrainTextureSplatting(material, textures, {
    maxRadius,
    ...splatOpts,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'displacedSnowTerrain';
  mesh.receiveShadow = true;

  return { geometry, material, mesh };
}
