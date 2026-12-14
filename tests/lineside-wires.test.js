import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createTelegraphWires, TELEGRAPH_WIRE_CAPACITY } from '../src/structures/lineside-wires.js';

test('telegraph wire factory creates the expected instanced strip and registers an initially hidden mesh', () => {
  const scene = new THREE.Scene();
  const material = new THREE.MeshBasicMaterial();
  const result = createTelegraphWires(scene, material);
  assert.equal(result.capacity, TELEGRAPH_WIRE_CAPACITY);
  assert.equal(result.geometry.instanceCount, 0);
  assert.equal(result.geometry.attributes.position.count, 26);
  assert.equal(result.geometry.index.count, 72);
  assert.equal(result.wireA.count, TELEGRAPH_WIRE_CAPACITY);
  assert.equal(result.wireB.count, TELEGRAPH_WIRE_CAPACITY);
  assert.equal(result.mesh.name, 'telegraph-wires');
  assert.equal(result.mesh.visible, false);
  assert.equal(result.mesh.frustumCulled, false);
  assert.equal(result.mesh.matrixAutoUpdate, false);
  assert.equal(result.mesh.material, material);
  assert.equal(scene.children.includes(result.mesh), true);
  result.geometry.dispose();
  material.dispose();
});
