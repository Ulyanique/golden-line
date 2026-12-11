import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio/create-audio.js';

class FakeDocument {
  hidden = false;
  listeners = new Map();
  addEventListener(type, callback, { signal } = {}) {
    this.listeners.set(type, callback);
    signal?.addEventListener('abort', () => this.listeners.delete(type), { once: true });
  }
  dispatch(type) { this.listeners.get(type)?.(); }
}

const fakeContext = (onCreate = () => {}) => class FakeAudioContext {
  state = 'suspended';
  closeCount = 0;
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
  close() { this.closeCount++; this.state = 'closed'; return Promise.resolve(); }
  constructor() { onCreate(this); }
};

function makeTimers() {
  let id = 0;
  const timers = new Map();
  return {
    timers,
    schedule(callback, delay) { const key = ++id; timers.set(key, { callback, delay }); return key; },
    cancel(key) { timers.delete(key); },
    runNext() {
      const [key, timer] = [...timers.entries()].sort((a, b) => a[1].delay - b[1].delay)[0] || [];
      if (!timer) return;
      timers.delete(key);
      timer.callback();
    },
  };
}

test('audio dispose cancels bank worker, removes visibility listener, and closes context once', async () => {
  const documentRef = new FakeDocument();
  let worker;
  class FakeWorker {
    terminated = 0;
    postMessage() {}
    terminate() { this.terminated++; }
    constructor() { worker = this; }
  }
  const contexts = [];
  const sound = await createAudio({ world: {}, consist: {} }, {
    AudioContextClass: fakeContext((context) => contexts.push(context)),
    BankWorkerClass: FakeWorker,
    buildBankFn: async () => ({}),
    createEngineFn: () => { throw new Error('bank should remain pending'); },
    documentRef,
    now: () => 1000,
  });

  assert.ok(documentRef.listeners.has('visibilitychange'));
  sound.start();
  assert.equal(contexts.length, 1);
  sound.dispose();
  sound.dispose();
  assert.equal(worker.terminated, 1);
  assert.equal(documentRef.listeners.has('visibilitychange'), false);
  assert.equal(contexts[0].closeCount, 1);
  sound.start();
  assert.equal(contexts.length, 1);
});

test('worker failure starts only one fallback bank build and reports fallback rejection', async () => {
  let worker;
  class FakeWorker {
    postMessage() {}
    terminate() {}
    constructor() { worker = this; }
  }
  let rejectBuild;
  let builds = 0;
  const sound = await createAudio({ world: {}, consist: {} }, {
    AudioContextClass: fakeContext(),
    BankWorkerClass: FakeWorker,
    buildBankFn: () => { builds++; return new Promise((_resolve, reject) => { rejectBuild = reject; }); },
    createEngineFn: () => ({}),
    documentRef: new FakeDocument(),
  });
  let warnings = 0;
  const warn = console.warn;
  console.warn = () => { warnings++; };
  try {
    worker.onerror({ preventDefault() {} });
    worker.onerror({ preventDefault() {} });
    assert.equal(builds, 1);
    rejectBuild(new Error('bank build failed'));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(sound.debug().unavailable, true);
    assert.equal(warnings, 1);
  } finally {
    console.warn = warn;
    sound.dispose();
  }
});

test('successful bank wiring schedules impulses and teardown cancels remaining work', async () => {
  const timers = makeTimers();
  const documentRef = new FakeDocument();
  let worker;
  class FakeWorker {
    postMessage() {}
    terminate() {}
    constructor() { worker = this; }
  }
  const contexts = [];
  let engineCreated = 0;
  let impulseRuns = 0;
  let currentTime = 1000;
  const engineCalls = [];
  const sound = await createAudio({ world: {}, consist: {} }, {
    AudioContextClass: fakeContext((context) => contexts.push(context)),
    BankWorkerClass: FakeWorker,
    buildBankFn: async () => ({}),
    createEngineFn: () => {
      engineCreated++;
      return {
        setLevel: (...args) => engineCalls.push(['level', ...args]),
        update: (frame) => engineCalls.push(['update', frame]),
        jump: () => engineCalls.push(['jump']),
        cut: (id) => engineCalls.push(['cut', id]),
        graph: { impulseJobs: [() => impulseRuns++, () => impulseRuns++] },
      };
    },
    documentRef,
    now: () => currentTime,
    scheduleTimer: timers.schedule,
    cancelTimer: timers.cancel,
  });
  sound.start();
  worker.onmessage({ data: { samples: true } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(timers.timers.size, 1);
  timers.runNext();
  assert.equal(engineCreated, 1);
  assert.equal(timers.timers.size, 2);
  sound.onJump();
  sound.onCut('interior');
  sound.update({ dt: 1 / 60 });
  assert.equal(sound.toggleMute(), false); // first gesture is treated as an unlock
  currentTime += 200;
  assert.equal(sound.toggleMute(), true);
  assert.ok(engineCalls.some(([name]) => name === 'jump'));
  assert.ok(engineCalls.some(([name, id]) => name === 'cut' && id === 'interior'));
  assert.ok(engineCalls.some(([name, frame]) => name === 'update' && frame.dt === 1 / 60));
  assert.ok(engineCalls.some(([name, level]) => name === 'level' && level === 0));

  documentRef.hidden = true;
  documentRef.dispatch('visibilitychange');
  assert.equal(timers.timers.size, 3);
  documentRef.hidden = false;
  documentRef.dispatch('visibilitychange');
  assert.equal(timers.timers.size, 2);

  sound.dispose();
  assert.equal(timers.timers.size, 0);
  assert.equal(impulseRuns, 0);
  assert.equal(contexts[0].closeCount, 1);
  assert.equal(documentRef.listeners.size, 0);
});
