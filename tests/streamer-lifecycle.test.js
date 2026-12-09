import test from 'node:test';
import assert from 'node:assert/strict';
import { createStreamerDisposer } from '../src/world/streamer-lifecycle.js';

function makeState() {
  const calls = [];
  const errors = [];
  const worker = { terminate() { calls.push('terminate'); } };
  const pool = [{ worker, busy: true }];
  const jobs = new Map([[1, { reject: (error) => { calls.push(['reject', error.message]); } }]]);
  const queue = [{ id: 1 }];
  const chunkListeners = [{}], segmentListeners = [{}];
  const chunks = new Map([[1, {}]]), segments = new Map([[1, {}]]);
  const dispose = createStreamerDisposer({
    pool, jobs, queue, chunkListeners, segmentListeners, chunks, segments,
    onError: (error) => errors.push(error.message),
  });
  return { calls, errors, pool, jobs, queue, chunkListeners, segmentListeners, chunks, segments, dispose };
}

test('rejects outstanding jobs, clears stream state, terminates workers, and is idempotent', () => {
  const rig = makeState();
  rig.dispose();
  rig.dispose();
  assert.deepEqual(rig.calls, [['reject', 'streamer disposed'], 'terminate']);
  assert.equal(rig.jobs.size, 0);
  assert.equal(rig.queue.length, 0);
  assert.equal(rig.chunkListeners.length, 0);
  assert.equal(rig.segmentListeners.length, 0);
  assert.equal(rig.chunks.size, 0);
  assert.equal(rig.segments.size, 0);
  assert.equal(rig.pool[0].busy, false);
});

test('continues terminating workers when a job rejector or worker termination throws', () => {
  const rig = makeState();
  rig.jobs.set(2, { reject: () => { throw new Error('reject failed'); } });
  rig.pool.push({ worker: { terminate() { throw new Error('terminate failed'); } }, busy: true });
  assert.doesNotThrow(rig.dispose);
  assert.deepEqual(rig.errors, ['reject failed', 'terminate failed']);
  assert.equal(rig.pool.every((slot) => !slot.busy), true);
});
