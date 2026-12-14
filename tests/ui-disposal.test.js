import test from 'node:test';
import assert from 'node:assert/strict';
import { createControls } from '../src/ui/controls.js';
import { createHud } from '../src/ui/hud.js';

class FakeTarget {
  listeners = new Map();
  addEventListener(type, callback, options = {}) {
    const entries = this.listeners.get(type) || new Set();
    entries.add(callback);
    this.listeners.set(type, entries);
    options.signal?.addEventListener('abort', () => entries.delete(callback), { once: true });
  }
  dispatch(type, event = {}) {
    for (const callback of this.listeners.get(type) || []) callback(event);
  }
  get listenerCount() { return [...this.listeners.values()].reduce((sum, entries) => sum + entries.size, 0); }
}

class FakeElement extends FakeTarget {
  constructor() {
    super();
    this.children = new Map();
    this.removed = false;
    this.dataset = {};
    this.style = { setProperty() {} };
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  querySelector(selector) {
    if (!this.children.has(selector)) this.children.set(selector, new FakeElement());
    return this.children.get(selector);
  }
  appendChild(node) { this.children.set(node.id || String(this.children.size), node); }
  setAttribute() {}
  blur() {}
  remove() { this.removed = true; }
}

function fakeDocument() {
  const document = new FakeTarget();
  document.pointerLockElement = null;
  document.body = new FakeElement();
  document.body.classList = {
    add() {}, toggle() {},
    removed: [],
    remove(...names) { this.removed.push(...names); },
  };
  document.createElement = () => new FakeElement();
  document.exitPointerLock = () => { document.pointerLockElement = null; };
  return document;
}

test('dispose unregisters keyboard and pointer handlers and clears held throttle', () => {
  const target = new FakeTarget();
  const document = fakeDocument();
  const element = new FakeElement();
  const controls = createControls({
    element, hud: false, documentRef: document, eventTarget: target,
    onGesture() {}, onSelect() {}, onCab: () => false, onDirector() {}, onMute: () => false,
    onLook() {}, isDirector: () => false, isPhoto: () => false, onPhoto() {}, onLeavePhoto() {},
  });
  target.dispatch('keydown', { code: 'KeyW', ctrlKey: false, metaKey: false, altKey: false, repeat: false });
  assert.equal(controls.throttle, 1);
  controls.dispose();
  assert.equal(controls.throttle, 0);
  assert.equal(target.listenerCount, 0);
  assert.equal(element.listenerCount, 0);
  assert.equal(document.listenerCount, 0);
  target.dispatch('keydown', { code: 'KeyW', ctrlKey: false, metaKey: false, altKey: false, repeat: false });
  assert.equal(controls.throttle, 0);
});

test('dispose clears HUD timers/classes and unregisters its pointer/button listeners', () => {
  const target = new FakeTarget();
  const document = fakeDocument();
  const hud = createHud({
    enabled: true, world: {}, read: () => ({}), inCab: () => false, topSpeed: 36, trainLength: 100,
    sound: { state: () => 'waiting', toggle() {} }, onGesture() {},
    documentRef: document, eventTarget: target, matchMediaRef: () => ({ matches: false }),
  });
  const appended = [...document.body.children.values()];
  assert.equal(target.listenerCount, 1);
  hud.setPhoto(true);
  assert.equal(hud.photo, true);
  hud.dispose();
  assert.equal(target.listenerCount, 0);
  assert.equal(hud.photo, true);
  assert.deepEqual(document.body.classList.removed, ['gl-idle', 'photo', 'gl-idle']);
  assert.equal(appended.length, 3);
  assert.ok(appended.every((node) => node.removed));
  assert.ok(appended[1].querySelector('.gl-photo').listenerCount === 0);
  assert.ok(appended[1].querySelector('.gl-sound').listenerCount === 0);
});
