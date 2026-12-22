import './styles.css';
import { createSoundEngine } from './audio/soundEngine.js';
import { createSceneController } from './scene/sceneController.js';
import { createOrnamentService } from './services/ornamentService.js';
import { createHud } from './ui/hud.js';

const container = document.getElementById('scene-container');
const soundEngine = createSoundEngine();
const ornamentService = createOrnamentService();

const ornamentsById = new Map();
let draggingOrnamentId = null;

const hud = createHud({
  isLocalMode: ornamentService.isLocalMode,
  async onSubmitOrnament(payload) {
    soundEngine.unlock();
    const created = await ornamentService.createOrnament(payload);
    ornamentsById.set(created.id, created);
    scene.upsertOrnament(created);
    hud.setCount(ornamentsById.size);
    soundEngine.playPlaceChime();

    // Langsung masuk mode geser agar pengirim bisa menempatkan ornamennya
    draggingOrnamentId = created.id;
    scene.startDragMode(created.id);
    hud.setDragMode(true);
    hud.showToast('Ornamen terpasang! Geser ke posisi favoritmu lalu simpan.');
  },
  onStartMove(ornament) {
    soundEngine.unlock();
    draggingOrnamentId = ornament.id;
    scene.startDragMode(ornament.id);
    hud.setDragMode(true);
  },
  async onSaveDrag() {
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
      hud.showToast('Posisi ornamen berhasil disimpan!');
    } catch (err) {
      hud.showToast(err?.message || 'Gagal menyimpan posisi.');
    }
  },
  onCancelDrag() {
    scene.cancelDragMode();
    draggingOrnamentId = null;
    hud.setDragMode(false);
    hud.showToast('Perubahan posisi dibatalkan.');
  },
  onCloseMessage() {
    scene.clearSelection();
  },
  onToggleAudio() {
    const muted = soundEngine.toggleMute();
    hud.setAudioMuted(muted);
    hud.showToast(muted ? 'Suara dimatikan' : 'Suara dinyalakan', 1800);
  },
  onResetCamera() {
    scene.resetCamera();
  },
});

const scene = createSceneController(container, {
  onFirstInteraction() {
    if (!soundEngine.isMuted()) {
      soundEngine.unlock();
    }
  },
  onSelectOrnament(ornament) {
    soundEngine.playSelectTone();
    hud.showMessage(ornament);
  },
});

async function bootstrap() {
  try {
    const list = await ornamentService.fetchOrnaments();
    for (const item of list) {
      ornamentsById.set(item.id, item);
    }
    scene.setOrnaments(list);
    hud.setCount(ornamentsById.size);
  } catch (err) {
    hud.showToast(err?.message || 'Gagal memuat ornamen.');
  }

  ornamentService.subscribeOrnaments((ornament) => {
    if (!ornament?.id) return;
    const isNew = !ornamentsById.has(ornament.id);
    ornamentsById.set(ornament.id, ornament);
    scene.upsertOrnament(ornament);
    hud.setCount(ornamentsById.size);
    if (isNew && ornament.id !== draggingOrnamentId) {
      hud.showToast('Ada ornamen baru baru saja digantung!');
    }
  });
}

bootstrap();

window.addEventListener('beforeunload', () => {
  soundEngine.dispose();
  scene.dispose();
});
