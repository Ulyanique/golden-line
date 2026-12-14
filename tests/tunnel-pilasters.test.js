import test from 'node:test';
import assert from 'node:assert/strict';
import { emitPortalJambsAndPilasters } from '../src/structures/tunnel-pilasters.js';

function collect(out) {
  const stones = [], quads = [];
  const stone = (...args) => stones.push(args);
  const quad = (...args) => quads.push(args);
  const rand = (i, k = 0) => ((i * 17 + k * 29 + 11) % 997) / 997;
  emitPortalJambsAndPilasters(stone, quad, {
    radius: 4.5, spring: 3.8, front: 0.55, back: -1.05, warmth: 0.78, out, rand,
  });
  return { stones, quads };
}

test('emits mirrored jamb quoins and paired pilaster stone courses with finite dimensions', () => {
  const { stones, quads } = collect(1);
  assert.ok(stones.length > 40);
  assert.equal(quads.length, 2 * 19 + 8);
  for (const [u0, u1, v0, v1, w0, w1] of stones) {
    assert.ok([u0, u1, v0, v1, w0, w1].every(Number.isFinite));
    assert.ok(u1 > u0 && v1 > v0 && w1 > w0);
  }
  for (let i = 0; i < 10; i++) {
    const left = stones[i], right = stones[i + 10];
    assert.ok(Math.abs(left[0] + right[1]) < 1e-12);
    assert.ok(Math.abs(left[1] + right[0]) < 1e-12);
    assert.deepEqual(left.slice(2), right.slice(2));
  }
  for (const [corners, normal, options, uvs] of quads) {
    assert.equal(corners.length, 4);
    assert.ok(corners.flat().every(Number.isFinite));
    assert.ok(normal.every(Number.isFinite));
    if (uvs) assert.equal(uvs.length, 4);
    assert.ok(options && typeof options === 'object');
  }
});

test('pyramid cap face directions reverse between inward and outward portal sides', () => {
  const out = collect(1), inside = collect(-1);
  assert.deepEqual(out.stones, inside.stones);
  assert.equal(out.quads.length, inside.quads.length);
  const capFaces = out.quads.slice(-8);
  const insideCaps = inside.quads.slice(-8);
  for (let i = 0; i < capFaces.length; i++) {
    assert.equal(capFaces[i][1][2], -insideCaps[i][1][2]);
  }
});
