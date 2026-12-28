import * as THREE from 'three';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';

/**
 * Safely configure soft PCF shadow mapping on the renderer and primary moon light.
 */
export function configureSoftShadows(renderer, moonLight) {
  if (renderer && renderer.shadowMap) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  if (moonLight && moonLight.shadow) {
    if (moonLight.shadow.mapSize && typeof moonLight.shadow.mapSize.set === 'function') {
      moonLight.shadow.mapSize.set(1024, 1024);
    }
    moonLight.shadow.radius = 3.5;
    moonLight.shadow.bias = -0.0004;
    moonLight.shadow.normalBias = 0.035;
  }
}

/**
 * Build a minimal procedural night-sky + warm clearing environment scene for PMREM baking.
 */
function createProceduralEnvScene() {
  const envScene = new THREE.Scene();
  envScene.name = 'giProceduralEnvScene';

  // Sky dome gradient: deep midnight zenith fading to cool moonlit horizon
  const skyGeo = new THREE.SphereGeometry(20, 16, 12);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x0b1630,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Cool moon glow patch
  const moonGeo = new THREE.SphereGeometry(2.2, 12, 12);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xaecbff });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(-10, 9, -12);
  envScene.add(moonMesh);

  // Subtle horizon bounce ring (cool blue snow horizon)
  const horizonGeo = new THREE.TorusGeometry(14, 2.2, 8, 24);
  const horizonMat = new THREE.MeshBasicMaterial({ color: 0x263b5e });
  const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
  horizonMesh.rotation.x = Math.PI / 2;
  horizonMesh.position.y = -1.5;
  envScene.add(horizonMesh);

  // Warm ground clearing bounce beneath the tree
  const clearingGeo = new THREE.CircleGeometry(9, 24);
  const clearingMat = new THREE.MeshBasicMaterial({
    color: 0x6b4b2a,
    side: THREE.DoubleSide,
  });
  const clearingMesh = new THREE.Mesh(clearingGeo, clearingMat);
  clearingMesh.rotation.x = -Math.PI / 2;
  clearingMesh.position.y = -6;
  envScene.add(clearingMesh);

  // Warm campfire accent bounce
  const fireGeo = new THREE.SphereGeometry(1.4, 8, 8);
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8b3d });
  const fireMesh = new THREE.Mesh(fireGeo, fireMat);
  fireMesh.position.set(-4, -3.5, 4);
  envScene.add(fireMesh);

  return envScene;
}

function disposeObjectTree(root) {
  root.traverse((node) => {
    if (node.geometry && typeof node.geometry.dispose === 'function') {
      node.geometry.dispose();
    }
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const mat of mats) {
        if (mat && typeof mat.dispose === 'function') {
          mat.dispose();
        }
      }
    }
  });
}

/**
 * Set up subtle multi-bounce global illumination fill lights and, when a valid
 * WebGL renderer is provided, bake a procedural night-sky/clearing PMREM env map.
 */
