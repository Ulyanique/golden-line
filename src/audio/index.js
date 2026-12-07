// The soundtrack of the ride, synthesised entirely with Web Audio: no files, no worklets, no module
// workers, so it runs from file://. A classic inline worker renders the samples while the ride loads;
// the AudioContext waits for a first gesture.
import BankWorker from './bank-worker.js?worker&inline';
import { buildBank, IMPULSE_RATE } from './bank.js';
import { createEngine } from './engine.js';

const GESTURE_MS = 120;

function requestBank() {
  let worker = null;
  let settled = false;
  let resolvePromise, rejectPromise;
  const promise = new Promise((resolve, reject) => { resolvePromise = resolve; rejectPromise = reject; });
  const settle = (bank, error = null) => {
    if (settled) return;
    settled = true;
    worker?.terminate();
    if (error) rejectPromise(error);
    else resolvePromise(bank);
  };
  // If workers are blocked, render in small slices here instead.
  const fallback = () => {
    if (settled) return;
    worker?.terminate();
    worker = null;
    buildBank().then(settle, (error) => settle(null, error));
  };
  try {
    worker = new BankWorker();
    worker.onmessage = (event) => settle(event.data);
    worker.onerror = (event) => { event.preventDefault(); fallback(); };
    worker.postMessage('render');
  } catch {
    fallback();
  }
  return { promise, cancel: () => settle(null) };
}

export async function create(ctx) {
  const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;

  let bank = null;
  let audio = null;
  let engine = null;
  let wiring = false;
  let muted = false;
  let unlockedAt = -Infinity;
  let unavailable = !AudioContextClass;
  let reported = false;
  let sleepTimer = 0;
  let disposed = false;
  const timers = new Set();
  const listeners = new AbortController();
  const bankRequest = unavailable ? null : requestBank();

  function clearTimer(id) {
    clearTimeout(id);
    timers.delete(id);
  }
  function later(callback, delay) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!disposed) callback();
    }, delay);
    timers.add(id);
    return id;
  }

  const level = () => (muted || document.hidden ? 0 : 1);

  function fail(error) {
    unavailable = true;
    console.warn('[audio] sound is not available:', error.message);
  }

  /**
   * The desk is wired once there are both a context (after a gesture) and a bank. It takes a few short
   * tasks rather than one long one, so the key press that unlocks the sound does not stall the picture.
   */
  function wire() {
    if (wiring || !audio || !bank || unavailable) return;
    wiring = true;
    later(() => {
      try {
        engine = createEngine(audio, { bank, world: ctx.world, consist: ctx.consist, deferImpulses: true });
        engine.setLevel(level(), 0.4);
        engine.graph.impulseJobs.forEach((job, i) => later(job, 90 * (i + 1)));
      } catch (error) {
        fail(error);
      }
    }, 30);
  }

  // Not awaited: the picture never waits for the sound.
  bankRequest?.promise.then((result) => {
    if (disposed || !result) return;
    bank = result;
    wire();
  }).catch((error) => { if (!disposed) fail(error); });

  /** Called on every key press and click; only the first does the real work. */
  function start() {
    if (disposed || unavailable) return;
    if (!audio) {
      try {
        audio = new AudioContextClass({ latencyHint: 'interactive', sampleRate: IMPULSE_RATE });
      } catch {
        try {
          audio = new AudioContextClass();
        } catch (error) {
          fail(error);
          return;
        }
      }
      unlockedAt = performance.now();
      wire();
    }
    if (audio.state !== 'running' && !document.hidden) audio.resume().catch(() => {});
  }

  // A hidden tab freezes the picture, so the sound fades out and rests with it.
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    clearTimer(sleepTimer);
    if (document.hidden) {
      engine?.setLevel(0, 0.05);
      sleepTimer = later(() => audio.suspend().catch(() => {}), 350);
    } else {
      audio.resume().catch(() => {});
      engine?.jump();
      engine?.setLevel(level(), 0.25);
    }
  }, { signal: listeners.signal });

  return {
    start,
    update(frame) {
      if (disposed || !engine || audio.state !== 'running') return;
      try {
        engine.update(frame);
      } catch (error) {
        // The picture must carry on whatever happens to the sound.
        if (!reported) console.error('[audio]', error);
        reported = true;
      }
    },
    onJump() { engine?.jump(); },
    onCut(id) { engine?.cut(id); },
    toggleMute() {
      // If M was the very first key, the player is asking for sound, not for silence.
      if (!muted && performance.now() - unlockedAt < GESTURE_MS) {
        unlockedAt = -Infinity;
        return false;
      }
      muted = !muted;
      engine?.setLevel(level(), muted ? 0.035 : 0.12);
      return muted;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      bankRequest?.cancel();
      listeners.abort();
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      sleepTimer = 0;
      const context = audio;
      audio = null;
      engine = null;
      if (context && context.state !== 'closed') context.close?.().catch(() => {});
    },
    /** For capture and test tools. */
    debug: () => ({ audio, engine, bank, muted, unavailable }),
  };
}
