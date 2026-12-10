import test from 'node:test';
import assert from 'node:assert/strict';
import { skyline } from '../src/structures/tunnel-banks.js';

test('samples the portal skyline at fixed stations and interpolates between them', () => {
  const samples = [];
  const helpers = {
    track: { X: (z) => z * 2, Y: (z) => z * 3 },
    horizonTan: (x, y, z) => { samples.push([x, y, z]); return z * 2; },
  };
  const at = skyline(helpers, 100, 1);
  assert.equal(samples.length, 5);
  assert.deepEqual(samples.map(([x, y, z]) => [x, y, z]), [
    [228, 345, 114], [244, 369, 122], [260, 393, 130], [278, 420, 139], [296, 447, 148],
  ]);
  assert.equal(at(14), 228);
  assert.equal(at(18), 236);
  assert.equal(at(48), 296);
  assert.equal(at(100), 296);
  assert.equal(at(-10), 228);
});
