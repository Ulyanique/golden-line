import { COLUMNS } from '../world/chunk.js';
import { createDrawnGround } from './tunnel-geometry.js';
import { skyline } from './tunnel-banks.js';
import { rock } from './tunnel-rock.js';

/** Scatter seeded slope-breakout and talus rocks beyond both portal wing walls. */
export function* buildBreakoutRocks({ helpers, seg, zp, out, writer, P, data, rand }) {
  const openSky = skyline(helpers, zp, out);
  const bedded = createDrawnGround(helpers, COLUMNS);
  yield;
  for (const side of [-1, 1]) {
    for (let i = 0; i < (out > 0 ? (side > 0 ? 0 : 22) : 9); i++) {
      const key = i + (side > 0 ? 300 : 0);
      const ww = 18.4 + rand(key, 71) ** 1.2 * 22;
      const z = zp + out * ww;
      const u = 3.75 + rand(key, 72) * 4.2;
      if (out > 0 && i % 2) continue;
      const radius = (0.28 + rand(key, 73) ** 2 * 0.85) * (out > 0 ? 0.7 : 1);
      const ground = bedded(side * u, z);
      if (ground < 0.25) continue;
      rock(writer, P, data, side * u, ground - radius * 0.56, ww, radius, (n) => rand(key * 97 + n, 74), openSky(ww));
      if (i % 7 === 6) yield;
    }
    yield;
  }
  return { openSky, bedded };
}
