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
  class FakeAudioContext {
    state = 'suspended';
    closeCount = 0;
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
    close() { this.closeCount++; this.state = 'closed'; return Promise.resolve(); }
    constructor() { contexts.push(this); }
  }
  const sound = await createAudio({ world: {}, consist: {} }, {
    AudioContextClass: FakeAudioContext,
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
