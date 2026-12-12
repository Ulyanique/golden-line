import test from 'node:test';
import assert from 'node:assert/strict';
import { emitPortalFacadeWall } from '../src/structures/tunnel-portal-facade.js';

test('tiles portal facade strips in three vertical courses around the arched opening', () => {
  const quads = [];
  emitPortalFacadeWall((...args) => quads.push(args), {
    columns: [[-8, -1.6], [-4, 2], [0, 5], [4, 2], [8, -1.6]],
    radius: 4, edge: 10, frontDepth: 0.55, frontNormal: [0, 0, 1], wallTop: 10.5, wallPart: 6,
  });
  assert.equal(quads.length, 21);
  for (const [corners, normal, values] of quads) {
    assert.equal(corners.length, 4);
    assert.ok(corners.flat().every(Number.isFinite));
    assert.ok(corners.every((corner) => corner[2] === 0.55));
    assert.deepEqual(normal, [0, 0, 1]);
    assert.deepEqual(values, { ledge: 10.4, part: 6 });
  }
  assert.deepEqual(quads[0][0], [
    [-10, -1.6, 0.55], [-7.4, -1.6, 0.55], [-7.4, 2.514, 0.55], [-10, 2.514, 0.55],
  ]);
});

test('facade wall normal follows the supplied portal-facing direction', () => {
  const normals = [];
  emitPortalFacadeWall((_corners, normal) => normals.push(normal), {
    columns: [[-8, -1.6], [-4, 2], [0, 5], [4, 2], [8, -1.6]],
    radius: 4, edge: 10, frontDepth: 0.55, frontNormal: [0, 0, -1], wallTop: 10.5, wallPart: 6,
  });
  assert.ok(normals.length > 0);
  assert.ok(normals.every((normal) => normal[2] === -1));
});
