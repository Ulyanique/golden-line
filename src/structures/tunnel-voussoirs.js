/** Emit the segmented portal arch stones, including their chamfered faces and reveal-side returns. */
export function emitPortalVoussoirs(quad, { radius, spring, front, frontDepth, out, rand, sootAt, count = 29 }) {
  for (let i = 0; i < count; i++) {
    const key = i === (count - 1) / 2;
    const gap = 0.0035;
    const t0 = Math.PI - (i / count) * Math.PI - gap, t1 = Math.PI - ((i + 1) / count) * Math.PI + gap;
    const r0 = radius - 0.005;
    const r1 = key ? radius + 1.5 : radius + (i % 2 ? 0.98 : 1.14);
    const proud = frontDepth + (key ? 0.33 : 0.26 + rand(i, 3) * 0.05);
    const at = (t, r) => [r * Math.cos(t), spring + r * Math.sin(t)];
    const A = at(t0, r0), B = at(t1, r0), C = at(t1, r1), D = at(t0, r1);
    const shift = rand(i, 9) * 30;
    const o = { part: 1, ao: 0.9 + rand(i, 5) * 0.2, soot: sootAt(0, 7.5 + Math.sin((t0 + t1) / 2) * 1.4) * 0.7 * Math.sin((t0 + t1) / 2) };
    const uvs = (list) => list.map(([x, y]) => [x + shift, y + shift * 0.31]);
    const mid = [(A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4];
    const inset = ([x, y]) => { const dx = mid[0] - x, dy = mid[1] - y, l = Math.hypot(dx, dy); return [x + (dx / l) * 0.065, y + (dy / l) * 0.065]; };
    const ring = [A, B, C, D], faceRing = ring.map(inset);
    quad(faceRing.map(([x, y]) => [x, y, proud]), front, o, uvs(faceRing));
    for (let k = 0; k < 4; k++) {
      const p0 = ring[k], p1 = ring[(k + 1) % 4], q0 = faceRing[k], q1 = faceRing[(k + 1) % 4];
      let nx = (p0[0] + p1[0]) / 2 - mid[0], ny = (p0[1] + p1[1]) / 2 - mid[1];
      const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      quad([[p0[0], p0[1], proud - 0.05], [p1[0], p1[1], proud - 0.05], [q1[0], q1[1], proud], [q0[0], q0[1], proud]], [nx * 0.7, ny * 0.7, out * 0.7], o, uvs([p0, p1, q1, q0]));
      quad([[p0[0], p0[1], frontDepth - 0.03], [p1[0], p1[1], frontDepth - 0.03], [p1[0], p1[1], proud - 0.05], [p0[0], p0[1], proud - 0.05]], [nx, ny, 0], o, uvs([p0, p1, p1, p0]));
    }
  }
}
