import test from 'node:test';
import assert from 'node:assert/strict';
import { float, floor, mat4, vec3 } from 'three/tsl';
import { createWindowSun } from '../src/train/window-sun.js';

test('window sunlight mask builds a TSL node with the coach-local sun direction and bay sampler', () => {
  const mask = createWindowSun({
    uniforms: { lightDir: vec3(0.25, 0.8, 0.1) },
    skyOpen: float(1),
    modelWorldMatrixInverse: mat4(),
    bayOf: (z) => floor(z.div(2.1).add(0.5)).mul(2.1),
  });
  const result = mask(vec3(0.5, 1.7, -2.3));
  assert.equal(result.isNode, true);
  assert.equal(typeof result.getNodeType, 'function');
});
