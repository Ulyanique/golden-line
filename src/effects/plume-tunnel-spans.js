/** Cache nearby tunnel intervals for plume visibility and exit-burst calculations. */
export function createPlumeTunnelSpans({ layout, terrain, track }) {
  let spans = [];
  let spanKey = -1e9;

  function refresh(z) {
    if (Math.abs(z - spanKey) < 60) return;
    spanKey = z;
    spans = [];
    for (const segment of layout.inRange(z - 900, z + 700)) {
      if (segment.type !== 'tunnel') continue;
      const [a, b] = terrain.tunnelSpan(segment);
      spans.push([a, b, track.sOfZ(b)]);
    }
  }

  function spanAt(z, margin = 0) {
    for (let i = 0; i < spans.length; i++) {
      if (z > spans[i][0] - margin && z < spans[i][1] + margin) return spans[i];
    }
    return null;
  }

  return { refresh, spanAt };
}
