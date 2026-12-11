import * as THREE from 'three/webgpu';
import { Writer } from './writer.js';
import { hashFloat } from '../core/rng.js';
import { COLUMNS } from '../world/chunk.js';
import { createDrawnGround } from './tunnel-geometry.js';
import { skyline } from './tunnel-banks.js';

const copingAt = (ww) => (ww < 19.6 ? 11.3 - 10.2 * Math.min(1, Math.max(0, ww / 18.5)) ** 0.9 : -9);

/**
 * Brambles, hazel and birch scrub heaped over the cutting: lumpy mounds of small leaf sprays, green, going
 * to gold and rust. None stands close by where the exit shot swings out on the sun side.
 */
export function* buildScrub(helpers, seg, zp, out, zRef, P) {
  const w = new Writer({ aLeaf: 2 });
  const ground = createDrawnGround(helpers, COLUMNS);
  const skyAt = skyline(helpers, zp, out);
  yield;
  let n = 0;
  const rand = () => hashFloat(++n, out > 0 ? 61 : 53, seg.seed & 0xffff);
  const normal = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), world = new THREE.Vector3(0, 1, 0);
  const leaf = [0, 0];
  const vals = { aLeaf: leaf };
  /** A card of leaves at (u, v, ww) facing (nu, nv, nw) in (lateral, height, out) terms. */
  const card = (u, v, ww, size, nu, nv, nw, roll) => {
    normal.set(nu, nv, nw).normalize();
    right.crossVectors(world, normal);
    if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
    right.normalize();
    up.crossVectors(normal, right);
    const c = Math.cos(roll) * size * 0.5, s = Math.sin(roll) * size * 0.5;
    const ax = right.x * c + up.x * s, ay = right.y * c + up.y * s, aw = right.z * c + up.z * s;
    const bx = up.x * c - right.x * s, by = up.y * c - right.y * s, bw = up.z * c - right.z * s;
    const nn = [normal.x, normal.y, normal.z * out];
    w.quad(P(u - ax - bx, v - ay - by, ww - aw - bw), P(u + ax - bx, v + ay - by, ww + aw - bw), P(u + ax + bx, v + ay + by, ww + aw + bw),
      P(u - ax + bx, v - ay + by, ww - aw + bw), nn, [[0, 0], [1, 0], [1, 1], [0, 1]], vals);
  };
  const COUNT = out > 0 ? 110 : 30;
  for (let i = 0; i < COUNT; i++) {
    if (i % 2) yield;
    const s = rand() < 0.5 ? -1 : 1;
    const ww = 9 + rand() * 40, u = 4.4 + rand() * 7;
    if (out > 0 && s > 0 && ww > 31 && u < 9) continue;
    const base = ground(s * u, zp + out * ww);
    if (base < -0.4 || base < copingAt(ww) + 0.25) continue;
    const slope = (ground(s * (u + 0.5), zp + out * ww) - ground(s * (u - 0.5), zp + out * ww));
    const radius = 0.3 + rand() * rand() * 0.8;
    // green, with drifts already turning
    const turn = Math.sin(ww * 0.43 + s * 1.7) + (rand() - 0.5) * 1.1;
    const tone = turn > 0.95 ? 1.25 + rand() * 0.5 : turn > 0.35 ? 0.75 + rand() * 0.3 : 0.05 + rand() * 0.4;
    leaf[1] = skyAt(ww);
    const lobes = 3 + Math.floor(rand() * 3);
    for (let lobe = 0; lobe < lobes; lobe++) {
      const lu = s * u + (rand() - 0.5) * radius * 1.7, lw = ww + (rand() - 0.5) * radius * 2.2;
      const r = radius * (0.45 + rand() * 0.45);
      const lv = base + (lu - s * u) * s * slope + r * (0.35 + rand() * 0.55);
      const leaves = Math.round(14 + r * 34);
      for (let k = 0; k < leaves; k++) {
        const a = rand() * Math.PI * 2, y = rand() * 1.7 - 0.7;
        const ring = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y)));
        const du = Math.cos(a) * ring, dw = Math.sin(a) * ring;
        const shell = 0.62 + rand() * 0.55;                      // ragged: some sprays stand well proud
        leaf[0] = tone + (rand() - 0.5) * 0.3 + Math.max(0, y) * 0.12;
        card(lu + du * r * shell, lv + y * r * shell * 0.85, lw + dw * r * shell, 0.17 + rand() * 0.17,
          du + (rand() - 0.5) * 0.9, y * 0.7 + 0.45 + (rand() - 0.5) * 0.7, dw + (rand() - 0.5) * 0.9, (rand() - 0.5) * 3);
      }
    }
  }
  return w.geometry();
}

