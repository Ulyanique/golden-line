import test from 'node:test';
import assert from 'node:assert/strict';
import { startRide } from '../src/app/start-ride.js';

function makeOptions(overrides = {}) {
  const calls = [];
  const state = { sFront: 12, speed: 18, jumped: false, envDirty: false };
  const options = {
    loader: {
      stage: async (name) => calls.push(['stage', name]),
      arrive: async () => calls.push(['arrive']),
      reveal: () => calls.push(['reveal']),
    },
    state,
    track: { zOfS: (s) => s + 1000 },
    consist: { update: (...args) => calls.push(['consist', ...args]) },
    origin: { update: (z) => calls.push(['origin', z]) },
    streamer: { setFocus: (z) => calls.push(['focus', z]) },
    waitForWorld: async (z) => calls.push(['wait', z]),
    cameraman: { start: (...args) => calls.push(['cameraStart', ...args]) },
    camContext: () => 'camera-context',
    step: (dt) => calls.push(['step', dt]),
    warmUp: async () => calls.push(['warmUp']),
    startLoop: () => calls.push(['startLoop']),
    nextFrame: async () => calls.push(['nextFrame']),
    canvas: { classList: { add: (value) => calls.push(['canvasClass', value]) } },
    hud: { show: () => calls.push(['hudShow']) },
    startedAt: 100, now: () => 1234,
    opening: { seed: 5 }, presets: { cab: { shot: 'cab', at: 2 } },
    config: { camera: 'cab', director: true },
    rideApi: {
      compose: (value) => calls.push(['compose', value]),
      setDirector: (value) => calls.push(['director', value]),
    },
    log: (message) => calls.push(['log', message]),
    onReady: (value) => calls.push(['ready', value]),
  };
  Object.assign(options, overrides);
  return { options, calls, state };
}

test('executes world/shader warm-up and reveals a ready ride in order', async () => {
  const rig = makeOptions();
  await startRide(rig.options);
  assert.deepEqual(rig.calls.map(([name]) => name), [
    'stage', 'consist', 'origin', 'focus', 'wait', 'log', 'cameraStart',
    'step', 'step', 'stage', 'warmUp', 'step', 'log', 'arrive', 'startLoop',
    'nextFrame', 'canvasClass', 'reveal', 'hudShow', 'ready', 'compose', 'director',
  ]);
  assert.deepEqual(rig.calls.find(([name]) => name === 'ready'), ['ready', { ms: 1134 }]);
  assert.equal(rig.state.jumped, true);
  assert.equal(rig.state.envDirty, true);
  assert.deepEqual(rig.calls.find(([name]) => name === 'compose')[1], { shot: 'cab', at: 2, keepRunning: true });
});

test('does not reveal or resolve readiness when world streaming fails', async () => {
  const rig = makeOptions({ waitForWorld: async () => { throw new Error('stream unavailable'); } });
  await assert.rejects(startRide(rig.options), /stream unavailable/);
  assert.equal(rig.calls.some(([name]) => name === 'ready'), false);
  assert.equal(rig.calls.some(([name]) => name === 'arrive'), false);
  assert.equal(rig.calls.some(([name]) => name === 'hudShow'), false);
});

test('cancels startup promptly during a pending world wait without revealing the ride', async () => {
  const controller = new AbortController();
  let worldWaitStarted;
  const started = new Promise((resolve) => { worldWaitStarted = resolve; });
  const rig = makeOptions({
    signal: controller.signal,
    waitForWorld: () => {
      worldWaitStarted();
      return new Promise(() => {});
    },
  });
  const starting = startRide(rig.options);
  await started;
  controller.abort(new Error('test cancellation'));
  await assert.rejects(starting, /test cancellation/);
  assert.equal(rig.calls.some(([name]) => name === 'arrive' || name === 'reveal' || name === 'ready'), false);
});
