import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortalReveal } from '../src/structures/tunnel-reveal.js';

test('creates paired reveal depth panels with continuous arch-length UVs and unit normals', () => {
  const opening = [[-3, -1], [-3, 2], [0, 5], [3, 2], [3, -1]];
  const panels = createPortalReveal(opening, -1, 0.5);
  assert.equal(panels.length, (opening.length - 1) * 2);
  for (let segment = 0; segment < opening.length - 1; segment++) {
    const pair = panels.slice(segment * 2, segment * 2 + 2);
    assert.deepEqual(pair.map(({ values }) => [values.ao, values.soot, values.part]), [[0.45, 0.75, 5], [0.8, 0.32, 5]]);
    for (const panel of pair) {
      assert.equal(panel.corners.length, 4);
      assert.ok(Math.abs(Math.hypot(...panel.normal) - 1) < 1e-12);
      assert.ok(panel.normal.every(Number.isFinite));
    }
    assert.deepEqual(pair[0].uvs.slice(1).map((uv) => uv[1]), pair[1].uvs.slice(1).map((uv) => uv[1]));
  }
  for (let i = 2; i < panels.length; i += 2) {
    assert.equal(panels[i].uvs[0][1], panels[i - 1].uvs[1][1]);
  }
});

test('ignores zero-length opening edges instead of emitting degenerate reveal panels', () => {
  const panels = createPortalReveal([[0, 0], [0, 0], [1, 0]], -1, 1);
  assert.equal(panels.length, 2);
  assert.ok(panels.every(({ corners }) => corners.flat().every(Number.isFinite)));
});
