import { COACH } from './consist.js';

/** Symmetric cross-section of the vaulted saloon ceiling: absolute lateral position to height. */
export const CEILING_PROFILE = [
  [COACH.innerHalf, 3.34], [1.265, 3.49], [1.12, 3.61], [0.86, 3.705],
  [0.55, 3.762], [0.28, 3.785], [0, 3.792],
];

export function ceilingY(x, profile = CEILING_PROFILE) {
  const ax = Math.abs(x);
  for (let i = 0; i < profile.length - 1; i++) {
    const [x0, y0] = profile[i], [x1, y1] = profile[i + 1];
    if (ax <= x0 && ax >= x1) return y0 + ((x0 - ax) / (x0 - x1)) * (y1 - y0);
  }
  return profile[0][1];
}
