import { buildIvy } from './tunnel-ivy.js';
import { buildTurf } from './tunnel-turf.js';
import { buildScrub } from './tunnel-scrub.js';
import { buildBanks } from './tunnel-banks.js';

/** Orchestrate portal-side ivy, turf, scrub and bank grass emission with their visibility metadata. */
export function* buildPortalVegetation({ helpers, seg, zp, out, zRef, P, horizonHigh, faces, materials, emit },
  builders = { buildIvy, buildTurf, buildScrub, buildBanks }) {
  const face = (mesh) => { if (mesh) mesh.userData.face = [zp, out]; };
  const ivy = yield* builders.buildIvy(helpers, seg, zp, out, zRef, P, horizonHigh, faces);
  yield;
  emit(ivy, materials.ivy, zRef, { cast: true, name: 'portal-ivy' });
  const turf = yield* builders.buildTurf(helpers, zp, out, zRef);
  face(emit(turf, materials.turf, zRef, { cast: false, name: 'portal-turf', renderOrder: -1 }));
  yield;
  const scrub = yield* builders.buildScrub(helpers, seg, zp, out, zRef, P);
  yield;
  face(emit(scrub, materials.ivy, zRef, { cast: false, name: 'portal-scrub', renderOrder: -1 }));
  for (const side of [-1, 1]) {
    const straw = yield* builders.buildBanks(helpers, seg, zp, out, zRef, P, side);
    yield;
    face(emit(straw, materials.straw, zRef, { cast: false, name: 'portal-grass', renderOrder: -1 }));
    yield;
  }
}
