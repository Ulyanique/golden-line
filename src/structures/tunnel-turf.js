import { Writer } from './writer.js';
import { COLUMNS } from '../world/chunk.js';
import { createDrawnGround } from './tunnel-geometry.js';
import { skyline } from './tunnel-banks.js';

/**
 * A skin of rough turf laid exactly on the slopes of the cutting. The terrain's own texture is laid from
 * above, so on faces as steep as these it is dragged into streaks that read as poured sand. The skin takes
 * the terrain mesh's own rows, columns and diagonals (world/chunk.js), a finger's width above it, with its
 * texture measured down the slope; where the ground flattens out it breaks up and gives way to the field.
 */
export function* buildTurf(helpers, zp, out, zRef) {
  const { track, terrain } = helpers;
  const w = new Writer({ aTurf: 2 });
  const skyAt = skyline(helpers, zp, out);
  yield;
  const rows = [{ z: zp + out * 0.02, sample: zp + out * 0.3 }];
  const first = out > 0 ? Math.ceil((zp + 0.45) / 2.5) * 2.5 : Math.floor((zp - 0.45) / 2.5) * 2.5;
  for (let z = first; Math.abs(z - zp) < 52; z += out * 2.5) rows.push({ z, sample: z });
  const columns = COLUMNS.filter((c) => c >= 3.05 && c <= 14);
  for (const s of [-1, 1]) {
    const grid = [];
    for (const row of rows) {
      const x = track.X(row.z);
      grid.push(columns.map((c) => [x + s * c, terrain.height(x + s * c, row.sample), row.z]));
      yield;
    }
    const verts = grid.map((line, r) => {
      let slant = 0;
      const ww = Math.abs(rows[r].z - zp);
      return line.map((p, c) => {
        if (c) slant += Math.hypot(p[0] - line[c - 1][0], p[1] - line[c - 1][1]);
        const a = line[Math.max(0, c - 1)], b = line[Math.min(line.length - 1, c + 1)];
        const near = grid[Math.max(0, r - 1)][c], far = grid[Math.min(grid.length - 1, r + 1)][c];
        const rise = Math.abs(b[1] - a[1]) / Math.max(0.1, Math.abs(b[0] - a[0]));
        // across the line crossed with along it, turned to face up
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = far[0] - near[0], vy = far[1] - near[1], vz = far[2] - near[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = (Math.hypot(nx, ny, nz) || 1) * (ny < 0 ? -1 : 1);
        nx /= l; ny /= l; nz /= l;
        // (ragged along the foot too, where it meets the cinders)
        const cover = Math.min(c ? 1 : 0.22, Math.max(0, (rise - 0.07) / 0.28)) * Math.min(1, Math.max(0, (50 - ww) / 8));
        return { p: [p[0], p[1] + 0.025, p[2] - zRef], n: [nx, ny, nz], uv: [rows[r].z - zp, slant], vals: { aTurf: [cover, skyAt(ww)] } };
      });
    });
    yield;
    for (let r = 0; r < verts.length - 1; r++) {
      for (let c = 0; c < columns.length - 1; c++) {
        const corners = [verts[r][c], verts[r + 1][c], verts[r + 1][c + 1], verts[r][c + 1]];
        if (corners.every((q) => q.vals.aTurf[0] <= 0.02)) continue;
        const ids = corners.map((q) => w.vert(q.p, q.n, q.uv[0], q.uv[1], q.vals));
        // the same diagonal as the terrain's: from the next row to the next column outward on the +x side
        if (s > 0) { w.orientedTri(ids[0], ids[1], ids[3]); w.orientedTri(ids[3], ids[1], ids[2]); }
        else { w.orientedTri(ids[0], ids[1], ids[2]); w.orientedTri(ids[0], ids[2], ids[3]); }
      }
    }
    yield;
  }
  return w.geometry();
}

