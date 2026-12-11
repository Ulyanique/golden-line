import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocomotivePose } from '../src/effects/plume-pose.js';

const spec = { length: 13.6, pivotFront: 2.9, pivotRear: 10.2 };

function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vector(p, key) { return [p[`${key}x`], p[`${key}y`], p[`${key}z`]]; }

test('interpolates locomotive pose from two track frames and reuses the same output object', () => {
  const queried = [];
  const track = { frameAt(s, out) {
    queried.push(s);
    Object.assign(out, { x: 0.1 * s, y: 0.02 * s, z: s });
  } };
  const { poseAt } = createLocomotivePose(track, spec);
  const pose = poseAt(100);
  const fraction = (spec.length / 2 - spec.pivotFront) / (spec.pivotRear - spec.pivotFront);
  assert.deepEqual(queried, [100 - spec.pivotFront, 100 - spec.pivotRear]);
  assert.ok(Math.abs(pose.z - (100 - spec.pivotFront + (100 - spec.pivotRear - (100 - spec.pivotFront)) * fraction)) < 1e-12);
  assert.equal(poseAt(120), pose);
  assert.deepEqual(queried.slice(2), [120 - spec.pivotFront, 120 - spec.pivotRear]);
});

test('builds a unit orthogonal locomotive frame and applies local anchor offsets', () => {
  const track = { frameAt(s, out) { Object.assign(out, { x: s * 0.2, y: s * 0.05, z: s }); } };
  const { poseAt, anchorAt } = createLocomotivePose(track, spec);
  const pose = poseAt(40);
  const forward = vector(pose, 'f'), lateral = vector(pose, 'l'), up = vector(pose, 'u');
  for (const axis of [forward, lateral, up]) assert.ok(Math.abs(Math.hypot(...axis) - 1) < 1e-12);
  assert.ok(Math.abs(dot(forward, lateral)) < 1e-12);
  assert.ok(Math.abs(dot(forward, up)) < 1e-12);
  assert.ok(Math.abs(dot(lateral, up)) < 1e-12);

  const anchor = anchorAt(pose, [1, 2, 3]);
  assert.deepEqual(anchor, [
    pose.x + pose.lx + 2 * pose.ux + 3 * pose.fx,
    pose.y + pose.ly + 2 * pose.uy + 3 * pose.fy,
    pose.z + pose.lz + 2 * pose.uz + 3 * pose.fz,
  ]);
  assert.equal(anchorAt(pose, [0, 0, 0]), anchor);
});
