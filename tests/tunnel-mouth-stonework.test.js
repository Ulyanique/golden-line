import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortalMouthStonework } from '../src/structures/tunnel-mouth-stonework.js';

function collect(out) {
  const quads = [];
  const writer = { quad: (...args) => quads.push(args) };
  const iterator = buildPortalMouthStonework({
    track: { X: (z) => 0.03 * z, Y: () => 1 },
    terrain: { height: (x, z) => 4 + Math.abs(x) * 0.55 + z * 0.01 },
    zp: 80, out, zRef: 80, writer,
    rand: (i, k = 0) => ((i * 29 + k * 17 + 43) % 997) / 997,
    data: (u, v, options) => ({ u, v, ...options }),
  });
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
  return { quads, yields };
}

test('mouth stonework builds a deterministic terrain-conforming wedge, stone courses and coping', () => {
  const a = collect(1), b = collect(1);
  assert.equal(a.yields, 1);
  assert.ok(a.quads.length > 100);
  assert.deepEqual(a.quads, b.quads);
  for (const args of a.quads) {
    const points = args.length === 7 ? args.slice(0, 4) : args.slice(0, 4);
    for (const point of points) assert.ok(point.every(Number.isFinite));
    const normal = args[4];
    assert.ok(normal.every(Number.isFinite));
  }
});

test('mouth stonework reverses depth-facing normals at the opposite portal', () => {
  const out = collect(1), inside = collect(-1);
  assert.equal(out.quads.length, inside.quads.length);
  assert.deepEqual(out.quads[0][4], [0, 0, -1]);
  assert.deepEqual(inside.quads[0][4], [0, 0, 1]);
  assert.ok(out.quads.length > 100);
});
