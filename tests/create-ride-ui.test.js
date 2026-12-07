import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideUi } from '../src/app/create-ride-ui.js';

function createHarness() {
  const calls = [];
  let controlsOptions;
  let hudOptions;
  const state = { sFront: 120, speed: 15 };
  const tod = { t: 0.35, params: { stars: 0.2 } };
  const cameraman = {
    targetId: 'drone', director: false,
    select(_ctx, id) { calls.push(['select', id]); this.targetId = id; },
    setDirector(_ctx, enabled) { calls.push(['director', enabled]); this.director = enabled; },
    addLook: (...args) => calls.push(['look', ...args]),
  };
  const audio = {
    muted: false,
    debug() { return { muted: this.muted, unavailable: false, audio: { state: this.started ? 'running' : 'suspended' } }; },
    start() { this.started = true; calls.push(['audioStart']); },
    toggleMute() { this.muted = !this.muted; calls.push(['mute', this.muted]); return this.muted; },
  };
  const ui = createRideUi({
    enabled: true, element: {}, world: { terrain: { biomeAt: (z) => ({ viaduct: z > 1000 }) } },
    topSpeed: 36, trainLength: 200, audio, cameraman, camContext: () => 'ctx', state, tod,
    track: { zOfS: (s) => s + 1000 }, onGesture: () => calls.push(['gesture']),
    controlsFactory: (options) => { controlsOptions = options; return { name: 'controls' }; },
    hudFactory: (options) => {
      hudOptions = options;
      return {
        photo: false,
        togglePhoto() { this.photo = !this.photo; },
        setPhoto(value) { this.photo = value; },
      };
    },
  });
  return { ...ui, calls, get controlsOptions() { return controlsOptions; }, get hudOptions() { return hudOptions; }, audio, cameraman, state };
}

test('routes input intents and defers photo state to the HUD', () => {
  const rig = createHarness();
  const controls = rig.controlsOptions;
  assert.equal(controls.element instanceof Object, true);
  assert.equal(controls.hud, true);
  assert.equal(controls.isPhoto(), false);
  controls.onGesture();
  assert.equal(controls.onCab(), true);
  assert.equal(rig.cameraman.targetId, 'cab');
  assert.equal(controls.onCab(), false);
  controls.onSelect('bridge');
  controls.onDirector();
  controls.onMute();
  controls.onLook(0.1, -0.2);
  controls.onPhoto();
  assert.equal(controls.isPhoto(), true);
  controls.onLeavePhoto();
  assert.equal(controls.isPhoto(), false);
  assert.deepEqual(rig.calls.slice(0, 7), [
    ['gesture'], ['select', 'cab'], ['select', 'drone'], ['select', 'bridge'],
    ['director', true], ['mute', true], ['look', 0.1, -0.2],
  ]);
});

test('exposes live HUD readings and correct sound-state transitions', () => {
  const rig = createHarness();
  assert.deepEqual(rig.hudOptions.read(), { t: 0.35, stars: 0.2, sFront: 120, speed: 15, valley: true });
  assert.equal(rig.hudOptions.inCab(), false);
  assert.equal(rig.hudOptions.sound.state(), 'waiting');
  rig.audio.start();
  assert.equal(rig.hudOptions.sound.state(), 'on');
  rig.hudOptions.sound.toggle();
  assert.equal(rig.hudOptions.sound.state(), 'off');
  rig.audio.debug = () => null;
  assert.equal(rig.hudOptions.sound.state(), 'none');
  rig.cameraman.targetId = 'cab';
  assert.equal(rig.hudOptions.inCab(), true);
});
