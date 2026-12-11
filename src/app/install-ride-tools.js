/** Attach the capture/performance hooks consumed by the project scripts and GPU world-check tool. */
export function installRideTools({
  ride, worldTaste, rideApi, createFilm, filmOptions, resume, cameraman, perf, state, presets, loader,
  onCleanup = () => {},
}) {
  Object.assign(ride, rideApi);
  const unsubscribe = cameraman.on('jump', () => { if (perf.on) perf.jumps++; });
  if (typeof unsubscribe === 'function') onCleanup(unsubscribe);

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
