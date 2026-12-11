import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScrub } from '../src/structures/tunnel-scrub.js';

test('builds deterministic scrub cards in bounded incremental work', () => {
  const helpers = {
    track: { X: () => 0, Y: () => 0 },
    terrain: { height: () => 20 },
    horizonTan: (_x, _y, z) => 0.2 + z * 0.001,
  };
  const P = (u, v, ww) => [u, v, ww];
  const collect = () => {
    const iterator = buildScrub(helpers, { seed: 1234 }, 50, 1, 50, P);
    let yields = 0, result;
    do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
    return { geometry: result.value, yields };
  };
  const first = collect(), second = collect();
  assert.ok(first.yields > 0 && first.yields < 200);
  assert.ok(first.geometry.attributes.position.count > 0);
  assert.ok(first.geometry.attributes.aLeaf.count === first.geometry.attributes.position.count);
  assert.ok(first.geometry.index.count > 0);
  assert.deepEqual([...first.geometry.attributes.position.array], [...second.geometry.attributes.position.array]);
  assert.deepEqual([...first.geometry.index.array], [...second.geometry.index.array]);
  first.geometry.dispose();
  second.geometry.dispose();
});

test('skips scrub below the ground and returns a valid empty geometry', () => {
  const helpers = {
    track: { X: () => 0, Y: () => 0 },
    terrain: { height: () => -10 },
    horizonTan: () => 0,
  };
  const iterator = buildScrub(helpers, { seed: 0 }, 0, -1, 0, (u, v, w) => [u, v, w]);
  let result;
  do { result = iterator.next(); } while (!result.done);
  assert.equal(result.value.index.count, 0);
  result.value.dispose();
});
