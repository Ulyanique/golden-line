/** Emit the projecting curved hood mould above the portal's voussoir ring. */
export function emitPortalHoodMould(quad, { radius, spring, front, frontDepth, sootAt, count = 36 }) {
  for (let i = 0; i < count; i++) {
    const t0 = Math.PI - (i / count) * Math.PI, t1 = Math.PI - ((i + 1) / count) * Math.PI;
    const at = (t, r) => [r * Math.cos(t), spring + r * Math.sin(t)];
    const A = at(t0, radius + 1.22), B = at(t1, radius + 1.22), C = at(t1, radius + 1.44), D = at(t0, radius + 1.44);
    const proud = frontDepth + 0.3;
    const o = { part: 2, soot: sootAt(0, 8.5) * Math.max(0, Math.sin(t0)) * 0.5 };
    quad([[A[0], A[1], proud], [B[0], B[1], proud], [C[0], C[1], proud - 0.04], [D[0], D[1], proud - 0.04]], front, o);
    const tm = (t0 + t1) / 2;
    quad([[D[0], D[1], proud - 0.04], [C[0], C[1], proud - 0.04], [C[0], C[1], frontDepth], [D[0], D[1], frontDepth]], [Math.cos(tm), Math.sin(tm), 0], o);
    quad([[A[0], A[1], frontDepth], [B[0], B[1], frontDepth], [B[0], B[1], proud], [A[0], A[1], proud]], [-Math.cos(tm), -Math.sin(tm), 0], { ...o, ao: 0.7 });
  }
}
