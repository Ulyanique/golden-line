import test from 'node:test';
import assert from 'node:assert/strict';
import { saloonWallPanelCorners } from '../src/train/saloon-wall-geometry.js';

test('wall panel corners preserve the aisle-facing order on either coach side', () => {
  const right = saloonWallPanelCorners(1, 1.31, 0.02, 4, 2, 0.6, 0.4);
  const left = saloonWallPanelCorners(-1, 1.31, 0.02, 4, 2, 0.6, 0.4);
  assert.deepEqual(right, [[1.29, 1.8, 3.7], [1.29, 1.8, 4.3], [1.29, 2.2, 4.3], [1.29, 2.2, 3.7]]);
  assert.deepEqual(left, [[-1.29, 1.8, 4.3], [-1.29, 1.8, 3.7], [-1.29, 2.2, 3.7], [-1.29, 2.2, 4.3]]);
});

test('wall panel corner generation mirrors lateral position and panel width around the aisle', () => {
  const positive = saloonWallPanelCorners(1, 1.31, 0.03, -2, 1.7, 0.8, 0.5);
  const negative = saloonWallPanelCorners(-1, 1.31, 0.03, -2, 1.7, 0.8, 0.5);
  for (let i = 0; i < 4; i++) {
    assert.equal(negative[i][0], -positive[i][0]);
    assert.equal(negative[i][1], positive[i][1]);
    assert.equal(negative[i][2], positive[[1, 0, 3, 2][i]][2]);
  }
});
