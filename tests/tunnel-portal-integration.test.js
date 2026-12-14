import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortal } from '../src/structures/tunnel-portal.js';

test('assembles portal masonry, reveal, vegetation and both grass banks through the staged generator', () => {
  const emitted = [];
  const track = { X: (z) => 0.015 * z, Y: () => 0 };
  const terrain = {
    height: (x, z) => 15 + Math.abs(x) * 0.45 + z * 0.008,
  };
  const helpers = {
    track, terrain,
    lineAt: () => ({ x: 0, y: 0 }),
    horizonTan: () => 0.2,
  };
  const materials = { masonry: {}, ivy: {}, turf: {}, straw: {} };
  const iterator = buildPortal({ helpers, materials }, { seed: 2024 }, (geometry, material, zRef, options) => {
    const mesh = { userData: {} };
    emitted.push({ geometry, material, zRef, options, mesh });
    return mesh;
  }, 100, 1, 100);
  let yields = 0, result;
  do { result = iterator.next(); if (!result.done) yields++; } while (!result.done);

  assert.ok(yields > 10);
  assert.deepEqual(emitted.map(({ options }) => options.name), [
    'portal-out', 'portal-ivy', 'portal-turf', 'portal-scrub', 'portal-grass', 'portal-grass',
  ]);
  assert.ok(emitted.every(({ geometry, zRef }) => geometry?.attributes?.position?.count > 0 && zRef === 100));
  assert.deepEqual(emitted[2].mesh.userData.face, [100, 1]);
  assert.deepEqual(emitted[3].mesh.userData.face, [100, 1]);
  assert.deepEqual(emitted[4].mesh.userData.face, [100, 1]);
  assert.deepEqual(emitted[5].mesh.userData.face, [100, 1]);
  assert.equal(emitted[0].options.cast, true);
  assert.equal(emitted[1].options.cast, true);
  for (const { geometry } of emitted) geometry.dispose();
});
