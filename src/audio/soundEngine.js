// Mesin audio ambient & lonceng lembut berbasis Web Audio API (100% prosedural)

const MELODY_FREQS = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  987.77, // B5
  1046.5, // C6
];

const MELODY_PATTERN = [0, 2, 3, 4, 3, 2, 1, 2, 0, 3, 4, 6, 4, 3, 2, 1];

export function createSoundEngine() {
  let ctx = null;
  let masterGain = null;
  let ambientStarted = false;
  let muted = false;
  let melodyTimer = null;
  let noteStep = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.45;
      masterGain.connect(ctx.destination);
    }
    return ctx;
  }

  function startWarmPad(audioCtx) {
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(masterGain);

    const padGain = audioCtx.createGain();
    padGain.gain.value = 0.08;
    padGain.connect(filter);

    const freqs = [130.81, 196.0, 246.94]; // C3, G3, B3 (Cmaj7 hangat)
    for (const freq of freqs) {
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 6;
      osc.connect(padGain);
      osc.start();
    }
  }

  function playCelestaNote(freq, volume = 0.09, duration = 2.2) {
    const audioCtx = ensureContext();
    if (!audioCtx || muted) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.value = 0.14;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  function scheduleNextMelodyNote() {
    if (!ambientStarted) return;
    const delayMs = 1350 + Math.random() * 850;
    melodyTimer = window.setTimeout(() => {
      if (!muted && ctx?.state === 'running') {
        const freqIndex = MELODY_PATTERN[noteStep % MELODY_PATTERN.length];
        playCelestaNote(MELODY_FREQS[freqIndex], 0.075, 2.6);
        noteStep += 1;
      }
      scheduleNextMelodyNote();
    }, delayMs);
  }

  async function unlock() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    if (audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch {
        return;
      }
    }

    if (!ambientStarted) {
      ambientStarted = true;
      startWarmPad(audioCtx);
      scheduleNextMelodyNote();
    }
  }

  function playPlaceChime() {
    const audioCtx = ensureContext();
    if (!audioCtx || muted) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    playCelestaNote(783.99, 0.14, 1.4); // G5
    window.setTimeout(() => {
      playCelestaNote(1046.5, 0.15, 1.8); // C6
    }, 110);
  }

  function playSelectTone() {
    const audioCtx = ensureContext();
    if (!audioCtx || muted) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    playCelestaNote(880.0, 0.09, 0.9); // A5
  }

  function toggleMute() {
    muted = !muted;
    const audioCtx = ensureContext();
    if (audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, audioCtx.currentTime, 0.08);
    }
    if (!muted) {
      unlock();
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function dispose() {
    ambientStarted = false;
    if (melodyTimer) {
      window.clearTimeout(melodyTimer);
      melodyTimer = null;
    }
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    playPlaceChime,
    playSelectTone,
    dispose,
  };
}
