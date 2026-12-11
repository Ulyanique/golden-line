import test from 'node:test';
import assert from 'node:assert/strict';
import { meanMetric, summarizeSamples, worstFrames } from '../src/app/performance.js';

const samples = [
  { interval: 10, cpu: 2, gpu: 1, shot: 'drone' },
  { interval: 22, cpu: 4, gpu: 3, shot: 'bridge', cut: true },
  { interval: 40, cpu: 8, gpu: 6, shot: 'bridge' },
];

test('summarizes pacing, CPU and GPU samples', () => {
  assert.deepEqual(summarizeSamples(samples), {
    frames: 3, p50: 22, p95: 40, p99: 40, max: 40,
    over20: 2, over34: 1, cpu95: 8, gpu50: 3, gpu95: 6,
  });
});

test('reports frame means and worst frames', () => {
  assert.equal(meanMetric(samples, 'cpu'), '4.67');
  assert.deepEqual(worstFrames(samples, 2), [
    { i: 2, ms: 40, cpu: 8, shot: 'bridge', cut: false },
    { i: 1, ms: 22, cpu: 4, shot: 'bridge', cut: true },
  ]);
});

test('empty measurement sets produce finite zero summaries', () => {
  const summary = summarizeSamples([]);
  assert.equal(summary.frames, 0);
  assert.equal(summary.max, 0);
  assert.equal(summary.gpu95, 0);
  assert.equal(meanMetric([], 'cpu'), '0.00');
});
