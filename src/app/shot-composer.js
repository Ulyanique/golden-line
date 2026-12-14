/** Coordinates deterministic camera presets with streaming, train movement, and frame simulation. */
export function createShotComposer({
  state, cameraman, camContext, tod, shots, track, streamer, consist, origin,
  waitForWorld, step, nextFrame, defaultSpeed, defaultBase,
}) {
  async function composeNow({
    shot = 'drone', time = null, at = 0, speed = defaultSpeed, base = defaultBase,
    from = null, fromZ = null, keepRunning = false, passOffset = 0, ...rigOptions
  }) {
    state.manualDrive = true;
    if (cameraman.director) cameraman.setDirector(camContext(), false);
    if (time !== null) tod.set(time);
    state.speed = speed;
    const spec = shots.list[shot];
    let s = track.sOfZ(base);
    const probe = { sFront: s, speed };
    if (fromZ !== null) s = track.sOfZ(fromZ);
    else if (from !== null) s = from;
    else if (!spec.fits(probe)) s = spec.place(probe) ?? s;
    let z = track.zOfS(s);
    streamer.setFocus(z);
    state.sFront = s;
    consist.update(s, state.time, speed);
    origin.update(z);
    await waitForWorld(z, 600, 1600);

    const spot = shot === 'trackside' ? spec.spotFor(state.sFront, speed) : null;
    if (spot !== null && at === 'pass') at = (spot - state.sFront - 13) / speed + passOffset;
    cameraman.compose(camContext(), shot, rigOptions);
    if (at < 0) {
      state.sFront += at * speed;
      at = 0;
      consist.update(state.sFront, state.time, speed);
      origin.update(track.zOfS(state.sFront));
      streamer.setFocus(track.zOfS(state.sFront));
      await waitForWorld(track.zOfS(state.sFront), 600, 1600);
    }
    state.jumped = true;
    step(0);
    for (let elapsed = 0; elapsed < at - 1e-6; elapsed += 1 / 60) {
      step(1 / 60);
      if (!streamer.isReady(track.zOfS(state.sFront), 300, 700)) streamer.apply(4);
    }
    if (time !== null) { tod.set(time); step(0); }
    z = track.zOfS(state.sFront);
    await waitForWorld(z, 600, 1500);
    state.snapExposure = shot !== 'tunnel';
    state.envDirty = true;
    step(0);
    await nextFrame(); await nextFrame(); await nextFrame();
    state.manualDrive = false;
    state.timeScale = keepRunning ? 1 : 0;
    const passGap = spot === null ? null : Math.round((spot - state.sFront) * 10) / 10;
    return { s: state.sFront, z, camera: cameraman.truePosition.toArray().map((value) => Math.round(value * 10) / 10), shot, passGap };
  }

  let queue = Promise.resolve();
  function compose(options = {}) {
    queue = queue.then(() => composeNow(options), () => composeNow(options));
    return queue;
  }
  return { compose };
}
