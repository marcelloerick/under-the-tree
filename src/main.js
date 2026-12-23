import './styles.css';
import { createSoundEngine } from './audio/soundEngine.js';
import { createSceneController } from './scene/sceneController.js';
import { createOrnamentService } from './services/ornamentService.js';
import { isOwnedOrnament } from './services/tokenStore.js';
import { createHud } from './ui/hud.js';

const container = document.getElementById('scene-container');
const soundEngine = createSoundEngine();
const ornamentService = createOrnamentService();

const ornamentsById = new Map();
let draggingOrnamentId = null;
let deletingOrnamentId = null;
let hasPlacedThisVisit = false;

function removeOrnamentFromScene(id) {
  if (!id) return;
  ornamentsById.delete(id);
  scene.removeOrnament(id);
  if (draggingOrnamentId === id) {
    draggingOrnamentId = null;
    hud.setDragMode(false);
  }
  hud.setCount(ornamentsById.size);
}

async function handleDeleteOrnament(ornament) {
  if (!ornament?.id || deletingOrnamentId) return;

  deletingOrnamentId = ornament.id;
  try {
    await ornamentService.deleteOrnament(ornament.id);
    removeOrnamentFromScene(ornament.id);
  } catch (err) {
    console.error('Gagal menghapus ornamen:', err);
    window.alert(err?.message || 'Gagal menghapus ornamen.');
  } finally {
    deletingOrnamentId = null;
  }
}

async function handleSaveDrag() {
  if (!draggingOrnamentId) return;
  const pos = scene.getDragPosition();
  if (!pos) return;

  try {
    const updated = await ornamentService.updateOrnamentPosition(draggingOrnamentId, pos);
    ornamentsById.set(updated.id, updated);
    scene.upsertOrnament(updated);
    scene.endDragMode();
    draggingOrnamentId = null;
    hud.setDragMode(false);
    soundEngine.playPlaceChime();
  } catch (err) {
    console.error('Gagal menyimpan posisi:', err);
  }
}

function handleCancelDrag() {
  scene.cancelDragMode();
  draggingOrnamentId = null;
  hud.setDragMode(false);
}

const hud = createHud({
  isLocalMode: ornamentService.isLocalMode,
  async onSubmitOrnament(payload) {
    soundEngine.unlock();
    const created = await ornamentService.createOrnament(payload);
    ornamentsById.set(created.id, created);
    scene.upsertOrnament(created);
    hud.setCount(ornamentsById.size);
    soundEngine.playPlaceChime();

    // Batasi 1 ornamen per kunjungan tab (reset saat refresh/buka ulang)
    hasPlacedThisVisit = true;
    scene.setPickerBoxAllowed(false);

    // Langsung masuk mode geser dengan highlight zona halus & tombol 3D ✓ / ✕ di atas ornamen
    draggingOrnamentId = created.id;
    scene.startDragMode(created.id);
    hud.setDragMode(true);
  },
  onCloseDreamCloud() {
    scene.exitDreamPreview({ showBox: !draggingOrnamentId && !hasPlacedThisVisit });
  },
});

const scene = createSceneController(container, {
  isOwnedOrnament,
  onFirstInteraction() {
    if (!soundEngine.isMuted()) {
      soundEngine.unlock();
    }
  },
  onSelectOrnament(ornament) {
    soundEngine.playSelectTone();
    hud.showMessage(ornament);
  },
  onDeselectOrnament() {
    hud.hideMessage();
  },
  onStartMoveOrnament(ornament) {
    soundEngine.unlock();
    draggingOrnamentId = ornament.id;
    hud.setDragMode(true);
  },
  onPickOrnament(selection) {
    soundEngine.unlock();
    soundEngine.playSelectTone();
    scene.enterDreamPreview(selection);
    hud.openDreamCloud(selection);
  },
  onConfirmDrag: handleSaveDrag,
  onCancelDrag: handleCancelDrag,
  onDeleteOrnament: handleDeleteOrnament,
  onToggleAudio() {
    const muted = soundEngine.toggleMute();
    scene.setMusicMuted(muted);
  },
});

scene.setMusicMuted(soundEngine.isMuted());

function unlockMusicOnFirstGesture() {
  window.removeEventListener('pointerdown', unlockMusicOnFirstGesture);
  window.removeEventListener('keydown', unlockMusicOnFirstGesture);
  window.removeEventListener('touchstart', unlockMusicOnFirstGesture);
  if (!soundEngine.isMuted()) {
    soundEngine.unlock();
  }
}

// Coba putar musik langsung saat halaman dibuka; jika browser memblokir autoplay,
// mulai pada interaksi pertama di mana pun.
soundEngine.unlock();
window.addEventListener('pointerdown', unlockMusicOnFirstGesture);
window.addEventListener('keydown', unlockMusicOnFirstGesture);
window.addEventListener('touchstart', unlockMusicOnFirstGesture);

async function bootstrap() {
  try {
    const list = await ornamentService.fetchOrnaments();
    for (const item of list) {
      ornamentsById.set(item.id, item);
    }
    scene.setOrnaments(list);
    hud.setCount(ornamentsById.size);
  } catch (err) {
    console.error('Gagal memuat ornamen:', err);
  }

  ornamentService.subscribeOrnaments(
    (ornament) => {
      if (!ornament?.id) return;
      ornamentsById.set(ornament.id, ornament);
      scene.upsertOrnament(ornament);
      hud.setCount(ornamentsById.size);
    },
    (id) => {
      removeOrnamentFromScene(id);
    }
  );
}

bootstrap();

window.addEventListener('beforeunload', () => {
  soundEngine.dispose();
  scene.dispose();
});
