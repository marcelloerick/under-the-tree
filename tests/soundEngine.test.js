import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSoundEngine } from '../src/audio/soundEngine.js';

function createMockGainParam() {
  return {
    value: 0,
    cancelScheduledValues: vi.fn(),
    setValueAtTime: vi.fn(),
    setValueCurveAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  };
}

describe('soundEngine track transitions', () => {
  let audios;
  let gains;
  let playImpl;

  beforeEach(() => {
    vi.useFakeTimers();
    audios = [];
    gains = [];
    playImpl = () => Promise.resolve();

    class MockAudio {
      constructor() {
        this.src = '';
        this.currentSrc = '';
        this.currentTime = 0;
        this.duration = 60;
        this.preload = 'auto';
        this.listeners = new Map();
        this.play = vi.fn(() => playImpl());
        this.pause = vi.fn();
        this.load = vi.fn();
        audios.push(this);
      }

      addEventListener(event, cb) {
        if (!this.listeners.has(event)) {
          this.listeners.set(event, []);
        }
        this.listeners.get(event).push(cb);
      }

      emit(event) {
        for (const cb of this.listeners.get(event) || []) {
          cb();
        }
      }
    }

    class MockAudioContext {
      constructor() {
        this.state = 'running';
        this.currentTime = 10;
        this.destination = {};
      }

      createGain() {
        const gain = {
          gain: createMockGainParam(),
          connect: vi.fn(),
        };
        gains.push(gain);
        return gain;
      }

      createMediaElementSource() {
        return { connect: vi.fn() };
      }

      resume() {
        return Promise.resolve();
      }

      close() {
        return Promise.resolve();
      }
    }

    vi.stubGlobal('Audio', MockAudio);
    vi.stubGlobal('window', {
      AudioContext: MockAudioContext,
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('fades out outgoing track, waits a 3-second silent gap, then fades in incoming track', async () => {
    const engine = createSoundEngine();
    await engine.unlock();
    await Promise.resolve();

    expect(audios).toHaveLength(2);
    const [outgoing, incoming] = audios;
    // gains: [masterGain, musicBus, outgoingGain, incomingGain]
    const outgoingGain = gains[2].gain;
    const incomingGain = gains[3].gain;

    outgoing.play.mockClear();
    incoming.play.mockClear();
    outgoingGain.setValueCurveAtTime.mockClear();
    incomingGain.setValueCurveAtTime.mockClear();

    // Trigger fade-out 3s before end of track
    outgoing.currentTime = 57;
    outgoing.emit('timeupdate');

    // Outgoing should fade out over 3s, incoming must NOT start yet
    expect(outgoingGain.setValueCurveAtTime).toHaveBeenCalledTimes(1);
    expect(outgoingGain.setValueCurveAtTime.mock.calls[0][2]).toBe(3);
    expect(incoming.play).not.toHaveBeenCalled();

    // After 3s fade-out finishes, outgoing pauses and 3s silent gap begins
    await vi.advanceTimersByTimeAsync(3000);
    expect(outgoing.pause).toHaveBeenCalledTimes(1);
    expect(incoming.play).not.toHaveBeenCalled();

    // 2.9s into the gap: still silent
    await vi.advanceTimersByTimeAsync(2900);
    expect(incoming.play).not.toHaveBeenCalled();

    // Right at 3s gap completion: incoming starts and fades in over 3s
    await vi.advanceTimersByTimeAsync(100);
    expect(incoming.play).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(incomingGain.setValueCurveAtTime).toHaveBeenCalledTimes(1);
    expect(incomingGain.setValueCurveAtTime.mock.calls[0][2]).toBe(3);

    engine.dispose();
  });

  it('retries starting music after autoplay is blocked', async () => {
    let attempts = 0;
    playImpl = () => {
      attempts += 1;
      return attempts === 1
        ? Promise.reject(new Error('NotAllowedError'))
        : Promise.resolve();
    };
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const engine = createSoundEngine();

    await engine.unlock();
    await Promise.resolve();
    expect(audios[0].play).toHaveBeenCalledTimes(1);

    await engine.unlock();
    await Promise.resolve();
    expect(audios[0].play).toHaveBeenCalledTimes(2);
    expect(engine.isMuted()).toBe(false);

    warnSpy.mockRestore();
    engine.dispose();
  });

  it('waits a 3-second silent gap after natural ended event before playing next track', async () => {
    const engine = createSoundEngine();
    await engine.unlock();
    await Promise.resolve();

    const [outgoing, incoming] = audios;
    const incomingGain = gains[3].gain;
    incoming.play.mockClear();
    incomingGain.setValueCurveAtTime.mockClear();

    outgoing.emit('ended');

    // Immediately after ended, incoming must stay silent during 3s gap
    expect(incoming.play).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2999);
    expect(incoming.play).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(incoming.play).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(incomingGain.setValueCurveAtTime).toHaveBeenCalledTimes(1);
    expect(incomingGain.setValueCurveAtTime.mock.calls[0][2]).toBe(3);

    engine.dispose();
  });
});
