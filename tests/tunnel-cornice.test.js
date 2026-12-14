import test from 'node:test';
import assert from 'node:assert/strict';
import { emitPortalCornice } from '../src/structures/tunnel-cornice.js';

function collect(out) {
  const stones = [], quads = [];
  emitPortalCornice((...args) => stones.push(args), (...args) => quads.push(args), {
    edge: 9.95, front: 0.55, back: -1.05, out, sootAt: (u, v) => Math.exp(-(u * u + v * v) / 100),
  });
  return { stones, quads };
}

test('builds dentils, three cornice courses, parapet coping and date-stone surrounds', () => {
  const { stones, quads } = collect(1);
  assert.ok(stones.length > 60);
  assert.equal(quads.length, 19);
  assert.ok(stones.every(([u0, u1, v0, v1, w0, w1]) => [u0, u1, v0, v1, w0, w1].every(Number.isFinite) && u1 > u0 && v1 > v0 && w1 > w0));
  for (const [corners, normal, options] of quads) {
    assert.equal(corners.length, 4);
    assert.ok(corners.flat().every(Number.isFinite));
    assert.ok(normal.every(Number.isFinite));
    assert.ok(options && typeof options === 'object');
  }
  assert.deepEqual(quads[0][1], [0, 0, 1]);
  assert.deepEqual(quads[1][1], [0, 0, -1]);
});

test('parapet front and back face normals follow inward or outward portal orientation', () => {
  const outward = collect(1), inward = collect(-1);
  for (let i = 0; i < outward.quads.length; i++) {
    if (i < 16) assert.equal(outward.quads[i][1][2], -inward.quads[i][1][2]);
  }
  assert.deepEqual(outward.stones, inward.stones);
});
