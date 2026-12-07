/** Attach the capture/performance hooks consumed by the project scripts and GPU world-check tool. */
export function installRideTools({
  ride, worldTaste, rideApi, createFilm, filmOptions, resume, cameraman, perf, state, presets, loader,
}) {
  Object.assign(ride, rideApi);
  cameraman.on('jump', () => { if (perf.on) perf.jumps++; });

  ride.film = createFilm({
    ...filmOptions,
    compose: rideApi.compose,
    resume,
  });
  ride.presets = presets;
  Object.assign(worldTaste, {
    cameras: Object.keys(presets),
    setCamera: (name) => ride.compose({ ...presets[name] }),
    setTimeScale: (scale) => { state.timeScale = scale; },
  });
  ride.loadTimes = loader.times;
  return ride;
}
