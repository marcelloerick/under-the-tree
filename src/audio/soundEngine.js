import { createShufflePlaylist } from './shufflePlaylist.js';

const MUSIC_TRACKS = [
  '/audio/silent-night.mp3',
  '/audio/jingle-bells.mp3',
  '/audio/deck-the-halls.mp3',
];
const FADE_OUT_SECONDS = 3;
const TRACK_GAP_SECONDS = 3;
const FADE_IN_SECONDS = 3;
const INITIAL_FADE_SECONDS = 3;

export function createSoundEngine() {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let musicBus = null;
  let musicPlayers = [];
  let currentPlayer = null;
  let musicStarted = false;
  let musicStarting = false;
  let transitioning = false;
  let transitionTimer = null;
  let disposed = false;
  const playlist = createShufflePlaylist(MUSIC_TRACKS);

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

  function makeFadeCurve(fadeIn) {
    const curve = new Float32Array(64);
    for (let i = 0; i < curve.length; i += 1) {
      const progress = i / (curve.length - 1);
      curve[i] = fadeIn
        ? Math.sin(progress * Math.PI / 2)
        : Math.cos(progress * Math.PI / 2);
    }
    return curve;
  }

  function setTrack(track, src) {
    track.audio.src = src;
    track.audio.load();
  }

  function createMusicPlayers(audioCtx) {
    musicBus = audioCtx.createGain();
    musicBus.gain.value = 0.55;
    musicBus.connect(masterGain);

    musicPlayers = Array.from({ length: 2 }, () => {
      const audio = new Audio();
      audio.preload = 'auto';

      const gain = audioCtx.createGain();
      gain.gain.value = 0;
      gain.connect(musicBus);

      const source = audioCtx.createMediaElementSource(audio);
      source.connect(gain);

      const player = { audio, gain };
      audio.addEventListener('timeupdate', () => {
        if (player !== currentPlayer || transitioning) return;
        const remaining = audio.duration - audio.currentTime;
        if (Number.isFinite(remaining) && remaining <= FADE_OUT_SECONDS && remaining > 0) {
          startTrackTransition(Math.min(FADE_OUT_SECONDS, remaining));
        }
      });
      audio.addEventListener('ended', () => {
        if (player === currentPlayer && !transitioning) {
          startTrackTransition(0);
        }
      });
      audio.addEventListener('error', () => {
        console.error(`Gagal memuat musik: ${audio.currentSrc || audio.src}`);
      });

      return player;
    });

    setTrack(musicPlayers[0], playlist.next());
    setTrack(musicPlayers[1], playlist.next());
  }

  function startTrackTransition(fadeOutDuration) {
    if (!currentPlayer || transitioning || musicPlayers.length !== 2 || disposed) return;

    transitioning = true;
    const outgoing = currentPlayer;
    const incoming = musicPlayers.find((player) => player !== outgoing);

    function scheduleGapAndStartIncoming() {
      if (disposed || !ctx) {
        transitioning = false;
        return;
      }

      outgoing.audio.pause();
      outgoing.audio.currentTime = 0;
      outgoing.gain.gain.cancelScheduledValues(ctx.currentTime);
      outgoing.gain.gain.setValueAtTime(0, ctx.currentTime);
      setTrack(outgoing, playlist.next());

      if (transitionTimer) window.clearTimeout(transitionTimer);
      transitionTimer = window.setTimeout(() => {
        transitionTimer = null;
        if (disposed || !ctx) {
          transitioning = false;
          return;
        }

        incoming.audio.play().then(() => {
          if (disposed || !ctx) {
            incoming.audio.pause();
            transitioning = false;
            return;
          }

          currentPlayer = incoming;
          const now = ctx.currentTime;
          incoming.gain.gain.cancelScheduledValues(now);
          incoming.gain.gain.setValueCurveAtTime(makeFadeCurve(true), now, FADE_IN_SECONDS);
          transitioning = false;
        }).catch((error) => {
          transitioning = false;
          console.warn('Tidak dapat memutar musik berikutnya:', error);
        });
      }, TRACK_GAP_SECONDS * 1000);
    }

    if (fadeOutDuration > 0.05 && ctx) {
      const now = ctx.currentTime;
      outgoing.gain.gain.cancelScheduledValues(now);
      outgoing.gain.gain.setValueCurveAtTime(makeFadeCurve(false), now, fadeOutDuration);
      if (transitionTimer) window.clearTimeout(transitionTimer);
      transitionTimer = window.setTimeout(
        scheduleGapAndStartIncoming,
        fadeOutDuration * 1000
      );
    } else {
      scheduleGapAndStartIncoming();
    }
  }

  function startMusic(audioCtx) {
    if (musicStarted || musicStarting || disposed) return;
    if (musicPlayers.length === 0) createMusicPlayers(audioCtx);

    currentPlayer = musicPlayers[0];
    musicStarting = true;
    currentPlayer.audio.play().then(() => {
      musicStarting = false;
      if (disposed) return;
      musicStarted = true;
      currentPlayer.gain.gain.setValueCurveAtTime(
        makeFadeCurve(true),
        audioCtx.currentTime,
        INITIAL_FADE_SECONDS
      );
    }).catch((error) => {
      musicStarting = false;
      currentPlayer = null;
      console.warn('Tidak dapat memulai musik:', error);
    });
  }

  async function unlock() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const resumePromise = audioCtx.state === 'suspended' ? audioCtx.resume() : null;
    startMusic(audioCtx);

    if (resumePromise) {
      try {
        await resumePromise;
      } catch {
        return;
      }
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
    disposed = true;
    if (transitionTimer) window.clearTimeout(transitionTimer);
    transitionTimer = null;
    transitioning = false;
    for (const player of musicPlayers) player.audio.pause();
    musicPlayers = [];
    currentPlayer = null;
    musicStarted = false;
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
