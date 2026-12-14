import test from 'node:test';
import assert from 'node:assert/strict';
import { readRideConfig } from '../src/core/app-config.js';

test('reads documented query options', () => {
  const config = readRideConfig('?hud=0&time=0.7&dayspeed=2&perf&director=1&cam=interior');
  assert.equal(config.hud, false);
  assert.equal(config.startTime, 0.7);
  assert.equal(config.daySpeed, 2);
  assert.equal(config.perf, true);
  assert.equal(config.director, true);
  assert.equal(config.camera, 'interior');
});

test('normalizes malformed and out-of-range numeric options', () => {
  const config = readRideConfig('?time=not-a-number&dayspeed=-4');
  assert.equal(config.startTime, 0.1);
  assert.equal(config.daySpeed, 1);
  assert.equal(readRideConfig('?time=8').startTime, 1);
  assert.equal(readRideConfig('?time=-8').startTime, 0);
});

test('uses stable defaults for an empty query', () => {
  const config = readRideConfig('');
  assert.equal(config.hud, true);
  assert.equal(config.startTime, 0.1);
  assert.equal(config.daySpeed, 1);
  assert.equal(config.director, false);
  assert.equal(config.camera, null);
});
