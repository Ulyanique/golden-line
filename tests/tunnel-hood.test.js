import test from 'node:test';
import assert from 'node:assert/strict';
import { emitPortalHoodMould } from '../src/structures/tunnel-hood.js';

test('emits three hood mould faces per curved segment with finite geometry', () => {
  const faces = [];
  emitPortalHoodMould((...args) => faces.push(args), {
    radius: 4.5, spring: 3.8, front: [0, 0, 1], frontDepth: 0.55,
    sootAt: (_u, v) => v / 20, count: 12,
  });
  assert.equal(faces.length, 36);
  for (let i = 0; i < faces.length; i += 3) {
    const [frontFace, innerFace, outerFace] = faces.slice(i, i + 3);
    for (const [corners, normal, options] of [frontFace, innerFace, outerFace]) {
      assert.equal(corners.length, 4);
      assert.ok(corners.flat().every(Number.isFinite));
      assert.ok(normal.every(Number.isFinite));
      assert.ok(Number.isFinite(options.soot));
    }
    assert.deepEqual(frontFace[1], [0, 0, 1]);
    assert.equal(innerFace[1].length, 3);
    assert.ok(Math.abs(Math.hypot(innerFace[1][0], innerFace[1][1]) - 1) < 1e-12);
    assert.equal(outerFace[2].ao, 0.7);
  }
});

test('hood mould keeps the outward face depth while its curved sides mirror by direction', () => {
  const make = (out) => {
    const faces = [];
    emitPortalHoodMould((...args) => faces.push(args), {
      radius: 3, spring: 2, front: [0, 0, out], frontDepth: 0.4, sootAt: () => 0.2, count: 1,
    });
    return faces;
  };
  const a = make(1), b = make(-1);
  assert.equal(a[0][0][0][2], 0.7);
  assert.equal(b[0][0][0][2], 0.7);
  assert.deepEqual(a[1][1], b[1][1]);
  assert.deepEqual(a[2][1], b[2][1]);
});
