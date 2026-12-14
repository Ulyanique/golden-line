import test from 'node:test';
import assert from 'node:assert/strict';
import { COACH } from '../src/train/consist.js';
import { createSaloonBakeInputs } from '../src/train/saloon-bake-layout.js';

const layout = {
  bays: COACH.windowCentres,
  seatX: COACH.seatCentreX,
  seatZ: COACH.seatOffsetZ,
  floor: COACH.floorY,
  tableTop: COACH.floorY + 0.72,
  topX0: 0.47,
  topX1: COACH.innerHalf - 0.012,
  lampX: 1.16,
  pillars: [-5.25, -3.15, -1.05, 1.05, 3.15, 5.25],
};

test('saloon bake layout emits the expected seat, table and lamp occluders and light samples', () => {
  const { boxes, lamps } = createSaloonBakeInputs(layout);
  assert.equal(boxes.length, 20 * layout.bays.length + 2);
  assert.equal(lamps.length, 2 * (layout.bays.length + layout.pillars.length) + layout.pillars.length);
  assert.ok(boxes.every((box) => box.length === 6 && box.every(Number.isFinite)));
  assert.ok(lamps.every((lamp) => Object.values(lamp).filter((value) => typeof value === 'number').every(Number.isFinite)));
  assert.equal(lamps.filter((lamp) => lamp.shade).length, COACH.windowCentres.length * 2);
  assert.equal(lamps.filter((lamp) => lamp.down).length, layout.pillars.length);
});

test('occluder boxes are mirrored across the aisle while preserving their vertical and longitudinal bounds', () => {
  const { boxes } = createSaloonBakeInputs(layout);
  const half = boxes.length / 2;
  for (let i = 0; i < half; i++) {
    const [ax0, ay0, az0, ax1, ay1, az1] = boxes[i];
    const [bx0, by0, bz0, bx1, by1, bz1] = boxes[i + half];
    assert.deepEqual([bx0, by0, bz0, bx1, by1, bz1], [-ax1, ay0, az0, -ax0, ay1, az1]);
  }
});
