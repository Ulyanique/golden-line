import test from 'node:test';
import assert from 'node:assert/strict';
import { CEILING_PROFILE, ceilingY } from '../src/train/saloon-geometry.js';

test('ceiling profile is symmetric and matches the coach wall and crown heights', () => {
  assert.equal(CEILING_PROFILE[0][0], 1.31);
  assert.equal(CEILING_PROFILE.at(-1)[0], 0);
  assert.equal(ceilingY(1.31), 3.34);
  assert.equal(ceilingY(0), 3.792);
  for (let x = 0; x <= 1.31; x += 0.031) assert.equal(ceilingY(x), ceilingY(-x));
});

test('interpolates each profile segment linearly and clamps beyond the wall', () => {
  const profile = [[2, 1], [1, 3], [0, 5]];
  assert.equal(ceilingY(1.5, profile), 2);
  assert.equal(ceilingY(-0.5, profile), 4);
  assert.equal(ceilingY(3, profile), 1);
  assert.equal(ceilingY(-3, profile), 1);
});
