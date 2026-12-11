import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortalStoneEmitter } from '../src/structures/tunnel-portal-stone.js';

function makeEmitter(out) {
  const quads = [];
  const quad = (...args) => quads.push(args);
  const rand = (i, k) => ((i * 19 + k * 13 + 101) % 997) / 997;
  return { quads, stone: createPortalStoneEmitter(quad, rand, [0, 0, out], out) };
}

test('portal ashlar emits repeatable bevels, backing faces, and stable texture patches', () => {
  const a = makeEmitter(1), b = makeEmitter(1);
  a.stone(-2, -1, 1, 2, -0.5, 0.7, { part: 2 }, 0.05);
  b.stone(-2, -1, 1, 2, -0.5, 0.7, { part: 2 }, 0.05);
  assert.equal(a.quads.length, 9);
  assert.deepEqual(a.quads, b.quads);
  assert.equal(a.quads[0][1], a.quads[0][1]);
  for (const [points, normal, options, uv] of a.quads) {
    assert.equal(points.length, 4);
    assert.ok(points.flat().every(Number.isFinite));
    assert.ok(uv === undefined || uv.length === 4);
    assert.ok(normal.every(Number.isFinite));
    assert.ok(Number.isFinite(options.ao));
  }
});

test('portal stone chamfer normals reverse with the portal-facing direction', () => {
  const facingOut = makeEmitter(1), facingIn = makeEmitter(-1);
  facingOut.stone(0, 1, 0, 1, -1, 0.5);
  facingIn.stone(0, 1, 0, 1, -1, 0.5);
  for (let i = 1; i <= 4; i++) assert.equal(facingOut.quads[i][1][2], -facingIn.quads[i][1][2]);
  assert.deepEqual(facingOut.quads[0][1], [0, 0, 1]);
  assert.deepEqual(facingIn.quads[0][1], [0, 0, -1]);
});

test('very thin portal stones omit hidden backing faces', () => {
  const { quads, stone } = makeEmitter(1);
  stone(0, 1, 0, 1, 0.686, 0.7, {}, 0.01);
  assert.equal(quads.length, 5);
});
