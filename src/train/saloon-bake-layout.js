/** Pure per-vertex bake occluder boxes and lamp samples for the camera coach saloon. */
export function createSaloonBakeInputs({ bays, seatX, seatZ, floor, tableTop, topX0, topX1, lampX, pillars }) {
  const boxes = [];
  for (const side of [1, -1]) {
    const span = (a, b) => (side > 0 ? [a, b] : [-b, -a]);
    for (const bay of bays) {
      for (const dir of [1, -1]) {
        const centre = bay - dir * seatZ;
        const seg = (x0, x1, y0, y1, z0, z1) => {
          const [a, b] = span(x0, x1);
          boxes.push([a, y0, centre + Math.min(z0 * dir, z1 * dir), b, y1, centre + Math.max(z0 * dir, z1 * dir)]);
        };
        seg(seatX - 0.315, seatX + 0.315, floor + 0.11, floor + 0.43, -0.25, 0.265);
        seg(seatX - 0.255, seatX + 0.255, floor + 0.43, floor + 1.07, -0.262, -0.215);
        seg(seatX - 0.34, seatX - 0.285, floor + 0.42, floor + 0.64, -0.24, 0.23);
        seg(seatX + 0.285, seatX + 0.34, floor + 0.42, floor + 0.64, -0.24, 0.23);
      }
      const [a, b] = span(topX0 + 0.04, topX1 - 0.01);
      boxes.push([a, tableTop - 0.03, bay - 0.26, b, tableTop - 0.012, bay + 0.26]);
      const [c, d] = span(0.86, 0.94);
      boxes.push([c, floor, bay - 0.04, d, tableTop - 0.05, bay + 0.04]);
    }
    const [a, b] = span(1.05, 1.3);
    boxes.push([a, 3.095, -7.45, b, 3.108, 7.45]);
  }

  const lamps = [];
  for (const side of [1, -1]) {
    for (const bay of bays) lamps.push({ x: side * lampX, y: tableTop + 0.31, z: bay, power: 0.62, soft: 0.05, range: 2.2, reach: 0.15, shade: true });
    for (const z of pillars) lamps.push({ x: side * 1.2, y: 3.0, z, power: 0.24, soft: 0.07, range: 1.5, reach: 0.12 });
  }
  for (const z of pillars) lamps.push({ x: 0, y: 3.66, z, power: 1.05, soft: 0.25, range: 2.8, reach: 0.18, down: true });
  return { boxes, lamps };
}
