import { lerp } from '../core/math.js';

const hash = (i, k) => {
  let x = Math.imul((i + 1) ^ Math.imul(k, 374761393), 2654435761);
  x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};
const gulpSize = (i) => { const big = hash(i, 1); return 0.62 + 0.46 * hash(i, 2) + 0.56 * big * big * big; };
const gulpDensity = (i) => (hash(i, 7) < 0.13 ? 0.68 : 0.86 + 0.26 * hash(i, 8));

/** Deterministically sample the smoothly interpolated exhaust billow for a phase. */
export function samplePlumeBillow(phase, out = {}) {
  const i = Math.floor(phase), t = phase - i;
  const f = t * t * (3 - 2 * t), j = i + 1;
  out.size = lerp(gulpSize(i), gulpSize(j), f);
  out.ox = (lerp(hash(i, 3), hash(j, 3), f) - 0.5) * 1.2;
  out.oy = (lerp(hash(i, 4), hash(j, 4), f) - 0.47) * 0.76;
  out.oz = (lerp(hash(i, 5), hash(j, 5), f) - 0.5) * 0.7;
  out.life = 0.74 + 0.48 * lerp(hash(i, 6), hash(j, 6), f);
  out.dens = lerp(gulpDensity(i), gulpDensity(j), f);
  return out;
}
