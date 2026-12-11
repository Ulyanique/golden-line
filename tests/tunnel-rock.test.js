import test from 'node:test';
import assert from 'node:assert/strict';
import { rock, roughStone } from '../src/structures/tunnel-rock.js';

function collector() {
  return {
    quads: [], polys: [],
    quad(...args) { this.quads.push(args); },
    poly(...args) { this.polys.push(args); },
  };
}
const P = (u, v, w) => [u, v, w];
const data = (u, v, extra) => ({ u, v, ...extra });
function unit(n) { assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-10); }

test('rough stone emits a raised face and four finite, normalized bevels deterministically', () => {
  const face = { at: (w, q) => ({ u: w, v: q * 3, ww: w * 0.2, nu: 0, nv: 1 }) };
  const rand = (i) => ((i * 37 + 17) % 101) / 101;
  const a = collector(), b = collector();
  roughStone(a, P, data, face, 1, 2, 0.1, 0.9, 0.12, rand, { part: 7 });
  roughStone(b, P, data, face, 1, 2, 0.1, 0.9, 0.12, rand, { part: 7 });
  assert.equal(a.quads.length, 5);
  assert.deepEqual(a.quads, b.quads);
  for (const [p0, p1, p2, p3, normal, uv, attrs] of a.quads) {
    for (const point of [p0, p1, p2, p3]) assert.ok(point.every(Number.isFinite));
    unit(normal);
    assert.equal(uv.length, 4);
    assert.equal(attrs.length, 4);
  }
});

test('faceted rock emits normalized polygon faces with deterministic seeded attributes', () => {
  const a = collector(), b = collector();
  const rand = (i) => ((i * 19 + 23) % 97) / 97;
  rock(a, P, data, 3, 4, 5, 0.8, rand, 0.4);
  rock(b, P, data, 3, 4, 5, 0.8, rand, 0.4);
  assert.ok(a.polys.length > 20);
  assert.deepEqual(a.polys, b.polys);
  for (const [points, normal, uv, attrs] of a.polys) {
    assert.equal(points.length, 3);
    assert.equal(uv.length, 3);
    assert.equal(attrs.length, 3);
    unit(normal);
  }
});
