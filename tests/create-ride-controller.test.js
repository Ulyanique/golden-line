import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideController } from '../src/app/create-ride-controller.js';

test('owns movement state, camera events, and dynamic control input', () => {
  const calls = [];
  const events = new Map();
  const camera = {}, world = {}, streamer = {}, track = { sOfZ: (z) => z / 2 };
  const origin = { update: (z) => calls.push(['originUpdate', z]) };
  const atmosphere = {}, lighting = {}, renderer = {}, post = {}, terrain = {}, canvas = {};
  const consist = { vehicles: [{ position: { z: 900 } }], update: (...args) => calls.push(['trainUpdate', ...args]) };
  const moduleList = [{ onCut: (id) => calls.push(['moduleCut', id]) }];
  const shots = {};
  const cameraman = {
    on: (name, callback) => {
      events.set(name, callback);
      return () => events.delete(name);
    },
  };
  let loopOptions;
  const controller = createRideController({
    camera, world, consist, streamer, moduleList, track, origin, tod: {}, atmosphere, lighting,
    renderer, post, terrain, canvas, startZ: 200, cruiseSpeed: 18,
    shotsFactory: (options) => { calls.push(['shots', options]); return shots; },
    cameramanFactory: (options) => { calls.push(['cameraman', options]); return cameraman; },
    rideLoopFactory: (options) => {
      loopOptions = options;
      return { frame: {}, step() {}, render() {} };
    },
  });

  assert.equal(controller.state.sFront, 100);
  assert.equal(controller.state.speed, 18);
  assert.equal(controller.state.snapExposure, true);
  assert.equal(events.has('cut'), true);
  assert.equal(events.has('jump'), true);
  assert.equal(loopOptions.getThrottle(), 0);
  controller.setControls({ throttle: -1 });
  assert.equal(loopOptions.getThrottle(), -1);

  controller.state.snapExposure = false;
  events.get('cut')('interior');
  assert.equal(controller.state.snapExposure, true);
  assert.deepEqual(calls.find(([name]) => name === 'moduleCut'), ['moduleCut', 'interior']);
  events.get('jump')();
  assert.equal(controller.state.jumped, true);

  controller.state.time = 3;
  controller.state.speed = 22;
  controller.camContext().apply(145);
  assert.equal(controller.state.sFront, 145);
  assert.deepEqual(calls.find(([name]) => name === 'trainUpdate'), ['trainUpdate', 145, 3, 22]);
  assert.deepEqual(calls.at(-1), ['originUpdate', 900]);

  controller.dispose();
  controller.dispose();
  assert.equal(events.size, 0);
  assert.equal(loopOptions.getThrottle(), 0);
});
