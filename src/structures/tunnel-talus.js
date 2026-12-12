import { rock } from './tunnel-rock.js';

/** Place fallen stones along the wall footing and drain beyond the portal cut. */
export function* buildPortalTalus({ writer, P, data, rand, bedded, openSky, zp, out }) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const key = i + (side > 0 ? 800 : 700);
      const ww = 0.62 + rand(key, 95) ** 1.6 * 1.9;
      const u = 2.95 + rand(key, 96) * 1.75;
      const radius = 0.06 + rand(key, 97) ** 2 * 0.17;
      const toe = bedded(side * u, zp + out * ww);
      if (ww >= 0.95 && toe > -0.25) continue;
      const rest = ww < 0.95 ? -0.6 : Math.max(toe, -0.78);
      rock(writer, P, data, side * u, rest + radius * 0.14, ww, radius, (n) => rand(key * 83 + n, 98), openSky(ww));
      if (i % 7 === 6) yield;
    }
    for (let i = 0; i < (out > 0 ? 66 : 30); i++) {
      const key = i + (side > 0 ? 1800 : 1600);
      const ww = 1.1 + ((i + rand(key, 121)) / (out > 0 ? 66 : 30)) * 17.5;
      const u = 3.14 + rand(key, 122) * 0.3;
      const radius = 0.06 + rand(key, 123) ** 2 * 0.14;
      rock(writer, P, data, side * u, bedded(side * u, zp + out * ww) + radius * 0.12, ww, radius, (n) => rand(key * 91 + n, 124), openSky(ww));
      if (i % 7 === 6) yield;
    }
    for (let i = 0; i < (out > 0 ? 64 : 22); i++) {
      const key = i + (side > 0 ? 1400 : 1200);
      const ww = 17.5 + rand(key, 111) * 29;
      const u = 3.4 + rand(key, 112) ** 1.7 * 1.5;
      const radius = 0.05 + rand(key, 113) ** 3 * 0.2;
      const foot = bedded(side * u, zp + out * ww);
      if (foot < -0.85) continue;
      rock(writer, P, data, side * u, foot + radius * 0.1, ww, radius, (n) => rand(key * 89 + n, 114), openSky(ww));
      if (i % 7 === 6) yield;
    }
  }
  yield;
}
