/** Run the first-world, shader warm-up, and first-visible-frame sequence. */
export async function startRide({
  loader, state, track, consist, origin, streamer, waitForWorld, cameraman, camContext,
  step, warmUp, startLoop, nextFrame, canvas, hud, startedAt, now,
  opening, presets, config, rideApi, log = () => {}, onReady = () => {},
}) {
  await loader.stage('world');
  const z = track.zOfS(state.sFront);
  consist.update(state.sFront, 0, state.speed);
  origin.update(z);
  streamer.setFocus(z);
  await waitForWorld(z);
  log(`world streamed in ${(now() - startedAt).toFixed(0)} ms`);
  cameraman.start(camContext(), 'drone', opening);
  state.jumped = true;
  step(0);
  state.envDirty = true;
  step(1 / 60);
  await loader.stage('shaders');
  await warmUp();
  step(1 / 60);
  log(`ready in ${(now() - startedAt).toFixed(0)} ms`);

  await loader.arrive();
  startLoop();
  await nextFrame();
  canvas.classList.add('shown');
  loader.reveal();
  hud.show();
  onReady({ ms: Math.round(now() - startedAt) });

  const startCamera = config.camera;
  if (startCamera && presets[startCamera]) rideApi.compose({ ...presets[startCamera], keepRunning: true });
  if (config.director) rideApi.setDirector(true);
}
