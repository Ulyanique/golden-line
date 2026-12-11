import * as THREE from 'three/webgpu';

/** One rock-faced stone bedded on a batter: a tilted, bevelled face `depth` metres proud, with its sides. */
export function roughStone(w, P, data, face, w0, w1, q0, q1, depth, rand, o) {
  const base = [face.at(w0, q0), face.at(w1, q0), face.at(w1, q1), face.at(w0, q1)];
  const tiltA = (rand(0) - 0.5) * 0.028, tiltB = (rand(1) - 0.5) * 0.028;
  const lift = [depth + tiltA, depth - tiltB, depth - tiltA, depth + tiltB].map((d) => Math.max(0.015, d));
  const mid = [0, 1, 2].map((k) => (k === 0 ? base.reduce((a, p) => a + p.u, 0) : k === 1 ? base.reduce((a, p) => a + p.v, 0) : base.reduce((a, p) => a + p.ww, 0)) / 4);
  const top = base.map((p, i) => {
    const pull = 0.08 + rand(2 + i) * 0.16;
    return [p.u + p.nu * lift[i] + (mid[0] - p.u) * pull, p.v + p.nv * lift[i] + (mid[1] - p.v) * pull, p.ww + (mid[2] - p.ww) * pull * 0.6];
  });
  const foot = base.map((p) => [p.u, p.v, p.ww]);
  const shift = [rand(8) * 17, rand(9) * 11];
  /** Coordinates in the plane of one face, so that no side of a stone ever smears its texture. */
  const flatten = (world, nx, ny, nz) => {
    let tx = world[1][0] - world[0][0], ty = world[1][1] - world[0][1], tz = world[1][2] - world[0][2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    return world.map((p) => {
      const dx = p[0] - world[0][0], dy = p[1] - world[0][1], dz = p[2] - world[0][2];
      return [dx * tx + dy * ty + dz * tz + shift[0], dx * bx + dy * by + dz * bz + shift[1]];
    });
  };
  const emitQuad = (pts) => {
    const world = pts.map(([u, v, ww]) => P(u, v, ww));
    // the true normal of the stone's own face, turned to look away from the batter
    const ax = world[2][0] - world[0][0], ay = world[2][1] - world[0][1], az = world[2][2] - world[0][2];
    const bx = world[3][0] - world[1][0], by = world[3][1] - world[1][1], bz = world[3][2] - world[1][2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const centre = P(mid[0] - base[0].nu * 0.25, mid[1] - base[0].nv * 0.25, mid[2]);
    const ox = world.reduce((a, p) => a + p[0], 0) / 4 - centre[0], oy = world.reduce((a, p) => a + p[1], 0) / 4 - centre[1], oz = world.reduce((a, p) => a + p[2], 0) / 4 - centre[2];
    const l = Math.hypot(nx, ny, nz) || 1;
    const flip = nx * ox + ny * oy + nz * oz < 0 ? -1 : 1;
    nx *= flip / l; ny *= flip / l; nz *= flip / l;
    w.quad(world[0], world[1], world[2], world[3], [nx, ny, nz], flatten(world, nx, ny, nz), pts.map(([u, v]) => data(u, v, o)));
  };
  emitQuad(top);
  for (let k = 0; k < 4; k++) emitQuad([foot[k], foot[(k + 1) % 4], top[(k + 1) % 4], top[k]]);
}

// an icosahedron, subdivided once, as unit triangles
const ROCK_FACES = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.getAttribute('position');
  const out = [];
  for (let i = 0; i < p.count; i += 3) out.push([0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]));
  g.dispose();
  return out;
})();

/** A weathered lump of the local stone, split along flat faces, mossy in its crevices. */
export function rock(w, P, data, cu, cv, cww, radius, rand, sky) {
  const sx = 0.8 + rand(1) * 0.55, sy = 0.55 + rand(2) * 0.4, sw = 0.9 + rand(3) * 0.9;
  const lean = (rand(4) - 0.5) * 0.8;
  const warp = ([x, y, z]) => {
    // the same corner must move the same way in every triangle that shares it
    const key = Math.round((x * 31 + 53) * 7) * 131 + Math.round((y * 29 + 47) * 5) * 17 + Math.round((z * 37 + 41) * 3);
    const broad = Math.sin(x * 3.1 + rand(5) * 6.28) * Math.sin(y * 2.7 + rand(6) * 6.28) * Math.sin(z * 3.5 + rand(7) * 6.28);
    const k = 0.86 + broad * 0.34 + rand(10 + (key % 977)) * 0.24;
    return [cu + x * radius * sx * k, cv + (y * sy + x * lean * 0.35) * radius * k, cww + z * radius * sw * k];
  };
  for (const tri of ROCK_FACES) {
    const pts = tri.map(warp);
    const world = pts.map(([u, v, ww]) => P(u, v, ww));
    const ax = world[1][0] - world[0][0], ay = world[1][1] - world[0][1], az = world[1][2] - world[0][2];
    const bx = world[2][0] - world[0][0], by = world[2][1] - world[0][1], bz = world[2][2] - world[0][2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const mid = P(cu, cv, cww);
    const flip = nx * (world[0][0] - mid[0]) + ny * (world[0][1] - mid[1]) + nz * (world[0][2] - mid[2]) < 0 ? -1 : 1;
    const l = (Math.hypot(nx, ny, nz) || 1) * flip;
    nx /= l; ny /= l; nz /= l;
    const flat = Math.abs(ny) > 0.72;
    w.poly(world, [nx, ny, nz], pts.map(([u, v, ww]) => (flat ? [ww, u] : [Math.abs(nx) > 0.6 ? ww : u, v])),
      pts.map(([u, v]) => data(u, v, { part: 7, ledge: 90, soot: 0, warm: 0.5, ao: 0.82, sky })));
  }
}

