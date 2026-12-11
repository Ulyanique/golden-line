import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameRunner } from '../src/app/frame-runner.js';

function rigWithTime(values, overrides = {}) {
  let index = 0;
  const calls = [];
  const state = { timeScale: 0.5, manualDrive: false };
  const perf = { on: true, samples: [], cuts: 0, drawCalls: 0, triangles: 0 };
  const cameraman = { cuts: 0, shotId: 'drone', travelling: true };
  const renderer = {
    backend: { trackTimestamp: true },
    info: { render: { drawCalls: 12, triangles: 500 } },
    setAnimationLoop: (callback) => { renderer.loop = callback; },
    resolveTimestampsAsync: async () => 8,
  };
  const runner = createFrameRunner({
    renderer, state, perf, cameraman,
    step: (dt) => calls.push(['step', dt]),
    render: () => calls.push(['render']),
    hud: { update: (time) => calls.push(['hud', time]) },
    now: () => values ? values[index++] : index++ * 17,
    ...overrides,
  });
  return { runner, calls, state, perf, renderer, cameraman };
}

test('starts animation loop and records bounded frame timing/performance data', async () => {
  const rig = rigWithTime([100, 200, 216, 217, 221]);
  rig.runner.start();
  rig.cameraman.cuts = 1;
  rig.renderer.loop();
  await Promise.resolve();
  assert.deepEqual(rig.calls, [
    ['step', 0.008], ['render'], ['hud', 216],
  ]);
  assert.equal(rig.runner.recent[0].interval, 16);
  assert.equal(rig.runner.recent[0].cpu, 4);
  assert.equal(rig.runner.recent[0].gpu, 0);
  assert.equal(rig.runner.gpuMs, 8);
  assert.equal(rig.perf.samples.length, 1);
  assert.equal(rig.perf.cuts, 1);
  assert.equal(rig.perf.drawCalls, 12);
  assert.equal(rig.perf.triangles, 500);
});

test('dispose stops the animation loop, is idempotent, and makes retained callbacks inert', () => {
  const rig = rigWithTime([0, 10, 12, 30, 33]);
  rig.runner.start();
  const retainedLoop = rig.renderer.loop;
  retainedLoop();
  const before = rig.calls.length;
  rig.runner.dispose();
  rig.runner.dispose();
  assert.equal(rig.renderer.loop, null);
  retainedLoop();
  rig.runner.start();
  assert.equal(rig.calls.length, before);
  assert.equal(rig.perf.samples.length, 1);
});

test('ignores stale GPU timing results after disposal and absorbs query failures', async () => {
  let finishTiming;
  const rig = rigWithTime([0, 10, 12, 30, 33]);
  // Replace the timing query with a controllable promise after the rig is assembled.
  let queries = 0;
  rig.renderer.resolveTimestampsAsync = () => {
    queries++;
    return new Promise((resolve) => { finishTiming = resolve; });
  };
  rig.runner.start();
  rig.renderer.loop();
  assert.equal(queries, 1);
  rig.runner.dispose();
  finishTiming(12);
  await Promise.resolve();
  assert.equal(rig.runner.gpuMs, 0);
  rig.renderer.resolveTimestampsAsync = () => Promise.reject(new Error('timestamp unavailable'));
  assert.doesNotThrow(() => rig.runner.loop());
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(rig.runner.gpuMs, 0);
});

test('caps large frame deltas, freezes manual driving, and retains only 120 recent samples', () => {
  let calls = 0;
  const now = () => {
    const call = calls++;
    if (call === 0) return 0;
    if (call === 1) return 100;
    const frameIndex = Math.floor((call - 2) / 3);
    const phase = (call - 2) % 3;
    return 117 + frameIndex * 17 + [0, 1, 4][phase];
  };
  const rig = rigWithTime(null, { now });
  rig.state.manualDrive = true;
  rig.runner.start();
  for (let i = 0; i < 130; i++) rig.renderer.loop();
  assert.equal(rig.calls.filter(([name]) => name === 'step').length, 130);
  assert.ok(rig.calls.every(([name, value]) => name !== 'step' || value === 0));
  assert.equal(rig.runner.recent.length, 120);
  assert.equal(rig.runner.recent[0].interval, 17);
});
