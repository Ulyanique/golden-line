import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortalArchProfile } from '../src/structures/tunnel-portal-profile.js';

test('portal arch profile retains endpoint, segment count, symmetry and reveal boundary', () => {
  const radius = 5.4, spring = 4.6, edge = 9.95, segments = 30;
  const { columns, opening } = createPortalArchProfile(radius, spring, edge, segments);
  assert.equal(columns.length, segments + 2);
  assert.deepEqual(columns[0], [-edge, -1.6]);
  assert.ok(Math.abs(columns.at(-1)[0] - radius) < 1e-12);
  assert.ok(Math.abs(columns.at(-1)[1] - spring) < 1e-12);
  for (let i = 1; i < columns.length - 1; i++) {
    const [u, v] = columns[i];
    assert.ok(Math.abs(Math.hypot(u, v - spring) - radius) < 1e-12);
    const mirror = columns[columns.length - i];
    assert.ok(Math.abs(u + mirror[0]) < 1e-12);
    assert.ok(Math.abs(v - mirror[1]) < 1e-12);
  }
  assert.equal(opening.length, segments + 3);
  assert.deepEqual(opening[0], [-radius, -1.6]);
  assert.deepEqual(opening.at(-1), [radius, -1.6]);
  assert.deepEqual(opening.slice(1, -1), columns.slice(1));
});

test('portal arch profile handles a single segment without invalid values', () => {
  const { columns, opening } = createPortalArchProfile(2, 3, 7, 1);
  assert.deepEqual(columns[0], [-7, -1.6]);
  assert.ok(Math.abs(columns[1][0] + 2) < 1e-12 && Math.abs(columns[1][1] - 3) < 1e-12);
  assert.ok(Math.abs(columns[2][0] - 2) < 1e-12 && Math.abs(columns[2][1] - 3) < 1e-12);
  assert.equal(opening.length, 4);
  assert.ok([...columns, ...opening].flat().every(Number.isFinite));
});
