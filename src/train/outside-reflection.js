import { vec2, smoothstep, mix, abs, sign } from 'three/tsl';

/** Radiance reflected by outward-facing vehicle glass and polished panels. */
export function createOutsideReflection({ noise, uniforms, skyReflect }) {
  return (ray) => {
    const turn = ray.x.div(abs(ray.z).add(abs(ray.x)).add(1e-4)).add(sign(ray.z).mul(0.7));
    const trees = noise(vec2(turn.mul(0.9), 0.37)).g.mul(0.14).add(noise(vec2(turn.mul(3.3), 0.71)).b.mul(0.06)).sub(0.075);
    const field = uniforms.groundBounce.mul(noise(vec2(turn.mul(0.55), ray.y.mul(2.6))).r.mul(0.9).add(0.35));
    const wood = field.mul(0.28).add(uniforms.fogAway.mul(0.045));
    const land = mix(wood, field, smoothstep(0.0, 0.2, ray.y.negate()));
    return mix(land, skyReflect(ray), smoothstep(trees.sub(0.012), trees.add(0.012), ray.y));
  };
}
