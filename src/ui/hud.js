import { MAX_MESSAGE_LENGTH, ORNAMENT_COLORS, ORNAMENT_TYPES } from '../config/constants.js';
import { isOwnedOrnament } from '../services/tokenStore.js';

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
  onStartMove,
  onSaveDrag,
  onCancelDrag,
  onCloseMessage,
  onToggleAudio,
  onResetCamera,
}) {
  const countEl = document.getElementById('ornament-count');
  const statusPill = document.getElementById('status-pill');
  const btnAudio = document.getElementById('btn-audio');
  const audioIcon = document.getElementById('audio-icon');
  const btnReset = document.getElementById('btn-reset');
  const btnAdd = document.getElementById('btn-add');
  const dragBar = document.getElementById('drag-bar');
  const btnSaveDrag = document.getElementById('btn-save-drag');
  const btnCancelDrag = document.getElementById('btn-cancel-drag');
  const toastEl = document.getElementById('toast');

  const createModal = document.getElementById('create-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const createForm = document.getElementById('create-form');
  const messageInput = document.getElementById('message-input');
  const charCounter = document.getElementById('char-counter');
  const typePicker = document.getElementById('type-picker');
  const colorPicker = document.getElementById('color-picker');
  const formError = document.getElementById('form-error');
  const btnSubmit = document.getElementById('btn-submit');

  const messageCard = document.getElementById('message-card');
  const msgIcon = document.getElementById('msg-icon');
  const msgColorDot = document.getElementById('msg-color-dot');
  const msgTime = document.getElementById('msg-time');
  const msgText = document.getElementById('msg-text');
  const msgOwnerActions = document.getElementById('msg-owner-actions');
  const btnMoveOwned = document.getElementById('btn-move-owned');
  const btnCloseMsg = document.getElementById('btn-close-msg');

  let selectedType = ORNAMENT_TYPES[0].id;
  let selectedColor = ORNAMENT_COLORS[0];
  let activeMessageOrnament = null;
  let toastTimer = null;

  // Tampilkan badge status mode
  statusPill.hidden = false;
  if (isLocalMode) {
    statusPill.textContent = 'Mode Lokal';
    statusPill.classList.remove('live');
  } else {
    statusPill.textContent = 'Live';
    statusPill.classList.add('live');
  }

  // Render pilihan bentuk ornamen
  function renderTypePicker() {
    typePicker.innerHTML = '';
    for (const item of ORNAMENT_TYPES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `type-option${item.id === selectedType ? ' active' : ''}`;

      const iconSpan = document.createElement('span');
      iconSpan.className = 'type-icon';
      iconSpan.textContent = item.icon;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = item.label;

      btn.appendChild(iconSpan);
      btn.appendChild(labelSpan);
      btn.addEventListener('click', () => {
        selectedType = item.id;
        renderTypePicker();
      });
      typePicker.appendChild(btn);
    }
  }

  // Render pilihan warna ornamen
  function renderColorPicker() {
    colorPicker.innerHTML = '';
    for (const hex of ORNAMENT_COLORS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch${hex === selectedColor ? ' active' : ''}`;
      btn.style.backgroundColor = hex;
      btn.setAttribute('aria-label', `Warna ${hex}`);
      btn.addEventListener('click', () => {
        selectedColor = hex;
        renderColorPicker();
      });
      colorPicker.appendChild(btn);
    }
  }

  renderTypePicker();
  renderColorPicker();

  function showToast(text, duration = 2800) {
    toastEl.textContent = text;
    toastEl.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, duration);
  }

  function setCount(count) {
    countEl.textContent = String(count);
  }

  function setAudioMuted(muted) {
    audioIcon.textContent = muted ? '🔇' : '🔊';
  }

  function showFormError(msg) {
    if (!msg) {
      formError.hidden = true;
      formError.textContent = '';
      return;
    }
    formError.textContent = msg;
    formError.hidden = false;
  }

  function openCreateModal() {
    hideMessage();
    showFormError('');
    createModal.hidden = false;
    window.setTimeout(() => messageInput.focus(), 40);
  }

  function closeCreateModal() {
    createModal.hidden = true;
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
    msgOwnerActions.hidden = !isOwnedOrnament(ornament.id);
    messageCard.hidden = false;
  }

  function hideMessage() {
    activeMessageOrnament = null;
    messageCard.hidden = true;
  }

  function setDragMode(active) {
    btnAdd.hidden = active;
    dragBar.hidden = !active;
    if (active) {
      hideMessage();
      closeCreateModal();
    }
  }

  // Event bindings
  btnAdd.addEventListener('click', openCreateModal);
  btnCloseModal.addEventListener('click', closeCreateModal);
  createModal.addEventListener('click', (event) => {
    if (event.target === createModal) {
      closeCreateModal();
    }
  });

  messageInput.addEventListener('input', () => {
    charCounter.textContent = `${messageInput.value.length}/${MAX_MESSAGE_LENGTH}`;
    if (!formError.hidden) showFormError('');
  });

  createForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showFormError('');
    const message = messageInput.value.trim();

    if (!message) {
      showFormError('Pesan tidak boleh kosong.');
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      showFormError(`Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
      return;
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Menggantung...';
    try {
      await onSubmitOrnament({
        message,
        ornament_type: selectedType,
        color: selectedColor,
      });
      messageInput.value = '';
      charCounter.textContent = `0/${MAX_MESSAGE_LENGTH}`;
      closeCreateModal();
    } catch (err) {
      showFormError(err?.message || 'Gagal memasang ornamen.');
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Gantung & Atur Posisi';
    }
  });

  btnCloseMsg.addEventListener('click', () => {
    hideMessage();
    onCloseMessage?.();
  });

  btnMoveOwned.addEventListener('click', () => {
    if (activeMessageOrnament) {
      onStartMove?.(activeMessageOrnament);
    }
  });

  btnSaveDrag.addEventListener('click', async () => {
    btnSaveDrag.disabled = true;
    btnSaveDrag.textContent = 'Menyimpan...';
    try {
      await onSaveDrag?.();
    } finally {
      btnSaveDrag.disabled = false;
      btnSaveDrag.textContent = 'Simpan Posisi';
    }
  });

  btnCancelDrag.addEventListener('click', () => {
    onCancelDrag?.();
  });

  btnAudio.addEventListener('click', () => {
    onToggleAudio?.();
  });

  btnReset.addEventListener('click', () => {
    onResetCamera?.();
  });

  return {
    setCount,
    setAudioMuted,
    showToast,
    showMessage,
    hideMessage,
    setDragMode,
    openCreateModal,
    closeCreateModal,
  };
}
