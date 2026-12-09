import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideBootstrap } from '../src/app/create-ride-bootstrap.js';

function makeOptions(overrides = {}) {
  const calls = [];
  const renderer = {
    backend: { device: { adapterInfo: { vendor: 'test-vendor', architecture: 'test-arch' } } },
    domElement: { remove: () => calls.push(['canvasRemove']) }, dispose: () => calls.push(['rendererDispose']),
    setAnimationLoop: (callback) => calls.push(['animationLoop', callback]),
  };
  const canvas = renderer.domElement;
  const viewport = { scene: {}, camera: {}, dispose: () => calls.push(['viewportDispose']) };
  const config = { perf: true, query: new URLSearchParams('hud=0') };
  const loader = { stage: async (name) => calls.push(['stage', name]) };
  const options = {
    config, loader, log: (...args) => calls.push(['log', ...args]),
    document: { body: { appendChild: (node) => calls.push(['append', node]) } },
    THREE: {}, LAYER: { NO_REFLECT: 4 }, g: {}, horizonVisibility: () => 1,
    pixelRatioFor: () => 1, seed: 88,
    createRenderer: async (opts) => { calls.push(['renderer', opts]); return renderer; },
    createViewport: (opts) => { calls.push(['viewport', opts]); return viewport; },
    worldFactories: [['worldFeature', () => {}]], worldOptions: { marker: true },
    createRideWorldImpl: async (opts) => {
      calls.push(['world', opts]);
      await loader.stage('survey');
      return { context: {}, streamer: {}, world: {}, track: {} };
    },
    createWorldModulesImpl: async (opts) => {
      calls.push(['modules', opts]);
      return { modules: { audio: {} }, moduleList: [] };
    },
  };
  Object.assign(options, overrides);
  return { options, calls, renderer, viewport, canvas, config, loader };
}

test('boots renderer, viewport, world, and feature systems in dependency order', async () => {
  const rig = makeOptions();
  const result = await createRideBootstrap(rig.options);
  assert.deepEqual(rig.calls.map(([name]) => name), [
    'stage', 'renderer', 'log', 'append', 'viewport', 'world', 'stage', 'modules',
  ]);
  assert.deepEqual(rig.calls[0], ['stage', 'boiler']);
  assert.deepEqual(rig.calls[1], ['renderer', { trackTimestamp: true }]);
  const worldOptions = rig.calls.find(([name]) => name === 'world')[1];
  assert.equal(typeof worldOptions.onResource, 'function');
  const { onResource: _onResource, ...worldOptionsWithoutOwnership } = worldOptions;
  assert.deepEqual(worldOptionsWithoutOwnership, {
    renderer: rig.renderer, scene: rig.viewport.scene, camera: rig.viewport.camera,
    config: rig.config, loader: rig.loader, THREE: rig.options.THREE, LAYER: rig.options.LAYER,
    g: rig.options.g, horizonVisibility: rig.options.horizonVisibility, seed: 88,
    params: rig.config.query, marker: true,
  });
  assert.equal(result.canvas, rig.canvas);
  assert.equal(result.viewport, rig.viewport);
  assert.equal(result.modules.audio instanceof Object, true);
  assert.equal(result.moduleList.length, 0);
});

test('cleans up renderer and viewport if world-feature initialization fails', async () => {
  const rig = makeOptions({
    createWorldModulesImpl: async ({ onModule }) => {
      onModule({ dispose: () => rig.calls.push(['partialModuleDispose']) }, 'partial');
      throw new Error('feature failed');
    },
  });
  await assert.rejects(createRideBootstrap(rig.options), /feature failed/);
  assert.deepEqual(rig.calls.slice(-5).map(([name]) => name), [
    'partialModuleDispose', 'viewportDispose', 'canvasRemove', 'animationLoop', 'rendererDispose',
  ]);
});

test('disposes modules, streamer, viewport, and renderer in reverse ownership order', async () => {
  const rig = makeOptions({
    createRideWorldImpl: async () => ({
      context: {}, streamer: { dispose: () => rig.calls.push(['streamerDispose']) },
      world: {}, track: {},
    }),
    createWorldModulesImpl: async () => ({
      modules: {}, moduleList: [{ dispose: () => rig.calls.push(['moduleDispose']) }],
    }),
  });
  const boot = await createRideBootstrap(rig.options);
  boot.addCleanup(() => rig.calls.push(['lateCleanup']));
  assert.equal(boot.signal.aborted, false);
  boot.dispose();
  assert.equal(boot.signal.aborted, true);
  boot.dispose();
  assert.deepEqual(rig.calls.slice(-7).map(([name]) => name), [
    'lateCleanup', 'moduleDispose', 'streamerDispose', 'viewportDispose', 'canvasRemove', 'animationLoop', 'rendererDispose',
  ]);
});

test('renderer disposal still runs if stopping the animation loop throws', async () => {
  const rig = makeOptions({
    createWorldModulesImpl: async () => ({ modules: {}, moduleList: [] }),
    log: (...args) => rig.calls.push(['log', ...args]),
  });
  const boot = await createRideBootstrap(rig.options);
  rig.renderer.setAnimationLoop = (callback) => {
    if (callback === null) throw new Error('loop stop failed');
  };
  boot.dispose();
  assert.ok(rig.calls.some(([name]) => name === 'rendererDispose'));
  assert.ok(rig.calls.some(([name, message]) => name === 'log' && message === '[ride] cleanup failed:'));
});

test('removes canvas if document insertion partially succeeds then throws', async () => {
  const rig = makeOptions({
    document: { body: { appendChild(node) {
      rig.calls.push(['append', node]);
      throw new Error('DOM insertion failed');
    } } },
  });
  await assert.rejects(createRideBootstrap(rig.options), /DOM insertion failed/);
  assert.ok(rig.calls.some(([name]) => name === 'canvasRemove'));
  assert.ok(rig.calls.some(([name]) => name === 'rendererDispose'));
});
