import test from 'node:test';
import assert from 'node:assert/strict';
import { createChunkWorkerHandler } from '../src/world/chunk-worker-handler.js';

function harness(overrides = {}) {
  const calls = [];
  const dependencies = {
    createWorld: (seed) => ({ seed }),
    buildChunk: (world, index) => {
      const vertices = new Float32Array([1, 2]);
      const chunk = { type: 'chunk', seed: world.seed, index, vertices, shared: { vertices }, direct: vertices.buffer };
      chunk.self = chunk;
      return chunk;
    },
    buildWater: (world, index) => ({ type: 'water', seed: world.seed, index }),
    postMessage: (...args) => calls.push(args),
    ...overrides,
  };
  return { calls, handle: createChunkWorkerHandler(dependencies) };
}

test('initializes one worker world and sends chunk/water results with transferable buffers', () => {
  const rig = harness();
  rig.handle({ data: { type: 'init', seed: 71 } });
  assert.equal(rig.calls.length, 0);
  rig.handle({ data: { type: 'chunk', id: 4, index: 9 } });
  rig.handle({ data: { type: 'water', id: 5, index: 2 } });
  assert.equal(rig.calls.length, 2);
  assert.equal(rig.calls[0][0].id, 4);
  assert.equal(rig.calls[0][0].data.seed, 71);
  assert.deepEqual(rig.calls[0][1], [rig.calls[0][0].data.vertices.buffer]);
  assert.equal(rig.calls[1][0].id, 5);
  assert.deepEqual(rig.calls[1][1], []);
});

test('reports generation failures by job id while keeping worker handler alive', () => {
  const rig = harness({ buildChunk: () => { throw new Error('terrain failed'); } });
  rig.handle({ data: { type: 'init', seed: 1 } });
  rig.handle({ data: { type: 'chunk', id: 22, index: 3 } });
  assert.equal(rig.calls.length, 1);
  assert.equal(rig.calls[0][0].id, 22);
  assert.match(rig.calls[0][0].error, /terrain failed/);
  assert.equal(rig.calls[0].length, 1);
});

test('rejects unknown task types instead of interpreting them as water jobs', () => {
  const rig = harness();
  rig.handle({ data: { type: 'init', seed: 1 } });
  rig.handle({ data: { type: 'mystery', id: 19, index: 6 } });
  assert.equal(rig.calls[0][0].id, 19);
  assert.match(rig.calls[0][0].error, /unsupported worker task: mystery/);
});

test('returns a job error when generation is requested before initialization', () => {
  const rig = harness();
  rig.handle({ data: { type: 'water', id: 8, index: 1 } });
  assert.equal(rig.calls[0][0].id, 8);
  assert.match(rig.calls[0][0].error, /not been initialized/);
});
