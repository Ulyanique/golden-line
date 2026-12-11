import test from 'node:test';
import assert from 'node:assert/strict';
import { createDisposalStack } from '../src/app/disposal-stack.js';

test('disposes registered resources once in reverse acquisition order', () => {
  const calls = [];
  const stack = createDisposalStack();
  stack.add(() => calls.push('first'));
  stack.add(() => calls.push('second'));
  stack.add(null);
  stack.add(() => calls.push('third'));
  stack.dispose();
  stack.dispose();
  assert.deepEqual(calls, ['third', 'second', 'first']);
  assert.equal(stack.disposed, true);
});

test('continues cleanup after errors and immediately disposes resources added late', () => {
  const calls = [];
  const errors = [];
  const stack = createDisposalStack({ onError: (error) => errors.push(error.message) });
  stack.add(() => calls.push('first'));
  stack.add(() => { throw new Error('cleanup failed'); });
  stack.add(() => calls.push('last'));
  stack.dispose();
  stack.add(() => calls.push('late'));
  assert.deepEqual(calls, ['last', 'first', 'late']);
  assert.deepEqual(errors, ['cleanup failed']);
});

test('contains reporter exceptions during cleanup and late disposal', () => {
  const calls = [];
  let reports = 0;
  const stack = createDisposalStack({ onError: () => { reports++; throw new Error('reporter failed'); } });
  stack.add(() => calls.push('before'));
  stack.add(() => { throw new Error('cleanup error'); });
  stack.add(() => calls.push('after'));
  assert.doesNotThrow(() => stack.dispose());
  assert.deepEqual(calls, ['after', 'before']);
  assert.equal(reports, 1);
  assert.doesNotThrow(() => stack.add(() => { throw new Error('late error'); }));
  assert.equal(reports, 2);
});
