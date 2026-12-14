/** Build the two depth bands of the portal reveal, with inward normals and continuous arch-length UVs. */
export function createPortalReveal(opening, back, front) {
  const panels = [];
  let arc = 0;
  for (let i = 0; i < opening.length - 1; i++) {
    const [u0, v0] = opening[i], [u1, v1] = opening[i + 1];
    const len = Math.hypot(u1 - u0, v1 - v0);
    if (len < 1e-4) continue;
    let nu = v1 - v0, nv = -(u1 - u0);
    if (nu * -((u0 + u1) / 2) + nv * (2.2 - (v0 + v1) / 2) < 0) { nu = -nu; nv = -nv; }
    const magnitude = Math.hypot(nu, nv);
    for (const [near, far, ao, soot] of [[back, -0.3, 0.45, 0.75], [-0.3, front, 0.8, 0.32]]) {
      panels.push({
        corners: [[u0, v0, near], [u1, v1, near], [u1, v1, far], [u0, v0, far]],
        normal: [nu / magnitude, nv / magnitude, 0],
        values: { ao, soot, part: 5 },
        uvs: [[near, arc], [near, arc + len], [far, arc + len], [far, arc]],
      });
    }
    arc += len;
  }
  return panels;
}
