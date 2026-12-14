import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaloonShadowProxy } from '../src/train/saloon-shadow-proxy.js';

test('saloon shadow proxy builds compact, deterministic chair, table, lamp and rack geometry', () => {
  const a = createSaloonShadowProxy(), b = createSaloonShadowProxy();
  assert.ok(a.attributes.position.count > 0);
  assert.ok(a.index.count > 0);
  assert.ok(a.index.count / 3 < 50000);
  assert.ok(a.boundingSphere.radius > 0);
  assert.ok(Number.isFinite(a.boundingSphere.radius));
  assert.deepEqual([...a.attributes.position.array], [...b.attributes.position.array]);
  assert.deepEqual([...a.index.array], [...b.index.array]);
  a.dispose();
  b.dispose();
});
