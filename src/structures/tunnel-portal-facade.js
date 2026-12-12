/** Emit the segmented front wall strips that surround the portal arch opening. */
export function emitPortalFacadeWall(quad, { columns, radius, edge, frontDepth, frontNormal, wallTop, wallPart }) {
  const rows = [0, 0.34, 0.68, 1];
  const wallStrip = (u0, v0, u1, v1) => {
    for (let r = 0; r < rows.length - 1; r++) {
      const y = (base, k) => base + (wallTop - base) * rows[k];
      quad([[u0, y(v0, r), frontDepth], [u1, y(v1, r), frontDepth], [u1, y(v1, r + 1), frontDepth], [u0, y(v0, r + 1), frontDepth]],
        frontNormal, { ledge: 10.4, part: wallPart });
    }
  };
  wallStrip(-edge, -1.6, -7.4, -1.6);
  wallStrip(-7.4, -1.6, -radius, -1.6);
  for (let i = 1; i < columns.length - 1; i++) wallStrip(columns[i][0], columns[i][1], columns[i + 1][0], columns[i + 1][1]);
  wallStrip(radius, -1.6, 7.4, -1.6);
  wallStrip(7.4, -1.6, edge, -1.6);
}
