import test from 'node:test';
import assert from 'node:assert/strict';
import { vec3, vec4 } from 'three/tsl';
import { createOutsideReflection } from '../src/train/outside-reflection.js';

test('outside reflection model combines terrain, tree-line and sky radiance into a TSL node', () => {
  const noiseSamples = [];
  let skyCalls = 0;
  const reflection = createOutsideReflection({
    noise: (coords) => { noiseSamples.push(coords); return vec4(0.4, 0.5, 0.6, 1); },
    uniforms: { groundBounce: vec3(0.2, 0.15, 0.08), fogAway: vec3(0.1, 0.12, 0.15) },
    skyReflect: () => { skyCalls++; return vec3(0.3, 0.4, 0.6); },
  });
  const radiance = reflection(vec3(0.3, 0.2, -1));
  assert.equal(radiance.isNode, true);
  assert.equal(typeof radiance.getNodeType, 'function');
  assert.equal(noiseSamples.length, 3);
  assert.equal(skyCalls, 1);
});