export function setupGlobalIllumination(scene, renderer = null) {
  let envTarget = null;
  const previousEnvironment = scene ? scene.environment : null;
  const previousEnvIntensity = scene && 'environmentIntensity' in scene
    ? scene.environmentIntensity
    : undefined;

  if (scene && renderer && typeof renderer.getContext === 'function') {
    let pmremGenerator = null;
    let envScene = null;
    try {
      const gl = renderer.getContext();
      if (gl) {
        pmremGenerator = new THREE.PMREMGenerator(renderer);
        envScene = createProceduralEnvScene();
        envTarget = pmremGenerator.fromScene(envScene, 0.04);
        scene.environment = envTarget.texture;
        scene.environmentIntensity = 0.65;
      }
    } catch {
      // Headless/Node environments without a functioning WebGL context skip PMREM cleanly.
      if (envTarget && typeof envTarget.dispose === 'function') {
        envTarget.dispose();
      }
      envTarget = null;
    } finally {
      if (envScene) disposeObjectTree(envScene);
      if (pmremGenerator && typeof pmremGenerator.dispose === 'function') {
        pmremGenerator.dispose();
      }
    }
  }

  // Always add subtle multi-bounce GI fill lights
  const giWarmSnowBounce = new THREE.PointLight(0xffcb8c, 0.85, 16, 1.8);
  giWarmSnowBounce.name = 'giWarmSnowBounce';
  giWarmSnowBounce.position.set(0, 0.45, 0);

  const giCampfireBounce = new THREE.PointLight(0xff8e47, 0.7, 11, 2.0);
  giCampfireBounce.name = 'giCampfireBounce';
  giCampfireBounce.position.set(-3.85, 0.9, 3.85);

  const giCoolSkyBounce = new THREE.DirectionalLight(0x7fa8e8, 0.35);
  giCoolSkyBounce.name = 'giCoolSkyBounce';
  giCoolSkyBounce.position.set(0, 24, 2);

  const bounceLights = [giWarmSnowBounce, giCampfireBounce, giCoolSkyBounce];

  if (scene && typeof scene.add === 'function') {
    for (const light of bounceLights) {
      scene.add(light);
    }
  }

  return {
    envTarget,
    bounceLights,
    dispose() {
      if (scene && typeof scene.remove === 'function') {
        for (const light of bounceLights) {
          scene.remove(light);
        }
      }
      for (const light of bounceLights) {
        if (typeof light.dispose === 'function') {
          light.dispose();
        }
      }
      if (envTarget) {
        if (scene && scene.environment === envTarget.texture) {
          scene.environment = previousEnvironment;
          if (previousEnvIntensity !== undefined) {
            scene.environmentIntensity = previousEnvIntensity;
          }
        }
        if (typeof envTarget.dispose === 'function') {
          envTarget.dispose();
        }
        envTarget = null;
      }
    },
  };
}

/**
 * Copy `uv` attribute into `uv2` for AO maps if `uv` exists and `uv2` is missing.
 */
export function ensureUv2ForAO(geometry) {
  if (!geometry || !geometry.attributes) return geometry;
  const { uv, uv2 } = geometry.attributes;
  if (uv && !uv2) {
    geometry.setAttribute('uv2', uv.clone());
  }
  return geometry;
}

/**
 * Create a tuned half-resolution GTAOPass configured for Three.js r172.
 */
export function createAOPass(scene, camera, width, height) {
  const halfW = Math.max(1, Math.floor(width * 0.375));
  const halfH = Math.max(1, Math.floor(height * 0.375));
  const pass = new GTAOPass(scene, camera, halfW, halfH);

  if (GTAOPass.OUTPUT && 'Default' in GTAOPass.OUTPUT) {
    pass.output = GTAOPass.OUTPUT.Default;
  } else {
    pass.output = 0;
  }

  pass.blendIntensity = 0.48;

  // Exclude sprites and non-depth-writing transparent effects from GTAO's normal/depth pass
  // so billboard quads (e.g. music notes) don't render as opaque dark squares in AO.
  pass.overrideVisibility = function overrideVisibility() {
    const targetScene = this.scene;
    const cache = this._visibilityCache;
    targetScene.traverse((object) => {
      cache.set(object, object.visible);
      if (object.isPoints || object.isLine || object.isSprite) {
        object.visible = false;
      } else if (
        object.isMesh &&
        object.material &&
        !Array.isArray(object.material) &&
        object.material.transparent &&
        object.material.depthWrite === false
      ) {
        object.visible = false;
      }
    });
  };

  if (typeof pass.updateGtaoMaterial === 'function') {
    pass.updateGtaoMaterial({
      radius: 0.45,
      distanceExponent: 1.5,
      thickness: 1.0,
      scale: 1.0,
      samples: 6,
    });
  }
  if (typeof pass.updatePdMaterial === 'function') {
    pass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2,
      normalPhi: 3,
      radius: 2,
      radiusExponent: 1,
      rings: 1,
      samples: 4,
    });
  }

  return pass;
}
