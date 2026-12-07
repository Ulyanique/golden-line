import test from 'node:test';
import assert from 'node:assert/strict';
import { createDisposalStack } from '../src/app/disposal-stack.js';

test('disposes registered resources once in reverse acquisition order', () => {
  const calls = [];
  const stack = createDisposalStack();
  stack.add(() => calls.push('renderer'));
  stack.add(() => calls.push('viewport'));
  stack.add(() => calls.push('streamer'));
  stack.dispose();
  stack.dispose();
  assert.equal(stack.disposed, true);
  assert.deepEqual(calls, ['streamer', 'viewport', 'renderer']);
});

test('continues cleanup after errors and immediately disposes resources added late', () => {
  const calls = [];
  const errors = [];
  const stack = createDisposalStack({ onError: (error) => errors.push(error.message) });
  stack.add(() => calls.push('first'));
  stack.add(() => { throw new Error('cleanup broke'); });
  stack.add(() => calls.push('last'));
  stack.dispose();
  stack.add(() => calls.push('late'));
  assert.deepEqual(calls, ['last', 'first', 'late']);
  assert.deepEqual(errors, ['cleanup broke']);
});
