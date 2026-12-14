import * as THREE from 'three/webgpu';
import { fromGeometry } from './geo.js';

/** A rounded box with vertices spread over every face, so it can be shaped and lit per vertex. */
export function createPillow(w, h, d, r, step = 0.04, shape = null) {
  const n = (v) => Math.max(4, Math.ceil(v / step));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
  const pos = g.attributes.position, nor = g.attributes.normal;
  const radius = Math.min(r, w * 0.499, h * 0.499, d * 0.499);
  const half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    // crowd the vertices toward the edges, where the surface turns
    for (let k = 0; k < 3; k++) { const t = p[k] / half[k]; p[k] = Math.sign(t) * Math.abs(t) ** 0.62 * half[k]; }
    const c = p.map((v, k) => Math.max(-(half[k] - radius), Math.min(half[k] - radius, v)));
    const e = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const l = Math.hypot(...e);
    if (l > 1e-6) {
      pos.setXYZ(i, c[0] + (e[0] / l) * radius, c[1] + (e[1] / l) * radius, c[2] + (e[2] / l) * radius);
      nor.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
    }
  }
  const part = fromGeometry(g);
  if (shape) part.warp((x, y, z) => shape(x, y, z), true);
  return part;
}

