/** Own audio-side timers and DOM subscriptions for one ride instance. */
export function createAudioLifetime({ schedule = setTimeout, cancel = clearTimeout } = {}) {
  const timers = new Set();
  const controller = new AbortController();
  let disposed = false;

  function clear(timer) {
    cancel(timer);
    timers.delete(timer);
  }

  function later(callback, delay) {
    if (disposed) return 0;
    const timer = schedule(() => {
      timers.delete(timer);
      if (!disposed) callback();
    }, delay);
    timers.add(timer);
    return timer;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    for (const timer of timers) cancel(timer);
    timers.clear();
  }

  return { later, clear, dispose, signal: controller.signal, get disposed() { return disposed; } };
}
