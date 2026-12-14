import test from 'node:test';
import assert from 'node:assert/strict';
import { Bucket } from '../src/train/geo.js';
import { createSaloonAtlasPanel } from '../src/train/saloon-panels.js';

test('saloon atlas panel maps corner bounds and normalized coordinates into atlas rectangle', () => {
  const corners = [[1, 2, 3], [5, 2, 3], [5, 4, 3], [1, 4, 3]];
  const { part, style } = createSaloonAtlasPanel(corners, [0.2, 0.3, 0.8, 0.9], 2, 1);
  assert.equal(part.count, 6);
  assert.ok(part.i.length > 0);
  for (let i = 0; i < part.count; i++) {
    assert.ok(Math.abs(part.n[i * 3] - 0) < 1e-12);
    assert.ok(Math.abs(part.n[i * 3 + 1] - 0) < 1e-12);
    assert.ok(Math.abs(part.n[i * 3 + 2] - 1) < 1e-12);
  }
  const bucket = new Bucket({ uv: [2, [0, 0]] });
  bucket.add(part, style);
  const uv = bucket.extra.uv;
  assert.deepEqual(uv.slice(0, 2), [0.2, 0.3]);
  assert.ok(Math.abs(uv.at(-2) - 0.8) < 1e-12);
  assert.ok(Math.abs(uv.at(-1) - 0.9) < 1e-12);
});

test('atlas panel preserves requested tessellation and computes the face normal from its corners', () => {
  const { part } = createSaloonAtlasPanel([[0, 0, 0], [0, 0, 2], [0, 3, 2], [0, 3, 0]], [0, 0, 1, 1], 3, 4);
  assert.equal(part.count, 20);
  for (let i = 0; i < part.count; i++) {
    assert.ok(Math.abs(part.n[i * 3] + 1) < 1e-6);
    assert.ok(Math.abs(part.n[i * 3 + 1]) < 1e-6);
    assert.ok(Math.abs(part.n[i * 3 + 2]) < 1e-6);
  }
});
