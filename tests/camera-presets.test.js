import test from 'node:test';
import assert from 'node:assert/strict';
import { OPENING, PRESETS } from '../src/camera/presets.js';
import { START_Z } from '../src/world/config.js';

test('defines every supported photo, interior, and dusk camera preset', () => {
  assert.deepEqual(Object.keys(PRESETS), [
    'hero', 'drone', 'trackside', 'bridge', 'interior', 'tunnel', 'sunset',
    'dusk', 'dusk-interior', 'cab', 'dusk-cab', 'motion',
  ]);
  for (const preset of Object.values(PRESETS)) {
    assert.equal(typeof preset.shot, 'string');
    assert.equal(Number.isFinite(preset.time), true);
    assert.ok(Number.isFinite(preset.at) || preset.at === 'pass');
  }
});

test('opening and sunset compositions retain their framing data', () => {
  assert.deepEqual(PRESETS.hero, { shot: 'drone', time: 0.1, at: 1.2, ...OPENING });
  assert.equal(PRESETS.sunset.base, START_Z);
  assert.equal(PRESETS.sunset.shot, 'drone');
  assert.ok(Array.isArray(PRESETS.sunset.place));
  assert.ok(Array.isArray(OPENING.clearPoles));
});
