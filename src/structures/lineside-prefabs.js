// Reusable local-space geometry for lineside props, isolated from chunk placement and material setup.
import { KIND, rgb } from './materials.js';
import { builtWriter, paint } from './buildkit.js';
import { hashFloat } from '../core/rng.js';

export const POLE_D = 6.75;
export const FENCE_SPACING = 2.7;
// wire attachment points on a pole head: [across, below the top]
export const WIRES = [[-0.74, -0.2], [-0.38, -0.2], [0.38, -0.2], [0.74, -0.2], [-0.58, -0.72], [0.58, -0.72]];

// ------------------------------------------------------------------------------------ prefabs
export function poleGeometry() {
  const w = builtWriter();
  paint(w, KIND.TIMBER, 0x55463a);
  w.cylinder(0, -12.5, 0, 0.155, 0.1, 12.5, 7, { cap: true });
  for (const [y, half] of [[-0.34, 0.92], [-0.86, 0.74]]) {
    paint(w, KIND.TIMBER, 0x4a3d31);
    w.cube(0, y, 0.1, half * 2, 0.1, 0.085);
    paint(w, KIND.IRON, 0x2a2a28);
    for (const s of [-1, 1]) w.beam([s * half * 0.55, y - 0.04, 0.11], [s * 0.06, y - 0.42, 0.11], 0.03);
  }
  for (const [x, y] of WIRES) {
    paint(w, KIND.IRON, 0x202020);
    w.cube(x, y - 0.075, 0.1, 0.024, 0.09, 0.024);
    paint(w, KIND.PAINT, 0xd8ddd6);
    w.cylinder(x, y - 0.05, 0.1, 0.042, 0.036, 0.075, 6);
    w.cylinder(x, y + 0.025, 0.1, 0.026, 0.018, 0.03, 6);
  }
  paint(w, KIND.IRON, 0x33312c);
  w.cylinder(0, 0, 0, 0.115, 0.04, 0.09, 7);
  return w.geometry();
}

export function fencePostGeometry() {
  const w = builtWriter();
  paint(w, KIND.TIMBER, 0x6d604e);
  w.frustum(0, -0.45, 0, 0.14, 0.13, 0.12, 0.11, 1.56, { top: true, bottom: true });
  w.frustum(0, 1.11, 0, 0.12, 0.11, 0.045, 0.04, 0.075);
  return w.geometry();
}
export function fenceRailGeometry() {
  // one metre long, running along +Z from the origin
  const w = builtWriter();
  paint(w, KIND.TIMBER, 0x776a56);
  w.cube(0.07, 0, 0.5, 0.034, 0.1, 1.04);
  return w.geometry();
}

export function milepostGeometry() {
  const w = builtWriter();
  // A low weathered post with a small plate; one iron bar across it for each quarter.
  paint(w, KIND.STONE, 0x8f877a);
  w.frustum(0, -0.4, 0, 0.075, 0.075, 0.062, 0.062, 0.92);
  paint(w, KIND.WHITE, 0xbdb6a4);
  w.cube(0, 0.6, 0, 0.17, 0.15, 0.05);
  paint(w, KIND.IRON, 0x201d1b);
  for (const z of [-0.027, 0.027]) w.cube(0, 0.6, z, 0.11, 0.018, 0.005);
  return w.geometry();
}

/**
 * A round bale lying on its side, axis along X, with the wound spiral showing on its ends. It has slumped
 * into the stubble: broad at the foot, darker underneath, ringed by trodden and spilled straw.
 * `old` is the second make: lower, greyer, more ragged, one weathered season in the field.
 */
