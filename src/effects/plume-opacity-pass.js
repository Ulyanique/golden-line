import { clamp, smoothstep } from '../core/math.js';

export const PLUME_SHADOW_GRID_SIZE = 72;

/** Build one directional opacity/height accumulation pass over the live plume puffs. */
export function createPlumeOpacityPass({ alive, grid, heights, sorted, getAerial, kind = {}, gridSize = PLUME_SHADOW_GRID_SIZE }) {
  const { CORE, BURST, KNUCKLE } = kind;
  const byKey = (a, b) => b.key - a.key;
  function opacityPass(L, field, keep) {
    let e1x = L.z, e1z = -L.x;
    let m = Math.hypot(e1x, e1z);
    if (m < 1e-3) { e1x = 1; e1z = 0; m = 1; }
    e1x /= m; e1z /= m;
    const e2x = L.y * e1z, e2y = L.z * e1x - L.x * e1z, e2z = -L.y * e1x;
    const ref = alive[0];
    const rx = ref.px, ry = ref.py, rz = ref.pz;
    let umin = 1e9, umax = -1e9, vmin = 1e9, vmax = -1e9;
    sorted.length = 0;
    for (const p of alive) {
      const dx = p.px - rx, dy = p.py - ry, dz = p.pz - rz;
      p.su = dx * e1x + dz * e1z;
      p.sv = dx * e2x + dy * e2y + dz * e2z;
      p.key = dx * L.x + dy * L.y + dz * L.z;
      if (p.su < umin) umin = p.su;
      if (p.su > umax) umax = p.su;
      if (p.sv < vmin) vmin = p.sv;
      if (p.sv > vmax) vmax = p.sv;
      sorted.push(p);
    }
    sorted.sort(byKey);
    // A margin of a few metres round the puffs keeps their whole footprint on the map.
    umin -= 4; umax += 4; vmin -= 4; vmax += 4;
    const cell = Math.max(0.6, Math.max(umax - umin, vmax - vmin) / (gridSize - 3));
    grid.fill(0);
    if (keep) heights.fill(0);
    for (const p of sorted) {
      const gu = (p.su - umin) / cell + 1, gv = (p.sv - vmin) / cell + 1;
      const iu = Math.min(gridSize - 2, Math.max(0, Math.floor(gu))), iv = Math.min(gridSize - 2, Math.max(0, Math.floor(gv)));
      const fu = clamp(gu - iu, 0, 1), fv = clamp(gv - iv, 0, 1);
      const k = iv * gridSize + iu;
      p[field] = (grid[k] * (1 - fu) + grid[k + 1] * fu) * (1 - fv) + (grid[k + gridSize] * (1 - fu) + grid[k + gridSize + 1] * fu) * fv;
      const R = Math.max(1.1, (p.r * 0.9) / cell);
      // A big white body in open sun is lit deep by its own scattering, so it shades itself less.
      const weight = p.a * (p.kind === CORE || p.kind === BURST ? 0.17 : p.kind === KNUCKLE ? 0.1 : 0.05)
        * smoothstep(0.25, 1.4, p.r) * (1 - 0.26 * getAerial());
      const u0 = Math.max(0, Math.ceil(gu - R)), u1 = Math.min(gridSize - 1, Math.floor(gu + R));
      const v0 = Math.max(0, Math.ceil(gv - R)), v1 = Math.min(gridSize - 1, Math.floor(gv + R));
      const inv = 1 / (R * R);
      for (let v = v0; v <= v1; v++) {
        for (let uu = u0; uu <= u1; uu++) {
          const q = ((uu - gu) * (uu - gu) + (v - gv) * (v - gv)) * inv;
          if (q < 1) {
            grid[v * gridSize + uu] += weight * (1 - q);
            if (keep) heights[v * gridSize + uu] += weight * (1 - q) * (p.py - ry);
          }
        }
      }
    }
    if (keep) {
      keep.data.set(grid);
      keep.height.set(heights);
      keep.ref[0] = rx; keep.ref[1] = ry; keep.ref[2] = rz;
      keep.e1[0] = e1x; keep.e1[1] = 0; keep.e1[2] = e1z;
      keep.e2[0] = e2x; keep.e2[1] = e2y; keep.e2[2] = e2z;
      keep.umin = umin; keep.vmin = vmin; keep.cell = cell;
    }
  }
  return opacityPass;
}
