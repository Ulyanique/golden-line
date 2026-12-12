import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreakoutRocks } from '../src/structures/tunnel-breakout-rocks.js';

function collect(out) {
  const polygons = [];
  const helpers = {
    track: { X: (z) => 0.02 * z, Y: () => 0 },
    terrain: { height: (x, z) => 12 + Math.abs(x) * 0.08 + z * 0.01 },
    horizonTan: (x, y, z) => 0.1 + x * 0.001 + y * 0.002 + z * 0.001,
  };
  const iterator = buildBreakoutRocks({
    helpers, seg: { seed: 739 }, zp: 100, out,
    writer: { poly: (...args) => polygons.push(args) },
    P: (u, v, w) => [u, v, w],
    data: (u, v, options) => ({ u, v, ...options }),
    rand: (i, k = 0) => ((i * 31 + k * 17 + 19) % 997) / 997,
  });
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
  return { ...result.value, yields, polygons };
}

test('scatters deterministic rocks beyond the outward portal with bounded yields', () => {
  const a = collect(1), b = collect(1);
  assert.ok(a.yields > 2 && a.yields < 20);
  assert.ok(a.polygons.length > 100);
  assert.deepEqual(a.polygons, b.polygons);
  assert.equal(typeof a.openSky, 'function');
  assert.equal(typeof a.bedded, 'function');
  for (const [points, normal, uv, attributes] of a.polygons) {
    assert.equal(points.length, 3);
    assert.ok(points.flat().every(Number.isFinite));
    assert.ok(normal.every(Number.isFinite));
    assert.equal(uv.length, 3);
    assert.equal(attributes.length, 3);
  }
});

test('inward portal breakout rocks remain seeded and return reusable terrain helpers', () => {
  const a = collect(-1), b = collect(-1);
  assert.ok(a.polygons.length > 100);
  assert.deepEqual(a.polygons, b.polygons);
  assert.ok(a.yields > 2);
  assert.equal(a.bedded(4, 30), b.bedded(4, 30));
  assert.equal(a.openSky(25), b.openSky(25));
});