export function baleGeometry(old = false) {
  const w = builtWriter();
  const R = 0.66, L = old ? 1.16 : 1.24, SEG = 18;
  let n = old ? 900 : 100;
  const rand = () => hashFloat(++n, 5151);
  const tone = (hex, k) => {
    const r = Math.min(255, Math.round(((hex >> 16) & 255) * k));
    const g = Math.min(255, Math.round(((hex >> 8) & 255) * k));
    const b = Math.min(255, Math.round((hex & 255) * k));
    return (r << 16) | (g << 8) | b;
  };
  const straw = old ? [0xa08a56, 0x8d784a] : [0xbf9d52, 0xb2904a];
  const ring = [];
  for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    const sn = Math.sin(a), cs = Math.cos(a);
    const settle = sn < -0.66 ? (old ? 0.86 : 0.9) : sn > 0 && old ? 0.93 : 1;   // it slumps under its weight
    const spread = sn < 0 ? 1 + 0.09 * Math.min(1, -sn * 1.6) : 1;                // and bulges at the foot
    ring.push([cs * spread, sn * settle]);
  }
  ring[SEG] = ring[0];
  const xs = [-L / 2, -L / 2 + 0.09, -0.2, 0.2, L / 2 - 0.09, L / 2];
  const radii = [R * 0.93, R, R * 0.985, R * 0.975, R, R * 0.93];
  const jitter = xs.map(() => Array.from({ length: SEG }, () => 1 + (rand() - 0.5) * (old ? 0.085 : 0.045)));
  const lift = R * 0.9;
  const rr = (k, i) => radii[k] * jitter[k][i % SEG];
  for (let k = 0; k < xs.length - 1; k++) {
    for (let i = 0; i < SEG; i++) {
      const [c0, s0] = ring[i], [c1, s1] = ring[i + 1];
      // Light pools on the shoulders and dies away under the belly, where the bale meets the ground.
      const shade = (sn) => ({ aColor: rgb(tone(straw[0], 1 - 0.52 * Math.pow(Math.max(0, -sn), 0.7))) });
      paint(w, KIND.STRAW, straw[0]);
      const p = (x, r, c, sn) => [x, lift + sn * r, c * r];
      const u0 = (i / SEG) * 4.1, u1 = ((i + 1) / SEG) * 4.1;
      w.quad(p(xs[k], rr(k, i), c0, s0), p(xs[k], rr(k, i + 1), c1, s1), p(xs[k + 1], rr(k + 1, i + 1), c1, s1), p(xs[k + 1], rr(k + 1, i), c0, s0),
        [[0, s0, c0], [0, s1, c1], [0, s1, c1], [0, s0, c0]], [[xs[k], u0], [xs[k], u1], [xs[k + 1], u1], [xs[k + 1], u0]],
        [shade(s0), shade(s1), shade(s1), shade(s0)]);
    }
  }
  for (const side of [-1, 1]) {
    const rings = [0.93, 0.8, 0.69, 0.55, 0.43, 0.29, 0.16, 0];
    const end = side < 0 ? 0 : xs.length - 1;
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < SEG; i++) {
        const [c0, s0] = ring[i], [c1, s1] = ring[i + 1];
        const under = Math.max(0, -(s0 + s1) / 2);
        const wound = k % 2 ? (old ? 0x8a7440 : 0xa88940) : (old ? 0x9f8952 : 0xc2a055);
        paint(w, KIND.STRAW, tone(wound, (1 - 0.42 * under) * (0.93 + rand() * 0.14) * (k > 4 ? 0.86 : 1)));
        const bulge = (r) => side * (L / 2 + (0.93 - r) * (old ? 0.035 : 0.065));
        const p = (r, c, sn, j) => {
          const ragged = r === 0 ? 0 : 1 + (hashFloat(Math.round(r * 100), j % SEG, old ? 78 : 77) - 0.5) * 0.17;
          const scale = r === 0.93 ? rr(end, j) / R : r * ragged;
          return [bulge(r), lift + sn * R * scale, c * R * scale];
        };
        w.quad(p(rings[k], c0, s0, i), p(rings[k], c1, s1, i + 1), p(rings[k + 1], c1, s1, i + 1), p(rings[k + 1], c0, s0, i), [side, 0, 0]);
      }
    }
  }
  // the pressed, shadowed bed of straw it sits in: a ragged dark mat just clear of the ground
  const mat = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const reach = 0.84 + rand() * 0.2;
    mat.push([Math.cos(a) * (L / 2 + 0.12) * reach, 0.075, Math.sin(a) * 0.82 * reach]);
  }
  paint(w, KIND.STRAW, old ? 0x34280f : 0x40320f);
  w.poly(mat, [0, 1, 0]);
  // loose straws lying and sticking out all round the foot
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const far = 0.8 + rand() * rand() * 0.75;
    const x = Math.cos(a) * (L / 2 + 0.06) * far, z = Math.sin(a) * 0.76 * far;
    const turn = a + (rand() - 0.5) * 2.2, len = 0.14 + rand() * 0.26, rise = rand() < 0.3 ? 0.07 + rand() * 0.13 : 0.015;
    const dx = Math.cos(turn) * len, dz = Math.sin(turn) * len;
    const wx = -Math.sin(turn) * 0.012, wz = Math.cos(turn) * 0.012;
    paint(w, KIND.STRAW, tone(straw[i % 2], 0.85 + rand() * 0.45));
    w.poly([[x - wx, 0.09, z - wz], [x + wx, 0.09, z + wz], [x + dx, 0.09 + rise, z + dz]], [0, 1, 0]);
  }
  return w.geometry();
}

