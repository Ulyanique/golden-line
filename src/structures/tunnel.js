// Tunnels: cut-stone portals set exactly into the cut in the terrain mesh, battered wing walls that face
// the sides of the approach cutting, ivy, and a brick-lined bore that follows the curve between them.
import { Writer } from './writer.js';
import { hashFloat } from '../core/rng.js';
import { createBatter } from './tunnel-geometry.js';
import { buildLining } from './tunnel-lining.js';
import { buildBanks } from './tunnel-banks.js';
import { buildTurf } from './tunnel-turf.js';
import { buildScrub } from './tunnel-scrub.js';
import { buildIvy } from './tunnel-ivy.js';
import { rock } from './tunnel-rock.js';
import { createPortalArchProfile } from './tunnel-portal-profile.js';
import { createPortalReveal } from './tunnel-reveal.js';
import { createPortalStoneEmitter } from './tunnel-portal-stone.js';
import { emitPortalVoussoirs } from './tunnel-voussoirs.js';
import { emitPortalHoodMould } from './tunnel-hood.js';
import { emitPortalJambsAndPilasters } from './tunnel-pilasters.js';
import { emitPortalCornice } from './tunnel-cornice.js';
import { buildPortalWingWalls } from './tunnel-wing-walls.js';
import { buildPortalRelief } from './tunnel-relief.js';
import { buildBreakoutRocks } from './tunnel-breakout-rocks.js';
import { buildPortalMouthStonework } from './tunnel-mouth-stonework.js';
import { R, SPRING, FRONT, BACK, EDGE, LAMP_FREE, PORTAL_WALL } from './tunnel-settings.js';
export { LAMP_FREE } from './tunnel-settings.js';

export function* buildTunnel({ helpers, materials }, seg, emit) {
  const { track, terrain } = helpers;
  const [a, b] = terrain.tunnelSpan(seg);
  const zRef = Math.round((a + b) / 2);

  // the way out first: it is what the exit shot looks at, should a cut arrive before the whole is built
  yield* buildPortal({ helpers, materials }, seg, emit, b, 1, zRef);
  yield;
  yield* buildLining(materials, track, a, b, zRef, emit);
  yield;
  yield* buildPortal({ helpers, materials }, seg, emit, a, -1, zRef);
}

