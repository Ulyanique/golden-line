import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortalWriterContext } from '../src/structures/tunnel-portal-writer.js';

function context(out) {
  const horizonCalls = [];
  const track = { X: (z) => 2 * z, Y: (z) => 3 * z };
  const helpers = {
    lineAt: (z) => ({ x: z / 10, y: z / 20 }),
    horizonTan: (x, y, z) => { horizonCalls.push([x, y, z]); return x + y + z; },
  };
  return {
    horizonCalls,
    context: createPortalWriterContext({ helpers, seg: { seed: 123 }, track, zp: 100, out, zRef: 90 }),
  };
}

test('portal writer context transforms local coordinates and carries material attributes', () => {
  const { horizonCalls, context: portal } = context(1);
  assert.deepEqual(horizonCalls, [[10.2, 10.1, 103], [10.2, 17.6, 102]]);
  assert.deepEqual(portal.P(1, 2, 3), [207, 311, 13]);
  assert.deepEqual(portal.front, [0, 0, 1]);
  const geometryOptions = { ledge: 8, warm: 0.4, part: 2 };
  portal.quad([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [0, 0, 1], geometryOptions);
  const geometry = portal.writer.geometry();
  assert.equal(geometry.attributes.position.count, 4);
  assert.equal(geometry.attributes.aStone.count, 4);
  assert.equal(geometry.attributes.aWall.count, 4);
  const stoneValues = [...geometry.attributes.aStone.array.slice(0, 4)];
  const wallValues = [...geometry.attributes.aWall.array.slice(0, 3)];
  assert.ok(stoneValues.every((value, i) => Math.abs(value - [8, 0.9, 1, portal.sootAt(0, 0)][i]) < 1e-6));
  assert.ok(wallValues.every((value, i) => Math.abs(value - [0.4, 123.3, 2][i]) < 1e-5));
  assert.deepEqual([...geometry.attributes.uv.array.slice(0, 2)], [0, 0]);
  geometry.dispose();
});

test('inside-facing portal context preserves coordinate frame and seeded ashlar randomness', () => {
  const a = context(-1).context, b = context(-1).context;
  assert.deepEqual(a.front, [0, 0, -1]);
  assert.deepEqual(a.P(2, 1, 4), b.P(2, 1, 4));
  assert.equal(a.rand(13, 7), b.rand(13, 7));
  assert.equal(a.sootAt(3, 8), b.sootAt(3, 8));
});
