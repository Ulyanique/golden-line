// Tunnels: the track-aligned bore, portal sequencing and the shared public tunnel entry point.
import { buildLining } from './tunnel-lining.js';
import { buildPortal } from './tunnel-portal.js';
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
