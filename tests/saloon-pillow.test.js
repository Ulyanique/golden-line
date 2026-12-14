import test from 'node:test';
import assert from 'node:assert/strict';
import { createPillow } from '../src/train/saloon-pillow.js';

test('rounded pillow produces finite positions and normals within the requested bounds', () => {
  const part = createPillow(0.8, 0.4, 0.6, 0.08, 0.05);
  assert.ok(part.count > 100);
  assert.equal(part.p.length, part.count * 3);
  assert.equal(part.n.length, part.count * 3);
  for (let i = 0; i < part.count; i++) {
    const p = part.p.slice(i * 3, i * 3 + 3);
    const n = part.n.slice(i * 3, i * 3 + 3);
    assert.ok(p.every(Number.isFinite));
    assert.ok(n.every(Number.isFinite));
    assert.ok(Math.abs(p[0]) <= 0.4 + 1e-6);
    assert.ok(Math.abs(p[1]) <= 0.2 + 1e-6);
    assert.ok(Math.abs(p[2]) <= 0.3 + 1e-6);
    assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6);
  }
  assert.ok(part.i.length > part.count * 3);
});

test('pillow shape callback warps vertices without mutating the source box bounds', () => {
  const plain = createPillow(0.5, 0.3, 0.4, 0.04, 0.05);
  const shaped = createPillow(0.5, 0.3, 0.4, 0.04, 0.05, (x, y, z) => [x, y + 0.02 * (1 - (x / 0.25) ** 2), z]);
  assert.equal(shaped.count, plain.count);
  assert.notDeepEqual(shaped.p, plain.p);
  assert.ok(shaped.p.every(Number.isFinite));
});
