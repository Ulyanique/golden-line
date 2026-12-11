import test from 'node:test';
import assert from 'node:assert/strict';
import { emitPortalVoussoirs } from '../src/structures/tunnel-voussoirs.js';

function emit(out, count) {
  const faces = [];
  const rand = (i, k) => ((i * 23 + k * 11 + 37) % 997) / 997;
  emitPortalVoussoirs((...face) => faces.push(face), {
    radius: 4.5, spring: 3.8, front: [0, 0, out], frontDepth: 0.55, out,
    rand, sootAt: (_u, v) => v / 20, count,
  });
  return faces;
}

test('emits nine finite, textured faces per voussoir and raises the central keystone', () => {
  const faces = emit(1, 5);
  assert.equal(faces.length, 45);
  for (let i = 0; i < faces.length; i++) {
    const [corners, normal, options, uvs] = faces[i];
    assert.equal(corners.length, 4);
    assert.ok(corners.flat().every(Number.isFinite));
    assert.ok(normal.every(Number.isFinite));
    assert.ok(uvs.length === 4 && uvs.flat().every(Number.isFinite));
    assert.equal(options.part, 1);
  }
  const faceDepth = (block) => faces[block * 9][0][0][2];
  assert.ok(faceDepth(2) > faceDepth(1));
  assert.ok(faceDepth(2) > faceDepth(3));
});

test('voussoir normals reverse with the outward portal direction while face depth stays fixed', () => {
  const outward = emit(1, 3), inward = emit(-1, 3);
  assert.equal(outward.length, inward.length);
  assert.equal(outward[0][0][0][2], 0.55 + 0.26 + (((0 * 23 + 3 * 11 + 37) % 997) / 997) * 0.05);
  assert.equal(inward[0][1][2], -outward[0][1][2]);
  assert.equal(inward[0][0][0][2], outward[0][0][0][2]);
});
