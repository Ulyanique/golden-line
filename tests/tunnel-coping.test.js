import test from 'node:test';
import assert from 'node:assert/strict';
import { portalCopingHeight } from '../src/structures/tunnel-coping.js';

test('portal coping descends from the wall top and levels before its open end', () => {
  assert.equal(portalCopingHeight(0), 11.3);
  assert.ok(Math.abs(portalCopingHeight(18.5) - 1.1) < 1e-12);
  assert.ok(Math.abs(portalCopingHeight(19.5) - 1.1) < 1e-12);
  assert.equal(portalCopingHeight(19.6), -9);
  assert.equal(portalCopingHeight(30), -9);
  assert.ok(portalCopingHeight(4) > portalCopingHeight(12));
});

test('negative distance clamps to the portal wall top', () => {
  assert.equal(portalCopingHeight(-12), 11.3);
});
