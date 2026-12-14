import * as THREE from 'three/webgpu';

export const TELEGRAPH_WIRE_CAPACITY = 360;
const STRIP_SEGMENTS = 12;

/** Build the shared instanced strip mesh used to draw sagging telegraph spans. */
export function createTelegraphWires(scene, material) {
  const geometry = new THREE.InstancedBufferGeometry();
  const positions = [], indices = [];
  for (let i = 0; i <= STRIP_SEGMENTS; i++) {
    for (const side of [-1, 1]) positions.push(i / STRIP_SEGMENTS, side, 0);
  }
  for (let i = 0; i < STRIP_SEGMENTS; i++) {
    const base = i * 2;
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);

  const wireA = new THREE.InstancedBufferAttribute(new Float32Array(TELEGRAPH_WIRE_CAPACITY * 4), 4);
  const wireB = new THREE.InstancedBufferAttribute(new Float32Array(TELEGRAPH_WIRE_CAPACITY * 4), 4);
  geometry.setAttribute('iA', wireA);
  geometry.setAttribute('iB', wireB);
  geometry.instanceCount = 0;

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'telegraph-wires';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  scene.add(mesh);
  return { capacity: TELEGRAPH_WIRE_CAPACITY, geometry, wireA, wireB, mesh };
}
