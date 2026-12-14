import * as THREE from 'three/webgpu';
import { vec4, uniform, uv, length, exp, max } from 'three/tsl';

/** Build the additive radial sprite material used by locomotive and coach lamp halos. */
export function createHaloMaterial(per) {
  const material = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  material.name = 'train-halo';
  material.fog = false;
  const tint = uniform(new THREE.Color()).onObjectUpdate(({ object }, self) => self.value.copy(object.userData.haloColour));
  const strength = per('halo', 0);
  const radius = length(uv().sub(0.5)).mul(2);
  const falloff = max(exp(radius.mul(radius).mul(-26)).mul(1.0).add(exp(radius.mul(radius).mul(-5.5)).mul(0.16)).sub(0.0007), 0);
  material.colorNode = vec4(tint.mul(falloff).mul(strength), 1);
  return material;
}
