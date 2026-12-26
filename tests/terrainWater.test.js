import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyRockDisplacement,
  applyTerrainTextureSplatting,
  createDisplacedSnowTerrain,
  createSplatMapTexture,
} from '../src/scene/graphics/terrainSplatting.js';
import { createFrozenReflectingPond } from '../src/scene/graphics/frozenPond.js';

function makeMockDataTexture(size = 32, value = 128) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
    data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

describe('terrainSplatting & frozenPond', () => {
  it('createSplatMapTexture returns a valid RGBA DataTexture with expected regional weights', () => {
    const size = 64;
    const tex = createSplatMapTexture(size);
    expect(tex).toBeInstanceOf(THREE.DataTexture);
    expect(tex.image.width).toBe(size);
    expect(tex.image.height).toBe(size);
    expect(tex.image.data.length).toBe(size * size * 4);
    expect(tex.colorSpace).toBe(THREE.NoColorSpace);

    const sampleAtXZ = (x, z, maxRadius = 58) => {
      const ix = Math.round(((x + maxRadius) / (2 * maxRadius)) * (size - 1));
      const iy = Math.round(((z + maxRadius) / (2 * maxRadius)) * (size - 1));
      const idx = (iy * size + ix) * 4;
      const d = tex.image.data;
      return { r: d[idx], g: d[idx + 1], b: d[idx + 2], a: d[idx + 3] };
    };

    // Origin should be predominantly deep snow (R)
    const center = sampleAtXZ(0, 0);
    expect(center.r).toBeGreaterThan(center.a);
    expect(center.r).toBeGreaterThan(center.b);

    // Near campfire should have elevated earth/ash (B)
    const fire = sampleAtXZ(-3.85, 3.85);
    expect(fire.b).toBeGreaterThan(center.b);

    // Far outer slope should have exposed rock weight (A)
    let maxOuterRock = 0;
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
      const s = sampleAtXZ(Math.cos(angle) * 46, Math.sin(angle) * 46);
      maxOuterRock = Math.max(maxOuterRock, s.a);
    }
    expect(maxOuterRock).toBeGreaterThan(20);
  });

  it('createDisplacedSnowTerrain creates uv, uv2, position, flat clearing, and masked displacement', () => {
    const snowDisplacement = makeMockDataTexture(16, 200);
    const turbulence = makeMockDataTexture(16, 128);
    const { geometry, material, mesh } = createDisplacedSnowTerrain({
      snowDisplacement,
      turbulence,
    });

    expect(geometry.attributes.position).toBeTruthy();
    expect(geometry.attributes.uv).toBeTruthy();
    expect(geometry.attributes.uv2).toBeTruthy();
    expect(geometry.attributes.aDispMask).toBeTruthy();
    expect(mesh).toBeInstanceOf(THREE.Mesh);
    expect(material.displacementMap).toBe(snowDisplacement);
    expect(material.displacementScale).toBeCloseTo(0.14);
    expect(material.displacementBias).toBeCloseTo(-0.04);

    // Verify flat clearing y === 0 near origin and disp mask === 0 inside r <= 5.5
    const pos = geometry.attributes.position;
    const mask = geometry.attributes.aDispMask;
    let checkedNear = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r <= 5.5) {
        expect(y).toBe(0);
        expect(mask.getX(i)).toBe(0);
        checkedNear++;
      } else if (r <= 10.5) {
        expect(y).toBe(0);
      }
    }
    expect(checkedNear).toBeGreaterThan(100);
  });

  it('applyTerrainTextureSplatting attaches onBeforeCompile and distinct customProgramCacheKey', () => {
    const mat = new THREE.MeshStandardMaterial();
    const origKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
    const textures = { turbulence: makeMockDataTexture(16, 110) };

    applyTerrainTextureSplatting(mat, textures);
    expect(typeof mat.onBeforeCompile).toBe('function');
    expect(typeof mat.customProgramCacheKey).toBe('function');
    expect(mat.customProgramCacheKey()).not.toBe(origKey);
    expect(mat.customProgramCacheKey()).toContain('terrain-splat');

    // Run onBeforeCompile against a mock shader object resembling Three.js r172 chunks
    const mockShader = {
      uniforms: {},
      vertexShader: `#include <common>\nvoid main() {\n#include <displacementmap_vertex>\n#include <worldpos_vertex>\n}`,
      fragmentShader: `#include <common>\nvoid main() {\n#include <color_fragment>\n#include <roughnessmap_fragment>\n}`,
    };
    mat.onBeforeCompile(mockShader, {});
    expect(mockShader.vertexShader).toContain('vTerrainSplatUv');
    expect(mockShader.fragmentShader).toContain('uTerrainSplatMap');
    expect(mockShader.uniforms.uTerrainSplatMap).toBeTruthy();
    expect(mockShader.uniforms.uTerrainTurbulence.value).toBe(textures.turbulence);
  });

  it('applyRockDisplacement sets displacement and normal maps safely', () => {
    const mat = new THREE.MeshStandardMaterial();
    const stoneNormal = makeMockDataTexture(16, 128);
    const snowDisplacement = makeMockDataTexture(16, 180);

    applyRockDisplacement(mat, { stoneNormal, snowDisplacement }, { scale: 0.08, bias: -0.02 });
    expect(mat.displacementMap).toBe(snowDisplacement);
    expect(mat.displacementScale).toBeCloseTo(0.08);
    expect(mat.displacementBias).toBeCloseTo(-0.02);
    expect(mat.normalMap).toBe(stoneNormal);

    // Safe with null textures
    const matEmpty = new THREE.MeshStandardMaterial();
    expect(() => applyRockDisplacement(matEmpty, null)).not.toThrow();
    expect(matEmpty.displacementMap).toBeNull();
  });

  it('createFrozenReflectingPond builds reflector, flowMaterial, and updates time cleanly in Node', () => {
    const turbulence = makeMockDataTexture(16, 140);
    const pond = createFrozenReflectingPond(
      { turbulence },
      { x: 7.4, z: -8.2, radius: 2.35, getSurfaceHeightAt: () => 0.12 }
    );

    expect(pond.group).toBeInstanceOf(THREE.Group);
    expect(pond.group.position.x).toBeCloseTo(7.4);
    expect(pond.group.position.y).toBeCloseTo(0.12);
    expect(pond.group.position.z).toBeCloseTo(-8.2);
    expect(pond.reflector).toBeTruthy();
    expect(pond.reflector.isReflector).toBe(true);
    expect(pond.flowMaterial).toBeInstanceOf(THREE.ShaderMaterial);
    expect(pond.flowMaterial.uniforms.uTime.value).toBe(0);

    pond.update(1.5);
    expect(pond.flowMaterial.uniforms.uTime.value).toBeCloseTo(1.5);
  });
});
