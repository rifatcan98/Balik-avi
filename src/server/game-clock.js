// Oyun saati: 0'dan başlar ve duraklatıldığında durur.
export function createGameClock(monotonic) {
  let elapsed = 0;
  let resumedAt = monotonic();
  let paused = false;

  const now = () => (paused ? elapsed : elapsed + monotonic() - resumedAt);

  function toggle() {
    if (paused) resumedAt = monotonic();
    else elapsed = now();
    paused = !paused;
  }

  return {
    now,
    toggle,
    get paused() {
      return paused;
    },
  };
}
