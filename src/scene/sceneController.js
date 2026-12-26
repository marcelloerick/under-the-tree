import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createEnvironment } from './createEnvironment.js';
import { createTree } from './createTree.js';
import { createAOPass } from './graphics/lightingAndGI.js';
import {
  applyOrnamentPlacementPose,
  createDragActionButtons3D,
  createGrabHandle3D,
  createOrnamentMesh,
  createTrashHandle3D,
  createSelectionHalo,
} from './createOrnaments.js';
import { createOrnamentPicker3D } from './createOrnamentPicker3D.js';
import {
  BULLETIN_BOARD_SPEC,
  SNOWMAN_NOSE_LOCAL_OFFSET,
  WALKWAY_BOUNDS,
  boardLocalToWorld,
  classifyPlacementZone,
  findBenchAt,
  worldToBoardLocal,
} from './placementLayout.js';
import {
  isValidOrnamentPosition,
  normalizeOrnamentPosition,
  projectToTreeSurface,
} from './treeMath.js';

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 5.2, 14.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 3.1, 0);
const CLICK_THRESHOLD_PX = 6;
const CARROT_SNAP_DISTANCE = 0.42;

export function createSceneController(
  container,
  {
    onSelectOrnament,
    onDeselectOrnament,
    onFirstInteraction,
    onConfirmDrag,
    onCancelDrag,
    onDeleteOrnament,
    onPickOrnament,
    onToggleAudio,
    isOwnedOrnament,
    onStartMoveOrnament,
  } = {}
) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    120
  );
  camera.position.copy(DEFAULT_CAMERA_POS);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
  const initWidth = container.clientWidth;
  const initHeight = Math.max(1, container.clientHeight);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(initWidth, initHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  // Post-processing HDR selective bloom agar cahaya memancar asli dari teks 3D & lampu
  const samples = 0;
  const renderTarget = new THREE.WebGLRenderTarget(
    initWidth * pixelRatio,
    initHeight * pixelRatio,
    {
      type: THREE.HalfFloatType,
      samples,
    }
  );
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(initWidth, initHeight);
  composer.addPass(new RenderPass(scene, camera));
  const gtaoPass = createAOPass(scene, camera, initWidth, initHeight);
  if (gtaoPass) {
    composer.addPass(gtaoPass);
  }
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(initWidth, initHeight),
    0.55,
    0.55,
    1.25
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(DEFAULT_TARGET);
  controls.minDistance = 3.2;
  controls.maxDistance = 28;
  controls.minPolarAngle = 0.22;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.35;

  const environment = createEnvironment(scene, renderer);
  const tree = createTree(scene, environment.textures || null);
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const ornamentsGroup = new THREE.Group();
  scene.add(ornamentsGroup);

  const overlayScene = new THREE.Scene();
  overlayScene.add(new THREE.AmbientLight(0xffffff, 1.45));
  const overlayDirLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
  overlayScene.add(overlayDirLight);

  const halo = createSelectionHalo();
  overlayScene.add(halo);

  const dragActions3D = createDragActionButtons3D();
  overlayScene.add(dragActions3D.group);

  const grabHandle3D = createGrabHandle3D();
  overlayScene.add(grabHandle3D.group);

  const trashHandle3D = createTrashHandle3D();
  overlayScene.add(trashHandle3D.group);

  const picker3D = createOrnamentPicker3D({
    onConfirm: (selection) => onPickOrnament?.(selection),
  });
  picker3D.resize(initWidth, initHeight);

  const ornamentMap = new Map();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tmpVec = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const cameraRight = new THREE.Vector3();

  let selectedId = null;
  let dragModeId = null;
  let isDraggingActive = false;
  let pendingDragAction = null;
  let pendingTrashClickId = null;
  let pendingGramophoneClick = false;
  let pickerConsumedPointer = false;
  let pickerBoxAllowed = true;
  let isSavingDrag = false;
  let dragOriginalPos = null;
  let dragCurrentPos = null;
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

  function findDragActionAtPointer() {
    if (!dragModeId || !dragActions3D.group.visible) return null;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(dragActions3D.group.children, true);
    for (const hit of hits) {
      if (hit.object.userData?.dragAction) {
        return hit.object.userData.dragAction;
      }
    }
    return null;
  }

  function isPointerOnGramophone() {
    if (!environment.gramophone?.hitTarget) return false;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(environment.gramophone.hitTarget, false).length > 0;
  }

  function isPointerOnGrabHandle() {
    if (dragModeId || !selectedId || !grabHandle3D.group.visible) return false;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(grabHandle3D.group.children, true);
    return hits.some((hit) => hit.object.userData?.isGrabHandle);
  }

  function isPointerOnTrashHandle() {
    if (dragModeId || !selectedId || !trashHandle3D.group.visible) return false;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(trashHandle3D.group.children, true);
    return hits.some((hit) => hit.object.userData?.isTrashHandle);
  }

  function getSnowmanNoseWorldTransform(snowmanEntry) {
    const { group } = snowmanEntry;
    const holder = group.userData.visualHolder;
    group.updateMatrixWorld(true);

    const origin = new THREE.Vector3(
      SNOWMAN_NOSE_LOCAL_OFFSET.x,
      SNOWMAN_NOSE_LOCAL_OFFSET.y,
      SNOWMAN_NOSE_LOCAL_OFFSET.z
    );
    holder.localToWorld(origin);

    group.getWorldQuaternion(tmpQuat);
    const forwardDir = new THREE.Vector3(0, 0, 1).applyQuaternion(tmpQuat).normalize();
    return { origin, forwardDir };
  }

  function findNearbySnowmanTarget(coords, excludeId = null) {
    let best = null;
    let bestDist = CARROT_SNAP_DISTANCE;
    const targetPoint = new THREE.Vector3(coords.x, coords.y, coords.z);

    for (const [id, entry] of ornamentMap.entries()) {
      if (id === excludeId || entry.data?.ornament_type !== 'snowman') continue;
      const transform = getSnowmanNoseWorldTransform(entry);
      const dist = transform.origin.distanceTo(targetPoint);
      if (dist <= bestDist) {
        bestDist = dist;
        best = transform;
      }
    }

    return best;
  }

  function resolveOrnamentPoseContext(ornament, coords) {
    const zone = classifyPlacementZone(coords.x, coords.y, coords.z) || 'tree';

    if (ornament?.ornament_type === 'carrot') {
      const noseTarget = findNearbySnowmanTarget(coords, ornament.id);
      if (noseTarget) {
        return { zone: 'snowman_nose', snowmanNoseTarget: noseTarget };
      }
    }

    if (zone === 'bench') {
      const bench = findBenchAt(coords.x, coords.z, 0.14);
      return { zone: 'bench', bench };
    }

    return { zone };
  }

  function applyResolvedPose(entry, coords) {
    const context = resolveOrnamentPoseContext(entry.data, coords);
    applyOrnamentPlacementPose(entry.group, coords, context);
  }

  function refreshCarrotPoses() {
    for (const [id, entry] of ornamentMap.entries()) {
      if (entry.data?.ornament_type === 'carrot' && dragModeId !== id) {
        applyResolvedPose(entry, entry.data);
      }
    }
  }

  function collectSnowmanFaceColliders(excludeId) {
    const colliders = [];
    for (const [id, entry] of ornamentMap.entries()) {
      if (id === excludeId) continue;
      const collider = entry.group.userData?.snowmanFaceCollider;
      if (collider) {
        colliders.push(collider);
      }
    }
    return colliders;
  }

  function handlePointerDown(event) {
    if (!interacted) {
      interacted = true;
      onFirstInteraction?.();
    }

    pointerDownPos = { x: event.clientX, y: event.clientY };
    focusAnim = null;

    updatePointer(event);
    if (!dragModeId && picker3D.handlePointerDown(pointer)) {
      if (selectedId) {
        selectedId = null;
        onDeselectOrnament?.();
      }
      pickerConsumedPointer = true;
      controls.enabled = false;
      controls.autoRotate = false;
      return;
    }

    if (!dragModeId && selectedId && isPointerOnGrabHandle()) {
      const entry = ornamentMap.get(selectedId);
      if (entry) {
        startDragMode(selectedId);
        onStartMoveOrnament?.(entry.data);
        isDraggingActive = true;
        controls.enabled = false;
        controls.autoRotate = false;
        renderer.domElement.style.cursor = 'grabbing';
        renderer.domElement.setPointerCapture?.(event.pointerId);
        return;
      }
    }

    if (!dragModeId && selectedId && isPointerOnTrashHandle()) {
      pendingTrashClickId = selectedId;
      controls.enabled = false;
      return;
    }

    if (!dragModeId && !picker3D.isOpen() && isPointerOnGramophone()) {
      pendingGramophoneClick = true;
      controls.enabled = false;
      return;
    }

    if (dragModeId) {
      updatePointer(event);
      const action = findDragActionAtPointer();
      if (action && !isSavingDrag) {
        pendingDragAction = action;
        controls.enabled = false;
        return;
      }
      const hitId = findOrnamentIdAtPointer();
      if (hitId === dragModeId && !isSavingDrag) {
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
      const entry = ornamentMap.get(dragModeId);
      if (!entry) return;

      raycaster.setFromCamera(pointer, camera);

      // Khusus wortel: deteksi wajah snowman terlebih dahulu agar mudah menempel jadi hidung!
      if (entry.data?.ornament_type === 'carrot') {
        const faceColliders = collectSnowmanFaceColliders(dragModeId);
        if (faceColliders.length > 0) {
          const faceHits = raycaster.intersectObjects(faceColliders, false);
          if (faceHits.length > 0) {
            const snowmanId = faceHits[0].object.userData?.snowmanOrnamentId;
            const snowmanEntry = ornamentMap.get(snowmanId);
            if (snowmanEntry) {
              const noseTarget = getSnowmanNoseWorldTransform(snowmanEntry);
              const snappedCoords = {
                x: noseTarget.origin.x,
                y: noseTarget.origin.y,
                z: noseTarget.origin.z,
              };
              applyOrnamentPlacementPose(entry.group, snappedCoords, {
                zone: 'snowman_nose',
                snowmanNoseTarget: noseTarget,
              });
              dragCurrentPos = snappedCoords;
              renderer.shadowMap.needsUpdate = true;
              return;
            }
          }
        }
      }

      const targets = [...tree.foliageMeshes, ...environment.placementColliders];
      const hits = raycaster.intersectObjects(targets, false);

      for (const hit of hits) {
        const obj = hit.object;
        const pt = hit.point;

        if (tree.foliageMeshes.includes(obj)) {
          const projected = projectToTreeSurface(pt.x, pt.y, pt.z);
          applyOrnamentPlacementPose(entry.group, projected, { zone: 'tree' });
          dragCurrentPos = projected;
          renderer.shadowMap.needsUpdate = true;
          return;
        }

        const zone = obj.userData?.placementZone;
        if (zone === 'board' && entry.data?.ornament_type === 'paper') {
          const local = worldToBoardLocal(pt.x, pt.y, pt.z);
          const lx = THREE.MathUtils.clamp(
            local.lx,
            -BULLETIN_BOARD_SPEC.pinHalfWidth,
            BULLETIN_BOARD_SPEC.pinHalfWidth
          );
          const ly = THREE.MathUtils.clamp(
            local.ly,
            -BULLETIN_BOARD_SPEC.pinHalfHeight,
            BULLETIN_BOARD_SPEC.pinHalfHeight
          );
          const boardCoords = boardLocalToWorld(lx, ly, BULLETIN_BOARD_SPEC.boardSurfaceZ);
          applyOrnamentPlacementPose(entry.group, boardCoords, { zone: 'board' });
          dragCurrentPos = boardCoords;
          renderer.shadowMap.needsUpdate = true;
          return;
        }

        if (zone === 'bench') {
          const benchCoords = {
            x: pt.x,
            y: obj.userData.surfaceY,
            z: pt.z,
          };
          const bench = findBenchAt(benchCoords.x, benchCoords.z, 0.14);
          applyOrnamentPlacementPose(entry.group, benchCoords, { zone: 'bench', bench });
          dragCurrentPos = benchCoords;
          renderer.shadowMap.needsUpdate = true;
          return;
        }

        if (zone === 'walkway') {
          const walkwayCoords = {
            x: pt.x,
            y: WALKWAY_BOUNDS.surfaceY,
            z: pt.z,
          };
          applyOrnamentPlacementPose(entry.group, walkwayCoords, { zone: 'walkway' });
          dragCurrentPos = walkwayCoords;
          renderer.shadowMap.needsUpdate = true;
          return;
        }

        if (zone === 'tree_base') {
          if (isValidOrnamentPosition(pt.x, 0, pt.z)) {
            const baseCoords = { x: pt.x, y: 0, z: pt.z };
            applyOrnamentPlacementPose(entry.group, baseCoords, { zone: 'tree_base' });
            dragCurrentPos = baseCoords;
            renderer.shadowMap.needsUpdate = true;
            return;
          }
        }

        if (zone === 'wild_edge') {
          if (isValidOrnamentPosition(pt.x, 0, pt.z)) {
            const edgeCoords = { x: pt.x, y: 0, z: pt.z };
            applyOrnamentPlacementPose(entry.group, edgeCoords, { zone: 'wild_edge' });
            dragCurrentPos = edgeCoords;
            renderer.shadowMap.needsUpdate = true;
            return;
          }
        }
      }
      return;
    }

    if (!isDraggingActive && !pendingDragAction && !dragModeId && !pendingTrashClickId) {
      const pickerCursor = picker3D.handlePointerMove(pointer);
      if (picker3D.isOpen() || pickerCursor) {
        environment.gramophone?.setHovered(false);
        renderer.domElement.style.cursor = pickerCursor || 'default';
        return;
      }

      const overGrab = isPointerOnGrabHandle();
      const overTrash = isPointerOnTrashHandle();
      grabHandle3D.setHover(overGrab);
      trashHandle3D.setHover(overTrash);
      if (overGrab || overTrash) {
        environment.gramophone?.setHovered(false);
        renderer.domElement.style.cursor = overTrash ? 'pointer' : 'grab';
        return;
      }

      const overGramophone = isPointerOnGramophone();
      environment.gramophone?.setHovered(overGramophone);
      if (overGramophone) {
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
    } else {
      grabHandle3D.setHover(false);
      trashHandle3D.setHover(false);
      environment.gramophone?.setHovered(false);
    }

    if (dragModeId) {
      const hoveredAction = findDragActionAtPointer();
      dragActions3D.setHover(hoveredAction);
      if (hoveredAction) {
        renderer.domElement.style.cursor = 'pointer';
      } else {
        const hitId = findOrnamentIdAtPointer();
        renderer.domElement.style.cursor = hitId === dragModeId ? 'grab' : 'default';
      }
    } else {
      const hitId = findOrnamentIdAtPointer();
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'default';
    }
  }

  function handlePointerUp(event) {
    if (pickerConsumedPointer) {
      pickerConsumedPointer = false;
      controls.enabled = true;
      updatePointer(event);
      picker3D.handlePointerUp(pointer);
      return;
    }

    if (pendingGramophoneClick) {
      pendingGramophoneClick = false;
      controls.enabled = true;
      const dist = Math.hypot(
        event.clientX - pointerDownPos.x,
        event.clientY - pointerDownPos.y
      );
      if (dist < CLICK_THRESHOLD_PX * 2.5) {
        onToggleAudio?.();
      }
      return;
    }

    if (pendingTrashClickId) {
      const id = pendingTrashClickId;
      pendingTrashClickId = null;
      controls.enabled = true;
      const dist = Math.hypot(
        event.clientX - pointerDownPos.x,
        event.clientY - pointerDownPos.y
      );
      if (dist < CLICK_THRESHOLD_PX * 2.5) {
        const entry = ornamentMap.get(id);
        if (entry) onDeleteOrnament?.(entry.data);
      }
      return;
    }

    if (pendingDragAction) {
      const action = pendingDragAction;
      pendingDragAction = null;
      controls.enabled = true;
      const dist = Math.hypot(
        event.clientX - pointerDownPos.x,
        event.clientY - pointerDownPos.y
      );
      if (dist < CLICK_THRESHOLD_PX * 2.5 && !isSavingDrag) {
        if (action === 'save') {
          isSavingDrag = true;
          dragActions3D.setSaving(true);
          Promise.resolve(onConfirmDrag?.()).finally(() => {
            isSavingDrag = false;
            dragActions3D.setSaving(false);
          });
        } else if (action === 'cancel') {
          onCancelDrag?.();
        }
      }
      return;
    }

    if (isDraggingActive) {
      isDraggingActive = false;
      controls.enabled = true;
      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.releasePointerCapture?.(event.pointerId);
      return;
    }

    if (event.target !== renderer.domElement) return;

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
      } else if (selectedId) {
        selectedId = null;
        onDeselectOrnament?.();
      }
    }
  }

  function handleResize() {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    if (gtaoPass?.setSize) {
      gtaoPass.setSize(Math.max(1, Math.floor(w * 0.375)), Math.max(1, Math.floor(h * 0.375)));
    }
    bloomPass.setSize(w, h);
    picker3D.resize(w, h);
  }

  function handleControlStart() {
    focusAnim = null;
  }

  controls.addEventListener('start', handleControlStart);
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
      upsertOrnament(item, { skipCarrotRefresh: true });
    }
    refreshCarrotPoses();
    renderer.shadowMap.needsUpdate = true;
  }

  function upsertOrnament(ornament, { skipCarrotRefresh = false } = {}) {
    if (!ornament?.id) return;

    const existing = ornamentMap.get(ornament.id);
    if (existing) {
      existing.data = ornament;
      if (dragModeId !== ornament.id) {
        applyResolvedPose(existing, ornament);
      }
      if (!skipCarrotRefresh && ornament.ornament_type === 'snowman') {
        refreshCarrotPoses();
      }
      return;
    }

    const group = createOrnamentMesh(ornament);
    ornamentsGroup.add(group);
    const entry = { data: ornament, group };
    ornamentMap.set(ornament.id, entry);
    applyResolvedPose(entry, ornament);

    if (!skipCarrotRefresh && ornament.ornament_type === 'snowman') {
      refreshCarrotPoses();
    }
    renderer.shadowMap.needsUpdate = true;
  }

  function removeOrnament(id) {
    const entry = ornamentMap.get(id);
    if (!entry) return;

    const wasSelected = selectedId === id;
    const wasDragging = dragModeId === id;
    ornamentsGroup.remove(entry.group);
    ornamentMap.delete(id);
    if (wasDragging) endDragMode();
    if (wasSelected) selectedId = null;
    grabHandle3D.group.visible = false;
    trashHandle3D.group.visible = false;
    refreshCarrotPoses();
    renderer.shadowMap.needsUpdate = true;
    if (wasSelected) onDeselectOrnament?.();
  }

  function focusBulletinBoard() {
    const camWorld = boardLocalToWorld(0, 0.22, 4.7);
    const targetWorld = boardLocalToWorld(0, 0.08, 0);
    focusAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(camWorld.x, camWorld.y, camWorld.z),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(targetWorld.x, targetWorld.y, targetWorld.z),
      progress: 0,
    };
    controls.autoRotate = false;
  }

  function focusOrnament(id) {
    const entry = ornamentMap.get(id);
    if (!entry) return;

    if (entry.group.userData?.activeZone === 'board') {
      focusBulletinBoard();
      return;
    }

    const pos = entry.group.position.clone();
    const horizontalRadius = Math.hypot(pos.x, pos.z);
    const dir = new THREE.Vector3(pos.x, 0, pos.z).normalize();
    if (dir.lengthSq() === 0) dir.set(0, 0, 1);

    let targetCamPos;
    let endTarget;

    if (horizontalRadius <= 3.2) {
      targetCamPos = dir.multiplyScalar(8.8).add(new THREE.Vector3(0, Math.max(3.6, pos.y + 1.0), 0));
      endTarget = new THREE.Vector3(0, Math.max(2.0, pos.y), 0);
    } else {
      // Tetap berpusat di pohon dengan sudut lebar agar seluruh jalan batu, bench & pesisir mudah digeser
      targetCamPos = dir.multiplyScalar(13.8).add(new THREE.Vector3(0, 6.2, 0));
      endTarget = new THREE.Vector3(0, 2.4, 0);
    }

    focusAnim = {
      startPos: camera.position.clone(),
      endPos: targetCamPos,
      startTarget: controls.target.clone(),
      endTarget,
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
      x: entry.data.x,
      y: entry.data.y,
      z: entry.data.z,
    };
    dragCurrentPos = { ...dragOriginalPos };
    controls.autoRotate = false;
    grabHandle3D.group.visible = false;
    grabHandle3D.setHover(false);
    trashHandle3D.group.visible = false;
    trashHandle3D.setHover(false);
    picker3D.close();
    picker3D.exitDreamPreview({ showBox: false });
    picker3D.setBoxVisible(false);
    environment.setPlacementHighlightsVisible(true);
    tree.setPlacementHighlight(true);
    if (classifyPlacementZone(entry.data.x, entry.data.y, entry.data.z) === 'board') {
      focusBulletinBoard();
    }
    return { ...dragOriginalPos };
  }

  function getDragPosition() {
    if (!dragModeId) return null;
    const entry = ornamentMap.get(dragModeId);
    if (!entry) return null;
    const pos = dragCurrentPos || entry.group.position;
    return normalizeOrnamentPosition(pos.x, pos.y, pos.z);
  }

  function endDragMode() {
    dragModeId = null;
    isDraggingActive = false;
    pendingDragAction = null;
    isSavingDrag = false;
    dragOriginalPos = null;
    dragCurrentPos = null;
    dragActions3D.group.visible = false;
    dragActions3D.setHover(null);
    dragActions3D.setSaving(false);
    environment.setPlacementHighlightsVisible(false);
    tree.setPlacementHighlight(false);
    picker3D.setBoxVisible(pickerBoxAllowed);
    controls.enabled = true;
    renderer.domElement.style.cursor = 'default';
    renderer.shadowMap.needsUpdate = true;
  }

  function cancelDragMode() {
    if (dragModeId && dragOriginalPos) {
      const entry = ornamentMap.get(dragModeId);
      if (entry) {
        applyResolvedPose(entry, dragOriginalPos);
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
    if (document.hidden) {
      lastTime = now;
      return;
    }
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

    // Update halo sorotan tepat di tengah visual ornamen yang dipilih atau sedang digeser
    const activeId = dragModeId || selectedId;
    const activeEntry = activeId ? ornamentMap.get(activeId) : null;
    if (activeEntry) {
      halo.visible = true;
      const localCenter = activeEntry.group.userData?.visualCenterLocal;
      if (localCenter) {
        tmpVec.copy(localCenter);
        activeEntry.group.updateMatrixWorld(true);
        activeEntry.group.localToWorld(tmpVec);
        halo.position.copy(tmpVec);
      } else {
        halo.position.copy(activeEntry.group.position);
      }
      halo.lookAt(camera.position);
      const pulse = 1 + Math.sin(elapsedTime * (dragModeId ? 6 : 3)) * 0.12;
      halo.scale.setScalar(pulse);
    } else {
      halo.visible = false;
    }

    // Tombol aksi 3D (✕ / ✓) saat mode geser, atau ikon Grab + hapus saat ornamen milik sendiri dipilih
    if (dragModeId && !isDraggingActive && activeEntry) {
      dragActions3D.group.visible = true;
      grabHandle3D.group.visible = false;
      trashHandle3D.group.visible = false;
      const dist = camera.position.distanceTo(halo.position);
      const scale = Math.min(1.85, Math.max(0.68, dist * 0.072));
      dragActions3D.group.scale.setScalar(scale);
      dragActions3D.group.position.set(
        halo.position.x,
        halo.position.y + 0.42 + scale * 0.34,
        halo.position.z
      );
      dragActions3D.group.lookAt(camera.position);
      dragActions3D.update(elapsedTime);
    } else if (!dragModeId && selectedId && activeEntry && isOwnedOrnament?.(selectedId)) {
      dragActions3D.group.visible = false;
      grabHandle3D.group.visible = true;
      trashHandle3D.group.visible = true;
      const dist = camera.position.distanceTo(halo.position);
      const scale = Math.min(1.85, Math.max(0.68, dist * 0.072));
      const y = halo.position.y + 0.42 + scale * 0.34;
      const spacing = scale * 0.34;

      camera.updateMatrixWorld();
      cameraRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();

      grabHandle3D.group.scale.setScalar(scale);
      grabHandle3D.group.position.copy(halo.position).addScaledVector(cameraRight, -spacing);
      grabHandle3D.group.position.y = y;
      grabHandle3D.group.lookAt(camera.position);
      grabHandle3D.update(elapsedTime);

      trashHandle3D.group.scale.setScalar(scale);
      trashHandle3D.group.position.copy(halo.position).addScaledVector(cameraRight, spacing);
      trashHandle3D.group.position.y = y;
      trashHandle3D.group.lookAt(camera.position);
      trashHandle3D.update(elapsedTime);
    } else {
      dragActions3D.group.visible = false;
      grabHandle3D.group.visible = false;
      trashHandle3D.group.visible = false;
      grabHandle3D.setHover(false);
      trashHandle3D.setHover(false);
    }

    controls.update();
    composer.render();

    if (
      halo.visible ||
      dragActions3D.group.visible ||
      grabHandle3D.group.visible ||
      trashHandle3D.group.visible
    ) {
      overlayDirLight.position.copy(camera.position);
      overlayDirLight.position.y += 3;
      const prevAutoClear = renderer.autoClear;
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(overlayScene, camera);
      renderer.autoClear = prevAutoClear;
    }

    const dreamModalEl = document.getElementById('dream-modal');
    const dreamSlotEl = document.getElementById('dream-ornament-slot');
    if (dreamModalEl && !dreamModalEl.hidden && dreamSlotEl) {
      picker3D.syncDreamSlotRect(
        dreamSlotEl.getBoundingClientRect(),
        container.clientWidth,
        container.clientHeight
      );
    }

    picker3D.update(dt, elapsedTime);
    if (picker3D.isVisible()) {
      const prevAutoClear = renderer.autoClear;
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(picker3D.scene, picker3D.camera);
      renderer.autoClear = prevAutoClear;
    }
  }

  animFrameId = requestAnimationFrame(animate);

  function dispose() {
    cancelAnimationFrame(animFrameId);
    controls.removeEventListener('start', handleControlStart);
    renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('resize', handleResize);
    picker3D.dispose();
    controls.dispose();
    environment.dispose?.();
    composer.dispose();
    renderTarget.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    setOrnaments,
    upsertOrnament,
    removeOrnament,
    focusOrnament,
    startDragMode,
    getDragPosition,
    endDragMode,
    cancelDragMode,
    clearSelection,
    resetCamera,
    setPickerBoxVisible: picker3D.setBoxVisible,
    setPickerBoxAllowed(allowed) {
      pickerBoxAllowed = Boolean(allowed);
      picker3D.setBoxVisible(pickerBoxAllowed && !dragModeId);
    },
    enterDreamPreview: picker3D.enterDreamPreview,
    exitDreamPreview: picker3D.exitDreamPreview,
    openPicker: picker3D.open,
    setMusicMuted: (muted) => environment.gramophone?.setMuted(muted),
    dispose,
  };
}
