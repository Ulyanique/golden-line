import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildPortalTalus } from '../src/structures/tunnel-talus.js';

function collect(out) {
  let polygons = 0;
  const digest = createHash('sha256');
  const iterator = buildPortalTalus({
    writer: { poly(points, normal, uv, attrs) {
      polygons++;
      digest.update(JSON.stringify([points, normal, uv, attrs]));
    } },
    P: (u, v, w) => [u, v, w],
    data: (u, v, options) => ({ u, v, ...options }),
    rand: (i, k = 0) => ((i * 29 + k * 17 + 43) % 997) / 997,
    bedded: () => -0.5,
    openSky: (w) => 0.2 + w * 0.001,
    zp: 120, out,
  });
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
  return { polygons, hash: digest.digest('hex'), yields };
}

test('portal talus emits seeded wall-footing and cutting rocks incrementally', () => {
  const a = collect(1), b = collect(1);
  assert.ok(a.polygons > 10000);
  assert.ok(a.yields > 20 && a.yields < 50);
  assert.equal(a.hash, b.hash);
});

test('inward portal produces repeatable but direction-specific talus scatter', () => {
  const a = collect(-1), b = collect(-1), outward = collect(1);
  assert.ok(a.polygons > 5000);
  assert.ok(a.yields > 10 && a.yields < 30);
  assert.equal(a.hash, b.hash);
  assert.notEqual(a.hash, outward.hash);
});
