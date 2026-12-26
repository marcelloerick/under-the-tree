import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createFoliageAlphaMaskTexture,
  createProceduralTextures,
  createSnowflakeAlphaMaskTexture,
  createTurbulenceTexture,
} from '../src/scene/graphics/proceduralTextures.js';
import {
  applyEdgeWear,
  applySubsurfaceScattering,
} from '../src/scene/graphics/materialEnhancements.js';

const EXPECTED_KEYS = [
  'snowAlbedo',
  'snowNormal',
  'snowRoughness',
  'snowDisplacement',
  'barkAlbedo',
  'barkNormal',
  'stoneAlbedo',
  'stoneNormal',
  'stoneRoughness',
  'woodAlbedo',
  'woodNormal',
  'hayAlbedo',
  'hayNormal',
  'aoNoise',
  'turbulence',
  'foliageAlpha',
  'snowflakeAlpha',
];

const ALBEDO_KEYS = new Set([
  'snowAlbedo',
  'barkAlbedo',
  'stoneAlbedo',
  'woodAlbedo',
  'hayAlbedo',
]);

function computeVariance(data) {
  let sum = 0;
  const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    sum += data[i];
  }
  const mean = sum / n;
  let sq = 0;
  for (let i = 0; i < data.length; i += 4) {
    const d = data[i] - mean;
    sq += d * d;
  }
  return sq / n;
}

describe('proceduralTextures', () => {
  it('returns all 17 DataTextures with valid metadata and non-zero variance', () => {
    const textures = createProceduralTextures();
    expect(Object.keys(textures).sort()).toEqual([...EXPECTED_KEYS].sort());

    for (const key of EXPECTED_KEYS) {
      const tex = textures[key];
      expect(tex).toBeInstanceOf(THREE.DataTexture);
      expect(tex.format).toBe(THREE.RGBAFormat);
      expect(tex.wrapS).toBe(THREE.RepeatWrapping);
      expect(tex.wrapT).toBe(THREE.RepeatWrapping);
      expect(tex.image.width).toBeGreaterThan(0);
      expect(tex.image.height).toBeGreaterThan(0);
      expect(tex.image.data).toBeInstanceOf(Uint8Array);
      expect(tex.image.data.length).toBe(tex.image.width * tex.image.height * 4);
      expect(tex.version).toBeGreaterThan(0);

      if (ALBEDO_KEYS.has(key)) {
        expect(tex.colorSpace).toBe(THREE.SRGBColorSpace);
      } else {
        expect(tex.colorSpace).toBe(THREE.NoColorSpace);
      }

      expect(computeVariance(tex.image.data)).toBeGreaterThan(0);
      tex.dispose();
    }
  });

  it('produces deterministic output across repeated calls', () => {
    const first = createProceduralTextures();
    const second = createProceduralTextures();

    for (const key of EXPECTED_KEYS) {
      expect(Array.from(first[key].image.data)).toEqual(Array.from(second[key].image.data));
      first[key].dispose();
      second[key].dispose();
    }
  });

  it('exports standalone turbulence, foliage, and snowflake mask generators', () => {
    const turb = createTurbulenceTexture(32, 77);
    expect(turb.image.width).toBe(32);
    expect(turb.image.height).toBe(32);
    expect(turb.colorSpace).toBe(THREE.NoColorSpace);
    expect(computeVariance(turb.image.data)).toBeGreaterThan(0);

    const foliage = createFoliageAlphaMaskTexture(64);
    expect(foliage.image.width).toBe(64);
    expect(computeVariance(foliage.image.data)).toBeGreaterThan(0);

    const flake = createSnowflakeAlphaMaskTexture(32);
    expect(flake.image.width).toBe(32);
    expect(computeVariance(flake.image.data)).toBeGreaterThan(0);

    turb.dispose();
    foliage.dispose();
    flake.dispose();
  });
});

describe('materialEnhancements', () => {
  it('applies edge wear and subsurface scattering with distinct cache keys and valid shader injection', () => {
    const wearMat = new THREE.MeshStandardMaterial({ color: 0x888888 });
    const sssMat = new THREE.MeshStandardMaterial({ color: 0x336633 });

    const origKeyA = wearMat.customProgramCacheKey();
    const origKeyB = sssMat.customProgramCacheKey();

    applyEdgeWear(wearMat, { edgeColor: 0xdbe6f2, wearStrength: 0.4, wearSharpness: 2.5, noiseScale: 4.5 });
    applySubsurfaceScattering(sssMat, { sssColor: 0xfff0d4, distortion: 0.3, power: 2.0, scale: 0.6 });

    expect(typeof wearMat.onBeforeCompile).toBe('function');
    expect(typeof sssMat.onBeforeCompile).toBe('function');
    expect(wearMat.customProgramCacheKey()).not.toBe(origKeyA);
    expect(sssMat.customProgramCacheKey()).not.toBe(origKeyB);
    expect(wearMat.customProgramCacheKey()).not.toBe(sssMat.customProgramCacheKey());

    const wearShader = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    wearMat.onBeforeCompile(wearShader, null);
    expect(wearShader.uniforms.uEdgeWearColor).toBeDefined();
    expect(wearShader.vertexShader).toContain('vEdgeWearWorldPos');
    expect(wearShader.fragmentShader).toContain('uEdgeWearColor');

    const sssShader = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    sssMat.onBeforeCompile(sssShader, null);
    expect(sssShader.uniforms.uSssColor).toBeDefined();
    expect(sssShader.vertexShader).toContain('vSssWorldPos');
    expect(sssShader.fragmentShader).toContain('totalEmissiveRadiance');

    wearMat.dispose();
    sssMat.dispose();
  });

  it('chains both hooks cleanly and guards missing shader chunks', () => {
    const comboMat = new THREE.MeshStandardMaterial();
    applyEdgeWear(comboMat);
    applySubsurfaceScattering(comboMat);

    const key = comboMat.customProgramCacheKey();
    expect(key).toContain('edgeWear:');
    expect(key).toContain('sss:');

    const fullShader = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    expect(() => comboMat.onBeforeCompile(fullShader, null)).not.toThrow();
    expect(fullShader.uniforms.uEdgeWearColor).toBeDefined();
    expect(fullShader.uniforms.uSssColor).toBeDefined();

    const minimalShader = { uniforms: {}, vertexShader: 'void main(){}', fragmentShader: 'void main(){}' };
    expect(() => comboMat.onBeforeCompile(minimalShader, null)).not.toThrow();

    comboMat.dispose();
  });
});
