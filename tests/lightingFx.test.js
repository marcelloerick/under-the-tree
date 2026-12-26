import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  configureSoftShadows,
  setupGlobalIllumination,
  ensureUv2ForAO,
} from '../src/scene/graphics/lightingAndGI.js';
import { createVolumetricLights } from '../src/scene/graphics/volumetricLights.js';
import { createAdvancedParticleSystems } from '../src/scene/graphics/particleSystems.js';
import { createAuroraBorealis } from '../src/scene/graphics/auroraBorealis.js';

describe('lightingAndGI', () => {
  it('configureSoftShadows configures renderer shadowMap and moonLight shadow settings', () => {
    const renderer = { shadowMap: { enabled: false, type: null } };
    const moonLight = new THREE.DirectionalLight(0xffffff, 1);

    configureSoftShadows(renderer, moonLight);

    expect(renderer.shadowMap.enabled).toBe(true);
    expect(renderer.shadowMap.type).toBe(THREE.PCFSoftShadowMap);
    expect(moonLight.shadow.mapSize.x).toBe(1024);
    expect(moonLight.shadow.mapSize.y).toBe(1024);
    expect(moonLight.shadow.radius).toBe(3.5);
    expect(moonLight.shadow.bias).toBeCloseTo(-0.0004, 6);
    expect(moonLight.shadow.normalBias).toBeCloseTo(0.035, 6);
  });

  it('setupGlobalIllumination adds bounce lights without WebGL renderer and disposes cleanly', () => {
    const scene = new THREE.Scene();
    const gi = setupGlobalIllumination(scene, null);

    expect(gi.envTarget).toBeNull();
    expect(gi.bounceLights).toHaveLength(3);
    expect(scene.getObjectByName('giWarmSnowBounce')).toBeTruthy();
    expect(scene.getObjectByName('giCampfireBounce')).toBeTruthy();
    expect(scene.getObjectByName('giCoolSkyBounce')).toBeTruthy();

    gi.dispose();

    expect(scene.getObjectByName('giWarmSnowBounce')).toBeUndefined();
    expect(scene.getObjectByName('giCampfireBounce')).toBeUndefined();
    expect(scene.getObjectByName('giCoolSkyBounce')).toBeUndefined();
  });

  it('ensureUv2ForAO copies uv to uv2 when missing and leaves existing uv2 untouched', () => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    expect(box.attributes.uv2).toBeUndefined();

    ensureUv2ForAO(box);
    expect(box.attributes.uv2).toBeDefined();
    expect(box.attributes.uv2.count).toBe(box.attributes.uv.count);

    // Existing uv2 should not be overwritten
    const customUv2 = new THREE.BufferAttribute(new Float32Array(box.attributes.uv.array.length).fill(0.25), 2);
    box.setAttribute('uv2', customUv2);
    ensureUv2ForAO(box);
    expect(box.attributes.uv2).toBe(customUv2);

    box.dispose();
  });
});

describe('volumetricLights', () => {
  it('creates 3 volumetric shafts, updates time uniform, and disposes cleanly', () => {
    const scene = new THREE.Scene();
    const fx = createVolumetricLights(scene, null);

    expect(fx.group).toBeInstanceOf(THREE.Group);
    expect(fx.group.children).toHaveLength(3);
    expect(scene.children).toContain(fx.group);

    fx.update(1.0);
    for (const child of fx.group.children) {
      expect(child.material.uniforms.uTime.value).toBe(1.0);
      expect(child.material.blending).toBe(THREE.AdditiveBlending);
      expect(child.material.depthWrite).toBe(false);
    }

    fx.dispose();
    expect(scene.children).not.toContain(fx.group);
  });

  it('supports optional turbulence texture uniform', () => {
    const scene = new THREE.Scene();
    const turbTex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
    turbTex.needsUpdate = true;

    const fx = createVolumetricLights(scene, { turbulence: turbTex });
    for (const child of fx.group.children) {
      expect(child.material.uniforms.uHasTurbulence.value).toBe(1.0);
      expect(child.material.uniforms.uTurbulence.value).toBe(turbTex);
    }

    fx.dispose();
    turbTex.dispose();
  });
});

describe('particleSystems', () => {
  it('creates 3 emitters, advances particle positions on update, and disposes cleanly', () => {
    const scene = new THREE.Scene();
    const particles = createAdvancedParticleSystems(scene);

    expect(particles.group).toBeInstanceOf(THREE.Group);
    expect(particles.group.getObjectByName('campfireEmbers')).toBeTruthy();
    expect(particles.group.getObjectByName('campfireSmoke')).toBeTruthy();
    expect(particles.group.getObjectByName('magicDust')).toBeTruthy();
    expect(scene.children).toContain(particles.group);

    const embers = particles.group.getObjectByName('campfireEmbers');
    const smoke = particles.group.getObjectByName('campfireSmoke');
    const dust = particles.group.getObjectByName('magicDust');

    const beforeEmbers = embers.geometry.attributes.position.array.slice();
    const beforeSmoke = smoke.geometry.attributes.position.array.slice();
    const beforeDust = dust.geometry.attributes.position.array.slice();

    particles.update(0.016, 1.0);

    const afterEmbers = embers.geometry.attributes.position.array;
    const afterSmoke = smoke.geometry.attributes.position.array;
    const afterDust = dust.geometry.attributes.position.array;

    const moved = (a, b) => a.some((val, i) => Math.abs(val - b[i]) > 1e-6);
    expect(moved(beforeEmbers, afterEmbers)).toBe(true);
    expect(moved(beforeSmoke, afterSmoke)).toBe(true);
    expect(moved(beforeDust, afterDust)).toBe(true);

    particles.dispose();
    expect(scene.children).not.toContain(particles.group);
  });
});

describe('auroraBorealis', () => {
  it('creates curved aurora ribbons, updates time uniform, and disposes cleanly', () => {
    const scene = new THREE.Scene();
    const aurora = createAuroraBorealis(scene, null);

    expect(aurora.group).toBeInstanceOf(THREE.Group);
    expect(aurora.group.children).toHaveLength(3);
    expect(scene.children).toContain(aurora.group);

    aurora.update(2.5);
    for (const child of aurora.group.children) {
      expect(child.material.uniforms.uTime.value).toBe(2.5);
      expect(child.material.blending).toBe(THREE.AdditiveBlending);
      expect(child.material.depthWrite).toBe(false);
    }

    aurora.dispose();
    expect(scene.children).not.toContain(aurora.group);
  });
});
