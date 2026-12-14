import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTurf } from '../src/structures/tunnel-turf.js';

test('builds incremental terrain-conforming turf on both cutting banks', () => {
  let terrainSamples = 0;
  const helpers = {
    track: { X: () => 0, Y: () => 0 },
    terrain: { height: (x, z) => { terrainSamples++; return 0.55 * Math.abs(x) + 0.01 * z; } },
    horizonTan: (_x, _y, z) => 0.1 + z * 0.001,
  };
  const iterator = buildTurf(helpers, 50, 1, 50);
  let yielded = 0, result;
  do { result = iterator.next(); if (!result.done) yielded++; } while (!result.done);
  const geometry = result.value;
  assert.ok(yielded > 0);
  assert.ok(terrainSamples > 0);
  assert.ok(geometry.attributes.position.count > 0);
  assert.ok(geometry.attributes.aTurf.count === geometry.attributes.position.count);
  assert.ok(geometry.index.count > 0);
  assert.ok(Number.isFinite(geometry.boundingSphere.radius));
  assert.ok(geometry.boundingSphere.radius > 0);
  geometry.dispose();
});

test('empty flat ground yields an empty valid geometry rather than invalid indices', () => {
  const helpers = {
    track: { X: () => 0, Y: () => 0 },
    terrain: { height: () => 0 },
    horizonTan: () => 0,
  };
  const iterator = buildTurf(helpers, 0, -1, 0);
  let result;
  do { result = iterator.next(); } while (!result.done);
  assert.equal(result.value.index.count, 0);
  result.value.dispose();
});
