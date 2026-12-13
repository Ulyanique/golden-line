import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { createHaloMaterial } from '../src/train/halo-material.js';

test('halo material keeps additive, transparent sprite settings and binds per-object intensity', () => {
  const calls = [];
  const material = createHaloMaterial((key, fallback) => {
    calls.push([key, fallback]);
    return float(fallback);
  });
  assert.ok(material instanceof THREE.SpriteNodeMaterial);
  assert.equal(material.name, 'train-halo');
  assert.equal(material.transparent, true);
  assert.equal(material.depthWrite, false);
  assert.equal(material.blending, THREE.AdditiveBlending);
  assert.equal(material.fog, false);
  assert.ok(material.colorNode);
  assert.deepEqual(calls, [['halo', 0]]);
  material.dispose();
});