function* buildPortal({ helpers, materials }, seg, emit, zp, out, zRef) {
  const { track, terrain } = helpers;
  const w = new Writer({ aStone: 4, aWall: 3 });
  const rand = (i, k = 0) => hashFloat(i, k + (out > 0 ? 500 : 0), seg.seed & 0xffff);
  const warmth = 0.78;
  const f0 = helpers.lineAt(zp + out * 2, {});
  const horizonLow = helpers.horizonTan(f0.x, f0.y + 5, zp + out * 3);
  const horizonHigh = helpers.horizonTan(f0.x, f0.y + 12.5, zp + out * 2);

  /** (lateral u, height v, distance w out of the face) -> local mesh coordinates, bent with the line. */
  const P = (u, v, ww) => {
    const z = zp + out * ww;
    return [track.X(z) + u, track.Y(z) + v, z - zRef];
  };
  const front = [0, 0, out];
  const sootAt = (u, v) => {
    const du = u / 3.4, dv = (v - 9.1) / 2.6;
    return Math.min(1, Math.exp(-(du * du + dv * dv)) * 1.25);
  };
  const data = (u, v, o) => ({
    aStone: [Math.max(0, (o.ledge ?? 10.4) - v), Math.max(0, v + 0.9), o.ao ?? 1, o.soot ?? sootAt(u, v)],
    aWall: [o.warm ?? warmth, o.sky ?? horizonLow + (horizonHigh - horizonLow) * Math.min(1, Math.max(0, (v - 5) / 7.5)), o.part ?? 0],
  });
  /** quad from (u, v, w) corners */
  const quad = (c, normal, o = {}, uvs = null) => {
    const pts = c.map(([u, v, ww]) => P(u, v, ww));
    const vals = c.map(([u, v]) => data(u, v, o));
    const uv = uvs ?? c.map(([u, v, ww]) => {
      const n = Array.isArray(normal[0]) ? normal[0] : normal;
      if (Math.abs(n[1]) > 0.72) return [u, ww];
      return [Math.abs(n[2]) > 0.7 ? u : ww, v];
    });
    w.quad(pts[0], pts[1], pts[2], pts[3], normal, uv, vals);
  };
  const stone = createPortalStoneEmitter(quad, rand, front, out);

  // ---- the wall with its arched mouth ----
  const { columns, opening } = createPortalArchProfile(R, SPRING, EDGE);
  const rows = [0, 0.34, 0.68, 1];
  const WALL_TOP = 10.5;
  const wallStrip = (u0, v0, u1, v1) => {
    for (let r = 0; r < rows.length - 1; r++) {
      const y = (base, k) => base + (WALL_TOP - base) * rows[k];
      quad([[u0, y(v0, r), FRONT], [u1, y(v1, r), FRONT], [u1, y(v1, r + 1), FRONT], [u0, y(v0, r + 1), FRONT]], front, { ledge: 10.4, part: PORTAL_WALL });
    }
  };
  wallStrip(-EDGE, -1.6, -7.4, -1.6);
  wallStrip(-7.4, -1.6, -R, -1.6);
  for (let i = 1; i < columns.length - 1; i++) wallStrip(columns[i][0], columns[i][1], columns[i + 1][0], columns[i + 1][1]);
  wallStrip(R, -1.6, 7.4, -1.6);
  wallStrip(7.4, -1.6, EDGE, -1.6);

  // reveal through the thickness of the wall, soot-black inside
  for (const panel of createPortalReveal(opening, BACK, FRONT)) {
    quad(panel.corners, panel.normal, panel.values, panel.uvs);
  }
  yield;

  // ---- voussoirs, keystone and hood mould ----
  emitPortalVoussoirs(quad, { radius: R, spring: SPRING, front, frontDepth: FRONT, out, rand, sootAt });
  // hood mould: a slim projecting rib that throws a crisp curved shadow over the ring
  emitPortalHoodMould(quad, { radius: R, spring: SPRING, front, frontDepth: FRONT, sootAt });
  yield;

  // ---- jamb quoins and flanking pilasters ----
  emitPortalJambsAndPilasters(stone, quad, { radius: R, spring: SPRING, front: FRONT, back: BACK, warmth, out, rand });
  yield;

  // ---- dentils, cornice and parapet ----
  emitPortalCornice(stone, quad, { edge: EDGE, front: FRONT, back: BACK, out, sootAt });
  yield;

  // ---- wing walls: stone-faced batters lying exactly on the sides of the cutting ----
  const { wings, liftAt } = yield* buildPortalWingWalls({ track, terrain, zp, out, quad, rand });

  // ---- relief: rock-faced courses and buttresses standing proud of the batters ----
  yield* buildPortalRelief({ wings, liftAt, writer: w, P, data, rand });

  // ---- rock breaking out of the cutting beyond the ends of the wing walls ----
  const { openSky, bedded } = yield* buildBreakoutRocks({ helpers, seg, zp, out, writer: w, P, data, rand });

  // ---- where the slopes of the cutting run into the mouth they are walled in coursed stone ----
  yield* buildPortalMouthStonework({ track, terrain, zp, out, zRef, writer: w, rand, data });
  yield;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const key = i + (s > 0 ? 800 : 700);
      const ww = 0.62 + rand(key, 95) ** 1.6 * 1.9;
      const u = 2.95 + rand(key, 96) * 1.75;
      const radius = 0.06 + rand(key, 97) ** 2 * 0.17;
      const toe = bedded(s * u, zp + out * ww);
      if (ww >= 0.95 && toe > -0.25) continue;            // that is up the batter: fallen stone lies at its foot
      const rest = ww < 0.95 ? -0.6 : Math.max(toe, -0.78);
      rock(w, P, data, s * u, rest + radius * 0.14, ww, radius, (n) => rand(key * 83 + n, 98), openSky(ww));
      if (i % 7 === 6) yield;
    }
    // fallen stone banked against the footing of the wing wall, all the way along it
    for (let i = 0; i < (out > 0 ? 66 : 30); i++) {
      const key = i + (s > 0 ? 1800 : 1600);
      const ww = 1.1 + ((i + rand(key, 121)) / (out > 0 ? 66 : 30)) * 17.5;
      const u = 3.14 + rand(key, 122) * 0.3;
      const radius = 0.06 + rand(key, 123) ** 2 * 0.14;
      rock(w, P, data, s * u, bedded(s * u, zp + out * ww) + radius * 0.12, ww, radius, (n) => rand(key * 91 + n, 124), openSky(ww));
      if (i % 7 === 6) yield;
    }
    // and along the foot of the open cutting beyond them, where the slope sheds its stones into the drain
    for (let i = 0; i < (out > 0 ? 64 : 22); i++) {
      const key = i + (s > 0 ? 1400 : 1200);
      const ww = 17.5 + rand(key, 111) * 29;
      const u = 3.4 + rand(key, 112) ** 1.7 * 1.5;
      const radius = 0.05 + rand(key, 113) ** 3 * 0.2;
      const foot = bedded(s * u, zp + out * ww);
      if (foot < -0.85) continue;
      rock(w, P, data, s * u, foot + radius * 0.1, ww, radius, (n) => rand(key * 89 + n, 114), openSky(ww));
      if (i % 7 === 6) yield;
    }
  }
  yield;
  emit(w.geometry(), materials.masonry, zRef, { cast: true, name: out < 0 ? 'portal-in' : 'portal-out' });
  yield;
  const faces = { [-1]: createBatter(wings[-1], -1, liftAt), [1]: createBatter(wings[1], 1, liftAt) };
  // which way this face looks, and where it stands: its planting is drawn only for cameras on that side
  const face = (mesh) => { if (mesh) mesh.userData.face = [zp, out]; };
  const ivy = yield* buildIvy(helpers, seg, zp, out, zRef, P, horizonHigh, faces);
  yield;
  emit(ivy, materials.ivy, zRef, { cast: true, name: 'portal-ivy' });
  const turf = yield* buildTurf(helpers, zp, out, zRef);
  face(emit(turf, materials.turf, zRef, { cast: false, name: 'portal-turf', renderOrder: -1 }));
  yield;
  // (no shadows from the scrub: on the sun side it would hold the engine in shade as it comes out)
  const scrub = yield* buildScrub(helpers, seg, zp, out, zRef, P);
  yield;
  face(emit(scrub, materials.ivy, zRef, { cast: false, name: 'portal-scrub', renderOrder: -1 }));
  // one mesh to each bank: either is small enough to compile without a hitch
  for (const s of [-1, 1]) {
    const straw = yield* buildBanks(helpers, seg, zp, out, zRef, P, s);
    yield;
    face(emit(straw, materials.straw, zRef, { cast: false, name: 'portal-grass', renderOrder: -1 }));
    yield;
  }
}

/**
 * The bore: one closed brick-and-stone section (drain ledge, walls, vault and floor) swept along the curve at
 * shared stations so that it is watertight, shallow stone ribs, refuges, cable runs and oil lamps.
 */
