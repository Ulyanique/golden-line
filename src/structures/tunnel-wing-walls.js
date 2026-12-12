import { TERRAIN_COLS } from './tunnel-settings.js';
import { createWingRows } from './tunnel-wing-profile.js';

/** Build the paired wing-wall faces and coping stones, yielding at the same per-side geometry boundaries. */
export function* buildPortalWingWalls({ track, terrain, zp, out, quad, rand }) {
  const stations = [zp + out * 0.02];
  const first = out > 0 ? Math.ceil((zp + 0.45) / 2.5) * 2.5 : Math.floor((zp - 0.45) / 2.5) * 2.5;
  for (let z = first; Math.abs(z - zp) < 19.5; z += out * 2.5) stations.push(z);
  const LIFT = 0.24;
  const liftAt = (ww) => LIFT * Math.min(1, (19.5 - ww) / 4);
  const wings = {};
  for (const s of [-1, 1]) {
    const rowsOut = wings[s] = createWingRows(track, terrain, zp, out, s, stations, TERRAIN_COLS);
    yield;
    for (let j = 0; j < rowsOut.length - 1; j++) {
      const A = rowsOut[j], Bn = rowsOut[j + 1];
      const lift = (row) => liftAt(row.ww);
      for (let i = 0; i < A.pts.length - 1; i++) {
        const c = [[s * A.pts[i][0], A.pts[i][1] + lift(A), A.ww], [s * A.pts[i + 1][0], A.pts[i + 1][1] + lift(A), A.ww],
          [s * Bn.pts[i + 1][0], Bn.pts[i + 1][1] + lift(Bn), Bn.ww], [s * Bn.pts[i][0], Bn.pts[i][1] + lift(Bn), Bn.ww]];
        if (Math.abs(c[1][0] - c[0][0]) < 0.01 && Math.abs(c[2][0] - c[3][0]) < 0.01) continue;
        const du = A.pts[i + 1][0] - A.pts[i][0] || 1, dv = A.pts[i + 1][1] - A.pts[i][1];
        const l = Math.hypot(du, dv);
        const n = [(-s * dv) / l, du / l, 0];
        const slant = (u, v) => Math.hypot(u - 3.38, v + 0.7);
        quad(c, n, { part: 4, ledge: 90, soot: 0, warm: 0.42, ao: 0.92 },
          c.map(([u, v, ww]) => [ww, slant(Math.abs(u), v)]));
      }
      const kerb = (row) => [s * row.pts[0][0], row.pts[0][1] + lift(row), row.ww];
      const t0 = kerb(A), t1 = kerb(Bn);
      quad([[t0[0], t0[1] - 0.9, t0[2]], [t1[0], t1[1] - 0.9, t1[2]], t1, t0], [-s, 0, 0], { part: 7, ledge: 90, warm: 0.3, ao: 0.42, soot: 0.25 });
      const topA = A.pts[A.pts.length - 1], topB = Bn.pts[Bn.pts.length - 1];
      const q0 = [s * topA[0], topA[1] + lift(A), A.ww], q1 = [s * topB[0], topB[1] + lift(Bn), Bn.ww];
      const H = 0.3, WD = 0.58;
      const STONES = Math.max(1, Math.round(Math.abs(Bn.ww - A.ww) / 0.72));
      for (let n = 0; n < STONES; n++) {
        const key = j * 53 + n + (s > 0 ? 900 : 0);
        const f0 = n / STONES + 0.012, f1 = (n + 1) / STONES - 0.012;
        const at = (f) => [q0[0] + (q1[0] - q0[0]) * f, q0[1] + (q1[1] - q0[1]) * f, q0[2] + (q1[2] - q0[2]) * f];
        const a = at(f0), b = at(f1);
        const sit = (rand(key, 81) - 0.5) * 0.09, proud = (rand(key, 82) - 0.5) * 0.08;
        const o = { part: 7, ledge: 90, soot: 0, ao: 0.75 + rand(key, 83) * 0.45 };
        const lowA = [a[0] - s * (WD * 0.32 + proud), a[1] - 0.1, a[2]], lowB = [b[0] - s * (WD * 0.32 + proud), b[1] - 0.1, b[2]];
        const hiA = [lowA[0] + s * 0.06, a[1] + H + sit, a[2]], hiB = [lowB[0] + s * 0.06, b[1] + H + sit, b[2]];
        const backA = [a[0] + s * WD, a[1] + H + sit - 0.05, a[2]], backB = [b[0] + s * WD, b[1] + H + sit - 0.05, b[2]];
        quad([lowA, lowB, hiB, hiA], [-s, 0.25, 0], o);
        quad([hiA, hiB, backB, backA], [0, 1, 0], o);
        quad([backA, backB, [backB[0], backB[1] - 1.3, backB[2]], [backA[0], backA[1] - 1.3, backA[2]]], [s, 0, 0], o);
        for (const [lo, hi, bk, dir] of [[lowA, hiA, backA, -out], [lowB, hiB, backB, out]]) quad([lo, hi, bk, [bk[0], lo[1], bk[2]]], [0, 0, dir], o);
      }
    }
  }
  yield;
  return { wings, liftAt };
}
