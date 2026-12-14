import test from 'node:test';
import assert from 'node:assert/strict';
import { createBatter, createDrawnGround } from '../src/structures/tunnel-geometry.js';

test('interpolates drawn ground bilinearly and reuses cached grid corners', () => {
  let samples = 0;
  const track = { X: (z) => 0.2 * z, Y: () => 3 };
  const terrain = { height: (x, z) => { samples++; return x + 2 * z; } };
  const ground = createDrawnGround({ track, terrain }, [0, 2, 4]);
  assert.equal(ground(3, 1.25), 0.2 * 1.25 + 3 + 2 * 1.25 - 3);
  assert.equal(samples, 4);
  assert.equal(ground(3, 1.25), 0.2 * 1.25 + 3 + 2 * 1.25 - 3);
  assert.equal(samples, 4);
});

test('clamps ground interpolation to grid edges', () => {
  const ground = createDrawnGround({
    track: { X: () => 0, Y: () => 0 },
    terrain: { height: (_x, z) => z },
  }, [1, 2, 3]);
  assert.equal(ground(-10, 0), 0);
  assert.equal(ground(20, 0), 0);
});

test('builds a side-aware batter face with interpolated lift and unit normal', () => {
  const face = createBatter([
    { ww: 0, pts: [[0, 0], [2, 2]] },
    { ww: 10, pts: [[10, 0], [14, 4]] },
  ], -1, (ww) => ww * 0.1);
  const point = face.at(5, 0.5);
  const length = Math.hypot(3, 3);
  assert.equal(face.side, -1);
  assert.equal(face.first, 0);
  assert.equal(face.last, 10);
  assert.ok(Math.abs(face.length(5) - length) < 1e-12);
  assert.ok(Math.abs(point.u + 6.5) < 1e-12);
  assert.ok(Math.abs(point.v - 2) < 1e-12);
  assert.ok(Math.abs(point.nu - 3 / length) < 1e-12);
  assert.ok(Math.abs(point.nv - 3 / length) < 1e-12);
  assert.equal(face.at(5, -1).v, 0.5);
  assert.equal(face.at(5, 2).v, 3.5);
});
