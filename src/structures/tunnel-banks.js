import { Writer } from './writer.js';
import { hashFloat } from '../core/rng.js';
import { lin } from '../core/math.js';
import { COLUMNS } from '../world/chunk.js';
import { createDrawnGround } from './tunnel-geometry.js';
import { portalCopingHeight } from './tunnel-coping.js';

// the colours of late-summer grass, root and tip, as linear triples
const STRAWS = [
  [[0x4a3b16, 0xd9b766], [0x55461a, 0xc9a04a], [0x453513, 0xe4c880]],   // straw
  [[0x33230d, 0x9c6a2c], [0x2e200c, 0x835523]],                        // rust-brown bracken
  [[0x222a0c, 0x7d7e30], [0x1d240b, 0x66702a]],                        // what is still green
  [[0x152008, 0x4f6a22], [0x101a07, 0x3f5a1e]],                        // rank grass in the damp
].map((set) => set.map((pair) => pair.map(lin)));

/** The skyline toward the sun opens quickly as the cutting leaves the hill, so it is sampled along the way. */
export function skyline(helpers, zp, out) {
  const SKY = [14, 22, 30, 39, 48];
  const sky = SKY.map((ww) => {
    const z = zp + out * ww;
    return helpers.horizonTan(helpers.track.X(z), helpers.track.Y(z) + 3, z);
  });
  return (ww) => {
    let k = 0;
    while (k < SKY.length - 2 && ww > SKY[k + 1]) k++;
    return sky[k] + (sky[k + 1] - sky[k]) * Math.min(1, Math.max(0, (ww - SKY[k]) / (SKY[k + 1] - SKY[k])));
  };
}

/**
 * The banks of the cutting beyond the wing walls: they are too steep for the planter, and bare turf there
 * looked like poured sand. Tufts of long dead grass, bracken and a little green hang down them, over the
 * skin of rough turf (buildTurf).
 */
export function* buildBanks(helpers, seg, zp, out, zRef, P, s) {
  const w = new Writer({ aStraw: 4 });
  const { track } = helpers;
  const ground0 = createDrawnGround(helpers, COLUMNS);
  const skyAt = skyline(helpers, zp, out);
  yield;
  let n = 0;
  const rand = () => hashFloat(++n, (out > 0 ? 17 : 13) + (s > 0 ? 40 : 0), seg.seed & 0xffff);
  const heightAt = (u, ww) => ground0(u, zp + out * ww);
  const root = [0, 0, 0, 0], mid = [0, 0, 0, 0], tip = [0, 0, 0, 0];
  const atRoot = { aStraw: root }, atMid = { aStraw: mid }, atTip = { aStraw: tip };
  // The exit shot looks straight down this cutting from a few yards off, so at the way out it is thickly grown.
  const BANK = out > 0 ? 1550 : 450;
  const TOE = out > 0 ? 500 : 150;      // short stuff down to the cinders, where bare slope showed as sand
  for (let i = 0; i < BANK + TOE; i++) {
    if (i % 12 === 11) yield;
    const toe = i >= BANK;
    const ww = toe ? 15 + rand() * 33 : 8 + rand() * 39;
    const u = toe ? 3.35 + rand() * rand() * 2.8 : 3.7 + rand() * rand() * 3 + rand() * 4.6;
    const ground = heightAt(s * u, ww);
    if (ground < (toe ? -0.8 : -0.55) || ground < portalCopingHeight(ww) + 0.12) continue;   // under a coping the face is stone
    const slope = (heightAt(s * (u + 0.4), ww) - heightAt(s * (u - 0.4), ww)) / 0.8;
    if (slope < (toe ? 0.04 : 0.16)) continue;           // the banks only, not the open ground past them
    // species keep together in drifts
    const drift = Math.sin(ww * 0.71 + s * 2) + Math.sin(u * 1.9 + ww * 0.23) + (rand() - 0.5) * 0.9;
    const set = STRAWS[drift > 0.95 ? 1 : drift < -0.6 ? (rand() < 0.5 ? 2 : 3) : 0];
    const colours = set[Math.floor(rand() * set.length)];
    // here and there a big tussock; and nothing tall where the exit shot passes close by
    const big = rand() < 0.14 ? 1.55 : 1;
    const long = toe ? 0.14 + rand() * 0.2 : (0.24 + rand() * 0.34) * (s > 0 && ww > 32 && u < 7 ? 0.75 : big);
    const blades = 7 + Math.floor(rand() * 4);
    const horizon = skyAt(ww);
    const shade = 0.74 + rand() * 0.5;
    for (let c = 0; c < 3; c++) {
      root[c] = colours[0][c] * shade * 0.7;
      tip[c] = colours[1][c] * shade;
      mid[c] = colours[0][c] * shade + (colours[1][c] - colours[0][c]) * shade * 0.55;
    }
    root[3] = mid[3] = tip[3] = horizon;
    for (let k = 0; k < blades; k++) {
      const du = (rand() - 0.5) * 0.3, dw = (rand() - 0.5) * 0.4;
      const rootU = s * (u + du), rootV = ground + du * slope - 0.03, rootW = ww + dw;
      const length = long * (0.6 + rand() * 0.75);
      // each blade springs up and then arches over down the slope, toward the line
      const spread = (rand() - 0.5) * 1.3, fall = 0.1 + rand() * 0.7;
      const midU = rootU - s * length * 0.24 * fall, midW = rootW + spread * length * 0.42, midV = rootV + length * 0.58;
      const tipU = rootU - s * length * 0.6 * fall, tipW = rootW + spread * length * 0.9, tipV = rootV + length * (1.0 - fall * 0.72);
      const wide = 0.022 + rand() * 0.024;
      const normal = [-s * 0.45, 0.85, 0.28 * Math.sign(spread || 1)];
      const first = w.vert(P(rootU, rootV, rootW - wide), normal, 0, 0, atRoot);
      w.vert(P(rootU, rootV, rootW + wide), normal, 1, 0, atRoot);
      w.vert(P(midU, midV, midW + wide * 0.62), normal, 1, 0.55, atMid);
      w.vert(P(midU, midV, midW - wide * 0.62), normal, 0, 0.55, atMid);
      w.vert(P(tipU, tipV, tipW), normal, 0.5, 1, atTip);
      w.orientedQuad(first, first + 1, first + 2, first + 3);
      w.orientedTri(first + 3, first + 2, first + 4);
    }
  }
  return w.geometry();
}

