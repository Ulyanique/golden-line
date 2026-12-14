import { Fn, float, max, min, select, vec2, vec3, dot, smoothstep, step, abs, mix, floor, exp, clamp, sign } from 'three/tsl';

export function createSaloonReflection({ safe, sunSky, awaySky, WARM }) {
  return Fn(([p, r, rough, level, open, tableDiscs]) => {
    const rx = safe(r.x), ry = safe(r.y), rz = safe(r.z);
    const tx = max(select(rx.greaterThan(0), float(1.31), float(-1.31)).sub(p.x).div(rx), 0);
    const ty = max(select(ry.greaterThan(0), float(3.66), float(1.28)).sub(p.y).div(ry), 0);
    const tz = max(select(rz.greaterThan(0), float(7.55), float(-7.55)).sub(p.z).div(rz), 0);
    const t = min(tx, min(ty, tz)).toVar();
    const h = p.add(r.mul(t)).toVar();
    const blur = rough.mul(t.add(0.15)).mul(0.9).add(0.012);
    const zr = h.z.sub(floor(h.z.div(2.1).add(0.5)).mul(2.1));
    const pane = smoothstep(blur.negate(), blur, float(0.74).sub(abs(zr)))
      .mul(smoothstep(blur.negate(), blur, h.y.sub(2.06)))
      .mul(smoothstep(blur.negate(), blur, float(2.96).sub(h.y)))
      .mul(step(abs(h.z), 7.1));
    const glassSky = mix(awaySky(), sunSky(), step(0, h.x)).mul(open)
      .mul(smoothstep(2.18, 2.62, h.y).mul(0.72).add(0.28));
    const ambient = sunSky().add(awaySky()).mul(0.11).mul(open).add(WARM.mul(level).mul(0.2)).toVar();
    const onSide = step(tx, t.add(1e-3));
    const onCeil = step(ty, t.add(1e-3)).mul(step(0, ry));
    const onFloor = step(ty, t.add(1e-3)).mul(step(ry, 0));
    const wall = vec3(0.17, 0.05, 0.024).mul(ambient);
    const out = mix(wall, glassSky, pane.mul(onSide)).toVar();
    out.assign(mix(out, vec3(0.8, 0.66, 0.48).mul(ambient).mul(1.5), onCeil));
    out.assign(mix(out, vec3(0.06, 0.018, 0.012).mul(ambient), onFloor));
    // The lamps themselves, as soft discs.
    const lampDisc = (at, radius) => {
      const w = at.sub(p);
      const d2 = max(dot(w, w), 0.01);
      const dist = d2.sqrt();
      const theta2 = max(float(1).sub(dot(w.div(dist), r)).mul(2), 0);
      const own = float(radius).div(dist);
      const spread = own.add(rough.mul(0.55));
      return exp(theta2.div(spread.mul(spread)).negate()).mul(own.mul(own).div(spread.mul(spread)));
    };
    const bay = clamp(floor(h.z.div(2.1).add(0.5)), -3, 3).mul(2.1);
    const tableLamp = lampDisc(vec3(sign(rx).mul(1.14), 2.34, bay), 0.085);
    const domeZ = clamp(floor(h.z.sub(1.05).div(2.1).add(0.5)), -4, 3).mul(2.1).add(1.05);
    const dome = lampDisc(vec3(0, 3.66, domeZ), 0.12);
    out.addAssign(WARM.mul(tableLamp.mul(tableDiscs).add(dome.mul(0.8))).mul(level.mul(4.2).add(0.35)));
    return out;
   });
}
