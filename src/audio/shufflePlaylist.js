export function createShufflePlaylist(tracks, random = Math.random) {
  if (tracks.length === 0) {
    throw new Error('Playlist harus memiliki setidaknya satu lagu.');
  }

  let remaining = [];
  let previousTrack = null;

  return {
    next() {
      if (remaining.length === 0) {
        remaining = [...tracks];
        for (let i = remaining.length - 1; i > 0; i -= 1) {
          const swapIndex = Math.floor(random() * (i + 1));
          [remaining[i], remaining[swapIndex]] = [remaining[swapIndex], remaining[i]];
        }

        const lastIndex = remaining.length - 1;
        if (remaining.length > 1 && remaining[lastIndex] === previousTrack) {
          [remaining[0], remaining[lastIndex]] = [remaining[lastIndex], remaining[0]];
        }
      }

      previousTrack = remaining.pop();
      return previousTrack;
    },
  };
}
