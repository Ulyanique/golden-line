import { clamp, smoothstep, saturate } from '../core/math.js';

const BINS = 40, AGE_SPAN = 5.5;

/** Build and evaluate a smoothed centreline through live plume puffs, updating normalized shell coordinates. */
export function createPlumeSpine({ CORE, KNUCKLE, COCK, VALVE, BURST, JET, WISP, SWELL, MOUTH }) {
  const spW = new Float64Array(BINS), spX = new Float64Array(BINS), spY = new Float64Array(BINS), spZ = new Float64Array(BINS);
  const spS = new Float64Array(BINS), spR = new Float64Array(BINS), spQ = new Float64Array(BINS), scratch = new Float64Array(BINS);
  const binOf = (age) => Math.sqrt(clamp(age / AGE_SPAN, 0, 1)) * (BINS - 1.001);
  const inSpine = (p) => p.kind === CORE || p.kind === KNUCKLE || p.kind === BURST || p.kind === JET || p.kind === SWELL;

  function blur(a) {
    for (let pass = 0; pass < 3; pass++) {
      scratch.set(a);
      for (let i = 0; i < BINS; i++) a[i] = scratch[i] * 0.5 + (scratch[Math.max(0, i - 1)] + scratch[Math.min(BINS - 1, i + 1)]) * 0.25;
    }
  }

  return function evaluateSpine(alive, aerial) {
    spW.fill(0); spX.fill(0); spY.fill(0); spZ.fill(0); spS.fill(0); spQ.fill(0);
    const ref = alive[0];
    if (!ref) return;
    const ox = ref.px, oy = ref.py, oz = ref.pz;
    for (let k = 0; k < alive.length; k++) {
      const p = alive[k];
      if (!inSpine(p)) continue;
      const f = binOf(p.age), i = f | 0, t = f - i;
      const w = p.a * (0.12 + p.r * p.r);
      const x = p.px - ox, y = p.py - oy, z = p.pz - oz;
      spW[i] += w * (1 - t); spX[i] += x * w * (1 - t); spY[i] += y * w * (1 - t); spZ[i] += z * w * (1 - t);
      spW[i + 1] += w * t; spX[i + 1] += x * w * t; spY[i + 1] += y * w * t; spZ[i + 1] += z * w * t;
    }
    blur(spW); blur(spX); blur(spY); blur(spZ);
    let first = -1;
    for (let i = 0; i < BINS; i++) {
      if (spW[i] > 1e-6) {
        spX[i] /= spW[i]; spY[i] /= spW[i]; spZ[i] /= spW[i];
        if (first < 0) {
          first = i;
          for (let j = 0; j < i; j++) { spX[j] = spX[i]; spY[j] = spY[i]; spZ[j] = spZ[i]; }
        }
      } else if (i > 0) { spX[i] = spX[i - 1]; spY[i] = spY[i - 1]; spZ[i] = spZ[i - 1]; }
    }
    for (let k = 0; k < alive.length; k++) {
      const p = alive[k];
      if (!inSpine(p)) continue;
      const f = binOf(p.age), i = f | 0, t = f - i;
      const dx = p.px - ox - (spX[i] + (spX[i + 1] - spX[i]) * t);
      const dy = p.py - oy - (spY[i] + (spY[i + 1] - spY[i]) * t);
      const dz = p.pz - oz - (spZ[i] + (spZ[i + 1] - spZ[i]) * t);
      const w = p.a * (0.12 + p.r * p.r);
      const q = w * (dx * dx + dy * dy + dz * dz + 0.25 * p.r * p.r);
      spQ[i] += q * (1 - t); spQ[i + 1] += q * t;
      spS[i] += w * (1 - t); spS[i + 1] += w * t;
    }
    blur(spQ); blur(spS);
    for (let i = 0; i < BINS; i++) spR[i] = spS[i] > 1e-6 ? Math.sqrt(spQ[i] / spS[i]) * 1.3 + 0.25 : 1;
    for (let k = 0; k < alive.length; k++) {
      const p = alive[k];
      if (p.kind === COCK || p.kind === VALVE || p.kind === MOUTH) { p.mx = 0; p.my = 0.12; p.mz = 0; continue; }
      const f = binOf(p.age), i = f | 0, t = f - i;
      const R = spR[i] + (spR[i + 1] - spR[i]) * t;
      let mx = (p.px - ox - (spX[i] + (spX[i + 1] - spX[i]) * t)) / R;
      let my = (p.py - oy - (spY[i] + (spY[i + 1] - spY[i]) * t)) / R;
      let mz = (p.pz - oz - (spZ[i] + (spZ[i + 1] - spZ[i]) * t)) / R;
      const over = my - 0.46 - 0.26 * aerial - (0.22 * p.r) / R;
      if (over > 0 && p.age > 0.65) {
        const w = smoothstep(0.65, 1.3, p.age);
        const pull = over * 0.78 * w;
        p.py -= pull * R;
        my -= pull;
        p.a *= 1 - 0.34 * saturate(over * 1.7) * w;
        p.r *= 1 - 0.1 * saturate(over * 1.7) * w;
      }
      const under = -my - 0.22 - 0.3 * aerial - (0.08 * p.r) / R;
      if (under > 0 && p.age > 0.75) {
        const w = smoothstep(0.75, 1.35, p.age);
        const pull = under * 0.7 * w;
        p.py += pull * R;
        my += pull;
        const ragged = saturate(under * 2.4) * w;
        p.a *= 1 - 0.68 * ragged;
        p.r *= 1 - 0.24 * ragged;
        p.ero = saturate(p.ero + 0.24 * ragged);
        p.brk = saturate(p.brk + 0.6 * ragged);
      }
      const len = Math.hypot(mx, my, mz);
      if (len > 1.25) { mx *= 1.25 / len; my *= 1.25 / len; mz *= 1.25 / len; }
      p.mx = mx; p.my = my; p.mz = mz;
    }
  };
}
