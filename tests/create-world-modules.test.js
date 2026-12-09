import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorldModules } from '../src/app/create-world-modules.js';

test('creates modules in deterministic order and connects chunk/segment streaming', async () => {
  const ctx = {};
  const stages = [];
  const chunkHandlers = [];
  const segmentHandlers = [];
  const logs = [];
  const created = [];
  const calls = [];
  const factories = [
    ['terrainActors', async (received) => {
      assert.equal(received, ctx);
      return {
        addChunk: (value) => calls.push(['chunkAdd', value]),
        removeChunk: (value) => calls.push(['chunkRemove', value]),
      };
    }],
    ['waterBodies', async () => ({
      addSegment: (...args) => calls.push(['segmentAdd', ...args]),
      removeSegment: (value) => calls.push(['segmentRemove', value]),
    })],
    ['empty', async () => null],
  ];
  const { modules, moduleList, dispose } = await createWorldModules({
    context: ctx,
    loader: { stage: async (name) => stages.push(name) },
    streamer: {
      onChunk: (handler) => {
        chunkHandlers.push(handler);
        return () => chunkHandlers.splice(chunkHandlers.indexOf(handler), 1);
      },
      onSegment: (handler) => {
        segmentHandlers.push(handler);
        return () => segmentHandlers.splice(segmentHandlers.indexOf(handler), 1);
      },
    },
    log: (message) => logs.push(message),
    onModule: (module, name) => created.push([name, module]),
    now: (() => { let time = 0; return () => time += 12.6; })(),
    factories,
  });

  assert.deepEqual(stages, ['terrainActors', 'waterBodies', 'empty']);
  assert.deepEqual(Object.keys(modules), ['terrainActors', 'waterBodies', 'empty']);
  assert.equal(moduleList.length, 3);
  assert.equal(moduleList[2] instanceof Object, true);
  assert.deepEqual(created.map(([name]) => name), ['terrainActors', 'waterBodies', 'empty']);
  assert.deepEqual(logs, ['terrainActors ready in 13 ms', 'waterBodies ready in 13 ms', 'empty ready in 13 ms']);
  assert.equal(chunkHandlers.length, 1);
  assert.equal(segmentHandlers.length, 1);

  chunkHandlers[0].add('chunk-data');
  chunkHandlers[0].remove(12);
  segmentHandlers[0].add('segment', 'water');
  segmentHandlers[0].remove('segment');
  assert.deepEqual(calls, [
    ['chunkAdd', 'chunk-data'], ['chunkRemove', 12],
    ['segmentAdd', 'segment', 'water'], ['segmentRemove', 'segment'],
  ]);
  dispose();
  dispose();
  assert.equal(chunkHandlers.length, 0);
  assert.equal(segmentHandlers.length, 0);
});

test('propagates initialization failures, reports completed modules, and skips later factories', async () => {
  const stages = [];
  const acquired = [];
  await assert.rejects(createWorldModules({
    context: {}, loader: { stage: async (name) => stages.push(name) },
    streamer: { onChunk() {}, onSegment() {} },
    onModule: (module, name) => acquired.push([name, module]),
    factories: [
      ['first', async () => ({ dispose() {} })],
      ['broken', async () => { throw new Error('factory failed'); }],
      ['never', async () => ({})],
    ],
  }), /factory failed/);
  assert.deepEqual(stages, ['first', 'broken']);
  assert.equal(acquired.length, 1);
  assert.equal(acquired[0][0], 'first');
});

test('attempts every unsubscribe and reports failures together', async () => {
  const calls = [];
  const module = { addChunk() {}, addSegment() {} };
  const { dispose } = await createWorldModules({
    context: {}, loader: { stage: async () => {} }, factories: [['module', () => module]],
    streamer: {
      onChunk() { return () => { calls.push('chunk'); throw new Error('chunk unsubscribe failed'); }; },
      onSegment() { return () => calls.push('segment'); },
    },
  });
  assert.throws(dispose, (error) => {
    assert.equal(error instanceof AggregateError, true);
    assert.match(error.message, /failed to unsubscribe/);
    assert.equal(error.errors.length, 1);
    return true;
  });
  assert.deepEqual(calls, ['segment', 'chunk']);
  assert.doesNotThrow(dispose);
});
