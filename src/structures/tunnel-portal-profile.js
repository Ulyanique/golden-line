/** Sample the portal's semicircular arch and the reveal boundary in lateral/height coordinates. */
export function createPortalArchProfile(radius, spring, edge, segments = 30) {
  const columns = [[-edge, -1.6]];
  for (let i = 0; i <= segments; i++) {
    const angle = Math.PI - (i / segments) * Math.PI;
    columns.push([radius * Math.cos(angle), spring + radius * Math.sin(angle)]);
  }
  return {
    columns,
    opening: [[-radius, -1.6], ...columns.slice(1), [radius, -1.6]],
  };
}
