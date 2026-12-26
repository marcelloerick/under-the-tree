import * as THREE from 'three';

function appendCacheKey(material, suffix) {
  const prevFn = typeof material.customProgramCacheKey === 'function'
    ? material.customProgramCacheKey.bind(material)
    : null;
  material.customProgramCacheKey = () => {
    const base = prevFn ? String(prevFn()) : '';
    return base ? `${base}|${suffix}` : suffix;
  };
}

/**
 * Adds procedural curvature / normal-slope + world-space noise edge wear / frost
 * to a MeshStandardMaterial via onBeforeCompile.
 */
export function applyEdgeWear(
  material,
  {
    edgeColor = 0xdbe6f2,
    wearStrength = 0.35,
    wearSharpness = 2.6,
    noiseScale = 4.0,
  } = {},
) {
  if (!material) return material;

  const color = new THREE.Color(edgeColor);
  const prevOnBeforeCompile = typeof material.onBeforeCompile === 'function'
    ? material.onBeforeCompile.bind(material)
    : null;

  const key = `edgeWear:${color.getHexString()}:${wearStrength.toFixed(3)}:${wearSharpness.toFixed(3)}:${noiseScale.toFixed(3)}`;
  appendCacheKey(material, key);

  material.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile(shader, renderer);
    }

    if (!shader || typeof shader.vertexShader !== 'string' || typeof shader.fragmentShader !== 'string') {
      return;
    }

    shader.uniforms.uEdgeWearColor = { value: color.clone() };
    shader.uniforms.uEdgeWearStrength = { value: wearStrength };
    shader.uniforms.uEdgeWearSharpness = { value: wearSharpness };
    shader.uniforms.uEdgeWearNoiseScale = { value: noiseScale };

    if (
      shader.vertexShader.includes('#include <common>') &&
      shader.vertexShader.includes('#include <worldpos_vertex>')
    ) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
varying vec3 vEdgeWearWorldPos;
varying vec3 vEdgeWearWorldNormal;`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 ewWorldPos = vec4( transformed, 1.0 );
vec3 ewNormal = objectNormal;
#ifdef USE_INSTANCING
  ewWorldPos = instanceMatrix * ewWorldPos;
  ewNormal = mat3( instanceMatrix ) * ewNormal;
#endif
ewWorldPos = modelMatrix * ewWorldPos;
vEdgeWearWorldPos = ewWorldPos.xyz;
vEdgeWearWorldNormal = normalize( mat3( modelMatrix ) * ewNormal );`,
      );
    }

    if (
      shader.fragmentShader.includes('#include <common>') &&
      shader.fragmentShader.includes('#include <color_fragment>')
    ) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
uniform vec3 uEdgeWearColor;
uniform float uEdgeWearStrength;
uniform float uEdgeWearSharpness;
uniform float uEdgeWearNoiseScale;
varying vec3 vEdgeWearWorldPos;
varying vec3 vEdgeWearWorldNormal;`,
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 ewN = normalize( vEdgeWearWorldNormal );
  float ewSlope = pow( clamp( 1.0 - abs( ewN.y ), 0.0, 1.0 ), max( 0.5, uEdgeWearSharpness * 0.6 ) );
  float ewTopFrost = pow( clamp( ewN.y * 0.5 + 0.5, 0.0, 1.0 ), max( 0.5, uEdgeWearSharpness ) );
  vec3 ewP = vEdgeWearWorldPos * uEdgeWearNoiseScale;
  float ewNoise = clamp( 0.5 + 0.3 * sin( ewP.x * 3.7 + cos( ewP.z * 4.1 ) ) + 0.2 * sin( ewP.y * 5.3 - ewP.x * 2.9 ), 0.0, 1.0 );
  float ewCurvature = clamp( length( fwidth( ewN ) ) * 6.0, 0.0, 1.0 );
  float ewMask = clamp( ( ewCurvature * 0.8 + ewTopFrost * 0.55 + ewSlope * 0.25 ) * ewNoise, 0.0, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uEdgeWearColor, ewMask * uEdgeWearStrength );
}`,
      );
    }
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Adds view-dependent backlit wrap subsurface scattering translucency
 * to a MeshStandardMaterial via onBeforeCompile.
 */
export function applySubsurfaceScattering(
  material,
  {
    sssColor = 0xfff0d4,
    distortion = 0.25,
    power = 2.2,
    scale = 0.55,
  } = {},
) {
  if (!material) return material;

  const color = new THREE.Color(sssColor);
  const prevOnBeforeCompile = typeof material.onBeforeCompile === 'function'
    ? material.onBeforeCompile.bind(material)
    : null;

  const key = `sss:${color.getHexString()}:${distortion.toFixed(3)}:${power.toFixed(3)}:${scale.toFixed(3)}`;
  appendCacheKey(material, key);

  material.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile(shader, renderer);
    }

    if (!shader || typeof shader.vertexShader !== 'string' || typeof shader.fragmentShader !== 'string') {
      return;
    }

    shader.uniforms.uSssColor = { value: color.clone() };
    shader.uniforms.uSssDistortion = { value: distortion };
    shader.uniforms.uSssPower = { value: power };
    shader.uniforms.uSssScale = { value: scale };
    shader.uniforms.uSssLightDir = { value: new THREE.Vector3(-0.45, 0.65, -0.6).normalize() };

    if (
      shader.vertexShader.includes('#include <common>') &&
      shader.vertexShader.includes('#include <worldpos_vertex>')
    ) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
varying vec3 vSssWorldPos;
varying vec3 vSssWorldNormal;`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 sssWorldPos = vec4( transformed, 1.0 );
vec3 sssNormal = objectNormal;
#ifdef USE_INSTANCING
  sssWorldPos = instanceMatrix * sssWorldPos;
  sssNormal = mat3( instanceMatrix ) * sssNormal;
#endif
sssWorldPos = modelMatrix * sssWorldPos;
vSssWorldPos = sssWorldPos.xyz;
vSssWorldNormal = normalize( mat3( modelMatrix ) * sssNormal );`,
      );
    }

    if (
      shader.fragmentShader.includes('#include <common>') &&
      shader.fragmentShader.includes('#include <emissivemap_fragment>')
    ) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
uniform vec3 uSssColor;
uniform float uSssDistortion;
uniform float uSssPower;
uniform float uSssScale;
uniform vec3 uSssLightDir;
varying vec3 vSssWorldPos;
varying vec3 vSssWorldNormal;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  vec3 sssN = normalize( vSssWorldNormal );
  vec3 sssV = normalize( cameraPosition - vSssWorldPos );
  vec3 sssL = normalize( uSssLightDir );
  vec3 sssH = normalize( sssL + sssN * uSssDistortion );
  float sssBack = pow( clamp( dot( sssV, -sssH ), 0.0, 1.0 ), max( 0.5, uSssPower ) );
  float sssWrap = clamp( ( dot( sssN, sssL ) + 0.5 ) / 1.5, 0.0, 1.0 );
  totalEmissiveRadiance += uSssColor * ( sssBack * uSssScale + sssWrap * uSssScale * 0.18 );
}`,
      );
    }
  };

  material.needsUpdate = true;
  return material;
}
