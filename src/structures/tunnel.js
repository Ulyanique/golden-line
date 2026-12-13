// Tunnels: cut-stone portals set exactly into the cut in the terrain mesh, battered wing walls that face
// the sides of the approach cutting, ivy, and a brick-lined bore that follows the curve between them.
import { createBatter } from './tunnel-geometry.js';
import { buildLining } from './tunnel-lining.js';
import { buildPortalVegetation } from './tunnel-portal-vegetation.js';
import { createPortalArchProfile } from './tunnel-portal-profile.js';
import { emitPortalFacadeWall } from './tunnel-portal-facade.js';
import { createPortalReveal } from './tunnel-reveal.js';
import { createPortalWriterContext } from './tunnel-portal-writer.js';
import { emitPortalVoussoirs } from './tunnel-voussoirs.js';
import { emitPortalHoodMould } from './tunnel-hood.js';
import { emitPortalJambsAndPilasters } from './tunnel-pilasters.js';
import { emitPortalCornice } from './tunnel-cornice.js';
import { buildPortalWingWalls } from './tunnel-wing-walls.js';
import { buildPortalRelief } from './tunnel-relief.js';
import { buildBreakoutRocks } from './tunnel-breakout-rocks.js';
import { buildPortalMouthStonework } from './tunnel-mouth-stonework.js';
import { buildPortalTalus } from './tunnel-talus.js';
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
  const { writer: w, rand, warmth, horizonHigh, P, front, sootAt, data, quad, stone } =
    createPortalWriterContext({ helpers, seg, track, zp, out, zRef });

  // ---- the wall with its arched mouth ----
  const { columns, opening } = createPortalArchProfile(R, SPRING, EDGE);
  emitPortalFacadeWall(quad, { columns, radius: R, edge: EDGE, frontDepth: FRONT, frontNormal: front, wallTop: 10.5, wallPart: PORTAL_WALL });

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
  yield* buildPortalTalus({ writer: w, P, data, rand, bedded, openSky, zp, out });
  emit(w.geometry(), materials.masonry, zRef, { cast: true, name: out < 0 ? 'portal-in' : 'portal-out' });
  yield;
  const faces = { [-1]: createBatter(wings[-1], -1, liftAt), [1]: createBatter(wings[1], 1, liftAt) };
  yield* buildPortalVegetation({ helpers, seg, zp, out, zRef, P, horizonHigh, faces, materials, emit });
}

/**
 * The bore: one closed brick-and-stone section (drain ledge, walls, vault and floor) swept along the curve at
 * shared stations so that it is watertight, shallow stone ribs, refuges, cable runs and oil lamps.
 */
