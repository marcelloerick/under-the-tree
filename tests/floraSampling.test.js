import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createFractalForest,
  createFractalPineTree,
} from '../src/scene/graphics/fractalTree.js';
import {
  samplePoissonDisk2D,
  samplePoissonRing,
} from '../src/scene/graphics/poissonDisk.js';

function assertPoissonInvariant(points, minDist) {
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dist = Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z);
      expect(dist).toBeGreaterThanOrEqual(minDist - 1e-6);
    }
  }
}

function makeMockDataTexture(size = 8, fill = 255) {
  const data = new Uint8Array(size * size * 4);
  data.fill(fill);
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

describe('poissonDisk sampling', () => {
  it('enforces minDist invariant and bounds for samplePoissonDisk2D', () => {
    const width = 20;
    const height = 16;
    const minDist = 2.4;
    const pts = samplePoissonDisk2D({ width, height, minDist, k: 30, seed: 2026 });

    expect(pts.length).toBeGreaterThan(10);
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(-width / 2);
      expect(p.x).toBeLessThanOrEqual(width / 2);
      expect(p.z).toBeGreaterThanOrEqual(-height / 2);
      expect(p.z).toBeLessThanOrEqual(height / 2);
    }
    assertPoissonInvariant(pts, minDist);
  });

  it('enforces minDist invariant and ring bounds for samplePoissonRing', () => {
    const minR = 6.5;
    const maxR = 14.0;
    const minDist = 2.2;
    const pts = samplePoissonRing({ minR, maxR, minDist, k: 30, seed: 2026 });

    expect(pts.length).toBeGreaterThan(15);
    for (const p of pts) {
      const r = Math.hypot(p.x, p.z);
      expect(r).toBeGreaterThanOrEqual(minR - 1e-6);
      expect(r).toBeLessThanOrEqual(maxR + 1e-6);
      expect(p.radius).toBeCloseTo(r, 6);
      expect(p.angle).toBeCloseTo(Math.atan2(p.z, p.x), 6);
    }
    assertPoissonInvariant(pts, minDist);
  });

  it('is deterministic for the same seed and varies for different seeds', () => {
    const a = samplePoissonDisk2D({ width: 18, height: 18, minDist: 2.5, seed: 777 });
    const b = samplePoissonDisk2D({ width: 18, height: 18, minDist: 2.5, seed: 777 });
    const c = samplePoissonDisk2D({ width: 18, height: 18, minDist: 2.5, seed: 778 });
    expect(a).toEqual(b);
    expect(c).not.toEqual(a);

    const ra = samplePoissonRing({ minR: 5, maxR: 12, minDist: 2.5, seed: 99 });
    const rb = samplePoissonRing({ minR: 5, maxR: 12, minDist: 2.5, seed: 99 });
    expect(ra).toEqual(rb);
  });

  it('respects optional filter predicates cleanly', () => {
    const filter = (x, z) => x > -2 && !(Math.hypot(x - 6, z) < 3.5);
    const pts = samplePoissonDisk2D({
      width: 24,
      height: 24,
      minDist: 2.1,
      seed: 123,
      filter,
    });
    expect(pts.length).toBeGreaterThan(5);
    for (const p of pts) {
      expect(filter(p.x, p.z)).toBe(true);
    }
    assertPoissonInvariant(pts, 2.1);

    const ringPts = samplePoissonRing({
      minR: 5,
      maxR: 12,
      minDist: 2.0,
      seed: 321,
      filter: (x, z) => z >= 0,
    });
    expect(ringPts.length).toBeGreaterThan(5);
    for (const p of ringPts) {
      expect(p.z).toBeGreaterThanOrEqual(0);
    }
    assertPoissonInvariant(ringPts, 2.0);

    const empty = samplePoissonDisk2D({
      width: 10,
      height: 10,
      minDist: 2,
      filter: () => false,
    });
    expect(empty).toEqual([]);
  });
});

