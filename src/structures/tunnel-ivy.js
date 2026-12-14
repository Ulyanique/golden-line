import * as THREE from 'three/webgpu';
import { Writer } from './writer.js';
import { hashFloat } from '../core/rng.js';
import { FRONT, BACK } from './tunnel-settings.js';

/** Creepers spilling over the parapet and down the pilasters, and scrub crowding the top of the face. */
export function* buildIvy(helpers, seg, zp, out, zRef, P, horizon, faces) {
  const w = new Writer({ aLeaf: 2 });
  let n = 0;
  const rand = () => hashFloat(++n, out > 0 ? 7 : 3, seg.seed & 0xffff);
  const gauss = () => rand() + rand() + rand() - 1.5;
  const card = (u, v, ww, size, tint, tiltU, tiltV, roll) => {
    const normal = new THREE.Vector3(tiltU, tiltV, 1).normalize();
    const right = new THREE.Vector3(1, 0, 0).addScaledVector(normal, -normal.x).normalize();
    const up = new THREE.Vector3().crossVectors(normal, right);
    const c = Math.cos(roll), s = Math.sin(roll);
    const ax = right.clone().multiplyScalar(c).addScaledVector(up, s).multiplyScalar(size / 2);
    const ay = up.clone().multiplyScalar(c).addScaledVector(right, -s).multiplyScalar(size / 2);
    const corner = (i, j) => P(u + ax.x * i + ay.x * j, v + ax.y * i + ay.y * j, ww + ax.z * i + ay.z * j);
    const nn = [normal.x, normal.y, normal.z * out];
    w.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), nn, [[0, 0], [1, 0], [1, 1], [0, 1]], { aLeaf: [tint, horizon] });
  };
  const clump = (u, v, ww, ru, rv, count, tint) => {
    for (let i = 0; i < count; i++) {
      const du = gauss() * ru, dv = gauss() * rv;
      const depth = Math.max(0, 1 - Math.hypot(du / (ru * 1.4), dv / (rv * 1.4)));
      card(u + du, v + dv, ww + depth * 0.34 + rand() * 0.14, 0.36 + rand() * 0.42, tint + (rand() - 0.5) * 0.5,
        (rand() - 0.5) * 1.3, (rand() - 0.28) * 1.1, (rand() - 0.5) * 1.8);
    }
  };
  /** A loose spray of small leaves: for growth the exit shot passes close by, where `clump` reads as a ball. */
  const spray = (u, v, ww, ru, rv, count, tint) => {
    for (let i = 0; i < count; i++) {
      card(u + gauss() * ru, v + gauss() * rv, ww + gauss() * ru * 1.8 + rand() * 0.1, 0.13 + rand() * 0.17, tint + (rand() - 0.5) * 0.5,
        (rand() - 0.5) * 1.9, (rand() - 0.3) * 1.6, (rand() - 0.5) * 3);
    }
  };
  const heavy = rand() < 0.5 ? -1 : 1;
  // a curtain of ivy climbing one pilaster, thinner growth on the other
  for (let k = 0; k < 16; k++) {
    const v = 5.5 + k * 0.55;
    clump(heavy * (8.5 + gauss() * 0.5 + Math.sin(k * 0.9) * 0.35), v, FRONT + 0.66, 0.5 + 0.25 * Math.sin(k * 1.7), 0.4, 24, 0.35 + rand() * 0.3);
  }
  clump(heavy * 7.5, 13.7, FRONT + 0.8, 0.8, 0.35, 50, 0.55);
  clump(heavy * 9.3, 12.8, FRONT + 0.3, 0.7, 0.9, 60, 0.4);
  clump(-heavy * 9.2, 10.6, FRONT + 0.35, 0.65, 1.0, 55, 0.3);
  yield;
  // trails hanging over the coping
  for (let t = 0; t < 11; t++) {
    const u = (rand() - 0.5) * 19;
    if (Math.abs(u) < 2.4) continue;
    const len = 0.7 + rand() * 2.1;
    for (let v = 13.28; v > 13.28 - len; v -= 0.24) {
      clump(u + gauss() * 0.14 + Math.sin(v * 2.1 + t) * 0.12, v, FRONT + (v > 12.9 ? 0.24 : v > 11 ? 0.04 : 0.62), 0.17, 0.1, 4, 0.5);
    }
  }
  // scrub and bramble standing along the top of the wall, hiding the edge where the hill begins
  for (let u = -11.5; u <= 11.5; u += 0.75) {
    const size = 0.45 + rand() * 0.75;
    if (Math.abs(u) < 2.2) continue;
    clump(u + gauss() * 0.2, 12.7 + rand() * 0.55 + size * 0.3, BACK - 0.55 - rand() * 0.5, size * 0.62, size * 0.42, Math.round(12 + size * 12), 0.15 + rand() * 0.6);
  }
  yield;
  // small ferns rooted in a few joints of the pitching, lying close against the slope
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const ww = 0.8 + rand() * 14, u = 3.8 + rand() * 5.4;
      const z = zp + out * ww;
      const limit = 11.3 - 10.2 * Math.min(1, Math.max(0, ww / 18.5)) ** 0.9;
      const height = (uu) => helpers.terrain.height(helpers.track.X(z) + s * uu, z) - helpers.track.Y(z);
      const v = height(u) + 0.25;
      if (v > limit - 0.4) continue;
      const slope = (height(u + 0.4) - height(u - 0.4)) / 0.8;
      const sprigs = 3 + Math.floor(rand() * 6);
      for (let k = 0; k < sprigs; k++) {
        const du = gauss() * 0.22;
        card(s * (u + du), v + du * slope + 0.05 + rand() * 0.08, ww + gauss() * 0.3, 0.16 + rand() * 0.2,
          0.45 + rand() * 0.6, -s * (0.8 + rand() * 0.8), 0.9 + rand() * 0.6, (rand() - 0.5) * 3);
      }
    }
  }
  // along the copings of the wing walls
  for (const s of [-1, 1]) {
    for (let ww = 1.5; ww < 15; ww += 1.6) {
      if (rand() < 0.35) continue;
      const z = zp + out * ww;
      const limit = 11.3 - 10.2 * Math.min(1, Math.max(0, ww / 18.5)) ** 0.9;
      let u = 3.6;
      while (u < 10.2 && helpers.terrain.height(helpers.track.X(z) + s * u, z, false) - helpers.track.Y(z) < limit) u += 0.5;
      const tone = 0.15 + rand() * 0.5;
      for (let k = 0; k < 3; k++) {
        spray(s * (u + 0.5) + gauss() * 0.3, limit + 0.2 + rand() * 0.16, ww + gauss() * 0.9,
          0.14 + rand() * 0.18, 0.06 + rand() * 0.08, 5 + Math.floor(rand() * 8), tone);
      }
    }
  }
  // curtains of ivy slumping over those copings and creeping down the stonework, broad at the head and
  // tailing away, with brambles heaped on top that overhang the cutting
  for (const s of [-1, 1]) {
    yield;
    const face = faces[s];
    for (let ww = 1.1 + rand(); ww < Math.min(17, face.last - 1); ww += 1.5 + rand() * 2.1) {
      if (face.length(ww) < 1.4) continue;
      const slope = face.length(ww);
      const drop = Math.min(slope * 0.72, 0.9 + rand() * rand() * 4.6);
      const tint = 0.2 + rand() * 0.65;
      for (let down = 0; down < drop; down += 0.26) {
        const t = down / drop;
        const p = face.at(ww + Math.sin(down * 2.3 + ww) * 0.22 + gauss() * 0.1, 1 - down / slope);
        const spread = (1 - t * 0.75) * (0.46 + 0.26 * Math.sin(down * 3.1 + ww * 2));
        // thin and ragged at the head, where too many leaves in one place bunch into a ball
        const leaves = Math.round(8 * (1 - t * 0.55) * Math.min(1, 0.25 + down * 0.7));
        for (let k = 0; k < leaves; k++) {
          const across = gauss() * spread, out2 = 0.08 + rand() * 0.14;
          card(p.u + p.nu * out2, p.v + p.nv * out2 + gauss() * 0.1, p.ww + across, 0.15 + rand() * 0.22 * (1 - t * 0.4),
            tint + (rand() - 0.5) * 0.4, p.nu * (1.6 + rand()), p.nv * (1.2 + rand()), (rand() - 0.5) * 2.4);
        }
      }
      if (rand() < 0.62) {
        // a few loose sprays along the lip, each trailing over the edge: never one round bush
        const lip = face.at(ww, 1);
        for (let k = 0; k < 3; k++) {
          const along = ww + gauss() * 1.3, hang = rand() * 0.45;
          spray(lip.u - s * (0.02 + hang * 0.2), lip.v + 0.1 + rand() * 0.12 - hang * 0.3, along,
            0.1 + rand() * 0.14, 0.05 + rand() * 0.07, 4 + Math.floor(rand() * 7), tint * 0.6);
        }
      }
    }
  }
  yield;
  return w.geometry();
}

