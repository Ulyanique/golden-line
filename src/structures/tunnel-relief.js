import { createBatter } from './tunnel-geometry.js';
import { roughStone } from './tunnel-rock.js';

/** Emit dressed relief courses and raking buttresses over both terrain-following portal batters. */
export function* buildPortalRelief({ wings, liftAt, writer, P, data, rand }) {
  for (const s of [-1, 1]) {
    const face = createBatter(wings[s], s, liftAt);
    for (let j = 0; j < wings[s].length - 1; j++) {
      const from = wings[s][j].ww, to = wings[s][j + 1].ww;
      const slope = face.length((from + to) / 2);
      if (slope < 0.5) continue;
      const courses = Math.max(1, Math.round(slope / 0.36));
      for (let k = 0; k < courses; k++) {
        let a0 = from;
        for (let n = 0; a0 < to - 0.02; n++) {
          const key = j * 977 + k * 31 + n + (s > 0 ? 5000 : 0);
          let a1 = Math.min(to, a0 + 0.3 + rand(key, 41) * rand(key, 45) * 1.05);
          if (to - a1 < 0.22) a1 = to;
          const depth = 0.02 + rand(key, 42) ** 3 * 0.095;
          const rise = (rand(key, 46) - 0.5) * 0.28;
          roughStone(writer, P, data, face, a0 + 0.012, a1 - 0.012, (k + 0.04 + rise) / courses, (k + 0.96 + rise * 0.6) / courses, depth,
            (n2) => rand(key, 50 + n2), { part: 7, ao: 0.66 + rand(key, 43) * 0.5, warm: 0.28 + rand(key, 44) * 0.5, ledge: 90, soot: 0 });
          a0 = a1;
        }
      }
      yield;
    }
    for (const [at, half] of [[6.4, 0.46], [13.2, 0.38]]) {
      const slope = face.length(at);
      if (slope < 0.9) continue;
      const courses = Math.max(2, Math.round(slope / 0.46));
      for (let k = 0; k < courses; k++) {
        const key = Math.round(at * 10) * 100 + k + (s > 0 ? 7000 : 0);
        const wide = half * (k % 2 ? 0.62 : 0.9) * (0.75 + rand(key, 62) * 0.6);
        const off = (rand(key, 63) - 0.5) * 0.3;
        const depth = 0.16 - 0.08 * (k / courses);
        roughStone(writer, P, data, face, at + off - wide, at + off + wide, (k + 0.04) / courses, (k + 0.96) / courses, depth,
          (n2) => 0.5 + (rand(key, 60 + n2) - 0.5) * 0.8, { part: 7, ao: 0.72 + rand(key, 61) * 0.5, warm: 0.45, ledge: 90, soot: 0 });
      }
    }
    yield;
  }
}
