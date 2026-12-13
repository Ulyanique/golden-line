import test from 'node:test';
import assert from 'node:assert/strict';
import { float, vec3, vec4 } from 'three/tsl';
import { createSaloonIndirect } from '../src/train/saloon-indirect.js';

test('saloon indirect-light model combines sky, bounce and lamp terms into a TSL node', () => {
  let skySamples = 0, nightSamples = 0;
  const sky = () => { skySamples++; return vec3(0.3, 0.4, 0.6); };
  const night = () => { nightSamples++; return float(0.2); };
  const indirect = createSaloonIndirect({
    bake: vec4(0.8, 0.7, 0.5, 0.6),
    lampSpread: float(0.15),
    warm: vec3(1, 0.6, 0.3),
    sunSky: sky,
    awaySky: sky,
    afterDark: night,
    sunPower: () => vec3(1, 0.8, 0.6),
    skyOpen: float(0.9),
  });
  const result = indirect();
  assert.equal(result.isNode, true);
  assert.equal(typeof result.getNodeType, 'function');
  assert.equal(skySamples, 4);
  assert.equal(nightSamples, 3);
});
