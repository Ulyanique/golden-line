import test from 'node:test';
import assert from 'node:assert/strict';
import { cancelQueuedJob, createStreamerDisposer, failStreamerWorker, notifyStreamListeners, rejectQueuedJobsIfUnavailable } from '../src/world/streamer-lifecycle.js';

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

test('cancels queued work once and rejects its promise with the supplied reason', () => {
  const calls = [];
  const queue = [{ id: 3 }, { id: 4 }];
  const jobs = new Map([
    [3, { reject: (error) => calls.push(['reject', error.message]) }],
    [4, { reject: (error) => calls.push(['reject', error.message]) }],
  ]);
  const reason = new Error('no longer wanted');
  assert.equal(cancelQueuedJob({ queue, jobs }, 3, reason), true);
  assert.equal(cancelQueuedJob({ queue, jobs }, 3, reason), false);
  assert.deepEqual(queue, [{ id: 4 }]);
  assert.deepEqual(calls, [['reject', 'no longer wanted']]);
  assert.equal(jobs.has(3), false);
});

test('worker failure rejects its active job and retires worker only once', () => {
  const calls = [];
  const errors = [];
  const slot = {
    busy: true, jobId: 8, failed: false,
    worker: { terminate() { calls.push('terminate'); } },
  };
  const jobs = new Map([[8, { reject: (error) => calls.push(['reject', error.message]) }]]);
  const error = new Error('worker crashed');
  assert.equal(failStreamerWorker({ slot, jobs, error }), true);
  assert.equal(failStreamerWorker({ slot, jobs, error }), false);
  assert.equal(slot.busy, false);
  assert.equal(slot.jobId, null);
  assert.equal(slot.failed, true);
  assert.equal(jobs.size, 0);
  assert.deepEqual(calls, [['reject', 'worker crashed'], 'terminate']);

  const brokenSlot = { busy: true, jobId: 1, failed: false, worker: { terminate() { throw new Error('terminate failed'); } } };
  const brokenJobs = new Map([[1, { reject() { throw new Error('reject callback failed'); } }]]);
  failStreamerWorker({ slot: brokenSlot, jobs: brokenJobs, error: 'worker failed', onError: (e) => errors.push(e.message) });
  assert.deepEqual(errors, ['reject callback failed', 'terminate failed']);
});

test('continues notifying stream subscribers when one module throws', () => {
  const calls = [];
  const errors = [];
  const listeners = [
    { add: (value) => calls.push(['first', value]) },
    { add() { throw new Error('module add failed'); } },
    { add: (value) => calls.push(['last', value]) },
  ];
  const failures = notifyStreamListeners(listeners, 'add', ['chunk'], (error) => errors.push(error.message));
  assert.equal(failures, 1);
  assert.deepEqual(calls, [['first', 'chunk'], ['last', 'chunk']]);
  assert.deepEqual(errors, ['module add failed']);
});

test('only rejects the remaining queue once every worker has failed', () => {
  const calls = [];
  const queue = [{ id: 1 }, { id: 2 }];
  const jobs = new Map(queue.map(({ id }) => [id, { reject: (error) => calls.push([id, error.message]) }]));
  assert.equal(rejectQueuedJobsIfUnavailable({ pool: [{ failed: true }, { failed: false }], queue, jobs }), false);
  assert.equal(queue.length, 2);
  assert.equal(rejectQueuedJobsIfUnavailable({ pool: [{ failed: true }], queue, jobs }), true);
  assert.equal(queue.length, 0);
  assert.equal(jobs.size, 0);
  assert.deepEqual(calls, [[1, 'all chunk workers have failed'], [2, 'all chunk workers have failed']]);

  const errors = [];
  const badQueue = [{ id: 7 }, { id: 8 }];
  const badJobs = new Map([
    [7, { reject() { throw new Error('first reject failed'); } }],
    [8, { reject() { calls.push(['second rejected']); } }],
  ]);
  assert.doesNotThrow(() => rejectQueuedJobsIfUnavailable({ pool: [{ failed: true }], queue: badQueue, jobs: badJobs, onError: (e) => errors.push(e.message) }));
  assert.deepEqual(errors, ['first reject failed']);
  assert.deepEqual(calls.at(-1), ['second rejected']);
});
