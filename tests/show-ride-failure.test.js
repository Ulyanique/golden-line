import test from 'node:test';
import assert from 'node:assert/strict';
import { showRideFailure } from '../src/app/show-ride-failure.js';

test('presents a useful WebGPU failure message and treats error content as text', () => {
  const calls = [];
  const paragraph = { textContent: '' };
  const box = {
    id: '', innerHTML: '',
    querySelector: (selector) => { calls.push(['query', selector]); return paragraph; },
  };
  const error = new Error('<img src=x onerror=alert(1)>');
  const document = {
    createElement: (tag) => { calls.push(['create', tag]); return box; },
    body: { appendChild: (node) => calls.push(['append', node]) },
  };
  const logger = { error: (value) => calls.push(['error', value]) };
  assert.equal(showRideFailure(error, { document, logger }), box);
  assert.equal(box.id, 'failure');
  assert.match(box.innerHTML, /This ride needs WebGPU/);
  assert.equal(paragraph.textContent, `${error.message} Use a current Chrome or Edge with hardware acceleration switched on.`);
  assert.equal(calls.at(-1)[0], 'append');
});
