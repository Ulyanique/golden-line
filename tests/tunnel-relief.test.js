import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortalRelief } from '../src/structures/tunnel-relief.js';

function collect() {
  const quads = [];
  const writer = { quad: (...args) => quads.push(args) };
  const wings = {
    [-1]: [{ ww: 0, pts: [[3.4, 0], [5, 1], [7, 4], [9, 8]] }, { ww: 5.2, pts: [[3.4, 0.2], [5, 1.2], [7, 4.2], [9, 8.2]] }],
    [1]: [{ ww: 0, pts: [[3.4, 0], [5, 1], [7, 4], [9, 8]] }, { ww: 5.2, pts: [[3.4, 0.2], [5, 1.2], [7, 4.2], [9, 8.2]] }],
  };
  const iterator = buildPortalRelief({
    wings,
    liftAt: (ww) => Math.max(0, 0.24 * (1 - ww / 20)),
    writer,
    P: (u, v, w) => [u, v, w],
    data: (u, v, o) => ({ u, v, ...o }),
    rand: (i, k = 0) => ((i * 23 + k * 17 + 31) % 997) / 997,
  });
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);
  return { yields, quads };
}

test('relief generator emits finite rock courses and buttresses in incremental batches', () => {
  const a = collect(), b = collect();
  assert.equal(a.yields, 4);
  assert.ok(a.quads.length > 100);
  assert.deepEqual(a.quads, b.quads);
  for (const [p0, p1, p2, p3, normal, uvs, attrs] of a.quads) {
    for (const point of [p0, p1, p2, p3]) assert.ok(point.every(Number.isFinite));
    assert.ok(normal.every(Number.isFinite));
    assert.equal(uvs.length, 4);
    assert.equal(attrs.length, 4);
  }
});
