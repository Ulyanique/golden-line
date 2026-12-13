import * as THREE from 'three/webgpu';
import { surface } from './geo.js';

/** Create a subdivided planar panel mapped into one texture-atlas rectangle. */
export function createSaloonAtlasPanel(corners, rect, segmentsU, segmentsV) {
  const [bottomLeft, bottomRight, , topLeft] = corners;
  const u = [bottomRight[0] - bottomLeft[0], bottomRight[1] - bottomLeft[1], bottomRight[2] - bottomLeft[2]];
  const v = [topLeft[0] - bottomLeft[0], topLeft[1] - bottomLeft[1], topLeft[2] - bottomLeft[2]];
  const normal = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize();
  const part = surface((a, b) => [
    bottomLeft[0] + u[0] * a + v[0] * b,
    bottomLeft[1] + u[1] * a + v[1] * b,
    bottomLeft[2] + u[2] * a + v[2] * b,
  ], segmentsU, segmentsV, () => [normal.x, normal.y, normal.z]);
  const [u0, v0, u1, v1] = rect;
  const style = { uv: (x, y, z, nx, ny, nz, a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b] };
  return { part, style };
}
