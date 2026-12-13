import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortalVegetation } from '../src/structures/tunnel-portal-vegetation.js';

test('orchestrates portal vegetation in order and attaches side-facing metadata to cards', () => {
  const events = [], emitted = [];
  const builders = Object.fromEntries(['buildIvy', 'buildTurf', 'buildScrub', 'buildBanks'].map((name) => [name, (...values) => {
    const eventsArg = events;
    const id = name.slice(5).toLowerCase();
    const side = name === 'buildBanks' ? values.at(-1) : undefined;
    eventsArg.push(`build:${id}${side === undefined ? '' : `:${side}`}`);
    return (function* () { yield `step:${id}`; return { id, side }; })();
  }]));
  const materials = { ivy: 'ivy-mat', turf: 'turf-mat', straw: 'straw-mat' };
  const faces = { left: {}, right: {} }, helpers = {}, seg = { seed: 12 }, P = () => [];
  const iterator = buildPortalVegetation({ helpers, seg, zp: 40, out: -1, zRef: 40, P, horizonHigh: 0.7, faces, materials,
    emit(geometry, material, zRef, options) {
      events.push(`emit:${options.name}`);
      const mesh = { userData: {} };
      emitted.push({ geometry, material, zRef, options, mesh });
      return mesh;
    },
  }, builders);
  const yielded = [];
  while (true) {
    const result = iterator.next();
    if (result.done) break;
    yielded.push(result.value);
  }
  assert.deepEqual(events, [
    'build:ivy', 'emit:portal-ivy', 'build:turf', 'emit:portal-turf', 'build:scrub', 'emit:portal-scrub',
    'build:banks:-1', 'emit:portal-grass', 'build:banks:1', 'emit:portal-grass',
  ]);
  assert.equal(yielded.filter((value) => String(value).startsWith('step:')).length, 5);
  assert.deepEqual(emitted.map(({ options }) => options.name), ['portal-ivy', 'portal-turf', 'portal-scrub', 'portal-grass', 'portal-grass']);
  assert.equal(emitted[0].geometry.id, 'ivy');
  assert.deepEqual(emitted[1].options.cast, false);
  assert.deepEqual(emitted[1].options.renderOrder, -1);
  for (const { mesh } of emitted.slice(1)) assert.deepEqual(mesh.userData.face, [40, -1]);
  assert.equal(emitted[0].geometry.side, undefined);
  assert.equal(emitted.at(-1).geometry.side, 1);
});
