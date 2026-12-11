import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideApi } from '../src/app/ride-api.js';

function createRig() {
  const calls = [];
  const state = { sFront: 5, speed: 12, timeScale: 0, envDirty: false };
  const samples = [
    { interval: 1, cpu: 1, gpu: 1, shot: 'ignored' },
    { interval: 1, cpu: 1, gpu: 1, shot: 'ignored' },
    { interval: 10, cpu: 3, gpu: 2, shot: 'drone' },
    { interval: 25, cpu: 6, gpu: 4, shot: 'bridge', cut: true },
  ];
  const perf = { on: false, samples: [...samples], cuts: 3, jumps: 2, drawCalls: 20, triangles: 300 };
  const recent = [
    { interval: 10, cpu: 2, gpu: 1 },
    { interval: 20, cpu: 4, gpu: 3 },
  ];
  const api = createRideApi({
    state,
    cameraman: {
      shotId: 'drone', director: false, travelling: true, truePosition: { toArray: () => [1, 2, 3] },
      select: (_ctx, shot) => calls.push(['select', shot]),
      setDirector: (_ctx, enabled) => calls.push(['director', enabled]),
    },
    camContext: () => 'context',
    tod: { t: 0.4, set: (value) => calls.push(['time', value]) },
    track: { zOfS: (s) => s + 100 },
    renderer: { info: { render: { drawCalls: 4, triangles: 50 }, memory: { geometries: 6, textures: 7 } } },
    recent, perf, modules: {}, world: {}, consist: {}, scene: {}, camera: {}, post: {}, atmosphere: {}, lighting: {}, streamer: {},
    controls: { syncDirector: () => calls.push(['sync']) },
    compose: async (options) => options,
    maxSpeed: 36, gpuMs: () => 2.5,
  });
  return { api, calls, perf, recent, state };
}

test('exposes state inspection and safe control operations', () => {
  const rig = createRig();
  rig.api.setTime(0.7);
  rig.api.setTimeScale(0.5);
  rig.api.setSpeed(100);
  rig.api.setShot('interior');
  rig.api.setDirector(true);
  assert.equal(rig.state.speed, 36);
  assert.equal(rig.state.timeScale, 1);
  assert.equal(rig.state.envDirty, true);
  assert.deepEqual(rig.api.info(), {
    shot: 'drone', director: false, travelling: true, s: 5, z: 105,
    speed: 36, tod: 0.4, camera: [1, 2, 3],
  });
  assert.deepEqual(rig.calls.slice(0, 4), [
    ['time', 0.7], ['select', 'interior'], ['director', true], ['sync'],
  ]);
  assert.deepEqual(rig.api.stats(), {
    drawCalls: 4, triangles: 50, geometries: 6, textures: 7, gpuMs: 2.5, fps: 67,
  });
});

test('starts and reports scoped performance measurements', async () => {
  const rig = createRig();
  rig.api.perfStart();
  assert.equal(rig.perf.on, true);
  assert.equal(rig.state.timeScale, 1);
  assert.equal(rig.perf.samples.length, 0);
  rig.perf.samples.push(
    { interval: 1, cpu: 1, gpu: 1, shot: 'warmup' },
    { interval: 1, cpu: 1, gpu: 1, shot: 'warmup' },
    { interval: 10, cpu: 3, gpu: 2, shot: 'drone' },
    { interval: 25, cpu: 6, gpu: 4, shot: 'bridge', cut: true },
  );
  assert.deepEqual(rig.calls, [['director', true], ['sync']]);
  assert.deepEqual(rig.api.perfPeek(), { fps: 67, cpu: '3.00', gpu: '2.00', shot: 'drone', tod: '0.40' });
  const report = rig.api.perfStop();
  assert.equal(rig.perf.on, false);
  assert.equal(report.all.frames, 2);
  assert.equal(report.cuts, 0);
  assert.equal(report.jumps, 2);
  assert.deepEqual(Object.keys(report.shots), ['drone', 'bridge']);
  assert.equal(report.worst[0].ms, 25);
  assert.deepEqual(await rig.api.compose({ shot: 'cab' }), { shot: 'cab' });
});
