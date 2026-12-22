import { MAX_MESSAGE_LENGTH, ORNAMENT_COLORS, ORNAMENT_TYPES } from '../config/constants.js';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

function getTypeMeta(typeId) {
  return ORNAMENT_TYPES.find((t) => t.id === typeId) || ORNAMENT_TYPES[0];
}

export function createHud({
  isLocalMode,
  onSubmitOrnament,
  onCloseDreamCloud,
}) {
  const countEl = document.getElementById('ornament-count');
  const statusPill = document.getElementById('status-pill');

  const dreamModal = document.getElementById('dream-modal');
  const dreamStage = dreamModal?.querySelector('.dream-stage');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const createForm = document.getElementById('create-form');
  const messageInput = document.getElementById('message-input');
  const charCounter = document.getElementById('char-counter');
  const dreamWarn = document.getElementById('dream-warn');
  const dreamWarnText = document.getElementById('dream-warn-text');
  const btnSubmit = document.getElementById('btn-submit');

  const messageCard = document.getElementById('message-card');
  const msgIcon = document.getElementById('msg-icon');
  const msgColorDot = document.getElementById('msg-color-dot');
  const msgTime = document.getElementById('msg-time');
  const msgText = document.getElementById('msg-text');

  let pendingSelection = {
    ornament_type: ORNAMENT_TYPES[0].id,
    color: ORNAMENT_COLORS[0],
  };
  let activeMessageOrnament = null;

  if (statusPill) {
    statusPill.hidden = false;
    if (isLocalMode) {
      statusPill.textContent = 'Mode Lokal';
      statusPill.classList.remove('live');
    } else {
      statusPill.textContent = 'Live';
      statusPill.classList.add('live');
    }
  }

  function showToast() {
    // Notifikasi toast dihilangkan untuk menjaga tampilan 3D tetap bersih
  }

  function setCount(count) {
    if (countEl) {
      countEl.textContent = String(count);
    }
  }

  function setAudioMuted() {
    // Indikator suara kini ditangani oleh gramafon 3D di samping jalan setapak
  }

  function showFormError(msg) {
    if (!dreamWarn || !dreamWarnText) return;
    if (!msg) {
      dreamWarn.hidden = true;
      return;
    }
    dreamWarnText.textContent = msg;
    dreamWarn.hidden = false;
    const animatedEls = dreamWarn.querySelectorAll(
      '.dream-warn-dot, .dream-warn-svg, .dream-warn-text'
    );
    animatedEls.forEach((el) => {
      el.style.animation = 'none';
    });
    void dreamWarn.offsetWidth;
    animatedEls.forEach((el) => {
      el.style.animation = '';
    });
  }

  function restartDreamAnimation() {
    if (!dreamStage) return;
    const animatedEls = dreamStage.querySelectorAll(
      '.dream-cloud, .dream-bubble, .dream-actions'
    );
    animatedEls.forEach((el) => {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
  }

  function openDreamCloud(selection) {
    if (selection?.ornament_type && selection?.color) {
      pendingSelection = {
        ornament_type: selection.ornament_type,
        color: selection.color,
      };
    }
    hideMessage();
    showFormError('');
    dreamModal.hidden = false;
    restartDreamAnimation();
    window.setTimeout(() => messageInput.focus(), 160);
  }

  function closeDreamCloud({ notify = false } = {}) {
    dreamModal.hidden = true;
    if (notify) {
      onCloseDreamCloud?.();
    }
  }

  function showMessage(ornament) {
    if (!ornament) return;
    activeMessageOrnament = ornament;
    const meta = getTypeMeta(ornament.ornament_type);
    msgIcon.textContent = meta.icon;
    msgColorDot.style.backgroundColor = ornament.color;
    msgTime.textContent = formatTimestamp(ornament.created_at);
    // Aman dari XSS: selalu pakai textContent
    msgText.textContent = ornament.message;
    messageCard.hidden = false;
  }

  function hideMessage() {
    activeMessageOrnament = null;
    messageCard.hidden = true;
  }

  function setDragMode(active) {
    if (active) {
      hideMessage();
      closeDreamCloud({ notify: false });
    }
  }

  btnCloseModal.addEventListener('click', () => {
    closeDreamCloud({ notify: true });
  });
  dreamModal.addEventListener('click', (event) => {
    if (event.target === dreamModal) {
      closeDreamCloud({ notify: true });
    }
  });

  messageInput.addEventListener('input', () => {
    charCounter.textContent = `${messageInput.value.length}/${MAX_MESSAGE_LENGTH}`;
    if (dreamWarn && !dreamWarn.hidden) showFormError('');
  });

  createForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showFormError('');
    const message = messageInput.value.trim();

    if (!message) {
      showFormError('jangan kosong woi');
      messageInput.focus();
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      showFormError(`Maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
      return;
    }

    btnSubmit.disabled = true;
    try {
      await onSubmitOrnament({
        message,
        ornament_type: pendingSelection.ornament_type,
        color: pendingSelection.color,
      });
      messageInput.value = '';
      charCounter.textContent = `0/${MAX_MESSAGE_LENGTH}`;
      closeDreamCloud({ notify: false });
    } catch (err) {
      showFormError(err?.message || 'Gagal memasang ornamen.');
    } finally {
      btnSubmit.disabled = false;
    }
  });

  return {
    setCount,
    setAudioMuted,
    showToast,
    showMessage,
    hideMessage,
    setDragMode,
    openDreamCloud,
    closeDreamCloud,
  };
}
