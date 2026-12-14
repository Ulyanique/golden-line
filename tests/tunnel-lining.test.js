import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLining } from '../src/structures/tunnel-lining.js';

function collectLining(a, b) {
  const emitted = [];
  let yields = 0;
  const track = { X: () => 0, Y: () => 0 };
  const iterator = buildLining({ lining: {} }, track, a, b, (a + b) / 2, (geometry, material, zRef, options) => {
    emitted.push({ geometry, material, zRef, options });
  });
  while (true) {
    const result = iterator.next();
    if (result.done) break;
    yields++;
  }
  return { emitted, yields };
}

function assertEmittedGeometry(emitted) {
  assert.ok(emitted.length >= 3);
  assert.ok(emitted.slice(0, -1).every(({ options }) => options.name === 'tunnel-lining'));
  assert.equal(emitted.at(-1).options.name, 'tunnel-end');
  assert.ok(emitted.slice(0, -1).every(({ options }) => options.cast === true));
  assert.equal(emitted.at(-1).options.cast, false);
  assert.equal(emitted.at(-1).options.receive, false);
  for (const { geometry } of emitted) {
    assert.ok(geometry.attributes.position.count > 0);
    assert.ok(geometry.index.count > 0);
    assert.ok(Number.isFinite(geometry.boundingSphere.radius));
    geometry.dispose();
  }
}

test('builds portal lining and dark end cap in bounded incremental batches', () => {
  const { emitted, yields } = collectLining(0, 80);
  assert.ok(yields > 0);
  assertEmittedGeometry(emitted);
});

test('short tunnel still emits a valid lining and cap without unbounded work', () => {
  const { emitted, yields } = collectLining(0, 20);
  assert.ok(yields < 100);
  assertEmittedGeometry(emitted);
});
