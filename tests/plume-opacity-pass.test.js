import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlumeOpacityPass } from '../src/effects/plume-opacity-pass.js';

test('directional plume opacity pass accumulates cover, samples it onto puffs and writes map basis', () => {
  const alive = [
    { px: 0, py: 0, pz: 0, r: 2, a: 1, kind: 0, tau: 0 },
    { px: 0.5, py: 0, pz: 0, r: 2, a: 1, kind: 1, tau: 0 },
  ];
  const gridSize = 12;
  const grid = new Float32Array(gridSize * gridSize);
  const heights = new Float32Array(gridSize * gridSize);
  const sorted = [];
  const map = { data: new Float32Array(grid.length), height: new Float32Array(grid.length), ref: [0, 0, 0], e1: [0, 0, 0], e2: [0, 0, 0] };
  const pass = createPlumeOpacityPass({ alive, grid, heights, sorted, getAerial: () => 0, kind: { CORE: 0, KNUCKLE: 1, BURST: 4 }, gridSize });
  pass({ x: 1, y: 0, z: 0 }, 'tau', map);
  assert.ok(alive[0].tau > 0);
  assert.equal(alive[1].tau, 0);
  assert.ok(map.data.some((value) => value > 0));
  assert.ok(map.height.every(Number.isFinite));
  assert.deepEqual(map.ref, [0, 0, 0]);
  assert.deepEqual(map.e1, [0, 0, -1]);
  assert.deepEqual(map.e2.map((value) => Math.abs(value) < 1e-12 ? 0 : value), [0, 1, 0]);
  assert.equal(sorted.length, alive.length);
});

test('zenith-facing opacity pass uses the vertical fallback basis and can omit map output', () => {
  const puff = { px: 3, py: 4, pz: 5, r: 1.8, a: 0.7, kind: 2, tauUp: 0 };
  const grid = new Float32Array(72 * 72), heights = new Float32Array(grid.length), sorted = [];
  const pass = createPlumeOpacityPass({ alive: [puff], grid, heights, sorted, getAerial: () => 0.5, kind: { CORE: 0, KNUCKLE: 1, BURST: 4 } });
  pass({ x: 0, y: 1, z: 0 }, 'tauUp', null);
  assert.deepEqual([puff.su, puff.sv, puff.key], [0, 0, 0]);
  assert.equal(puff.tauUp, 0);
  assert.ok(grid.some((value) => value > 0));
});
