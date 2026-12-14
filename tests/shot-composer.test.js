import test from 'node:test';
import assert from 'node:assert/strict';
import { createShotComposer } from '../src/app/shot-composer.js';

function createRig() {
  const calls = [];
  const state = { sFront: 0, speed: 18, time: 0, manualDrive: false, timeScale: 1 };
  const shots = {
    list: {
      drone: { fits: () => false, place: () => 100 },
      trackside: { fits: () => true, spotFor: () => 90 },
    },
  };
  const composer = createShotComposer({
    state,
    cameraman: {
      director: true, truePosition: { toArray: () => [1.24, 2.26, 3.81] },
      setDirector: (_ctx, enabled) => calls.push(['director', enabled]),
      compose: (_ctx, shot, options) => calls.push(['compose', shot, options]),
    },
    camContext: () => ({}),
    tod: { set: (value) => calls.push(['time', value]) },
    shots,
    track: { sOfZ: (z) => z, zOfS: (s) => s + 1000 },
    streamer: {
      setFocus: (z) => calls.push(['focus', z]),
      isReady: () => true,
      apply: () => calls.push(['streamApply']),
    },
    consist: { update: (s, time, speed) => calls.push(['train', s, time, speed]) },
    origin: { update: (z) => calls.push(['origin', z]) },
    waitForWorld: async (...args) => calls.push(['wait', ...args]),
    step: (dt) => { calls.push(['step', dt]); if (dt) state.sFront += state.speed * dt; },
    nextFrame: async () => calls.push(['nextFrame']),
    defaultSpeed: 18, defaultBase: 1675,
  });
  return { calls, state, ...composer };
}

test('composes an out-of-range camera at its suggested location', async () => {
  const rig = createRig();
  const result = await rig.compose({ shot: 'drone', time: 0.5, at: 1 / 60, keepRunning: true, seed: 7 });
  assert.equal(result.shot, 'drone');
  assert.equal(result.s, 100 + 1 / 60 * 18);
  assert.equal(result.z, result.s + 1000);
  assert.deepEqual(result.camera, [1.2, 2.3, 3.8]);
  assert.equal(rig.state.manualDrive, false);
  assert.equal(rig.state.timeScale, 1);
  assert.equal(rig.state.snapExposure, true);
  assert.equal(rig.state.envDirty, true);
  assert.ok(rig.calls.some(([name, enabled]) => name === 'director' && enabled === false));
  assert.ok(rig.calls.some(([name, shot, options]) => name === 'compose' && shot === 'drone' && options.seed === 7));
  assert.equal(rig.calls.filter(([name]) => name === 'nextFrame').length, 3);
});

test('positions a trackside pass before the camera and leaves a useful pass gap', async () => {
  const rig = createRig();
  const result = await rig.compose({ shot: 'trackside', at: 'pass' });
  assert.equal(result.passGap, 13);
  assert.equal(rig.state.sFront, 77);
  assert.ok(rig.calls.some(([name, z]) => name === 'focus' && z === 1077));
  assert.equal(rig.state.timeScale, 0);
});

test('serializes requested compositions so a later request cannot overtake', async () => {
  const rig = createRig();
  let release;
  let markEntered;
  const firstWaitEntered = new Promise((resolve) => { markEntered = resolve; });
  let isFirstWait = true;
  let readinessCalls = 0;
  const composer = createShotComposer({
    state: rig.state,
    cameraman: {
      director: false, truePosition: { toArray: () => [0, 0, 0] },
      setDirector() {}, compose(_ctx, shot) { rig.calls.push(['composed', shot]); },
    },
    camContext: () => ({}), tod: { set() {} }, shots: { list: { drone: { fits: () => true } } },
    track: { sOfZ: (z) => z, zOfS: (s) => s },
    streamer: { setFocus() {}, isReady: () => true, apply() {} },
    consist: { update() {} }, origin: { update() {} },
    waitForWorld: () => {
      readinessCalls++;
      if (isFirstWait) {
        isFirstWait = false;
        markEntered();
        return new Promise((resolve) => { release = resolve; });
      }
      return Promise.resolve();
    },
    step() {}, nextFrame: async () => {}, defaultSpeed: 18, defaultBase: 1675,
  });
  const first = composer.compose({ shot: 'drone' });
  const second = composer.compose({ shot: 'drone' });
  await firstWaitEntered;
  assert.equal(readinessCalls, 1);
  release();
  await Promise.all([first, second]);
  assert.equal(readinessCalls, 4);
});

test('queue remains usable after a composition rejects', async () => {
  const rig = createRig();
  await assert.rejects(rig.compose({ shot: 'not-a-camera' }), TypeError);
  const result = await rig.compose({ shot: 'drone' });
  assert.equal(result.shot, 'drone');
  assert.equal(rig.state.manualDrive, false);
});
