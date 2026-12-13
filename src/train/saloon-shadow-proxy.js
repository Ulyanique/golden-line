import * as THREE from 'three/webgpu';
import { Part, slab, cyl, lathe, rodBetween, sphere, extrude, extrudeSide, Bucket } from './geo.js';
import { COACH } from './consist.js';

const FLOOR = COACH.floorY;
const SEAT_X = COACH.seatCentreX, SEAT_Z = COACH.seatOffsetZ;
const TABLE_TOP = FLOOR + 0.72;
const LAMP_X = 1.16;
const BAYS = COACH.windowCentres;

/** What casts the furniture's shadows: a few hundred triangles standing in for half a million. */
export function createSaloonShadowProxy() {
  const b = new Bucket({});
  const chair = new Part();
  chair.append(slab(-0.3, 0.3, 0.13, 0.43, -0.245, 0.24));
  chair.append(extrude([[-0.268, 0.42], [0.268, 0.42], [0.268, 1.03], [0.19, 1.082], [0, 1.108], [-0.19, 1.082], [-0.268, 1.03]], 0.05).at(0, 0, -0.234));
  for (const s of [1, -1]) {
    const wing = extrudeSide([[-0.262, 0.62], [-0.09, 0.66], [-0.062, 0.84], [-0.14, 1.0], [-0.22, 1.055], [-0.262, 1.055]], 0.29, 0.326);
    chair.append(s > 0 ? wing : wing.mirrorX());
    chair.append(cyl(0.042, 0.43, 8, 'z').at(s * 0.31, 0.605, 0.01));
    chair.append(slab(s * 0.285, s * 0.33, 0.42, 0.6, -0.23, 0.22));
  }
  const matrix = new THREE.Matrix4();
  for (const s of [1, -1]) {
    for (const zk of BAYS) {
      for (const turned of [false, true]) {
        matrix.makeRotationY(turned ? Math.PI : 0).setPosition(s * SEAT_X, FLOOR, zk + (turned ? SEAT_Z : -SEAT_Z));
        b.add(chair.clone().apply(matrix));
      }
      b.add(slab(s * 0.5, s * 1.29, TABLE_TOP - 0.03, TABLE_TOP - 0.012, zk - 0.265, zk + 0.265));
      b.add(rodBetween([s * 0.9, FLOOR, zk], [s * 0.9, TABLE_TOP - 0.03, zk], 0.026, 6));
      b.add(lathe([[0.1, 0.255], [0.048, 0.378]], 12).at(s * LAMP_X, TABLE_TOP + 0.006, zk));
      b.add(rodBetween([s * LAMP_X, TABLE_TOP, zk], [s * LAMP_X, TABLE_TOP + 0.27, zk], 0.008, 4));
      b.add(cyl(0.062, 0.012, 10).at(s * LAMP_X, TABLE_TOP + 0.012, zk));
      b.add(sphere(0.048, 8, 6).at(s * 0.96, TABLE_TOP + 0.062, zk - 0.04));
      b.add(cyl(0.028, 0.045, 8).at(s * 0.59, TABLE_TOP + 0.032, zk + 0.055));
    }
    for (const x of [1.045, 1.17]) b.add(rodBetween([s * x, 3.105, -7.45], [s * x, 3.105, 7.45], 0.01, 4));
    for (let z = -7.4; z <= 7.41; z += 0.23) b.add(rodBetween([s * 1.3, 3.11, z], [s * 1.045, 3.103, z], 0.006, 3));
  }
  for (const [s, z, len] of [[1, 1.62, 0.46], [1, -3.55, 0.5], [-1, 0.55, 0.58], [-1, 2.55, 0.38], [-1, -2.2, 0.46], [1, 4.7, 0.42]]) {
    b.add(slab(s * 1.08, s * 1.26, 3.14, 3.22, z - len / 2, z + len / 2));
  }
  return b.build();
}

