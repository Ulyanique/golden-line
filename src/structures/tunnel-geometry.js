/** Interpolate the height of the triangulated terrain grid near a tunnel cutting. */
export function createDrawnGround({ track, terrain }, columns) {
  const cache = new Map();
  const corner = (row, i) => {
    const key = row * 4096 + i;
    let height = cache.get(key);
    if (height === undefined) {
      const z = row * 2.5;
      height = terrain.height(track.X(z) + columns[i], z);
      cache.set(key, height);
    }
    return height;
  };
  return (distance, z) => {
    let i = 0;
    while (i < columns.length - 2 && columns[i + 1] < distance) i++;
    const u = Math.min(1, Math.max(0, (distance - columns[i]) / (columns[i + 1] - columns[i])));
    const row = Math.floor(z / 2.5), v = z / 2.5 - row;
    const near = corner(row, i) + (corner(row, i + 1) - corner(row, i)) * u;
    const far = corner(row + 1, i) + (corner(row + 1, i + 1) - corner(row + 1, i)) * u;
    return near + (far - near) * v - track.Y(z);
  };
}

/** Build a piecewise-linear batter face. `at(ww, q)` returns its point and outward normal. */
export function createBatter(rows, side, liftAt) {
  const profile = (ww) => {
    let j = 0;
    while (j < rows.length - 2 && rows[j + 1].ww < ww) j++;
    const A = rows[j], B = rows[j + 1];
    const t = Math.min(1, Math.max(0, (ww - A.ww) / (B.ww - A.ww || 1)));
    return A.pts.map(([u, v], i) => [u + (B.pts[i][0] - u) * t, v + (B.pts[i][1] - v) * t + liftAt(ww)]);
  };
  const measure = (pts) => pts.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
  return {
    side,
    first: rows[0].ww,
    last: rows[rows.length - 1].ww,
    length: (ww) => measure(profile(ww)),
    at(ww, q) {
      const pts = profile(ww);
      let left = measure(pts) * Math.min(1, Math.max(0, q));
      let i = 1;
      let seg = 0;
      for (; i < pts.length - 1; i++) {
        seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (left <= seg) break;
        left -= seg;
      }
      const p0 = pts[i - 1], p1 = pts[i];
      seg = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1e-6;
      const t = Math.min(1, left / seg);
      const du = p1[0] - p0[0] || 1e-6, dv = p1[1] - p0[1];
      const l = Math.hypot(du, dv);
      return { u: side * (p0[0] + du * t), v: p0[1] + dv * t, ww, nu: (-side * dv) / l, nv: du / l };
    },
  };
}
