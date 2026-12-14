/** Emit the paired portal jamb quoins, rusticated pilasters, caps and pyramid finials. */
export function emitPortalJambsAndPilasters(stone, quad, { radius, spring, front, back, warmth, out, rand }) {
  for (const side of [-1, 1]) {
    const span = (x0, x1) => (side > 0 ? [x0, x1] : [-x1, -x0]);
    let v = -1.6;
    for (let k = 0; v < spring - 0.4; k++) {
      const h = Math.min(0.56, spring - 0.36 - v);
      const [u0, u1] = span(radius + 0.004, radius + (k % 2 ? 0.86 : 1.28));
      stone(u0, u1, v, v + h - 0.016, front - 0.03, front + 0.24 + rand(k, 21) * 0.04);
      v += h;
    }
    const [i0, i1] = span(radius + 0.03, radius + 1.46);
    stone(i0, i1, spring - 0.36, spring + 0.04, front - 0.03, front + 0.34, { part: 2, ledge: spring, ao: 0.72 }, 0.07);
  }

  for (const side of [-1, 1]) {
    const span = (x0, x1) => (side > 0 ? [x0, x1] : [-x1, -x0]);
    const P0 = 6.62, P1 = 8.42;
    let v = -1.6;
    for (let k = 0; v < 10.2; k++) {
      const h = Math.min(0.62, 10.22 - v);
      if (h < 0.15) break;
      const grow = k % 2 ? 0 : 0.09;
      const [u0, u1] = span(P0 - grow, P1 + grow);
      stone(u0, u1, v, v + h - 0.03, front - 0.03, front + 0.62 + grow, { ledge: 10.2 }, 0.05);
      const [c0, c1] = span(P0 + 0.05, P1 - 0.05);
      quad([[c0, v + h - 0.03, front + 0.52], [c1, v + h - 0.03, front + 0.52], [c1, v + h, front + 0.52], [c0, v + h, front + 0.52]], [0, 0, out], { ao: 0.62, part: 1 });
      v += h;
    }
    const [k0, k1] = span(P0 - 0.2, P1 + 0.2);
    stone(k0, k1, 10.2, 10.5, back, front + 0.86, { part: 2, ledge: 10.5 });
    const [d0, d1] = span(P0 - 0.05, P1 + 0.05);
    stone(d0, d1, 11.0, 13.62, back - 0.1, front + 0.58, { part: 0, ledge: 13.6, warm: warmth }, 0.04);
    const [e0, e1] = span(P0 + 0.3, P1 - 0.3);
    stone(e0, e1, 11.35, 13.2, front + 0.5, front + 0.66, { ledge: 13.6 });
    const [c0, c1] = span(P0 - 0.24, P1 + 0.24);
    stone(c0, c1, 13.62, 13.9, back - 0.28, front + 0.84, { part: 2, ledge: 13.9 });
    const cu = (c0 + c1) / 2, hu = (c1 - c0) / 2 - 0.2, wm = (back - 0.28 + front + 0.84) / 2, hw = (front + 0.84 - back + 0.28) / 2 - 0.2;
    const apex = [cu, 14.55, wm];
    const corners = [[cu - hu, 13.9, wm - hw], [cu + hu, 13.9, wm - hw], [cu + hu, 13.9, wm + hw], [cu - hu, 13.9, wm + hw]];
    for (let k = 0; k < 4; k++) {
      const p0 = corners[k], p1 = corners[(k + 1) % 4];
      const normal = [(p0[0] + p1[0]) / 2 - cu, 0.8, ((p0[2] + p1[2]) / 2 - wm) * out];
      const length = Math.hypot(...normal);
      quad([p0, p1, apex, apex], [normal[0] / length, normal[1] / length, normal[2] / length], { part: 2, soot: 0.15 }, [[0, 0], [1.4, 0], [0.7, 0.9], [0.7, 0.9]]);
    }
  }
}
