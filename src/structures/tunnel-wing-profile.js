/** Sample each terrain mesh row into a clipped lateral profile for one portal wing wall. */
export function createWingRows(track, terrain, zp, out, side, stations, terrainCols) {
  return stations.map((z) => {
    const ww = (z - zp) * out;
    const sample = ww < 0.1 ? zp + out * 0.3 : z;
    const x = track.X(z), y = track.Y(z);
    const limit = 11.3 - 10.2 * Math.min(1, Math.max(0, ww / 18.5)) ** 0.9;
    const meshAt = (c) => terrain.height(x + side * c, sample) - y;
    const colV = terrainCols.map((c, i) => (i < terrainCols.length - 1 ? meshAt(c) : meshAt(9.0) + (meshAt(10.4) - meshAt(9.0)) * ((c - 9.0) / 1.4)));
    const meshV = (u) => {
      let i = 0;
      while (i < terrainCols.length - 2 && terrainCols[i + 1] < u) i++;
      const t = (u - terrainCols[i]) / (terrainCols[i + 1] - terrainCols[i]);
      return colV[i] + (colV[i + 1] - colV[i]) * t;
    };
    let prevU = 3.38, prevV = meshV(3.38);
    const pts = [[3.38, prevV]];
    let stopped = false;
    for (const c of terrainCols.slice(1)) {
      if (stopped) { pts.push(pts[pts.length - 1]); continue; }
      const v = meshV(c);
      if (v > limit) {
        const t = Math.min(1, Math.max(0, (limit - prevV) / Math.max(0.01, v - prevV)));
        pts.push([prevU + (c - prevU) * t, prevV + (v - prevV) * t]);
        stopped = true;
      } else { pts.push([c, v]); prevU = c; prevV = v; }
    }
    return { ww, pts };
  });
}
