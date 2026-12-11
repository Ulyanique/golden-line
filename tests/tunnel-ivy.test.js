import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIvy } from '../src/structures/tunnel-ivy.js';

function run(seed) {
  const helpers = {
    track: { X: () => 0, Y: () => 0 },
    terrain: { height: () => -100 },
  };
  const face = {
    last: 22,
    length: () => 3,
    at: (ww, q) => ({ u: 8 * (1 - q), v: 8 * q, ww, nu: 0, nv: 1 }),
  };
  const iterator = buildIvy(helpers, { seed }, 0, 1, 0, (u, v, w) => [u, v, w], 0.25, { [-1]: face, [1]: face });
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
  return { geometry: result.value, yields };
}

test('generates reproducible ivy cards and yields while assembling portal vegetation', () => {
  const a = run(42), b = run(42), c = run(43);
  assert.ok(a.yields >= 4);
  assert.ok(a.geometry.attributes.position.count > 0);
  assert.ok(a.geometry.attributes.aLeaf.count === a.geometry.attributes.position.count);
  assert.ok(a.geometry.index.count > 0);
  assert.deepEqual([...a.geometry.attributes.position.array], [...b.geometry.attributes.position.array]);
  assert.notDeepEqual([...a.geometry.attributes.position.array], [...c.geometry.attributes.position.array]);
  for (const { geometry } of [a, b, c]) geometry.dispose();
});
