import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ORNAMENT_TYPES } from '../src/config/constants.js';
import { createEnvironment } from '../src/scene/createEnvironment.js';
import { createOrnamentPicker3D } from '../src/scene/createOrnamentPicker3D.js';
import {
  createDragActionButtons3D,
  createGrabHandle3D,
  createOrnamentMesh,
  createSelectionHalo,
  createTrashHandle3D,
} from '../src/scene/createOrnaments.js';
import { createTree } from '../src/scene/createTree.js';

function createMockCanvas2dContext() {
  return {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    clearRect() {},
    fillText() {},
    strokeText() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
    save() {},
    restore() {},
    translate() {},
  };
}

describe('scene module smoke test', () => {
  beforeEach(() => {
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 128,
        height: 128,
        getContext: createMockCanvas2dContext,
      }),
      getElementById: () => null,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('constructs and updates environment, tree, picker3D, and all 11 ornament types without errors', () => {
    const scene = new THREE.Scene();

    const env = createEnvironment(scene);
    expect(env.placementColliders.length).toBeGreaterThan(0);
    expect(env.gramophone).toBeTruthy();
    env.setPlacementHighlightsVisible(true);
    env.update(0.016, 1.0);
    env.gramophone.setMuted(true);
    env.update(0.016, 1.5);
    env.gramophone.setMuted(false);
    env.setPlacementHighlightsVisible(false);

    const tree = createTree(scene);
    expect(tree.foliageMeshes).toHaveLength(5);
    tree.setPlacementHighlight(true);
    tree.update(1.0);
    tree.setPlacementHighlight(false);

    for (const type of ORNAMENT_TYPES) {
      const mesh = createOrnamentMesh({
        id: `test-${type.id}`,
        ornament_type: type.id,
        color: '#e63946',
        message: 'Selamat Natal penuh damai dan sukacita!',
        x: 0,
        y: 2.5,
        z: 1.2,
      });
      expect(mesh).toBeTruthy();
    }

    const halo = createSelectionHalo();
    expect(halo).toBeTruthy();

    const buttons = createDragActionButtons3D();
    buttons.setHover('save');
    buttons.update(1.0);

    const grab = createGrabHandle3D();
    grab.setHover(true);
    grab.update(1.0);

    const trash = createTrashHandle3D();
    trash.setHover(true);
    trash.update(1.0);

    const picker = createOrnamentPicker3D();
    picker.resize(1280, 720);
    picker.update(0.016, 1.0);
    picker.open();
    picker.update(0.016, 1.2);
    picker.enterDreamPreview({ ornament_type: 'snowman', color: '#4ea8de' });
    picker.syncDreamSlotRect(
      { left: 500, top: 450, width: 118, height: 118 },
      1280,
      720
    );
    picker.update(0.016, 1.4);
    picker.exitDreamPreview({ showBox: true });
    picker.dispose();
  });
});
