import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

function createProceduralFlowMapTexture(size = 64) {
  const safeSize = Math.max(8, Math.floor(size));
  const data = new Uint8Array(safeSize * safeSize * 4);
  const invSize = 1 / safeSize;

  for (let iy = 0; iy < safeSize; iy++) {
    const v = iy * invSize * 2 - 1;
    for (let ix = 0; ix < safeSize; ix++) {
      const u = ix * invSize * 2 - 1;
      const dist = Math.hypot(u, v) + 1e-4;
      const angle = Math.atan2(v, u);

      // Gentle swirling spring current outward and tangentially
      const swirl = Math.sin(dist * 4.5 + angle * 2.0) * 0.25;
      let fx = (-v / dist) * (0.55 + swirl) + (u / dist) * 0.18;
      let fy = (u / dist) * (0.55 + swirl) + (v / dist) * 0.18;

      const mag = Math.hypot(fx, fy) || 1;
      fx /= mag;
      fy /= mag;

      // Attenuate flow near center and frozen outer edge
      const radialStrength = Math.min(1, dist * 1.4) * Math.max(0.15, 1 - dist * 0.65);
      const r = Math.round(128 + fx * radialStrength * 115);
      const g = Math.round(128 + fy * radialStrength * 115);
      const b = Math.round(128 + 0.5 * radialStrength * 90);

      const idx = (iy * safeSize + ix) * 4;
      data[idx] = Math.min(255, Math.max(0, r));
      data[idx + 1] = Math.min(255, Math.max(0, g));
      data[idx + 2] = Math.min(255, Math.max(0, b));
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, safeSize, safeSize, THREE.RGBAFormat);
  tex.type = THREE.UnsignedByteType;
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createFlowOverlayMaterial(textures = null, flowMap = null) {
  const turbulenceTex = textures?.turbulence || null;

  return new THREE.ShaderMaterial({
    name: 'FrozenPondFlowMaterial',
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowMap: { value: flowMap },
      uTurbulence: { value: turbulenceTex },
      uHasTurbulence: { value: turbulenceTex ? 1.0 : 0.0 },
      uShallowColor: { value: new THREE.Color(0x8dbad6) },
      uDeepColor: { value: new THREE.Color(0x1f3a52) },
      uIceColor: { value: new THREE.Color(0xdcebf7) },
      uFresnelPower: { value: 2.8 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4( position, 1.0 );
        vWorldNormal = normalize( mat3( modelMatrix ) * normal );
        vViewDir = normalize( cameraPosition - worldPos.xyz );
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uFlowMap;
      uniform sampler2D uTurbulence;
      uniform float uHasTurbulence;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uIceColor;
      uniform float uFresnelPower;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      float pondHash( vec2 p ) {
        p = fract( p * vec2( 234.34, 435.345 ) );
        p += dot( p, p + 34.23 );
        return fract( p.x * p.y );
      }

      float pondNoise( vec2 p ) {
        vec2 i = floor( p );
        vec2 f = fract( p );
        f = f * f * ( 3.0 - 2.0 * f );
        float a = pondHash( i );
        float b = pondHash( i + vec2( 1.0, 0.0 ) );
        float c = pondHash( i + vec2( 0.0, 1.0 ) );
        float d = pondHash( i + vec2( 1.0, 1.0 ) );
        return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
      }

      float sampleRipple( vec2 uv ) {
        if ( uHasTurbulence > 0.5 ) {
          return texture2D( uTurbulence, uv ).r;
        }
        return pondNoise( uv * 6.0 ) * 0.65 + pondNoise( uv * 13.0 ) * 0.35;
      }

      void main() {
        vec2 centered = vUv * 2.0 - 1.0;
        float dist = length( centered );

        // Sample procedural flow vector in [-1, 1]
        vec2 flow = texture2D( uFlowMap, vUv ).rg * 2.0 - 1.0;

        // Dual-phase scrolling distortion to prevent stretching
        float phaseSpeed = 0.22;
        float phase0 = fract( uTime * phaseSpeed );
        float phase1 = fract( uTime * phaseSpeed + 0.5 );
        float flowBlend = abs( ( 0.5 - phase0 ) / 0.5 );

        vec2 uv0 = vUv * 2.4 + flow * phase0 * 0.28;
        vec2 uv1 = vUv * 2.4 + flow * phase1 * 0.28;

        float r0 = sampleRipple( uv0 );
        float r1 = sampleRipple( uv1 );
        float ripple = mix( r0, r1, flowBlend );

        // Frozen edge ice mask with organic noise edge
        float edgeNoise = sampleRipple( vUv * 3.1 + vec2( 0.37, 0.71 ) );
        float iceMask = smoothstep( 0.56, 0.94, dist + ( edgeNoise - 0.5 ) * 0.26 );

        // Fresnel rim lighting
        float ndotv = max( dot( normalize( vWorldNormal ), normalize( vViewDir ) ), 0.0 );
        float fresnel = pow( 1.0 - ndotv, uFresnelPower );

        vec3 waterCol = mix( uDeepColor, uShallowColor, clamp( ripple * 0.7 + fresnel * 0.6, 0.0, 1.0 ) );
        waterCol += vec3( 0.14, 0.22, 0.30 ) * smoothstep( 0.55, 0.88, ripple ) * ( 1.0 - iceMask );

        vec3 iceCol = uIceColor * ( 0.82 + 0.24 * edgeNoise );
        vec3 finalColor = mix( waterCol, iceCol, iceMask );

        // Semi-transparent over the planar reflector in the liquid center, frosted near rim
        float waterAlpha = mix( 0.30, 0.52, fresnel );
        float alpha = mix( waterAlpha, 0.86, iceMask );

        // Soft outer feather
        alpha *= 1.0 - smoothstep( 0.95, 1.02, dist );

        gl_FragColor = vec4( finalColor, alpha );
      }
    `,
  });
}

function createPondRimAndBoulders(radius, baseY, x, z, getSurfaceHeightAt, textures) {
  const rimGroup = new THREE.Group();
  rimGroup.name = 'frozenPondRim';

  // Organic snowy ice rim ring
  const rimGeo = new THREE.TorusGeometry(radius * 1.01, 0.2, 12, 48);
  rimGeo.rotateX(Math.PI / 2);
  const pos = rimGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const radialScale = 1 + Math.sin(ang * 5.0) * 0.045 + Math.cos(ang * 9.0 + 1.2) * 0.025;
    const heightScale = 0.52 + Math.sin(ang * 7.0 + 0.4) * 0.16;
    pos.setXYZ(i, vx * radialScale, vy * heightScale, vz * radialScale);
  }
  rimGeo.computeVertexNormals();

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd9e8f5,
    roughness: 0.72,
    metalness: 0.04,
    map: textures?.snowAlbedo || null,
    normalMap: textures?.snowNormal || null,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 0.015;
  rimMesh.scale.set(1, 0.72, 1);
  rimMesh.receiveShadow = true;
  rimGroup.add(rimMesh);

  // Batu alam matte tanpa tekstur kotak paving agar terlihat alami
  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0x626c7a,
    roughness: 0.9,
    metalness: 0.03,
    flatShading: true,
  });
  const frostCapMat = new THREE.MeshStandardMaterial({
    color: 0xe3edf7,
    roughness: 0.78,
    metalness: 0.02,
    map: textures?.snowAlbedo || null,
  });

  const boulderCount = 12;
  for (let i = 0; i < boulderCount; i++) {
    const angle = (i / boulderCount) * Math.PI * 2 + Math.sin(i * 2.13) * 0.16;
    const dist = radius + 0.12 + ((i * 37) % 10) * 0.022;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    const scale = 0.18 + ((i * 19) % 10) * 0.025;

    const rockGeo = new THREE.DodecahedronGeometry(scale, 1);
    rockGeo.scale(1.18, 0.72, 1.0);
    const rock = new THREE.Mesh(rockGeo, boulderMat);

    const surfaceY = typeof getSurfaceHeightAt === 'function' ? getSurfaceHeightAt(x + bx, z + bz) : baseY;
    const localY = surfaceY - baseY;
    rock.position.set(bx, localY + scale * 0.25, bz);
    rock.rotation.set(Math.sin(i * 1.7) * 0.2, angle + i * 0.8, Math.cos(i * 2.3) * 0.15);
    rock.castShadow = true;
    rock.receiveShadow = true;
    rimGroup.add(rock);

    // Subtle snow frost cap on upper side of every other boulder
    if (i % 2 === 0) {
      const capGeo = new THREE.SphereGeometry(scale * 0.68, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
      capGeo.scale(1.15, 0.45, 0.98);
      const cap = new THREE.Mesh(capGeo, frostCapMat);
      cap.position.set(bx, localY + scale * 0.56, bz);
      cap.rotation.y = angle;
      rimGroup.add(cap);
    }
  }

  return rimGroup;
}

/**
 * Builds a winter half-frozen reflecting spring pond with planar Reflector
 * and an animated dual-phase Flow Map Distortion surface layer.
 */
export function createFrozenReflectingPond(
  textures = null,
  {
    x = 7.4,
    z = -8.2,
    radius = 2.35,
    getSurfaceHeightAt = () => 0,
  } = {}
) {
  const baseY = typeof getSurfaceHeightAt === 'function' ? getSurfaceHeightAt(x, z) : 0;
  const group = new THREE.Group();
  group.name = 'frozenReflectingPond';
  group.position.set(x, baseY, z);

  // Planar reflection layer
  const reflectorGeo = new THREE.CircleGeometry(radius, 48);
  let reflector = null;
  try {
    reflector = new Reflector(reflectorGeo, {
      clipBias: 0.004,
      textureWidth: 192,
      textureHeight: 192,
      color: 0x6f8fa8,
    });
    if (typeof reflector.onBeforeRender === 'function') {
      const originalOnBeforeRender = reflector.onBeforeRender;
      let reflectFrame = 0;
      reflector.onBeforeRender = function throttledReflect(...args) {
        if (reflectFrame === 0 || reflectFrame % 4 === 0) {
          originalOnBeforeRender.apply(this, args);
        }
        reflectFrame = (reflectFrame + 1) % 10000;
      };
    }
  } catch {
    // Fallback if Reflector is unavailable in a restricted runtime
    const fallbackMat = new THREE.MeshStandardMaterial({
      color: 0x6f8fa8,
      roughness: 0.12,
      metalness: 0.72,
    });
    reflector = new THREE.Mesh(reflectorGeo, fallbackMat);
  }
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.035;
  reflector.name = 'pondPlanarReflector';
  group.add(reflector);

  // Animated flow-map distortion water / half-frozen ice layer above reflector
  const flowMap = createProceduralFlowMapTexture(64);
  const flowMaterial = createFlowOverlayMaterial(textures, flowMap);
  const overlayGeo = new THREE.CircleGeometry(radius * 1.02, 48);
  const overlayMesh = new THREE.Mesh(overlayGeo, flowMaterial);
  overlayMesh.rotation.x = -Math.PI / 2;
  overlayMesh.position.y = 0.05;
  overlayMesh.name = 'pondFlowOverlay';
  group.add(overlayMesh);

  // Organic snowy ice rim & perimeter boulders seated at terrain height
  const rimGroup = createPondRimAndBoulders(radius, baseY, x, z, getSurfaceHeightAt, textures);
  group.add(rimGroup);

  return {
    group,
    reflector,
    flowMaterial,
    update(elapsedTime = 0) {
      if (flowMaterial?.uniforms?.uTime) {
        flowMaterial.uniforms.uTime.value = elapsedTime;
      }
    },
  };
}
