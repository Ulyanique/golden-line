import { Writer } from './writer.js';
import { hashFloat } from '../core/rng.js';
import { SPRING, LINING_R, LAMP_FREE, OPEN_BAYS, RIB_FREE } from './tunnel-settings.js';

export function* buildLining(materials, track, a, b, zRef, emit) {
  const w = new Writer({ aLine: 4, aPart: 1 });
  const P = (u, v, z) => [track.X(z) + u, track.Y(z) + v, z - zRef];
  const vals = (u, v, z) => ({ aLine: [z - a, b - z, u, v] });
  const quad = (c, normal, part, uvs) => {
    w.set('aPart', part);
    const pts = c.map(([u, v, z]) => P(u, v, z));
    const values = c.map(([u, v, z]) => ({ ...vals(u, v, z), aPart: [part] }));
    const uv = uvs ?? c.map(([u, v, z]) => [z - a, v]);
    w.quad(pts[0], pts[1], pts[2], pts[3], normal, uv, values);
  };

  const FLOOR = -0.97;        // under the toe of the ballast, so its ragged shoulder never meets the floor
  const LEDGE = -0.6;         // the platelayers' walk over the drain, along the foot of each wall
  const KERB = 2.84;          // its kerb stands just over the toe of the ballast and hides that edge
  const OVER = 0.06;          // how far the floor runs past the cut, to close the seam with the ground
  /** The walls and vault from one ledge over to the other, at radius r. */
  const profile = (r) => {
    const pts = [[r, LEDGE], [r, 0.6], [r, 1.8], [r, SPRING]];
    const N = 24;
    for (let i = 1; i <= N; i++) { const t = (i / N) * Math.PI; pts.push([r * Math.cos(t), SPRING + r * Math.sin(t)]); }
    pts.push([-r, 1.8], [-r, 0.6], [-r, LEDGE]);
    return pts;
  };
  const inward = (u, v) => {
    if (v <= SPRING + 1e-3) return [u > 0 ? -1 : 1, 0, 0];
    const l = Math.hypot(u, v - SPRING) || 1;
    return [-u / l, -(v - SPRING) / l, 0];
  };

  const sweepRing = (r, z0, z1, part) => {
    const pts = profile(r);
    let arc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[i + 1];
      const len = Math.hypot(u1 - u0, v1 - v0);
      const n0 = inward(u0, v0), n1 = inward(u1, v1);
      const wall = Math.abs(u1 - u0) < 1e-4;
      const na = wall ? [u0 > 0 ? -1 : 1, 0, 0] : n0, nb = wall ? na : n1;
      quad([[u0, v0, z0], [u1, v1, z0], [u1, v1, z1], [u0, v0, z1]], [na, nb, nb, na], part,
        [[z0 - a, arc], [z0 - a, arc + len], [z1 - a, arc + len], [z1 - a, arc]]);
      arc += len;
    }
  };
  /**
   * Floor, kerbs and ledges between two stations. `open` marks the two bays inside each mouth: no ledge there, only the
   * drain floor running out to the foot of the wall. Seen from outside in the sun, a raised walk and its end
   * stood in the threshold like a plank deck.
   */
  const sweepInvert = (z0, z1, open = false) => {
    const flat = (p0, p1, normal, part, v0, v1) => quad([[p0[0], p0[1], z0], [p1[0], p1[1], z0], [p1[0], p1[1], z1], [p0[0], p0[1], z1]],
      normal, part, [[z0 - a, v0], [z0 - a, v1], [z1 - a, v1], [z1 - a, v0]]);
    if (open) {
      flat([-LINING_R, FLOOR], [LINING_R, FLOOR], [0, 1, 0], 2, -LINING_R, LINING_R);
      for (const s of [-1, 1]) flat([s * LINING_R, FLOOR], [s * LINING_R, LEDGE], [-s, 0, 0], 0, 0, LEDGE - FLOOR);
      return;
    }
    flat([-KERB, FLOOR], [KERB, FLOOR], [0, 1, 0], 2, -KERB, KERB);
    for (const s of [-1, 1]) {
      flat([s * KERB, FLOOR], [s * KERB, LEDGE - 0.07], [-s, 0, 0], 7, 0, 0.3);
      flat([s * KERB, LEDGE - 0.07], [s * (KERB + 0.07), LEDGE], [-s * 0.7, 0.7, 0], 7, 0.3, 0.4);
      flat([s * (KERB + 0.07), LEDGE], [s * LINING_R, LEDGE], [0, 1, 0], 2, 0.4, 0.4 + LINING_R - KERB - 0.07);
    }
  };

  // the section, stationed closely enough to follow the curve; walls and invert share every station inside
  const z0 = a + 0.6, z1 = b - 0.6;
  const steps = Math.ceil((z1 - z0) / 2.5);
  const station = (i) => z0 + ((z1 - z0) * i) / steps;
  for (let i = 0; i < steps; i++) {
    sweepRing(LINING_R, station(i), station(i + 1), 0);
    sweepInvert(station(i), station(i + 1), i < OPEN_BAYS || i >= steps - OPEN_BAYS);
    if (i % 11 === 10) yield;
    if (i === steps >> 1) {
      emit(w.geometry(), materials.lining, zRef, { cast: true, name: 'tunnel-lining' });
      w.reset();
      yield;
    }
  }
  let slab = 0;
  const lay = () => hashFloat(++slab, 29, zRef & 0xffff);
  for (const s of [-1, 1]) {
    // (they stop short of each mouth: seen from outside in the sun, flags at the threshold read as a plank deck)
    for (let z = station(OPEN_BAYS) + 0.05, n = 0; z < station(steps - OPEN_BAYS) - 0.4; n++) {
      const length = 0.55 + lay() * 0.75, end = Math.min(station(steps - OPEN_BAYS) - 0.03, z + length);
      const inner = KERB + 0.09 + lay() * 0.07, outer = LINING_R - 0.12 - lay() * lay() * 0.5;
      const rise = 0.018 + lay() * 0.045, tip = (lay() - 0.5) * 0.024;
      // v carries which flag this is, so each takes its own tone
      const id = (n * 2 + (s > 0 ? 1 : 0)) * 10 + 1;
      const top = (u, zz, extra) => [s * u, LEDGE + rise + extra, zz];
      const z0f = z + 0.016, z1f = end - 0.016;
      quad([top(inner, z0f, tip), top(outer, z0f, -tip), top(outer, z1f, -tip * 0.4), top(inner, z1f, tip * 0.6)], [0, 1, 0], 7,
        [[z0f - a, id], [z0f - a, id + 1.6], [z1f - a, id + 1.6], [z1f - a, id]]);
      for (const [p, q, normal] of [
        [[inner, z0f, tip], [inner, z1f, tip * 0.6], [-s, 0.4, 0]],
        [[outer, z1f, -tip * 0.4], [outer, z0f, -tip], [s, 0.4, 0]],
        [[outer, z0f, -tip], [inner, z0f, tip], [0, 0.4, -1]],
        [[inner, z1f, tip * 0.6], [outer, z1f, -tip * 0.4], [0, 0.4, 1]],
      ]) {
        quad([[s * p[0], LEDGE, p[1]], [s * q[0], LEDGE, q[1]], [s * q[0], LEDGE + rise + q[2], q[1]], [s * p[0], LEDGE + rise + p[2], p[1]]], normal, 7,
          [[p[1] - a, id], [q[1] - a, id], [q[1] - a, id + 0.1], [p[1] - a, id + 0.1]]);
      }
      z = end;
      if (n % 90 === 89) yield;
    }
    yield;
  }

  // the invert ends flush with the cut at both portals, where the open ground takes over, and is closed off
  for (const [from, to] of [[a - OVER, z0], [z1, b + OVER]]) sweepInvert(from, to, true);
  // where the walk begins its end is closed, in the dark of a recess
  for (const [z, dir] of [[station(OPEN_BAYS), -1], [station(steps - OPEN_BAYS), 1]]) {
    for (const s of [-1, 1]) {
      // two pieces that follow the kerb's chamfer exactly: one that cut the corner left a pinhole of sky
      quad([[s * KERB, FLOOR, z], [s * LINING_R, FLOOR, z], [s * LINING_R, LEDGE - 0.07, z], [s * KERB, LEDGE - 0.07, z]], [0, 0, dir], 4,
        [[KERB, 0], [LINING_R, 0], [LINING_R, 0.3], [KERB, 0.3]]);
      quad([[s * KERB, LEDGE - 0.07, z], [s * LINING_R, LEDGE - 0.07, z], [s * LINING_R, LEDGE, z], [s * (KERB + 0.07), LEDGE, z]], [0, 0, dir], 4,
        [[KERB, 0.3], [LINING_R, 0.3], [LINING_R, 0.37], [KERB, 0.37]]);
    }
  }
  yield;

  // shallow stone ribs every 12 m, chamfered front and back so that no face is flat to the eye: they catch
  // the light from the mouths and march off toward the exit
  const RIB = LINING_R - 0.15, HALF = 0.36, CHAMFER = 0.17;
  for (let z = a + 7, rib = 0; z < b - RIB_FREE; z += 12, rib++) {
    if (rib % 4 === 3) yield;
    const outer = profile(LINING_R), inner = profile(RIB);
    let arc = 0;
    for (let i = 0; i < inner.length - 1; i++) {
      const len = Math.hypot(inner[i + 1][0] - inner[i][0], inner[i + 1][1] - inner[i][1]);
      const strip = (from, zf, to, zt, tilt) => {
        const n = [i, i + 1].map((k) => {
          const [nu, nv] = inward(inner[k][0], inner[k][1]);
          const l = Math.hypot(CHAMFER, tilt);
          return tilt ? [(nu * CHAMFER) / l, (nv * CHAMFER) / l, tilt / l] : [nu, nv, 0];
        });
        quad([[from[i][0], from[i][1], zf], [from[i + 1][0], from[i + 1][1], zf], [to[i + 1][0], to[i + 1][1], zt], [to[i][0], to[i][1], zt]],
          [n[0], n[1], n[1], n[0]], 1, [[zf - a, arc], [zf - a, arc + len], [zt - a, arc + len], [zt - a, arc]]);
      };
      strip(outer, z - HALF, inner, z - HALF + CHAMFER, -(LINING_R - RIB));
      strip(inner, z - HALF + CHAMFER, inner, z + HALF - CHAMFER, 0);
      strip(inner, z + HALF - CHAMFER, outer, z + HALF, LINING_R - RIB);
      arc += len;
    }
  }
  yield;

  // refuges (manholes) for the platelayers
  let side = 1;
  for (let z = a + 13; z < b - 9; z += 18) {
    side = -side;
    const u = side * (LINING_R - 0.012);
    const n = [-side, 0, 0];
    const pts = [[-0.8, LEDGE], [-0.8, 1.35], [-0.62, 1.75], [-0.32, 2.0], [0, 2.1], [0.32, 2.0], [0.62, 1.75], [0.8, 1.35], [0.8, LEDGE]];
    w.set('aPart', 4);
    w.poly(pts.map(([dz, v]) => P(u, v, z + dz)), n, pts.map(([dz, v]) => [z + dz - a, v]), pts.map(([dz, v]) => ({ ...vals(u, v, z + dz), aPart: [4] })));
    for (let i = 0; i < pts.length - 1; i++) {
      const [za, va] = pts[i], [zb, vb] = pts[i + 1];
      const grow = 1.22, lift = (v) => (v > 0 ? v * 1.0 + (v > 1.2 ? 0.2 : 0) : v);
      const face = side * (LINING_R - 0.07);
      quad([[face, va, z + za], [face, vb, z + zb], [face, lift(vb), z + zb * grow], [face, lift(va), z + za * grow]], n, 6);
      quad([[face, va, z + za], [face, vb, z + zb], [u, vb, z + zb], [u, va, z + za]], [0, -1, 0], 6);
    }
  }

  yield;

  // cable runs along both walls: long lines of reflected light that give the ride its speed
  const runs = [[-1, 1.02, 0.05], [-1, 1.26, 0.035], [1, 0.86, 0.06], [1, 3.85, 0.03]];
  for (const [s, v, r] of runs) {
    const uu = s * (LINING_R - 0.22);                 // carried clear of the ribs, so the runs never break
    for (let z = a + 1.2; z < b - 1.2; z += 3) {
      const zn = Math.min(b - 1.2, z + 3);
      quad([[uu - s * r, v - r, z], [uu - s * r, v + r, z], [uu - s * r, v + r, zn], [uu - s * r, v - r, zn]], [-s, 0, 0], 3);
      quad([[uu - s * r, v + r, z], [uu + s * r, v + r, z], [uu + s * r, v + r, zn], [uu - s * r, v + r, zn]], [0, 1, 0], 3);
      quad([[uu - s * r, v - r, z], [uu + s * r, v - r, z], [uu + s * r, v - r, zn], [uu - s * r, v - r, zn]], [0, -1, 0], 3);
      quad([[s * LINING_R, v - 0.03, z], [uu - s * r, v - 0.03, z], [uu - s * r, v + 0.03, z], [s * LINING_R, v + 0.03, z]], [0, 0, 1], 3);
    }
  }
  yield;

  // oil lamps, placed where the lining shader puts their light
  for (let k = 0; ; k++) {
    const z = a + 18 + 36 * k;
    if (z > b - 5) break;
    const s = k % 2 ? 1 : -1;
    if (s < 0 && b - z < LAMP_FREE) continue;         // one lamp near the mouth is plenty from outside
    const u = s * 4.72;
    const box = (u0, u1, v0, v1, za, zb, part) => {
      for (const [zz, dir] of [[za, -1], [zb, 1]]) quad([[u0, v0, zz], [u1, v0, zz], [u1, v1, zz], [u0, v1, zz]], [0, 0, dir], part);
      quad([[u0, v0, za], [u0, v0, zb], [u0, v1, zb], [u0, v1, za]], [-1, 0, 0], part);
      quad([[u1, v0, za], [u1, v0, zb], [u1, v1, zb], [u1, v1, za]], [1, 0, 0], part);
      quad([[u0, v1, za], [u1, v1, za], [u1, v1, zb], [u0, v1, zb]], [0, 1, 0], 3);
      quad([[u0, v0, za], [u1, v0, za], [u1, v0, zb], [u0, v0, zb]], [0, -1, 0], 3);
    };
    box(u - 0.052, u + 0.052, 2.47, 2.65, z - 0.052, z + 0.052, 5);
    box(u - 0.1, u + 0.1, 2.65, 2.72, z - 0.1, z + 0.1, 3);
    box(u - 0.075, u + 0.075, 2.41, 2.47, z - 0.075, z + 0.075, 3);
    for (const du of [-0.062, 0.062]) for (const dz of [-0.062, 0.062]) box(u + du - 0.007, u + du + 0.007, 2.47, 2.65, z + dz - 0.007, z + dz + 0.007, 3);
    box(u - 0.064, u + 0.064, 2.555, 2.568, z - 0.064, z + 0.064, 3);
    box(Math.min(u, s * LINING_R), Math.max(u, s * LINING_R), 2.74, 2.79, z - 0.02, z + 0.02, 3);
  }
  yield;
  emit(w.geometry(), materials.lining, zRef, { cast: true, name: 'tunnel-lining' });

  // A dark end to the bore, shown only to a viewer outside beyond the way out (index.js): without it the far
  // entrance stood as a pale sliver in what should be a black mouth. It takes the lining's own far dark.
  const end = new Writer({ aLine: 4, aPart: 1 });
  const section = [[LINING_R, FLOOR], ...profile(LINING_R).slice(3, -3), [-LINING_R, FLOOR]];
  const z = a + 9;
  end.poly(section.map(([u, v]) => P(u, v, z)), [0, 0, 1], section, section.map(([u, v]) => ({ aLine: [120, 120, u, v], aPart: [2] })));
  emit(end.geometry(), materials.lining, zRef, { cast: false, receive: false, name: 'tunnel-end' });
}
