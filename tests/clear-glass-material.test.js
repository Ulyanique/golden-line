import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { float, vec3, vec4 } from 'three/tsl';
import { createClearGlassMaterial } from '../src/train/clear-glass-material.js';

test('clear saloon glass material preserves transparent double-sided pane configuration', () => {
  const uniform = vec3(0.3, 0.4, 0.6);
  const material = createClearGlassMaterial({
    outsideReflection: () => vec3(0.2, 0.3, 0.4),
    saloonReflection: () => vec3(0.25, 0.2, 0.15),
    roundBox: () => float(0.1),
    bayOf: () => float(0),
    safe: (value) => value,
    sunSky: () => uniform,
    awaySky: () => uniform,
    WARM: vec3(1, 0.6, 0.3),
    U: { sunDir: vec3(0.2, 0.8, 0.1), sunVisible: float(1), sunColor: uniform, mid: uniform, zenith: uniform },
    skyOpen: float(1),
    lamps: float(0.3),
    localCamera: () => vec3(0, 0, 0),
    noise: () => vec4(0.4, 0.5, 0.6, 1),
  });
  assert.ok(material instanceof THREE.MeshBasicNodeMaterial);
  assert.equal(material.name, 'train-clear-glass');
  assert.equal(material.transparent, true);
  assert.equal(material.depthWrite, false);
  assert.equal(material.side, THREE.DoubleSide);
  assert.equal(material.forceSinglePass, true);
  assert.ok(material.colorNode);
  material.dispose();
});
