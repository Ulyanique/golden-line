/** Drives one simulation/render tick and retains the rolling and opt-in performance samples. */
export function createFrameRunner({ renderer, step, render, hud, state, cameraman, perf, now = () => performance.now() }) {
  let gpuMs = 0;
  let last = now();
  let lastCut = cameraman.cuts;
  const recent = [];
  let disposed = false;

  function loop() {
    if (disposed) return;
    const time = now();
    const interval = time - last;
    last = time;
    const dt = Math.min(interval / 1000, 1 / 20);
    const started = now();
    step(state.manualDrive ? 0 : dt * state.timeScale);
    render();
    hud.update(time);
    const cpu = now() - started;
    if (renderer.backend.trackTimestamp) {
      try {
        Promise.resolve(renderer.resolveTimestampsAsync('render'))
          .then((value) => { if (!disposed && value) gpuMs = value; })
          .catch(() => {}); // GPU timing is diagnostic; a rejected query must not break the ride.
      } catch { /* A synchronous timestamp-query failure is also non-fatal. */ }
    }
    const sample = { interval, cpu, gpu: gpuMs, shot: cameraman.shotId, travelling: cameraman.travelling, at: time };
    recent.push(sample);
    if (recent.length > 120) recent.shift();
    if (perf.on) {
      if (cameraman.cuts !== lastCut) { perf.cuts++; sample.cut = true; }
      perf.samples.push(sample);
      perf.drawCalls = Math.max(perf.drawCalls, renderer.info.render.drawCalls);
      perf.triangles = Math.max(perf.triangles, renderer.info.render.triangles);
    }
    lastCut = cameraman.cuts;
  }

  function start() {
    if (disposed) return;
    last = now();
    renderer.setAnimationLoop(loop);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
  }

  return {
    loop,
    start,
    dispose,
    recent,
    get gpuMs() { return gpuMs; },
  };
}
