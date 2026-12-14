/** Create a repeatable dressed ashlar emitter bound to a portal's local quad writer and outward face. */
export function createPortalStoneEmitter(quad, rand, front, out) {
  return function stone(u0, u1, v0, v1, w0, w1, o = {}, bevel = 0.035) {
    const k = Math.floor(rand(Math.round(u0 * 91 + v0 * 7), Math.round(w1 * 13)) * 997);
    const shift = [(k % 31) * 1.37, (k % 17) * 0.91];
    const opts = { part: 1, ao: 0.9 + ((k % 11) / 11) * 0.18, ...o };
    const uvOf = (list) => list.map(([x, y]) => [x + shift[0], y + shift[1]]);
    const fu0 = u0 + bevel, fu1 = u1 - bevel, fv0 = v0 + bevel, fv1 = v1 - bevel, wf = w1, wb = w1 - bevel;
    quad([[fu0, fv0, wf], [fu1, fv0, wf], [fu1, fv1, wf], [fu0, fv1, wf]], front, opts, uvOf([[fu0, fv0], [fu1, fv0], [fu1, fv1], [fu0, fv1]]));
    const ch = (c, n) => quad(c, n, opts, uvOf(c.map(([x, y]) => [x, y])));
    ch([[u0, v0, wb], [u1, v0, wb], [fu1, fv0, wf], [fu0, fv0, wf]], [0, -0.7, out * 0.7]);
    ch([[fu0, fv1, wf], [fu1, fv1, wf], [u1, v1, wb], [u0, v1, wb]], [0, 0.7, out * 0.7]);
    ch([[u0, v0, wb], [fu0, fv0, wf], [fu0, fv1, wf], [u0, v1, wb]], [-0.7, 0, out * 0.7]);
    ch([[fu1, fv0, wf], [u1, v0, wb], [u1, v1, wb], [fu1, fv1, wf]], [0.7, 0, out * 0.7]);
    if (wb - w0 > 0.005) {
      quad([[u0, v0, w0], [u1, v0, w0], [u1, v0, wb], [u0, v0, wb]], [0, -1, 0], opts);
      quad([[u0, v1, w0], [u1, v1, w0], [u1, v1, wb], [u0, v1, wb]], [0, 1, 0], { ...opts, part: o.part ?? 2 });
      quad([[u0, v0, w0], [u0, v0, wb], [u0, v1, wb], [u0, v1, w0]], [-1, 0, 0], opts);
      quad([[u1, v0, w0], [u1, v0, wb], [u1, v1, wb], [u1, v1, w0]], [1, 0, 0], opts);
    }
  };
}
