import test from 'node:test';
import assert from 'node:assert/strict';
import { samplePlumeBillow } from '../src/effects/plume-billows.js';

test('samples deterministic billow values into a reusable output object', () => {
  const target = {};
  const first = samplePlumeBillow(0.5, target);
  assert.equal(first, target);
  assert.deepEqual(first, {
    size: 0.9429054577962265,
    ox: 0.45218717213720083,
    oy: -0.21492900593467054,
    oz: -0.00774196230340749,
    life: 0.9192754529230296,
    dens: 0.9721914246096276,
  });
  assert.deepEqual(samplePlumeBillow(0.5), first);
});

test('interpolates smoothly across integer billow phases and stays within expected bounds', () => {
  const before = samplePlumeBillow(1 - 1e-5);
  const at = samplePlumeBillow(1);
  for (const key of ['size', 'ox', 'oy', 'oz', 'life', 'dens']) {
    assert.ok(Math.abs(before[key] - at[key]) < 1e-8, `${key} should be continuous`);
  }
  for (let i = 0; i <= 100; i++) {
    const sample = samplePlumeBillow(i / 10);
    assert.ok(sample.size >= 0.62 && sample.size <= 1.64);
    assert.ok(sample.life >= 0.74 && sample.life <= 1.22);
    assert.ok(sample.dens >= 0.68 && sample.dens <= 1.12);
  }
});
