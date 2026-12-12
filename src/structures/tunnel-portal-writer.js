import { Writer } from './writer.js';
import { hashFloat } from '../core/rng.js';
import { createPortalStoneEmitter } from './tunnel-portal-stone.js';

/** Shared coordinate, material-attribute and mesh-writing context for one portal face. */
export function createPortalWriterContext({ helpers, seg, track, zp, out, zRef }) {
  const writer = new Writer({ aStone: 4, aWall: 3 });
  const rand = (i, k = 0) => hashFloat(i, k + (out > 0 ? 500 : 0), seg.seed & 0xffff);
  const warmth = 0.78;
  const f0 = helpers.lineAt(zp + out * 2, {});
  const horizonLow = helpers.horizonTan(f0.x, f0.y + 5, zp + out * 3);
  const horizonHigh = helpers.horizonTan(f0.x, f0.y + 12.5, zp + out * 2);
  const P = (u, v, ww) => {
    const z = zp + out * ww;
    return [track.X(z) + u, track.Y(z) + v, z - zRef];
  };
  const front = [0, 0, out];
  const sootAt = (u, v) => {
    const du = u / 3.4, dv = (v - 9.1) / 2.6;
    return Math.min(1, Math.exp(-(du * du + dv * dv)) * 1.25);
  };
  const data = (u, v, o) => ({
    aStone: [Math.max(0, (o.ledge ?? 10.4) - v), Math.max(0, v + 0.9), o.ao ?? 1, o.soot ?? sootAt(u, v)],
    aWall: [o.warm ?? warmth, o.sky ?? horizonLow + (horizonHigh - horizonLow) * Math.min(1, Math.max(0, (v - 5) / 7.5)), o.part ?? 0],
  });
  const quad = (c, normal, o = {}, uvs = null) => {
    const pts = c.map(([u, v, ww]) => P(u, v, ww));
    const vals = c.map(([u, v]) => data(u, v, o));
    const uv = uvs ?? c.map(([u, v, ww]) => {
      const n = Array.isArray(normal[0]) ? normal[0] : normal;
      if (Math.abs(n[1]) > 0.72) return [u, ww];
      return [Math.abs(n[2]) > 0.7 ? u : ww, v];
    });
    writer.quad(pts[0], pts[1], pts[2], pts[3], normal, uv, vals);
  };
  const stone = createPortalStoneEmitter(quad, rand, front, out);
  return { writer, rand, warmth, horizonHigh, P, front, sootAt, data, quad, stone };
}
