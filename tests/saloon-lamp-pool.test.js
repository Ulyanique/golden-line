import test from 'node:test';
import assert from 'node:assert/strict';
import { vec3 } from 'three/tsl';
import { createSaloonLampPool } from '../src/train/saloon-lamp-pool.js';

test('saloon lamp pool builds a TSL contribution from table lamps and pillar sconces', () => {
  const lampPool = createSaloonLampPool();
  const contribution = lampPool(vec3(0.6, 1.1, -2.4), vec3(0, 1, 0));
  assert.equal(contribution.isNode, true);
  assert.equal(typeof contribution.getNodeType, 'function');
});
