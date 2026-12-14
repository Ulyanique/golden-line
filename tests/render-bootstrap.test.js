import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderBootstrap } from '../src/app/render-bootstrap.js';

function createHarness(overrides = {}) {
  const calls = [];
  const renderer = {
    loop: null,
    setAnimationLoop(callback) { this.loop = callback; if (callback) queueMicrotask(callback); },
    backend: { device: { queue: { onSubmittedWorkDone: async () => calls.push('submitted') } } },
  };
  const dependencies = {
    renderer,
    post: { scenePass: { compileAsync: async () => calls.push('compile') } },
    loader: { stage: async (name) => calls.push(['stage', name]) },
    moduleList: [{ warmup: (enabled) => calls.push(['warmup', enabled]) }],
    scene: { traverse(callback) {
      callback({ isLight: true, visible: true, frustumCulled: true });
      callback({ isLight: false, visible: false, frustumCulled: true });
    } },
    atmosphere: { refreshEnvironment: () => calls.push('refresh') },
    streamer: { isReady: () => true, apply: (count) => calls.push(['apply', count]) },
    render: () => calls.push('render'),
    now: () => 0,
    sleep: async (duration) => calls.push(['sleep', duration]),
    log: (...args) => calls.push(['log', ...args]),
  };
  Object.assign(dependencies, overrides);
  return { ...createRenderBootstrap(dependencies), calls, dependencies };
}

test('waits for required chunks and incrementally applies streaming work', async () => {
  let checks = 0;
  const rig = createHarness({
    streamer: {
      isReady: () => ++checks >= 3,
      apply: (count) => rig.calls.push(['apply', count]),
    },
  });
  await rig.waitForWorld(123, 50, 300, 5000);
  assert.equal(checks, 3);
  assert.equal(rig.calls.filter(([name]) => name === 'apply').length, 2);
  assert.deepEqual(rig.calls.find(([name]) => name === 'sleep'), ['sleep', 16]);
});

test('warns and returns when streaming exceeds its timeout', async () => {
  let clock = 0;
  const rig = createHarness({
    streamer: { isReady: () => false, apply: () => rig.calls.push('apply') },
    now: () => { clock += 10; return clock; },
  });
  await rig.waitForWorld(1, 600, 1500, 5);
  assert.equal(rig.calls.filter((call) => call === 'apply').length, 1);
  assert.ok(rig.calls.some((call) => call[0] === 'log' && /timed out/.test(call[1])));
});

test('compiles, warms, renders, restores state, and submits the warm-up frame', async () => {
  const mesh = { isLight: false, visible: false, frustumCulled: true };
  const rig = createHarness({
    scene: { traverse: (callback) => callback(mesh) },
  });
  await rig.warmUp();
  assert.equal(mesh.visible, false);
  assert.equal(mesh.frustumCulled, true);
  assert.equal(rig.calls.filter((call) => call === 'render').length, 2);
  assert.ok(rig.calls.some((call) => call[0] === 'warmup' && call[1] === true));
  assert.ok(rig.calls.some((call) => call[0] === 'warmup' && call[1] === false));
  assert.ok(rig.calls.includes('refresh'));
  assert.ok(rig.calls.includes('submitted'));
});

test('dispose cancels pending one-shot rendering and prevents later callbacks', async () => {
  const rig = createHarness();
  let callback;
  let activeLoop;
  rig.dependencies.renderer.setAnimationLoop = (next) => { callback = next; activeLoop = next; };
  const pending = rig.renderOnce();
  const rejected = assert.rejects(pending, /disposed before warm-up completed/);
  const staleCallback = callback;
  rig.dispose();
  staleCallback();
  assert.equal(activeLoop, null);
  assert.equal(rig.calls.includes('render'), false);
  await rejected;
  await assert.rejects(rig.renderOnce(), /render bootstrap is disposed/);
  rig.dispose();
});

test('does not continue warm-up after disposal while compilation is pending', async () => {
  let finishCompile;
  const rig = createHarness({
    post: { scenePass: { compileAsync: () => new Promise((resolve) => { finishCompile = resolve; }) } },
  });
  const warming = rig.warmUp();
  rig.dispose();
  finishCompile();
  await assert.rejects(warming, /render bootstrap is disposed/);
  assert.equal(rig.calls.some((call) => Array.isArray(call) && call[0] === 'stage'), false);
  assert.equal(rig.calls.includes('render'), false);
});

test('stops waiting for the world after disposal once a sleep resolves', async () => {
  let finishSleep;
  let applies = 0;
  const rig = createHarness({
    streamer: { isReady: () => false, apply: () => applies++ },
    sleep: () => new Promise((resolve) => { finishSleep = resolve; }),
  });
  const waiting = rig.waitForWorld(5);
  assert.equal(applies, 1);
  const rejected = assert.rejects(waiting, /render bootstrap is disposed/);
  rig.dispose();
  finishSleep();
  await rejected;
  assert.equal(applies, 1);
});

test('restores scene and module warm-up flags when the first render throws', async () => {
  const mesh = { isLight: false, visible: false, frustumCulled: true };
  const rig = createHarness({
    scene: { traverse: (callback) => callback(mesh) },
    render: () => { throw new Error('render failed'); },
  });
  await assert.rejects(rig.warmUp(), /render failed/);
  assert.equal(mesh.visible, false);
  assert.equal(mesh.frustumCulled, true);
  assert.ok(rig.calls.some((call) => call[0] === 'warmup' && call[1] === false));
});