describe('fractalTree generation', () => {
  it('builds a recursive fractal pine tree with textures = null', () => {
    const tree = createFractalPineTree({ height: 4.8, baseRadius: 1.45, depth: 3, seed: 42 });
    expect(tree).toBeInstanceOf(THREE.Group);

    let totalMeshes = 0;
    let trunkMeshes = 0;
    let frondMeshes = 0;
    let snowMeshes = 0;

    tree.traverse((obj) => {
      if (!obj.isMesh) return;
      totalMeshes++;
      if (obj.name === 'trunkSegment') trunkMeshes++;
      if (obj.name === 'pineFrond') {
        frondMeshes++;
        expect(obj.material.alphaMap).toBeNull();
        expect(obj.material.alphaTest).toBe(0);
        expect(obj.material.side).toBe(THREE.DoubleSide);
        expect(obj.material.transparent).toBe(false);
      }
      if (obj.name === 'snowTuft') snowMeshes++;
    });

    expect(totalMeshes).toBeGreaterThan(50);
    expect(trunkMeshes).toBe(6);
    expect(frondMeshes).toBeGreaterThan(20);
    expect(snowMeshes).toBeGreaterThan(0);
  });

  it('applies bark textures and alpha-masked foliage setup with mock DataTextures', () => {
    const textures = {
      barkAlbedo: makeMockDataTexture(8, 120),
      barkNormal: makeMockDataTexture(8, 128),
      foliageAlpha: makeMockDataTexture(8, 255),
      snowAlbedo: makeMockDataTexture(8, 240),
    };

    const tree = createFractalPineTree({
      height: 5.0,
      baseRadius: 1.5,
      depth: 3,
      seed: 7,
      textures,
    });

    let checkedBark = false;
    let checkedFoliage = false;

    tree.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.name === 'trunkSegment') {
        expect(obj.material.map).toBe(textures.barkAlbedo);
        expect(obj.material.normalMap).toBe(textures.barkNormal);
        checkedBark = true;
      }
      if (obj.name === 'pineFrond') {
        expect(obj.material.alphaMap).toBe(textures.foliageAlpha);
        expect(obj.material.alphaTest).toBe(0.45);
        expect(obj.material.side).toBe(THREE.DoubleSide);
        expect(obj.material.transparent).toBe(false);
        checkedFoliage = true;
      }
    });

    expect(checkedBark).toBe(true);
    expect(checkedFoliage).toBe(true);
  });

  it('spawns an instanced fractal forest using 4 InstancedMesh draw calls', () => {
    const textures = {
      barkAlbedo: makeMockDataTexture(4, 100),
      barkNormal: makeMockDataTexture(4, 128),
      foliageAlpha: makeMockDataTexture(4, 255),
    };
    const specs = Array.from({ length: 18 }, (_, i) => ({
      x: Math.cos(i) * 14,
      z: Math.sin(i) * 14,
      height: 4.2 + (i % 3) * 0.6,
      baseRadius: 1.3,
      seed: i + 1,
      rotationY: i * 0.5,
    }));

    const forest = createFractalForest(specs, textures);
    expect(forest.children).toHaveLength(4);
    expect(forest.userData.treeCount).toBe(18);
    expect(forest.userData.isInstancedForest).toBe(true);

    const frondInst = forest.getObjectByName('frondInstanced');
    const trunkInst = forest.getObjectByName('trunkInstanced');
    const branchInst = forest.getObjectByName('branchInstanced');
    const snowInst = forest.getObjectByName('snowTuftInstanced');

    expect(trunkInst).toBeInstanceOf(THREE.InstancedMesh);
    expect(branchInst).toBeInstanceOf(THREE.InstancedMesh);
    expect(frondInst).toBeInstanceOf(THREE.InstancedMesh);
    expect(snowInst).toBeInstanceOf(THREE.InstancedMesh);

    expect(trunkInst.count).toBe(18 * 6);
    expect(frondInst.count).toBeGreaterThan(100);
    expect(frondInst.material.alphaMap).toBe(textures.foliageAlpha);
    expect(frondInst.material.alphaTest).toBe(0.45);
    expect(branchInst.castShadow).toBe(false);
    expect(frondInst.castShadow).toBe(false);
    expect(snowInst.castShadow).toBe(false);
  });
});
