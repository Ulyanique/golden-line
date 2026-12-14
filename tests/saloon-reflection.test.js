import test from 'node:test';
import assert from 'node:assert/strict';
import { float, vec3 } from 'three/tsl';
import { createSaloonReflection } from '../src/train/saloon-reflection.js';

test('saloon reflection builder returns a TSL node function using injected atmosphere dependencies', () => {
  const safe = (value) => value;
  const sky = () => vec3(0.2, 0.3, 0.4);
  const reflection = createSaloonReflection({ safe, sunSky: sky, awaySky: sky, WARM: vec3(1, 0.6, 0.3) });
  assert.ok(reflection);
  assert.equal(reflection.isNode, true);
  assert.equal(typeof reflection.getNodeType, 'function');
  assert.ok(float(0.5).isNode);
});
