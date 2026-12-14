import { START_Z } from '../world/config.js';

// Opening composition: shadow side, behind the engine, looking up the line into the low sun.
export const OPENING = {
  seed: 5, side: -1, back: 13, lat0: 19, lat1: 17.2, up0: 3.5, up1: 3.15, along0: -15.5, along1: -18,
  fov: 33, place: [0.65, 0.44, 0.675, 0.455], clear: 2.2, sight: 0.5, crop: 1.7, clearPoles: [1640, 2160],
};

export const PRESETS = {
  hero: { shot: 'drone', time: 0.1, at: 1.2, ...OPENING },
  drone: { shot: 'drone', time: 0.12, at: 3, seed: 21, side: -1, base: 4350 },
  trackside: { shot: 'trackside', time: 0.12, at: 'pass', seed: 4, base: 1500 },
  bridge: { shot: 'bridge', time: 0.17, at: 3.5, seed: 3 },
  interior: { shot: 'interior', time: 0.14, at: 2.5, seed: 3, variant: 0, side: 1, bay: 3 },
  tunnel: { shot: 'tunnel', time: 0.12, at: 3.8, seed: 2 },
  // Opening shot repeated at sunset, lower so the engine stands dark against the burning haze.
  sunset: { shot: 'drone', time: 0.36, at: 3, ...OPENING, lat0: 19.5, lat1: 18, up0: 3.5, up1: 3.2, fov: 34, place: [0.665, 0.5, 0.66, 0.51], base: START_Z },
  dusk: { shot: 'trackside', time: 0.7, at: 'pass', seed: 12, base: 4300 },
  'dusk-interior': { shot: 'interior', time: 0.74, at: 2.5, seed: 3, variant: 1, side: 1, bay: 3 },
  cab: { shot: 'cab', time: 0.12, at: 2, seed: 3 },
  'dusk-cab': { shot: 'cab', time: 0.72, at: 2, seed: 3 },
  motion: { shot: 'trackside', time: 0.12, at: 'pass', seed: 4, base: 1500 },
};
