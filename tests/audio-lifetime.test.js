import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudioLifetime } from '../src/audio/lifetime.js';

function makeTimers() {
  let next = 1;
  const timers = new Map();
  return {
    timers,
    schedule(callback, delay) { const id = next++; timers.set(id, { callback, delay }); return id; },
    cancel(id) { timers.delete(id); },
    fire(id) { const timer = timers.get(id); timers.delete(id); timer?.callback(); },
  };
}

test('clears scheduled audio work and aborts its listener signal exactly once', () => {
  const clock = makeTimers();
  const lifetime = createAudioLifetime({ schedule: clock.schedule, cancel: clock.cancel });
  let ran = 0;
  const timerA = lifetime.later(() => ran++, 30);
  const timerB = lifetime.later(() => ran++, 90);
  let aborted = 0;
  lifetime.signal.addEventListener('abort', () => aborted++);

  lifetime.clear(timerA);
  assert.equal(clock.timers.has(timerA), false);
  assert.equal(clock.timers.has(timerB), true);
  const lateCallback = clock.timers.get(timerB).callback;
  lifetime.dispose();
  lifetime.dispose();
  clock.fire(timerB);
  lateCallback();
  assert.equal(clock.timers.size, 0);
  assert.equal(ran, 0);
  assert.equal(aborted, 1);
  assert.equal(lifetime.disposed, true);
});

test('does not schedule or run audio work after disposal', () => {
  const clock = makeTimers();
  const lifetime = createAudioLifetime({ schedule: clock.schedule, cancel: clock.cancel });
  lifetime.dispose();
  assert.equal(lifetime.later(() => assert.fail('must not run'), 1), 0);
  assert.equal(clock.timers.size, 0);
  lifetime.clear(99);
});
