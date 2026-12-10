/** Reuse frame/pose storage while interpolating locomotive position and orientation from track frames. */
export function createLocomotivePose(track, loco) {
  const front = {}, rear = {};
  const midpoint = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, lx: 1, ly: 0, lz: 0, ux: 0, uy: 1, uz: 0 };
  const midFraction = (loco.length / 2 - loco.pivotFront) / (loco.pivotRear - loco.pivotFront);
  const anchor = [0, 0, 0];

  function poseAt(sFront) {
    track.frameAt(sFront - loco.pivotFront, front);
    track.frameAt(sFront - loco.pivotRear, rear);
    midpoint.x = front.x + (rear.x - front.x) * midFraction;
    midpoint.y = front.y + (rear.y - front.y) * midFraction;
    midpoint.z = front.z + (rear.z - front.z) * midFraction;
    let fx = front.x - rear.x, fy = front.y - rear.y, fz = front.z - rear.z;
    const n = Math.hypot(fx, fy, fz) || 1;
    fx /= n; fy /= n; fz /= n;
    let lx = fz, lz = -fx;
    const m = Math.hypot(lx, lz) || 1;
    lx /= m; lz /= m;
    midpoint.fx = fx; midpoint.fy = fy; midpoint.fz = fz;
    midpoint.lx = lx; midpoint.ly = 0; midpoint.lz = lz;
    midpoint.ux = fy * lz; midpoint.uy = fz * lx - fx * lz; midpoint.uz = -fy * lx;
    return midpoint;
  }

  function anchorAt(pose, local) {
    anchor[0] = pose.x + pose.lx * local[0] + pose.ux * local[1] + pose.fx * local[2];
    anchor[1] = pose.y + pose.ly * local[0] + pose.uy * local[1] + pose.fy * local[2];
    anchor[2] = pose.z + pose.lz * local[0] + pose.uz * local[1] + pose.fz * local[2];
    return anchor;
  }

  return { poseAt, anchorAt };
}
