import * as THREE from 'three';
import { ORNAMENT_COLORS, ORNAMENT_TYPES } from '../config/constants.js';
import { buildOrnamentVisual, createDragActionButtons3D } from './createOrnaments.js';

const CAMERA_Z = 10;
const CAMERA_FOV = 38;

function getShowcaseScale(typeId) {
  switch (typeId) {
    case 'snowman':
      return 1.25;
    case 'reindeer':
    case 'penguin':
    case 'corgi':
      return 1.4;
    case 'carrot':
      return 2.05;
    case 'gift':
      return 1.65;
    case 'paper':
      return 1.85;
    default:
      return 1.95;
  }
}

function centerShowcaseVisual(visual, typeId) {
  const scale = getShowcaseScale(typeId);
  visual.scale.setScalar(scale);

  // Measure bounding box in local pivot space so every ornament rotates cleanly around its center
  const box = new THREE.Box3().setFromObject(visual);
  const center = new THREE.Vector3();
  box.getCenter(center);
  visual.position.sub(center);

  if (typeId === 'carrot') {
    visual.rotation.set(0.35, -0.5, 0.25);
  } else if (typeId === 'paper') {
    visual.rotation.set(-0.08, 0.22, -0.04);
  }
}

function createOpenOrnamentBox() {
  const root = new THREE.Group();

  // Warm crimson outer box with golden trim & open angled lid
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xb8323e,
    roughness: 0.42,
    metalness: 0.08,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d4,
    roughness: 0.72,
    metalness: 0.02,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    emissive: 0xc9921c,
    emissiveIntensity: 0.35,
    roughness: 0.26,
    metalness: 0.72,
  });

  const w = 0.84;
  const h = 0.44;
  const d = 0.58;
  const wall = 0.05;

  // Base floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d), interiorMat);
  floor.position.y = -h / 2 + wall / 2;
  root.add(floor);

  // 4 Outer walls
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), boxMat);
  frontWall.position.set(0, 0, d / 2 - wall / 2);
  root.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), boxMat);
  backWall.position.set(0, 0, -d / 2 + wall / 2);
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d - wall * 2), boxMat);
  leftWall.position.set(-w / 2 + wall / 2, 0, 0);
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d - wall * 2), boxMat);
  rightWall.position.set(w / 2 - wall / 2, 0, 0);
  root.add(rightWall);

  // Golden ribbon belt & top rim trim
  const frontRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.01, wall + 0.018), goldMat);
  frontRibbon.position.set(0, 0, d / 2 - wall / 2);
  root.add(frontRibbon);

  const rimGeoX = new THREE.BoxGeometry(w + 0.03, 0.045, 0.065);
  const rimFront = new THREE.Mesh(rimGeoX, goldMat);
  rimFront.position.set(0, h / 2, d / 2 - wall / 2);
  root.add(rimFront);

  const rimBack = new THREE.Mesh(rimGeoX, goldMat);
  rimBack.position.set(0, h / 2, -d / 2 + wall / 2);
  root.add(rimBack);

  const rimGeoZ = new THREE.BoxGeometry(0.065, 0.045, d + 0.03);
  const rimLeft = new THREE.Mesh(rimGeoZ, goldMat);
  rimLeft.position.set(-w / 2 + wall / 2, h / 2, 0);
  root.add(rimLeft);

  const rimRight = new THREE.Mesh(rimGeoZ, goldMat);
  rimRight.position.set(w / 2 - wall / 2, h / 2, 0);
  root.add(rimRight);

  // Hinged open lid pivoted at back top edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h / 2, -d / 2);
  lidPivot.rotation.x = -0.95;

  const lidPlate = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.065, d + 0.04), boxMat);
  lidPlate.position.set(0, 0.03, d / 2);
  lidPivot.add(lidPlate);

  const lidRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, d + 0.05), goldMat);
  lidRibbon.position.set(0, 0.03, d / 2);
  lidPivot.add(lidRibbon);

  root.add(lidPivot);

  // Peeking miniature 3D ornaments tucked inside the open box
  const peekSpecs = [
    { type: 'star', color: '#f4c430', pos: [-0.21, 0.24, -0.02], rot: [0.1, 0.3, -0.18], s: 0.92 },
    { type: 'bauble', color: '#2ec4b6', pos: [0.02, 0.26, 0.08], rot: [0, 0.2, 0], s: 0.95 },
    { type: 'candy', color: '#ff758f', pos: [0.23, 0.25, -0.04], rot: [0.15, -0.4, -0.35], s: 0.95 },
    { type: 'snowman', color: '#e63946', pos: [-0.08, 0.09, -0.08], rot: [0, 0.28, 0], s: 0.62 },
    { type: 'gift', color: '#4ea8de', pos: [0.15, 0.14, 0.06], rot: [0.12, 0.5, 0.1], s: 0.72 },
  ];

  const peekGroup = new THREE.Group();
  for (const spec of peekSpecs) {
    const built = buildOrnamentVisual(spec.type, spec.color);
    built.visual.scale.setScalar(spec.s);
    built.visual.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    built.visual.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    peekGroup.add(built.visual);
  }
  root.add(peekGroup);

  // Subtle glowing golden ring resting beneath the floating box
  const baseRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 32), baseRingMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -h / 2 - 0.1;
  root.add(baseRing);

  // Generous invisible hit sphere
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.08;
  root.add(hitMesh);

  root.rotation.x = 0.28;
  root.traverse((child) => {
    if (child.isMesh) {
      child.userData.pickerAction = 'open-box';
    }
  });

  return { root, lidPivot, peekGroup, baseRingMat };
}

