import test from 'node:test';
import assert from 'node:assert/strict';
import { createWingRows } from '../src/structures/tunnel-wing-profile.js';

const cols = [3.1, 3.8, 4.6, 5.5, 6.6, 7.8, 9.0, 10.15];

test('samples terrain rows into matching lateral stations and mirrors side coordinates consistently', () => {
  const track = { X: (z) => z * 0.1, Y: () => 2 };
  const sampled = [];
  const terrain = { height: (x, z) => { sampled.push([x, z]); return Math.abs(x - Math.round(z) * 0.1) * 0.05; } };
  const stations = [100, 105];
  const left = createWingRows(track, terrain, 100, 1, -1, stations, cols);
  const right = createWingRows(track, terrain, 100, 1, 1, stations, cols);
  assert.equal(left.length, stations.length);
  assert.equal(right.length, stations.length);
  for (const [i, row] of left.entries()) {
    assert.equal(row.ww, stations[i] - 100);
    assert.equal(row.pts.length, cols.length);
    assert.equal(row.pts[0][0], 3.38);
    assert.ok(row.pts.every(([u, v]) => Number.isFinite(u) && Number.isFinite(v)));
    assert.deepEqual(row.pts, right[i].pts);
  }
  assert.ok(sampled.some(([, z]) => z === 100.3));
  assert.ok(sampled.some(([, z]) => z === 105));
});

test('clips the profile at the coping and extends remaining columns with the clipped edge', () => {
  const track = { X: () => 0, Y: () => 0 };
  const terrain = { height: (x) => Math.abs(x) * 0.3 };
  const [row] = createWingRows(track, terrain, 0, 1, 1, [20], cols);
  const limit = 1.1;
  const clippedAt = row.pts.findIndex((point, i) => i > 0 && point[0] === row.pts[i - 1][0] && point[1] === row.pts[i - 1][1]);
  assert.ok(clippedAt > 0);
  assert.ok(Math.abs(row.pts[clippedAt][1] - limit) < 1e-12);
  assert.ok(row.pts.slice(clippedAt + 1).every((point) => point[0] === row.pts[clippedAt][0] && point[1] === row.pts[clippedAt][1]));
});