/** A handful of loose ballast: small broken stones, half sunk in the cinders, no two the same shape. */
export function toeGeometry() {
  const w = builtWriter();
  let n = 0;
  const rand = () => hashFloat(++n, 7373);
  const tones = [0x8b8276, 0x756d63, 0x968a7a, 0x655e55, 0x7f6f5c];
  // the twelve corners and twenty faces of an icosahedron, to be knocked out of true
  const g = (1 + Math.sqrt(5)) / 2;
  const corners = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < 13; k++) {
    const x = (rand() - 0.5) * 0.85, z = (rand() - 0.5) * 0.85;
    const size = 0.018 + rand() * rand() * rand() * 0.06;
    const sx = 0.75 + rand() * 0.7, sy = 0.4 + rand() * 0.45, sz = 0.75 + rand() * 0.7;
    const turn = rand() * 6.283, c = Math.cos(turn), s = Math.sin(turn);
    const lift = size * sy * 0.22;
    const points = corners.map(([a, b, d]) => {
      const knock = (size / 1.9) * (0.62 + rand() * 0.76);
      const px = a * knock * sx, py = b * knock * sy, pz = d * knock * sz;
      return [x + px * c - pz * s, lift + py, z + px * s + pz * c];
    });
    paint(w, KIND.STONE, tones[Math.floor(rand() * tones.length)]);
    for (const [i0, i1, i2] of faces) {
      const a = points[i0], b = points[i1], d = points[i2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      // normals leaned toward the sky soften the facets, so a chip never reads as a flat black shape
      nx /= len; ny = ny / len + 0.45; nz /= len;
      const l2 = Math.hypot(nx, ny, nz) || 1;
      w.poly([a, b, d], [nx / l2, ny / l2, nz / l2]);
    }
  }
  return w.geometry();
}

/** A scatter of fine gravel, a metre across: what the strip beside the ballast is really made of. */
export function gritGeometry() {
  const w = builtWriter();
  let n = 0;
  const rand = () => hashFloat(++n, 9191);
  const tones = [0x8d8374, 0x6c655a, 0xa3947c, 0x544d43, 0x836b52, 0x7a7870];
  for (let k = 0; k < 74; k++) {
    const x = (rand() - 0.5) * 1.1, z = (rand() - 0.5) * 1.1;
    const size = 0.008 + rand() * rand() * 0.024;
    const turn = rand() * 6.283;
    const ring = [0, 1, 2, 3].map((i) => {
      const a = turn + (i / 4) * Math.PI * 2 + (rand() - 0.5) * 0.9;
      const r = size * (0.7 + rand() * 0.8);
      return [x + Math.cos(a) * r, 0.004, z + Math.sin(a) * r];
    });
    const top = [x + (rand() - 0.5) * size, 0.004 + size * (0.55 + rand() * 0.5), z + (rand() - 0.5) * size];
    paint(w, KIND.STONE, tones[Math.floor(rand() * tones.length)]);
    for (let i = 0; i < 4; i++) {
      const a = ring[i], b = ring[(i + 1) % 4];
      const mx = (a[0] + b[0]) / 2 - x, mz = (a[2] + b[2]) / 2 - z, len = Math.hypot(mx, mz) || 1;
      w.poly([top, a, b], [(mx / len) * 0.55, 0.83, (mz / len) * 0.55]);
    }
  }
  return w.geometry();
}

