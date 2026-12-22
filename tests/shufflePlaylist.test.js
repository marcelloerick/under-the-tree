import { describe, expect, it } from 'vitest';
import { createShufflePlaylist } from '../src/audio/shufflePlaylist.js';

describe('createShufflePlaylist', () => {
  it('plays each track once per cycle and avoids repeating across cycles', () => {
    const playlist = createShufflePlaylist(['silent-night', 'jingle-bells', 'deck-the-halls'], () => 0);
    const firstCycle = [playlist.next(), playlist.next(), playlist.next()];
    const nextTrack = playlist.next();

    expect(new Set(firstCycle).size).toBe(3);
    expect(nextTrack).not.toBe(firstCycle.at(-1));
  });

  it('rejects an empty playlist', () => {
    expect(() => createShufflePlaylist([])).toThrow('Playlist harus memiliki setidaknya satu lagu.');
  });
});
