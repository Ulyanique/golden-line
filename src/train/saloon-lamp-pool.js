import { clamp, floor, vec3, dot, select, smoothstep } from 'three/tsl';

/** Construct the short-range table-lamp and pillar-sconce light contribution. */
export function createSaloonLampPool() {
  return (P, n) => {
    const bayZ = clamp(floor(P.z.div(2.1).add(0.5)), -3, 3).mul(2.1);
    const one = (x) => {
      const w = vec3(x, 2.305, bayZ).sub(P);
      const d2 = dot(w, w);
      const l = w.div(d2.add(1e-4).sqrt());
      const turned = clamp(dot(n, l).mul(0.65).add(0.35), 0, 1);
      const cone = smoothstep(0.38, 0.62, l.y).mul(0.93).add(0.07);
      return turned.mul(cone).mul(2.6).div(d2.mul(10).add(0.16)).add(turned.mul(turned).mul(0.085).div(d2.mul(3.4).add(0.35)));
    };
    const pillarZ = clamp(floor(P.z.sub(1.05).div(2.1).add(0.5)), -3, 2).mul(2.1).add(1.05);
    const s = vec3(select(P.x.greaterThanEqual(0), 1.2, -1.2), 2.99, pillarZ).sub(P);
    const sd2 = dot(s, s);
    const sconce = clamp(dot(n, s.div(sd2.add(1e-4).sqrt())).mul(0.5).add(0.5), 0, 1).div(sd2.mul(16).add(0.35)).mul(0.5);
    return one(1.16).add(one(-1.16)).add(sconce);
  };
}