/** Two metres of dry-stone wall: coursed rough stones with a cope of slabs set on edge. */
export function wallGeometry() {
  const w = builtWriter();
  let n = 0;
  const rand = () => hashFloat(++n, 4242);
  const courses = [[-0.3, 0.06, 0.64], [0.06, 0.32, 0.58], [0.32, 0.58, 0.5], [0.58, 0.8, 0.43], [0.8, 0.98, 0.37]];
  courses.forEach(([y0, y1, width], c) => {
    let z = -1.04 + (c % 2) * 0.1;
    while (z < 1.0) {
      const len = Math.min(0.22 + rand() * 0.34, 1.04 - z);
      const hex = [0x837d6c, 0x6f6a5c, 0x8f8774, 0x5f5c4e, 0x6d6a50][Math.floor(rand() * 5)];
      paint(w, KIND.STONE, hex);
      const j = () => (rand() - 0.5) * 0.055;
      const hw = width / 2;
      w.hexa(
        [[-hw + j(), y0, z + 0.008], [hw + j(), y0, z + 0.008], [hw + j(), y0, z + len - 0.008], [-hw + j(), y0, z + len - 0.008]],
        [[-hw * 0.94 + j(), y1 + j() * 0.5, z + 0.02 + j()], [hw * 0.94 + j(), y1 + j() * 0.5, z + 0.02 + j()], [hw * 0.94 + j(), y1 + j() * 0.5, z + len - 0.02 + j()], [-hw * 0.94 + j(), y1 + j() * 0.5, z + len - 0.02 + j()]],
        { bottom: true },
      );
      z += len;
    }
  });
  for (let z = -1.0; z < 0.98; z += 0.135) {
    const hex = [0x8b8472, 0x75705f, 0x6a6d4c][Math.floor(rand() * 3)];
    paint(w, KIND.STONE, hex);
    const h = 0.16 + rand() * 0.13, lean = 0.05 + rand() * 0.05, hw = 0.17 + rand() * 0.05;
    w.hexa(
      [[-hw, 0.97, z], [hw, 0.97, z], [hw, 0.97, z + 0.1], [-hw, 0.97, z + 0.1]],
      [[-hw * 0.7, 0.97 + h, z + lean], [hw * 0.6, 0.97 + h * 0.9, z + lean], [hw * 0.6, 0.97 + h * 0.9, z + lean + 0.075], [-hw * 0.7, 0.97 + h, z + lean + 0.075]],
      { bottom: true },
    );
  }
  return w.geometry();
}
export function wallFarGeometry() {
  const w = builtWriter();
  // four lumps of unequal height and tone, so a distant wall reads as stone and never as a painted line
  const parts = [[-1.03, -0.46, 1.06, 0x6c6758], [-0.46, 0.04, 0.86, 0x55533f], [0.04, 0.62, 1.12, 0x756e5d], [0.62, 1.03, 0.95, 0x4f4d3f]];
  for (const [z0, z1, h, hex] of parts) {
    paint(w, KIND.STONE, hex);
    w.hexa(
      [[-0.31, -0.3, z0], [0.31, -0.3, z0], [0.31, -0.3, z1], [-0.31, -0.3, z1]],
      [[-0.16, h, z0 + 0.05], [0.16, h - 0.07, z0 + 0.05], [0.14, h - 0.02, z1 - 0.05], [-0.18, h - 0.09, z1 - 0.05]],
      { bottom: true },
    );
  }
  return w.geometry();
}

