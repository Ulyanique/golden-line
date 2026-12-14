import { COACH } from './consist.js';

/** Symmetric cross-section of the vaulted saloon ceiling: absolute lateral position to height. */
export const CEILING_PROFILE = [
  [COACH.innerHalf, 3.34], [1.265, 3.49], [1.12, 3.61], [0.86, 3.705],
  [0.55, 3.762], [0.28, 3.785], [0, 3.792],
];

export function mirroredCeilingProfile(profile = CEILING_PROFILE) {
  return profile.concat(profile.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
}

/** Linearly sample an ordered profile across its normalized vertex range. */
export function sampleCeilingProfile(u, profile) {
  const k = u * (profile.length - 1);
  const i = Math.min(profile.length - 2, Math.floor(k));
  const t = k - i;
  return [profile[i][0] + (profile[i + 1][0] - profile[i][0]) * t, profile[i][1] + (profile[i + 1][1] - profile[i][1]) * t];
}

export function ceilingY(x, profile = CEILING_PROFILE) {
  const ax = Math.abs(x);
  for (let i = 0; i < profile.length - 1; i++) {
    const [x0, y0] = profile[i], [x1, y1] = profile[i + 1];
    if (ax <= x0 && ax >= x1) return y0 + ((x0 - ax) / (x0 - x1)) * (y1 - y0);
  }
  return profile[0][1];
}
