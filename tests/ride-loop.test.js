import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideLoop } from '../src/app/ride-loop.js';

function makeRig(overrides = {}) {
  const calls = [];
  const cameraTrue = { z: 42 };
  const state = {
    time: 0, sFront: 0, speed: 10, snapExposure: false, exposureAdapt: 1,
    jumped: true, valleyBase: null, envDirty: false,
  };
  const frameModules = [{
    onJump: (frame) => calls.push(['moduleJump', frame.jumped]),
    update: (frame) => calls.push(['moduleUpdate', frame.sFront]),
  }];
  const deps = {
    state,
    getThrottle: () => 0,
    cameraman: {
      truePosition: cameraTrue, rig: { interior: false, exposure: 1, glare: 0 },
      shotId: 'drone', director: false, cuts: 2,
      update: () => calls.push(['cameraUpdate']), frame: () => true,
    },
    camContext: () => ({}),
    consist: { vehicles: [{ position: { z: 12 } }], update: (...args) => calls.push(['consist', ...args]) },
    origin: { z: 20, update: () => {} },
    tod: {
      params: { lamps: 0, exposure: 1.2 }, update: () => calls.push(['todUpdate']),
      wantsNewDay: false, newDay: () => calls.push(['newDay']),
    },
    shots: { insideTunnel: () => 0, eye: { dark: 0 } },
    track: { Y: () => 100 },
    atmosphere: {
      uniforms: { valleyBase: { value: 0 }, hazeScale: { value: 0 } },
      apply: () => {}, follow: () => {}, update: (...args) => calls.push(['atmosphereUpdate', ...args]),
    },
    lighting: { cameraChanged: () => calls.push(['cameraChanged']), apply: () => {}, beforeRender: () => calls.push(['beforeRender']) },
    renderer: { toneMappingExposure: 0 },
    post: { setGlare: (...args) => calls.push(['glare', ...args]), render: () => calls.push(['postRender']) },
    terrain: { follow: () => {} }, streamer: { apply: () => {} },
    world: { terrain: { lineStateAt: () => ({ tunnel: false }) } },
    moduleList: frameModules, camera: {}, canvas: { height: 1080 },
  };
  Object.assign(deps, overrides);
  return { ...createRideLoop(deps), calls, deps, state: deps.state };
}

test('advances simulation, updates frame data, and dispatches jump once', () => {
  const rig = makeRig();
  rig.step(0.5);
  assert.equal(rig.state.time, 0.5);
  assert.equal(rig.state.sFront, 5);
  assert.equal(rig.deps.atmosphere.uniforms.valleyBase.value, 67);
  assert.equal(rig.frame.dt, 0.5);
  assert.equal(rig.frame.sFront, 5);
  assert.equal(rig.frame.speed, 10);
  assert.equal(rig.frame.shotId, 'drone');
  assert.equal(rig.frame.cameraTrue, rig.deps.cameraman.truePosition);
  assert.equal(rig.frame.jumped, true);
  assert.equal(rig.state.jumped, false);
  assert.ok(rig.calls.some(([name]) => name === 'moduleJump'));
  assert.ok(rig.calls.some(([name, value]) => name === 'moduleUpdate' && value === 5));
  assert.ok(rig.calls.some(([name]) => name === 'cameraChanged'));
});

test('applies throttle with a speed cap and synchronizes rendering effects', () => {
  const rig = makeRig({
    getThrottle: () => 1,
    state: { time: 0, sFront: 0, speed: 35, snapExposure: false, exposureAdapt: 1, jumped: false, valleyBase: 50, envDirty: false },
  });
  rig.step(1);
  assert.equal(rig.state.speed, 36);
  assert.equal(rig.state.sFront, 36);
  assert.equal(rig.frame.interior, false);
  assert.equal(rig.deps.renderer.toneMappingExposure, 1.2);
  assert.equal(rig.deps.atmosphere.uniforms.hazeScale.value, 1);
  rig.render();
  assert.ok(rig.calls.some(([name]) => name === 'beforeRender'));
  assert.ok(rig.calls.some(([name]) => name === 'postRender'));
});

test('rolls the day over in a tunnel and snaps exposure on a camera cut', () => {
  const rig = makeRig({
    state: { time: 0, sFront: 0, speed: 10, snapExposure: true, exposureAdapt: 4, jumped: false, valleyBase: 0, envDirty: false },
    tod: {
      params: { lamps: 0.5, exposure: 1 }, update() {}, wantsNewDay: true,
      newDay() { this.didRestart = true; },
    },
    shots: { insideTunnel: () => 1, eye: { dark: 1 } },
    cameraman: {
      truePosition: { z: 0 }, rig: { interior: false, exposure: 1.5, glare: 0.2 },
      shotId: 'tunnel', director: false, cuts: 4, update() {}, frame: () => false,
    },
  });
  rig.step(0);
  assert.equal(rig.deps.tod.didRestart, true);
  assert.equal(rig.state.envDirty, false);
  assert.equal(rig.state.exposureAdapt, 3.8);
  assert.equal(rig.frame.tunnelFactor, 1);
  assert.equal(rig.frame.trainInTunnel, false);
  const glareCall = rig.calls.find(([name]) => name === 'glare');
  assert.equal(glareCall[1], 1);
  assert.ok(Math.abs(glareCall[2] - 0.12) < 1e-12);
});
