/** Emit portal dentils, cornice courses, parapet wall, coping and central date-stone surround. */
export function emitPortalCornice(stone, quad, { edge, front, back, out, sootAt }) {
  for (let u = -6.2; u <= 6.2; u += 0.42) stone(u - 0.11, u + 0.11, 10.22, 10.46, front - 0.02, front + 0.3, { part: 1, soot: sootAt(u, 10.3) }, 0.02);
  const cornice = [[10.46, 10.62, 0.3], [10.62, 10.84, 0.56], [10.84, 11.0, 0.74]];
  for (const [v0, v1, proud] of cornice) {
    for (let k = 0; k < 11; k++) {
      const u0 = -edge - 0.1 + (k * (edge * 2 + 0.2)) / 11, u1 = u0 + (edge * 2 + 0.2) / 11 - 0.018;
      stone(u0, u1, v0, v1, back + 0.3, front + proud, { part: 2, ledge: v1, soot: sootAt((u0 + u1) / 2, v0) * 0.8 }, 0.025);
    }
  }
  for (let k = 0; k < 8; k++) {
    const u0 = -edge + (k * edge * 2) / 8, u1 = u0 + (edge * 2) / 8;
    quad([[u0, 11.0, front - 0.04], [u1, 11.0, front - 0.04], [u1, 12.9, front - 0.04], [u0, 12.9, front - 0.04]], [0, 0, out], { ledge: 12.9 });
    quad([[u0, 9.8, back], [u1, 9.8, back], [u1, 12.9, back], [u0, 12.9, back]], [0, 0, -out], { ledge: 12.9, soot: 0 });
    stone(u0 + 0.01, u1 - 0.01, 12.9, 13.2, back - 0.24, front + 0.2, { part: 2, ledge: 13.2, soot: 0.1 }, 0.04);
  }
  stone(-2.5, 2.5, 13.2, 13.56, back - 0.1, front + 0.14, { part: 2, ledge: 13.56 });
  stone(-1.3, 1.3, 13.56, 13.92, back + 0.1, front + 0.08, { part: 2, ledge: 13.92 });
  stone(-1.9, 1.9, 11.28, 12.62, front - 0.05, front + 0.16, { part: 1, ledge: 12.9 }, 0.09);
  stone(-1.58, 1.58, 11.46, 12.44, front + 0.1, front + 0.2, { part: 1, ao: 0.82 }, 0.03);
  for (const side of [-1, 1]) {
    const u = side * edge;
    quad([[u, -1.6, back], [u, -1.6, front], [u, 12.9, front], [u, 12.9, back]], [side, 0, 0], { ledge: 12.9, soot: 0 });
  }
  quad([[-edge, 10.4, back], [edge, 10.4, back], [edge, 10.4, front], [-edge, 10.4, front]], [0, 1, 0], { part: 2 });
}