export function createOrnamentPicker3D({ onConfirm, onOpenChange } = {}) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 40);
  camera.position.set(0, 0, CAMERA_Z);
  camera.lookAt(0, 0, 0);

  // Studio 3-point lighting for crisp floating 3D ornaments
  const hemiLight = new THREE.HemisphereLight(0xdbe8ff, 0x3b4860, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff2d6, 1.55);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x9ec5ff, 0.75);
  rimLight.position.set(-5, 3, -4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffe8cc, 0.48);
  fillLight.position.set(-3, -3, 6);
  scene.add(fillLight);

  // Closed floating 3D ornament box trigger
  const box = createOpenOrnamentBox();
  scene.add(box.root);

  // Dimmed backdrop when showcase is open
  const backdropMat = new THREE.MeshBasicMaterial({
    color: 0x050c18,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), backdropMat);
  backdrop.position.z = -2.2;
  backdrop.visible = false;
  backdrop.userData.pickerAction = 'backdrop';
  scene.add(backdrop);

  // Open showcase holding 10 floating ornaments, 8 color spheres, and 3D ✕/✓ buttons
  const showcaseGroup = new THREE.Group();
  showcaseGroup.visible = false;
  scene.add(showcaseGroup);

  let selectedType = ORNAMENT_TYPES[0].id;
  let selectedColor = ORNAMENT_COLORS[0];
  let hoveredType = null;
  let hoveredColor = null;
  let boxHovered = false;
  let boxVisible = true;
  let isShowcaseOpen = false;
  let isDreamPreview = false;
  let pendingDownAction = null;
  let dreamTarget = { x: 0, y: -1.2, scale: 1 };

  const raycaster = new THREE.Raycaster();
  const pointerDownPos = new THREE.Vector2();

  // Dream-cloud single chosen ornament preview (spins smoothly beside ✕ / ✓)
  const dreamPreviewGroup = new THREE.Group();
  dreamPreviewGroup.visible = false;
  const dreamSpinPivot = new THREE.Group();
  dreamPreviewGroup.add(dreamSpinPivot);
  const dreamHaloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.024, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0xffe28a,
      emissive: 0xd9a838,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.65,
    })
  );
  dreamHaloRing.position.z = -0.22;
  dreamPreviewGroup.add(dreamHaloRing);
  scene.add(dreamPreviewGroup);

  // Build 11 ornament slots centered cleanly in 2 rows (6 + 5)
  const slotSpacing = 1.08;
  const topRowCount = Math.min(6, ORNAMENT_TYPES.length);
  const bottomRowCount = Math.max(0, ORNAMENT_TYPES.length - topRowCount);
  const slotRingMatActive = new THREE.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xd9a838,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.65,
  });
  const slotRingGeo = new THREE.TorusGeometry(0.46, 0.028, 10, 32);
  const slotHitGeo = new THREE.SphereGeometry(0.52, 10, 10);
  const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });

  const ornamentSlots = ORNAMENT_TYPES.map((type, idx) => {
    const isTop = idx < topRowCount;
    const rowCount = isTop ? topRowCount : bottomRowCount;
    const col = isTop ? idx : idx - topRowCount;
    const rowStartX = -((rowCount - 1) * slotSpacing) / 2;
    const slotGroup = new THREE.Group();
    const baseY = isTop ? 1.02 : -0.28;
    slotGroup.position.set(rowStartX + col * slotSpacing, baseY, 0);

    const spinPivot = new THREE.Group();
    slotGroup.add(spinPivot);

    const visualRoot = new THREE.Group();
    spinPivot.add(visualRoot);

    const activeRing = new THREE.Mesh(slotRingGeo, slotRingMatActive);
    activeRing.position.z = -0.18;
    activeRing.visible = type.id === selectedType;
    slotGroup.add(activeRing);

    const hitMesh = new THREE.Mesh(slotHitGeo, invisibleMat);
    hitMesh.userData = {
      pickerAction: 'select-type',
      ornamentType: type.id,
    };
    slotGroup.add(hitMesh);

    showcaseGroup.add(slotGroup);

    return {
      typeId: type.id,
      idx,
      baseY,
      group: slotGroup,
      spinPivot,
      visualRoot,
      activeRing,
    };
  });

  function rebuildShowcaseColors() {
    for (const slot of ornamentSlots) {
      while (slot.visualRoot.children.length > 0) {
        slot.visualRoot.remove(slot.visualRoot.children[0]);
      }
      const built = buildOrnamentVisual(slot.typeId, selectedColor);
      centerShowcaseVisual(built.visual, slot.typeId);
      slot.visualRoot.add(built.visual);
    }
  }
  rebuildShowcaseColors();

  // Build 8 glossy 3D color orbs
  const colorGeo = new THREE.SphereGeometry(0.17, 18, 18);
  const colorRingGeo = new THREE.TorusGeometry(0.22, 0.026, 8, 24);
  const colorHitGeo = new THREE.SphereGeometry(0.25, 8, 8);
  const colorSpacing = 0.6;
  const colorStartX = -((ORNAMENT_COLORS.length - 1) * colorSpacing) / 2;

  const colorOrbs = ORNAMENT_COLORS.map((hex, idx) => {
    const orbGroup = new THREE.Group();
    const baseY = -1.42;
    orbGroup.position.set(colorStartX + idx * colorSpacing, baseY, 0.15);

    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.14,
      roughness: 0.18,
      metalness: 0.22,
    });
    const sphere = new THREE.Mesh(colorGeo, mat);
    orbGroup.add(sphere);

    const ring = new THREE.Mesh(colorRingGeo, slotRingMatActive);
    ring.visible = hex === selectedColor;
    orbGroup.add(ring);

    const hitMesh = new THREE.Mesh(colorHitGeo, invisibleMat);
    hitMesh.userData = {
      pickerAction: 'select-color',
      color: hex,
    };
    orbGroup.add(hitMesh);

    showcaseGroup.add(orbGroup);

    return {
      color: hex,
      idx,
      baseY,
      group: orbGroup,
      ring,
    };
  });

  // Reuse bordered 3D ✕ & ✓ medallion buttons
  const actionButtons = createDragActionButtons3D();
  actionButtons.group.position.set(0, -2.22, 0.25);
  actionButtons.group.scale.setScalar(1.05);
  actionButtons.group.visible = true;
  showcaseGroup.add(actionButtons.group);

  // Responsive layout state
  let visH = 6.8;
  let visW = 12;
  let boxBaseY = -2.4;
  let boxScale = 1;

  function resize(width, height) {
    const aspect = width / Math.max(1, height);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    visH = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
    visW = visH * aspect;

    boxScale = Math.min(1.08, Math.max(0.76, Math.min(visW / 8, visH / 5.4)));
    boxBaseY = -visH / 2 + 0.72 * boxScale;
    box.root.position.set(0, boxBaseY, 0);

    const fitScale = Math.min(
      Math.min(visW * 0.88, 7.6) / 6.8,
      Math.min(visH * 0.86, 5.8) / 5.2
    );
    showcaseGroup.scale.setScalar(Math.max(0.45, fitScale));
  }

  function open() {
    if (isShowcaseOpen) return;
    isShowcaseOpen = true;
    backdrop.visible = true;
    showcaseGroup.visible = true;
    box.root.visible = false;
    onOpenChange?.(true);
  }

  function close() {
    if (!isShowcaseOpen) return;
    isShowcaseOpen = false;
    backdrop.visible = isDreamPreview;
    showcaseGroup.visible = false;
    box.root.visible = !isDreamPreview && boxVisible;
    hoveredType = null;
    hoveredColor = null;
    actionButtons.setHover(null);
    onOpenChange?.(false);
  }

  function enterDreamPreview({ ornament_type, color } = {}) {
    const typeId = ornament_type || selectedType;
    const hex = color || selectedColor;

    isShowcaseOpen = false;
    showcaseGroup.visible = false;
    box.root.visible = false;
    hoveredType = null;
    hoveredColor = null;
    actionButtons.setHover(null);

    while (dreamSpinPivot.children.length > 0) {
      dreamSpinPivot.remove(dreamSpinPivot.children[0]);
    }
    const built = buildOrnamentVisual(typeId, hex);
    centerShowcaseVisual(built.visual, typeId);
    dreamSpinPivot.add(built.visual);
    dreamSpinPivot.rotation.set(0, 0, 0);

    isDreamPreview = true;
    backdrop.visible = true;
    dreamPreviewGroup.visible = true;
  }

  function exitDreamPreview({ showBox = true } = {}) {
    isDreamPreview = false;
    dreamPreviewGroup.visible = false;
    backdrop.visible = isShowcaseOpen;
    if (!isShowcaseOpen) {
      box.root.visible = showBox && boxVisible;
    }
  }

  function syncDreamSlotRect(rect, viewportWidth, viewportHeight) {
    if (
      !isDreamPreview ||
      !rect ||
      rect.width <= 0 ||
      viewportWidth <= 0 ||
      viewportHeight <= 0
    ) {
      return;
    }

    const ndcX = ((rect.left + rect.width / 2) / viewportWidth) * 2 - 1;
    const ndcY = -((rect.top + rect.height / 2) / viewportHeight) * 2 + 1;
    const worldX = ndcX * (visW / 2);
    const worldY = ndcY * (visH / 2);
    const slotWorldSize = (rect.height / viewportHeight) * visH;
    const scale = Math.max(0.55, Math.min(1.65, slotWorldSize * 0.82));

    dreamTarget = { x: worldX, y: worldY, scale };
  }

  function setBoxVisible(visible) {
    boxVisible = Boolean(visible);
    if (!isShowcaseOpen && !isDreamPreview) {
      box.root.visible = boxVisible;
    }
  }

  function isOpen() {
    return isShowcaseOpen;
  }

  function isVisible() {
    return isShowcaseOpen || isDreamPreview || box.root.visible;
  }

  function getSelection() {
    return {
      ornament_type: selectedType,
      color: selectedColor,
    };
  }

  function findHit(pointer) {
    if (isDreamPreview) return null;
    raycaster.setFromCamera(pointer, camera);

    if (!isShowcaseOpen) {
      if (!box.root.visible) return null;
      const hits = raycaster.intersectObject(box.root, true);
      if (hits.length > 0) {
        return { action: 'open-box' };
      }
      return null;
    }

    // Check 3D ✕ / ✓ buttons first
    const btnHits = raycaster.intersectObjects(actionButtons.group.children, true);
    for (const hit of btnHits) {
      if (hit.object.userData?.dragAction) {
        return { action: hit.object.userData.dragAction };
      }
    }

    // Check ornament slots & color orbs
    const itemHits = raycaster.intersectObjects(showcaseGroup.children, true);
    for (const hit of itemHits) {
      const data = hit.object.userData;
      if (data?.pickerAction === 'select-type') {
        return { action: 'select-type', ornamentType: data.ornamentType };
      }
      if (data?.pickerAction === 'select-color') {
        return { action: 'select-color', color: data.color };
      }
    }

    // Check backdrop click-to-close
    const bgHits = raycaster.intersectObject(backdrop, false);
    if (bgHits.length > 0) {
      return { action: 'backdrop' };
    }

    return null;
  }

  function handlePointerMove(pointer) {
    if (isDreamPreview) return null;
    const hit = findHit(pointer);

    if (!isShowcaseOpen) {
      boxHovered = hit?.action === 'open-box';
      return boxHovered ? 'pointer' : null;
    }

    hoveredType = hit?.action === 'select-type' ? hit.ornamentType : null;
    hoveredColor = hit?.action === 'select-color' ? hit.color : null;
    const hoveredAction =
      hit?.action === 'save' || hit?.action === 'cancel' ? hit.action : null;
    actionButtons.setHover(hoveredAction);

    if (hoveredType || hoveredColor || hoveredAction) {
      return 'pointer';
    }
    return 'default';
  }

  function handlePointerDown(pointer) {
    if (isDreamPreview) return false;
    const hit = findHit(pointer);
    if (!hit) {
      return isShowcaseOpen;
    }
    pendingDownAction = hit;
    pointerDownPos.copy(pointer);
    return true;
  }

  function handlePointerUp(pointer) {
    if (!pendingDownAction) return false;
    const pending = pendingDownAction;
    pendingDownAction = null;

    if (pointer && pointer.distanceTo(pointerDownPos) > 0.08) {
      return true;
    }

    if (pending.action === 'open-box') {
      open();
    } else if (pending.action === 'select-type') {
      selectedType = pending.ornamentType;
      for (const slot of ornamentSlots) {
        slot.activeRing.visible = slot.typeId === selectedType;
      }
    } else if (pending.action === 'select-color') {
      if (selectedColor !== pending.color) {
        selectedColor = pending.color;
        for (const orb of colorOrbs) {
          orb.ring.visible = orb.color === selectedColor;
        }
        rebuildShowcaseColors();
      }
    } else if (pending.action === 'save') {
      const selection = getSelection();
      close();
      onConfirm?.(selection);
    } else if (pending.action === 'cancel' || pending.action === 'backdrop') {
      close();
    }

    return true;
  }

  function update(dt, elapsedTime) {
    if (!isShowcaseOpen && box.root.visible) {
      const targetScale = boxScale * (boxHovered ? 1.11 : 1.0);
      box.root.scale.setScalar(
        THREE.MathUtils.lerp(box.root.scale.x, targetScale, 0.16)
      );
      const lift = boxHovered ? 0.1 : 0;
      box.root.position.y =
        boxBaseY + lift + Math.sin(elapsedTime * 2.1) * 0.045;
      box.root.rotation.y = Math.sin(elapsedTime * 0.9) * 0.18;
      box.lidPivot.rotation.x = THREE.MathUtils.lerp(
        box.lidPivot.rotation.x,
        boxHovered ? -1.18 : -0.95,
        0.14
      );
      box.peekGroup.position.y = boxHovered ? 0.04 : 0;
      box.baseRingMat.opacity = boxHovered ? 0.65 : 0.36 + Math.sin(elapsedTime * 2.1) * 0.08;
    }

    if (isShowcaseOpen) {
      for (const slot of ornamentSlots) {
        const isSelected = slot.typeId === selectedType;
        const isHovered = slot.typeId === hoveredType;
        const targetScale = isSelected ? 1.28 : isHovered ? 1.14 : 1.0;

        slot.group.scale.setScalar(
          THREE.MathUtils.lerp(slot.group.scale.x, targetScale, 0.16)
        );
        slot.group.position.y =
          slot.baseY + Math.sin(elapsedTime * 2.1 + slot.idx * 0.75) * 0.065;
        slot.spinPivot.rotation.y += dt * (isSelected ? 1.35 : 0.75);
        slot.activeRing.visible = isSelected;
        if (isSelected) {
          slot.activeRing.rotation.z = elapsedTime * 0.6;
        }
      }

      for (const orb of colorOrbs) {
        const isSelected = orb.color === selectedColor;
        const isHovered = orb.color === hoveredColor;
        const targetScale = isSelected ? 1.22 : isHovered ? 1.12 : 1.0;
        orb.group.scale.setScalar(
          THREE.MathUtils.lerp(orb.group.scale.x, targetScale, 0.18)
        );
        orb.group.position.y =
          orb.baseY + Math.sin(elapsedTime * 2.5 + orb.idx * 0.5) * 0.025;
      }

      actionButtons.update(elapsedTime);
    }

    if (isDreamPreview) {
      const bob = Math.sin(elapsedTime * 2.2) * 0.04;
      dreamPreviewGroup.position.set(dreamTarget.x, dreamTarget.y + bob, 0.3);
      dreamPreviewGroup.scale.setScalar(dreamTarget.scale);
      dreamSpinPivot.rotation.y += dt * 1.15;
      dreamHaloRing.rotation.z = elapsedTime * 0.45;
    }
  }

  function dispose() {
    backdrop.geometry.dispose();
    backdropMat.dispose();
    dreamHaloRing.geometry.dispose();
    dreamHaloRing.material.dispose();
  }

  return {
    scene,
    camera,
    resize,
    update,
    isOpen,
    isVisible,
    setBoxVisible,
    enterDreamPreview,
    exitDreamPreview,
    syncDreamSlotRect,
    open,
    close,
    getSelection,
    handlePointerMove,
    handlePointerDown,
    handlePointerUp,
    dispose,
  };
}
