import test from 'node:test';
import assert from 'node:assert/strict';
import { installRideTools } from '../src/app/install-ride-tools.js';

test('installs capture, world-check, and camera preset hooks', () => {
  const events = new Map();
  const cleanups = [];
  const calls = [];
  const ride = { ready: Promise.resolve() };
  const worldTaste = { ready: ride.ready, cameras: [] };
  const rideApi = { compose: (options) => { calls.push(['compose', options]); return Promise.resolve(options); }, info: () => ({ ok: true }) };
  const presets = { hero: { shot: 'drone', at: 1 }, cab: { shot: 'cab', at: 2 } };
  const perf = { on: true, jumps: 0 };
  const state = { timeScale: 0 };
  const loader = { times: [['world', 123]] };
  const filmOptions = { renderer: {}, world: {}, frame: {} };
  const resume = () => calls.push(['resume']);
  let receivedFilmOptions;
  const result = installRideTools({
    ride, worldTaste, rideApi,
    createFilm: (options) => { receivedFilmOptions = options; return { recorder: true }; },
    filmOptions, resume, cameraman: { on: (name, callback) => {
      events.set(name, callback);
      return () => events.delete(name);
    } },
    perf, state, presets, loader, onCleanup: (cleanup) => cleanups.push(cleanup),
  });

  assert.equal(result, ride);
  assert.equal(ride.info().ok, true);
  assert.equal(ride.film.recorder, true);
  assert.equal(receivedFilmOptions.renderer, filmOptions.renderer);
  assert.equal(receivedFilmOptions.compose, rideApi.compose);
  assert.equal(receivedFilmOptions.resume, resume);
  assert.equal(ride.presets, presets);
  assert.deepEqual(worldTaste.cameras, ['hero', 'cab']);
  assert.equal(ride.loadTimes, loader.times);

  worldTaste.setTimeScale(0.25);
  events.get('jump')();
  assert.equal(state.timeScale, 0.25);
  assert.equal(perf.jumps, 1);
  perf.on = false;
  events.get('jump')();
  assert.equal(perf.jumps, 1);
  const requested = worldTaste.setCamera('cab');
  assert.notEqual(calls[0][1], presets.cab);
  assert.deepEqual(calls[0][1], presets.cab);
  assert.equal(requested instanceof Promise, true);
  assert.equal(cleanups.length, 1);
  cleanups[0]();
  assert.equal(events.has('jump'), false);
});
