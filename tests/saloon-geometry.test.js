import test from 'node:test';
import assert from 'node:assert/strict';
import { CEILING_PROFILE, ceilingY, mirroredCeilingProfile, sampleCeilingProfile } from '../src/train/saloon-geometry.js';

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

test('mirrored ceiling samples span left wall to right wall without duplicating the crown', () => {
  const profile = mirroredCeilingProfile();
  assert.equal(profile.length, CEILING_PROFILE.length * 2 - 1);
  assert.deepEqual(profile[0], CEILING_PROFILE[0]);
  assert.deepEqual(profile.at(-1), [-CEILING_PROFILE[0][0], CEILING_PROFILE[0][1]]);
  assert.equal(profile.filter(([x]) => x === 0).length, 1);
  for (let i = 0; i < profile.length; i++) {
    assert.ok(Math.abs(profile[i][0] + profile.at(-1 - i)[0]) < 1e-12);
    assert.equal(profile[i][1], profile.at(-1 - i)[1]);
  }
});

test('normalized profile sampling preserves endpoint and linear interpolation behavior', () => {
  const profile = [[-2, 1], [0, 3], [2, 1]];
  assert.deepEqual(sampleCeilingProfile(0, profile), [-2, 1]);
  assert.deepEqual(sampleCeilingProfile(0.5, profile), [0, 3]);
  assert.deepEqual(sampleCeilingProfile(1, profile), [2, 1]);
  assert.deepEqual(sampleCeilingProfile(0.25, profile), [-1, 2]);
});
