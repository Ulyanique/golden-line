/** Corners of an upright saloon wall panel, ordered bottom-left to top-left. */
export function saloonWallPanelCorners(side, wallHalfWidth, offset, centreZ, centreY, width, height) {
  const x = side * (wallHalfWidth - offset);
  const z0 = centreZ - side * (width / 2), z1 = centreZ + side * (width / 2);
  return [[x, centreY - height / 2, z0], [x, centreY - height / 2, z1], [x, centreY + height / 2, z1], [x, centreY + height / 2, z0]];
}
