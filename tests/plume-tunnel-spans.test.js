import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlumeTunnelSpans } from '../src/effects/plume-tunnel-spans.js';

function setup() {
  const requests = [], tunnelQueries = [], arcQueries = [];
  const layout = { inRange: (a, b) => {
    requests.push([a, b]);
    return [{ type: 'tunnel', id: 1 }, { type: 'field' }, { type: 'tunnel', id: 2 }];
  } };
  const terrain = { tunnelSpan: (segment) => {
    tunnelQueries.push(segment.id);
    return segment.id === 1 ? [100, 180] : [400, 520];
  } };
  const track = { sOfZ: (z) => { arcQueries.push(z); return z * 1.2; } };
  return { spans: createPlumeTunnelSpans({ layout, terrain, track }), requests, tunnelQueries, arcQueries };
}

test('refresh caches tunnel intervals and records their arc-length exit positions', () => {
  const { spans, requests, tunnelQueries, arcQueries } = setup();
  assert.equal(spans.spanAt(150), null);
  spans.refresh(200);
  assert.deepEqual(requests, [[-700, 900]]);
  assert.deepEqual(tunnelQueries, [1, 2]);
  assert.deepEqual(arcQueries, [180, 520]);
  assert.deepEqual(spans.spanAt(150), [100, 180, 216]);
  assert.equal(spans.spanAt(300), null);
  assert.deepEqual(spans.spanAt(95, 6), [100, 180, 216]);
});

test('refresh skips nearby positions but rebuilds once the 60-metre cache window is crossed', () => {
  const { spans, requests } = setup();
  spans.refresh(0);
  spans.refresh(59.999);
  assert.equal(requests.length, 1);
  spans.refresh(60);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1], [-840, 760]);
});
