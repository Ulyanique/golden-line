import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorldModules } from '../src/app/create-world-modules.js';

test('creates modules in deterministic order and connects chunk/segment streaming', async () => {
  const ctx = {};
  const stages = [];
  const chunkHandlers = [];
  const segmentHandlers = [];
  const logs = [];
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
  const { modules, moduleList } = await createWorldModules({
    context: ctx,
    loader: { stage: async (name) => stages.push(name) },
    streamer: {
      onChunk: (handler) => chunkHandlers.push(handler),
      onSegment: (handler) => segmentHandlers.push(handler),
    },
    log: (message) => logs.push(message),
    factories,
  });

  assert.deepEqual(stages, ['terrainActors', 'waterBodies', 'empty']);
  assert.deepEqual(Object.keys(modules), ['terrainActors', 'waterBodies', 'empty']);
  assert.equal(moduleList.length, 3);
  assert.equal(moduleList[2] instanceof Object, true);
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
  assert.equal(logs.length, 3);
  assert.match(logs[0], /^terrainActors ready in \d+ ms$/);
});

test('propagates initialization failures and does not initialize later systems', async () => {
  const stages = [];
  await assert.rejects(createWorldModules({
    context: {}, loader: { stage: async (name) => stages.push(name) },
    streamer: { onChunk() {}, onSegment() {} },
    factories: [
      ['broken', async () => { throw new Error('factory failed'); }],
      ['never', async () => ({})],
    ],
  }), /factory failed/);
  assert.deepEqual(stages, ['broken']);
});
