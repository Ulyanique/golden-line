import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortalWingWalls } from '../src/structures/tunnel-wing-walls.js';

function run(out) {
  const calls = [];
  const track = { X: (z) => 0.1 * z, Y: () => 1 };
  const terrain = { height: (x, z) => 0.3 * Math.abs(x - 0.1 * Math.round(z)) + 0.04 * z };
  const iterator = buildPortalWingWalls({
    track, terrain, zp: 100, out,
    rand: (i, k = 0) => ((i * 29 + k * 13 + 17) % 997) / 997,
    quad: (...args) => calls.push(args),
  });
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
  return { ...result.value, yields, calls };
}

test('builds both wing walls and coping stones incrementally with bounded finite geometry', () => {
  const { wings, liftAt, yields, calls } = run(1);
  assert.equal(yields, 3);
  assert.ok(wings[-1].length > 2 && wings[1].length > 2);
  assert.equal(wings[-1].length, wings[1].length);
  assert.equal(liftAt(0), 0.24);
  assert.equal(liftAt(19.5), 0);
  assert.ok(calls.length > 100);
  for (const [corners, normal, options, uvs] of calls) {
    assert.equal(corners.length, 4);
    assert.ok(corners.flat().every(Number.isFinite));
    assert.ok(normal.every(Number.isFinite));
    assert.ok(options && typeof options === 'object');
    if (uvs) assert.equal(uvs.length, 4);
  }
});

test('inward portal builds the same local wall profile while reversing longitudinal station direction', () => {
  const outward = run(1), inward = run(-1);
  assert.equal(outward.wings[-1].length, inward.wings[-1].length);
  assert.equal(outward.wings[1].length, inward.wings[1].length);
  assert.equal(outward.wings[-1][0].ww, inward.wings[-1][0].ww);
  assert.ok(outward.wings[-1].at(-1).ww > outward.wings[-1][0].ww);
  assert.ok(inward.wings[-1].at(-1).ww > inward.wings[-1][0].ww);
  assert.notEqual(outward.calls.length, inward.calls.length);
  assert.ok(inward.calls.flat(2).some((value) => typeof value === 'number' && value < 0));
});
