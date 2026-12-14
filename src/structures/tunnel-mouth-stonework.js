/** Build the portal mouth's terrain-tucked wedge, coursed stone face and segmented coping. */
export function* buildPortalMouthStonework({ track, terrain, zp, out, zRef, writer, rand, data }) {
  for (const side of [-1, 1]) {
    const z = zp + out * 0.3;
    const x = track.X(zp + out * 0.02), y = track.Y(zp + out * 0.02);
    const sx = track.X(z);
    const meshAt = (c) => terrain.height(sx + side * c, z) - track.Y(z);
    const stationsU = [3.1, 3.8, 4.6, 5.5];
    const profile = stationsU.map((c) => [c, meshAt(c) + 0.2]);
    for (let i = 0; i < profile.length - 1; i++) {
      const [u0, v0] = profile[i], [u1, v1] = profile[i + 1];
      const corners = [[u0, -1.7], [u1, -1.7], [u1, v1], [u0, Math.max(-1.6, v0)]];
      const pts = corners.map(([u, v]) => [x + side * u, y + v, zp + out * 0.015 - zRef]);
      writer.quad(pts[0], pts[1], pts[2], pts[3], [0, 0, -out], corners, corners.map(([u, v]) => data(u, v, { part: 0, ledge: Math.max(v0, v1), soot: 0.55, ao: 0.4 })));
      for (let c = 0, base = -1.1; base < Math.max(v0, v1) - 0.1; c++, base += 0.3) {
        for (let cu = u0 + (c % 2) * 0.16; cu < u1 - 0.1; cu += 0.34) {
          const key = c * 71 + Math.round(cu * 53) + (side > 0 ? 4000 : 0);
          const cw = Math.min(u1 - cu, 0.24 + rand(key, 91) * 0.14);
          const roof = v0 + (v1 - v0) * ((cu + cw / 2 - u0) / (u1 - u0)) - 0.06;
          const top = Math.min(base + 0.27, roof);
          if (top - base < 0.08) continue;
          const stand = 0.02 + rand(key, 92) * 0.09;
          const at = (uu, vv, depth) => [x + side * uu, y + vv, zp + out * (0.012 - depth) - zRef];
          const o = data(cu, top, { part: 7, ledge: 90, soot: 0.15, ao: 0.5 + rand(key, 93) * 0.4 });
          const vals = [o, o, o, o];
          const face = [[cu + 0.03, base + 0.03], [cu + cw - 0.03, base + 0.03], [cu + cw - 0.03, top - 0.03], [cu + 0.03, top - 0.03]];
          const foot = [[cu + 0.008, base + 0.008], [cu + cw - 0.008, base + 0.008], [cu + cw - 0.008, top - 0.008], [cu + 0.008, top - 0.008]];
          writer.quad(at(...face[0], stand), at(...face[1], stand), at(...face[2], stand), at(...face[3], stand), [0, 0, -out], face, vals);
          for (let e = 0; e < 4; e++) {
            const n2 = [[0, -1], [1, 0], [0, 1], [-1, 0]][e];
            const p0 = foot[e], p1 = foot[(e + 1) % 4], f0 = face[e], f1 = face[(e + 1) % 4];
            writer.quad(at(...p0, 0), at(...p1, 0), at(...f1, stand), at(...f0, stand), [side * n2[0] * 0.7, n2[1] * 0.7, -out * 0.7], [p0, p1, f1, f0], vals);
          }
        }
      }
      const top = [Math.max(-1.6, v0), v1];
      const lip = (u, v, ww) => [x + side * u, y + v, zp + out * ww - zRef];
      const along = Math.hypot(u1 - u0, top[1] - top[0]) || 1;
      const nu = -(top[1] - top[0]) / along, nv = (u1 - u0) / along;
      const STONES = Math.max(1, Math.round(along / 0.42));
      for (let n = 0; n < STONES; n++) {
        const key = i * 31 + n + (side > 0 ? 6000 : 5500);
        const f0 = n / STONES + 0.02, f1 = (n + 1) / STONES - 0.02;
        const ua = u0 + (u1 - u0) * f0, ub = u0 + (u1 - u0) * f1;
        const va = top[0] + (top[1] - top[0]) * f0, vb = top[0] + (top[1] - top[0]) * f1;
        const high = 0.07 + rand(key, 99) * 0.1, deep = -0.4 - rand(key, 100) * 0.07;
        const o = data(ua, va, { part: 7, ledge: 90, soot: 0.12, ao: 0.62 + rand(key, 101) * 0.5 });
        const vals = [o, o, o, o];
        const shift = rand(key, 102) * 9;
        writer.quad(lip(ua, va + high, deep), lip(ub, vb + high * 0.8, deep), lip(ub, vb + high * 0.8, 0.12), lip(ua, va + high, 0.12), [side * nu, nv, 0],
          [[shift, 0], [shift + 0.42, 0], [shift + 0.42, 0.5], [shift, 0.5]], vals);
        writer.quad(lip(ua, va - 0.12, deep), lip(ub, vb - 0.12, deep), lip(ub, vb + high * 0.8, deep), lip(ua, va + high, deep), [0, 0, -out],
          [[shift, 0], [shift + 0.42, 0], [shift + 0.42, 0.24], [shift, 0.24]], vals);
        for (const [uu, vv, h] of [[ua, va, high], [ub, vb, high * 0.8]]) {
          writer.quad(lip(uu, vv - 0.12, deep), lip(uu, vv - 0.12, 0.12), lip(uu, vv + h, 0.12), lip(uu, vv + h, deep), [side * (uu === ua ? -1 : 1), 0, 0],
            [[shift, 0], [shift + 0.5, 0], [shift + 0.5, 0.2], [shift, 0.2]], vals);
        }
      }
    }
  }
  yield;
}
