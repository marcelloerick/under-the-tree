import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createEnvironment } from './createEnvironment.js';
import { createTree } from './createTree.js';
import { createOrnamentMesh, createSelectionHalo } from './createOrnaments.js';
import { projectToTreeSurface } from './treeMath.js';

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 3.8, 9.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 3.1, 0);
const CLICK_THRESHOLD_PX = 6;

export function createSceneController(container, { onSelectOrnament, onFirstInteraction } = {}) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    100
  );
  camera.position.copy(DEFAULT_CAMERA_POS);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(DEFAULT_TARGET);
  controls.minDistance = 4.2;
  controls.maxDistance = 15.5;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.42;

  const environment = createEnvironment(scene);
  const tree = createTree(scene);
  const ornamentsGroup = new THREE.Group();
  scene.add(ornamentsGroup);

  const halo = createSelectionHalo();
  scene.add(halo);

  const ornamentMap = new Map();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let selectedId = null;
  let dragModeId = null;
  let isDraggingActive = false;
  let dragOriginalPos = null;
  let interacted = false;

  let pointerDownPos = { x: 0, y: 0 };
  let animFrameId = null;
  let lastTime = performance.now();
  let focusAnim = null;

  function updatePointer(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function findOrnamentIdAtPointer() {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(ornamentsGroup.children, true);
    for (const hit of hits) {
      if (hit.object.userData?.ornamentId) {
        return hit.object.userData.ornamentId;
      }
    }
    return null;
  }

  function positionOrnamentGroup(group, coords) {
    group.position.set(coords.x, coords.y, coords.z);
    group.lookAt(coords.x * 2, coords.y, coords.z * 2);
  }

  function handlePointerDown(event) {
    if (!interacted) {
      interacted = true;
      onFirstInteraction?.();
    }

    pointerDownPos = { x: event.clientX, y: event.clientY };
    focusAnim = null;

    if (dragModeId) {
      updatePointer(event);
      const hitId = findOrnamentIdAtPointer();
      if (hitId === dragModeId) {
        isDraggingActive = true;
        controls.enabled = false;
        controls.autoRotate = false;
        renderer.domElement.style.cursor = 'grabbing';
        renderer.domElement.setPointerCapture?.(event.pointerId);
      }
    }
  }

  function handlePointerMove(event) {
    updatePointer(event);

    if (dragModeId && isDraggingActive) {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(tree.colliderMesh, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const projected = projectToTreeSurface(pt.x, pt.y, pt.z);
        const entry = ornamentMap.get(dragModeId);
        if (entry) {
          positionOrnamentGroup(entry.group, projected);
        }
      }
      return;
    }

    const hitId = findOrnamentIdAtPointer();
    if (dragModeId) {
      renderer.domElement.style.cursor = hitId === dragModeId ? 'grab' : 'default';
    } else {
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'default';
    }
  }

  function handlePointerUp(event) {
    if (isDraggingActive) {
      isDraggingActive = false;
      controls.enabled = true;
      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.releasePointerCapture?.(event.pointerId);
      return;
    }

    const dist = Math.hypot(
      event.clientX - pointerDownPos.x,
      event.clientY - pointerDownPos.y
    );
    if (dist < CLICK_THRESHOLD_PX && !dragModeId) {
      updatePointer(event);
      const hitId = findOrnamentIdAtPointer();
      if (hitId && ornamentMap.has(hitId)) {
        const entry = ornamentMap.get(hitId);
        selectedId = hitId;
        onSelectOrnament?.(entry.data);
      }
    }
  }

  function handleResize() {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('resize', handleResize);

  function setOrnaments(list) {
    for (const entry of ornamentMap.values()) {
      ornamentsGroup.remove(entry.group);
    }
    ornamentMap.clear();

    for (const item of list) {
      upsertOrnament(item);
    }
  }

  function upsertOrnament(ornament) {
    if (!ornament?.id) return;

    const existing = ornamentMap.get(ornament.id);
    if (existing) {
      existing.data = ornament;
      // Jangan ganggu posisi ornamen yang sedang digeser pemiliknya
      if (dragModeId !== ornament.id) {
        positionOrnamentGroup(existing.group, ornament);
      }
      return;
    }

    const group = createOrnamentMesh(ornament);
    ornamentsGroup.add(group);
    ornamentMap.set(ornament.id, { data: ornament, group });
  }

  function focusOrnament(id) {
    const entry = ornamentMap.get(id);
    if (!entry) return;

    const pos = entry.group.position.clone();
    const dir = new THREE.Vector3(pos.x, 0, pos.z).normalize();
    if (dir.lengthSq() === 0) dir.set(0, 0, 1);

    const targetCamPos = dir.multiplyScalar(6.8).add(new THREE.Vector3(0, pos.y + 0.55, 0));
    focusAnim = {
      startPos: camera.position.clone(),
      endPos: targetCamPos,
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(0, Math.max(1.8, pos.y), 0),
      progress: 0,
    };
    controls.autoRotate = false;
  }

  function startDragMode(id) {
    const entry = ornamentMap.get(id);
    if (!entry) return null;

    dragModeId = id;
    selectedId = id;
    dragOriginalPos = {
      x: entry.group.position.x,
      y: entry.group.position.y,
      z: entry.group.position.z,
    };
    controls.autoRotate = false;
    focusOrnament(id);
    return { ...dragOriginalPos };
  }

  function getDragPosition() {
    if (!dragModeId) return null;
    const entry = ornamentMap.get(dragModeId);
    if (!entry) return null;
    return projectToTreeSurface(
      entry.group.position.x,
      entry.group.position.y,
      entry.group.position.z
    );
  }

  function endDragMode() {
    dragModeId = null;
    isDraggingActive = false;
    dragOriginalPos = null;
    controls.enabled = true;
    renderer.domElement.style.cursor = 'default';
  }

  function cancelDragMode() {
    if (dragModeId && dragOriginalPos) {
      const entry = ornamentMap.get(dragModeId);
      if (entry) {
        positionOrnamentGroup(entry.group, dragOriginalPos);
      }
    }
    endDragMode();
  }

  function clearSelection() {
    if (!dragModeId) {
      selectedId = null;
    }
  }

  function resetCamera() {
    focusAnim = {
      startPos: camera.position.clone(),
      endPos: DEFAULT_CAMERA_POS.clone(),
      startTarget: controls.target.clone(),
      endTarget: DEFAULT_TARGET.clone(),
      progress: 0,
    };
    controls.autoRotate = true;
  }

  function animate(now) {
    animFrameId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsedTime = now / 1000;

    if (focusAnim) {
      focusAnim.progress = Math.min(1, focusAnim.progress + dt * 1.9);
      const ease = 1 - Math.pow(1 - focusAnim.progress, 3);
      camera.position.lerpVectors(focusAnim.startPos, focusAnim.endPos, ease);
      controls.target.lerpVectors(focusAnim.startTarget, focusAnim.endTarget, ease);
      if (focusAnim.progress >= 1) {
        focusAnim = null;
      }
    }

    environment.update(dt, elapsedTime);
    tree.update(elapsedTime);

    // Update halo sorotan pada ornamen yang dipilih atau sedang digeser
    const activeId = dragModeId || selectedId;
    const activeEntry = activeId ? ornamentMap.get(activeId) : null;
    if (activeEntry) {
      halo.visible = true;
      halo.position.copy(activeEntry.group.position);
      halo.lookAt(camera.position);
      const pulse = 1 + Math.sin(elapsedTime * (dragModeId ? 6 : 3)) * 0.12;
      halo.scale.setScalar(pulse);
    } else {
      halo.visible = false;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  animFrameId = requestAnimationFrame(animate);

  function dispose() {
    cancelAnimationFrame(animFrameId);
    renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('resize', handleResize);
    controls.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    setOrnaments,
    upsertOrnament,
    focusOrnament,
    startDragMode,
    getDragPosition,
    endDragMode,
    cancelDragMode,
    clearSelection,
    resetCamera,
    dispose,
  };
}
