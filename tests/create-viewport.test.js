import test from 'node:test';
import assert from 'node:assert/strict';
import { createViewport } from '../src/app/create-viewport.js';

function fakeThree() {
  return {
    Scene: class Scene {},
    PerspectiveCamera: class PerspectiveCamera {
      constructor(fov, aspect, near, far) {
        Object.assign(this, { fov, aspect, near, far, updateCount: 0, enabledLayers: [] });
        this.layers = { enable: (layer) => this.enabledLayers.push(layer) };
      }
      updateProjectionMatrix() { this.updateCount++; }
    },
  };
}

test('initializes scene/camera and resizes drawing buffer and projection', () => {
  let size = { width: 1280, height: 720 };
  const listeners = new Map();
  const calls = [];
  const renderer = {
    setPixelRatio: (value) => calls.push(['pixelRatio', value]),
    setSize: (width, height) => calls.push(['size', width, height]),
  };
  const viewport = createViewport({
    THREE: fakeThree(), renderer, noReflectLayer: 8,
    pixelRatioFor: (width, height) => { calls.push(['ratioFor', width, height]); return 1.5; },
    getSize: () => size,
    addListener: (type, listener) => listeners.set(type, listener),
    removeListener: (type, listener) => calls.push(['removeListener', type, listeners.get(type) === listener]),
  });
  assert.equal(viewport.camera.fov, 40);
  assert.equal(viewport.camera.aspect, 1280 / 720);
  assert.deepEqual(viewport.camera.enabledLayers, [8]);
  assert.equal(viewport.camera.updateCount, 1);
  assert.deepEqual(calls.slice(0, 3), [
    ['ratioFor', 1280, 720], ['pixelRatio', 1.5], ['size', 1280, 720],
  ]);

  size = { width: 900, height: 900 };
  let cameraChanged = 0;
  viewport.onResize(() => cameraChanged++);
  listeners.get('resize')();
  assert.equal(viewport.camera.aspect, 1);
  assert.equal(viewport.camera.updateCount, 2);
  assert.equal(cameraChanged, 1);
  assert.ok(calls.some((call) => call[0] === 'size' && call[1] === 900 && call[2] === 900));

  viewport.dispose();
  const resizeCallsAtDisposal = calls.length;
  listeners.get('resize')();
  viewport.resize();
  viewport.onResize(() => { throw new Error('disposed viewport must not invoke callbacks'); });
  assert.equal(calls.length, resizeCallsAtDisposal);
  assert.ok(calls.some(([name, type, same]) => name === 'removeListener' && type === 'resize' && same));
  viewport.dispose();
  assert.equal(calls.filter(([name]) => name === 'removeListener').length, 1);
});

test('allows clearing the post-resize callback without removing resize handling', () => {
  let listener;
  let cameraChanged = 0;
  const viewport = createViewport({
    THREE: fakeThree(), renderer: { setPixelRatio() {}, setSize() {} }, noReflectLayer: 1,
    pixelRatioFor: () => 1, getSize: () => ({ width: 1, height: 1 }),
    addListener: (_type, callback) => { listener = callback; }, removeListener() {},
  });
  viewport.onResize(() => cameraChanged++);
  viewport.onResize(null);
  listener();
  assert.equal(viewport.camera.updateCount, 2);
  assert.equal(cameraChanged, 0);
});
