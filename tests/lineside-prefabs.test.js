import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POLE_D, FENCE_SPACING, WIRES, poleGeometry, fencePostGeometry, fenceRailGeometry,
  milepostGeometry, baleGeometry, toeGeometry, gritGeometry, wallGeometry, wallFarGeometry,
} from '../src/structures/lineside-prefabs.js';

const factories = [
  ['pole', poleGeometry], ['fence post', fencePostGeometry], ['fence rail', fenceRailGeometry],
  ['milepost', milepostGeometry], ['new bale', () => baleGeometry(false)], ['old bale', () => baleGeometry(true)],
  ['ballast toe', toeGeometry], ['grit', gritGeometry], ['near wall', wallGeometry], ['far wall', wallFarGeometry],
];

test('lineside prefab dimensions and wire anchors stay within their documented layout', () => {
  assert.equal(POLE_D, 6.75);
  assert.equal(FENCE_SPACING, 2.7);
  assert.equal(WIRES.length, 6);
  assert.ok(WIRES.every(([x, y]) => Math.abs(x) < 1 && y < 0));
});

test('every lineside prefab builds finite indexed geometry with usable bounds', () => {
  for (const [name, factory] of factories) {
    const geometry = factory();
    assert.ok(geometry.attributes.position.count > 0, `${name} should have vertices`);
    assert.ok(geometry.index.count > 0, `${name} should be indexed`);
    for (const axis of ['x', 'y', 'z']) {
      assert.ok(Number.isFinite(geometry.boundingBox.min[axis]), `${name} min ${axis}`);
      assert.ok(Number.isFinite(geometry.boundingBox.max[axis]), `${name} max ${axis}`);
    }
    geometry.dispose();
  }
});

test('bale variants remain deterministic and geometrically distinct', () => {
  const a = baleGeometry(false), b = baleGeometry(false), old = baleGeometry(true);
  assert.deepEqual([...a.attributes.position.array], [...b.attributes.position.array]);
  assert.notDeepEqual([...a.attributes.position.array], [...old.attributes.position.array]);
  a.dispose(); b.dispose(); old.dispose();
});
