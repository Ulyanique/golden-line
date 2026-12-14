import * as THREE from 'three/webgpu';
import {
  Fn, vec2, vec3, vec4, float, positionGeometry, normalize, sign, clamp, pow, abs,
  modelWorldMatrix, positionWorld, cameraPosition, reflect, max, modelWorldMatrixInverse,
  smoothstep, step, floor, exp, length, mix, sin, fract, dot, select,
} from 'three/tsl';

export function createClearGlassMaterial(deps) {
  const { outsideReflection, saloonReflection, roundBox, bayOf, safe, sunSky, awaySky, WARM, U, skyOpen, lamps, localCamera, noise } = deps;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    m.name = 'train-clear-glass';
    m.forceSinglePass = true;
    const rgba = Fn(() => {
      const P = positionGeometry;
      const D = normalize(P.sub(localCamera())).toVar();
      const side = sign(P.x);
      const fromOutside = D.x.mul(side).lessThan(0);
      const facing = clamp(abs(D.x), 0, 1);
      const rim = pow(float(1).sub(facing), 5);
      const wob = noise(vec2(P.z.mul(0.31), P.y.mul(0.47))).rg.sub(0.5);
      const N = normalize(modelWorldMatrix.mul(vec4(side, wob.y.mul(0.03), wob.x.mul(0.045), 0)).xyz);
      const V = normalize(positionWorld.sub(cameraPosition));
      const outer = outsideReflection(reflect(V, N)).mul(skyOpen);
      const R = vec3(D.x.negate(), D.y.add(wob.y.mul(0.004)), D.z).toVar();
      const inner = saloonReflection(P, R, float(0.015), max(lamps, 0.1), skyOpen, float(0));

      // Seen from inside: a faint image of the room, a soft band of glare, and the dust and smoke grime
      // that gathers in the corners of every carriage window.
      const frame = roundBox(vec2(P.z.sub(bayOf(P.z)), P.y.sub(2.51)), vec2(0.75, 0.47), 0.11);
      const blot = noise(vec2(P.z.mul(1.9), P.y.mul(2.7))).g.mul(1.5).mul(noise(vec2(P.z.mul(7.1), P.y.mul(6.3))).b.add(0.45));
      const low = smoothstep(2.46, 2.04, P.y);
      const runs = max(noise(vec2(P.z.mul(0.37).add(P.y.mul(0.11)), P.y.mul(5.4))).b.sub(0.55), 0).mul(low).mul(0.5);
      const grime = clamp(smoothstep(-0.19, 0.005, frame).mul(blot).mul(low.mul(0.9).add(0.55)).add(runs), 0, 1);
      const sweep = noise(vec2(P.z.mul(0.52).add(P.y.mul(0.83)), 0.41)).r;
      const glare = smoothstep(0.5, 0.64, sweep).mul(smoothstep(0.8, 0.64, sweep));
      const sunLocal = normalize(modelWorldMatrixInverse.mul(vec4(U.sunDir, 0)).xyz);
      const veil = pow(max(dot(D, sunLocal), 0), 5).mul(U.sunVisible).mul(skyOpen);
      const dustColour = sunSky().mul(0.3).mul(skyOpen).add(U.sunColor.mul(veil).mul(0.5)).add(WARM.mul(lamps).mul(0.035));
      const dustAlpha = grime.mul(0.2).add(veil.mul(0.035));
      const sheenColour = sunSky().add(awaySky()).mul(0.55).mul(skyOpen).add(WARM.mul(lamps).mul(0.06));
      const sheenAlpha = glare.mul(0.028);
      const mirrorAlpha = rim.mul(0.55).add(0.042).add(noise(vec2(P.z.mul(0.9), P.y.mul(1.7))).g.mul(0.012));

      // The table lamps stand just inside the glass, so each shows again in it as a faint, shaped twin.
      const twin = (x) => {
        const tl = float(x).sub(P.x).div(safe(R.x));
        const h = P.add(R.mul(tl));
        const dz = h.z.sub(clamp(floor(h.z.div(2.1).add(0.5)), -3, 3).mul(2.1));
        const dy = h.y.sub(2.321);
        const soft = abs(tl).mul(0.0022).add(0.0028);
        const bar = (cy, halfH, halfW) => smoothstep(soft, soft.negate(), abs(dy.sub(cy)).sub(halfH))
          .mul(smoothstep(soft, soft.negate(), abs(dz).sub(halfW)));
        const halfWidth = mix(float(0.112), float(0.054), clamp(dy.add(0.07).div(0.14), 0, 1));
        const body = smoothstep(soft, soft.negate(), abs(dz).sub(halfWidth)).mul(smoothstep(soft, soft.negate(), abs(dy).sub(0.07)));
        const bulb = exp(length(vec2(dz, dy.add(0.02).mul(1.25))).mul(-30));
        const silkLight = body.mul(sin(dz.div(halfWidth).mul(17)).mul(0.2).add(0.8)).mul(float(0.62).sub(dy.mul(2.4))).mul(0.72).add(body.mul(bulb).mul(1.1));
        const wires = bar(0.068, 0.0045, 0.058).mul(0.75).add(bar(-0.072, 0.005, 0.117)).mul(1.25);
        const fringe = bar(-0.09, 0.014, 0.112).mul(step(0.5, fract(dz.mul(58)))).mul(0.75);
        const stem = bar(-0.19, 0.12, 0.008).add(bar(-0.215, 0.022, 0.024)).add(bar(-0.292, 0.008, 0.07)).mul(0.95);
        const glow = exp(length(vec2(dz, dy.add(0.03))).mul(-12)).mul(0.14);
        return silkLight.add(wires).add(fringe).add(stem).add(glow).mul(step(0, tl)).mul(step(abs(h.z), 7.1));
      };
      const twins = twin(1.16).add(twin(-1.16).mul(0.26));
      const evening = smoothstep(0.4, 0.95, lamps).mul(skyOpen);
      const silk = vec3(1.0, 0.58, 0.21).mul(max(lamps, 0.15).mul(1.5).add(0.2));
      const twinAlpha = clamp(twins.mul(lamps.mul(0.007).add(0.006)), 0, 0.2);  // all but gone by day
      // after dark the whole lit saloon stands faintly in the pane, not just the brightest things in it
      const roomAlpha = evening.mul(0.062);
      const blueAlpha = evening.mul(0.2);
      const blue = U.mid.mul(0.5).add(U.zenith.mul(0.5)).mul(0.62);

      const total = clamp(mirrorAlpha.add(dustAlpha).add(sheenAlpha).add(twinAlpha).add(roomAlpha).add(blueAlpha), 0, 0.9).toVar();
      const mixed = inner.mul(mirrorAlpha.add(roomAlpha)).add(dustColour.mul(dustAlpha)).add(sheenColour.mul(sheenAlpha)).add(silk.mul(twinAlpha))
        .add(blue.mul(blueAlpha))
        .div(max(total, 1e-3));
      return vec4(select(fromOutside, outer, mixed), select(fromOutside, rim.mul(0.86).add(0.13), total));
    });
    m.colorNode = rgba();
    return m;
  }
