import { Fn, vec2, vec3, vec4, float, max, abs, length, min, smoothstep, step, select, clamp, pow, sin, floor, normalize, If } from 'three/tsl';

export function createWindowSun({ uniforms: U, skyOpen, modelWorldMatrixInverse, bayOf }) {
  const KEY_TAN = Math.tan((24 * Math.PI) / 180);
  const KEY_TURN = (12 * Math.PI) / 180;
  const roundBox = (q, half, r) => {
    const d = abs(q).sub(half).add(r);
    return length(max(d, vec2(0, 0))).add(min(max(d.x, d.y), 0)).sub(r);
  };
  const windowSun = Fn(([p]) => {
    const raw = modelWorldMatrixInverse.mul(vec4(U.lightDir, 0)).xyz.toVar();
    // swung toward whichever side of the coach the sun is already on
    const swing = select(raw.x.greaterThanEqual(0), float(1), float(-1)).mul(select(raw.z.greaterThanEqual(0), float(1), float(-1)));
    const cs = float(Math.cos(KEY_TURN)), sn = swing.mul(Math.sin(KEY_TURN));
    const turned = vec2(raw.x.mul(cs).add(raw.z.mul(sn)), raw.z.mul(cs).sub(raw.x.mul(sn))).toVar();
    const dir = normalize(vec3(turned.x, max(raw.y, length(turned).mul(KEY_TAN)), turned.y)).toVar();
    const side = select(dir.x.greaterThanEqual(0), float(1), float(-1)).toVar();
    const sx = max(abs(dir.x), 0.04).toVar();
    const out = p.x.mul(side).toVar();                 // how far toward the sunward wall the point already is
    // where the ray meets the glass
    const t = max(float(1.356).sub(out).div(sx), 0).toVar();
    const q = p.add(dir.mul(t)).toVar();
    const zr = q.z.sub(bayOf(q.z));
    const soft = t.mul(0.0055).add(0.004).toVar();     // the penumbra widens with the distance from the frame
    const pane = roundBox(vec2(zr, q.y.sub(2.378)), vec2(0.748, 0.336), 0.1);
    const toplights = roundBox(vec2(abs(zr).sub(0.375), q.y.sub(2.872)), vec2(0.316, 0.072), 0.052);
    const open = smoothstep(soft, soft.negate(), min(pane, toplights)).mul(step(abs(q.z), 7.1)).toVar();
    // the glazing bar down the middle of each window
    const bar = smoothstep(soft.negate(), soft, abs(zr).sub(0.03));
    open.mulAssign(max(bar, step(2.75, q.y)));
    // Most surfaces never see a window along this ray, so the rest is only worked out for those that do.
    If(open.greaterThan(0.001), () => {
      // curtains and pelmet hang just inside the glass
      const tc = float(1.25).sub(out).div(sx).toVar();
      const c = p.add(dir.mul(tc)).toVar();
      const cz = c.z.sub(bayOf(c.z)).toVar();
      const upper = clamp(c.y.sub(2.36).div(0.62), 1e-4, 1);
      const lower = clamp(float(2.36).sub(c.y).div(0.3), 1e-4, 1);
      const drape = select(c.y.greaterThan(2.36), pow(upper, 1.6).mul(0.17), pow(lower, 0.8).mul(0.082)).add(0.062);
      const between = smoothstep(soft.negate(), soft, float(0.79).sub(drape).sub(abs(cz)));
      const hem = float(2.985).sub(abs(sin(cz.add(0.81).div(1.62).mul(Math.PI * 3))).mul(0.062));
      const underPelmet = smoothstep(soft, soft.negate(), c.y.sub(hem));
      open.mulAssign(select(tc.greaterThan(0.04), between.mul(underPelmet), float(1)));

      // The furniture, from the same ray. Chair backs stand in pairs half way between the windows, and the
      // ray can cross two such pairs before it reaches the glass; the table tops shade the floor under them.
      const ahead = select(dir.z.greaterThanEqual(0), float(1), float(-1)).toVar();
      const dz = ahead.mul(max(abs(dir.z), 0.05)).toVar();
      const cell = floor(p.z.sub(1.05).div(2.1)).add(max(ahead, 0)).toVar();
      const behindBack = (k) => {
        const zp = cell.add(ahead.mul(k)).mul(2.1).add(1.05);
        const tp = zp.sub(p.z).div(dz);
        const h = p.add(dir.mul(tp));
        const ax = abs(h.x).sub(0.86);
        const top = float(2.4).sub(ax.mul(ax).mul(0.85));
        const edge = roundBox(vec2(ax, h.y.sub(top.add(1.28).mul(0.5))), vec2(0.315, top.sub(1.28).mul(0.5)), 0.085);
        const blur = tp.mul(0.006).add(0.006);
        return smoothstep(blur, blur.negate(), edge).mul(step(0.16, tp)).mul(step(tp, t)).mul(step(abs(zp), 7.4));
      };
      open.mulAssign(behindBack(0).oneMinus().mul(behindBack(1).oneMinus()));
      const tt = float(1.975).sub(p.y).div(max(dir.y, 0.05)).toVar();
      const under = p.add(dir.mul(tt));
      const slabEdge = roundBox(vec2(abs(under.x).sub(0.89), under.z.sub(bayOf(under.z))), vec2(0.42, 0.29), 0.09);
      const shaded = smoothstep(0.012, -0.012, slabEdge).mul(step(0.02, tt)).mul(step(tt, t));
      open.mulAssign(shaded.oneMinus());
    });
    return open;
  });
  return windowSun;
}
