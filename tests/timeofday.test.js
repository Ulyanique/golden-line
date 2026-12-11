import test from 'node:test';
import assert from 'node:assert/strict';
import { createTimeOfDay } from '../src/render/timeofday.js';

test('invalid start and speed values fall back to safe defaults', () => {
  const clock = createTimeOfDay({ start: Number.NaN, speed: Number.NaN });
  assert.equal(clock.t, 0.04);
  assert.equal(clock.speed, 1);
  assert.equal(Number.isFinite(clock.params.sunElevation), true);
});

test('start is clamped to the documented range', () => {
  assert.equal(createTimeOfDay({ start: -5 }).t, 0);
  assert.equal(createTimeOfDay({ start: 4 }).t, 1);
});

test('negative clock speed is rejected', () => {
  assert.equal(createTimeOfDay({ speed: -2 }).speed, 1);
});
