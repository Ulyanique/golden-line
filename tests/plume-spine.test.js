import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlumeSpine } from '../src/effects/plume-spine.js';

const kinds = { CORE: 0, KNUCKLE: 1, COCK: 2, VALVE: 3, BURST: 4, JET: 5, WISP: 6, SWELL: 7, MOUTH: 8 };
const evaluate = createPlumeSpine(kinds);
const puff = (kind, age, x, y, z) => ({
  kind, age, px: x, py: y, pz: z, a: 1, r: 1, ero: 0, brk: 0, mx: 0, my: 0, mz: 0,
});

test('assigns finite bounded normalized shell coordinates and fixed exhaust-port coordinates', () => {
  const alive = [
    puff(kinds.CORE, 0.8, 0, 0, 0),
    puff(kinds.KNUCKLE, 0.9, 1, 0.2, -1),
    puff(kinds.JET, 1.1, -1, -0.1, -2),
    puff(kinds.WISP, 1.0, 30, 12, -4),
    puff(kinds.COCK, 0.7, 2, 3, 4),
  ];
  evaluate(alive, 0.5);
  for (const p of alive.slice(0, 4)) {
    assert.ok([p.mx, p.my, p.mz].every(Number.isFinite));
    assert.ok(Math.hypot(p.mx, p.my, p.mz) <= 1.2500001);
  }
  assert.deepEqual([alive[4].mx, alive[4].my, alive[4].mz], [0, 0.12, 0]);
});

test('tucks isolated high/low billows into the plume and updates raggedness', () => {
  const alive = [
    puff(kinds.CORE, 0.9, 0, 0, 0),
    puff(kinds.BURST, 1.1, 0.1, 20, -0.2),
    puff(kinds.SWELL, 1.2, -0.1, -20, -0.3),
  ];
  evaluate(alive, 0.9);
  assert.ok(alive[1].py < 20);
  assert.ok(alive[1].a < 1);
  assert.ok(alive[2].py > -20);
  assert.ok(alive[2].ero > 0);
  assert.ok(alive[2].brk > 0);
});

test('an empty plume is a safe no-op', () => {
  assert.doesNotThrow(() => evaluate([], 0));
});
