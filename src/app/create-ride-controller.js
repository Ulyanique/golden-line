import { createRideLoop } from './ride-loop.js';
import { createShots } from '../camera/shots.js';
import { createCameraman } from '../camera/cameraman.js';

/** Own the train/camera simulation state and connect camera events to frame state. */
export function createRideController({
  camera, world, consist, streamer, moduleList, track, origin, tod, atmosphere, lighting,
  renderer, post, terrain, canvas, startZ, cruiseSpeed,
  shotsFactory = createShots, cameramanFactory = createCameraman, rideLoopFactory = createRideLoop,
}) {
  const shots = shotsFactory({ world, consist });
  const cameraman = cameramanFactory({ camera, shots, streamer, world });
  const state = {
    sFront: track.sOfZ(startZ), speed: cruiseSpeed, time: 0, timeScale: 1, manualDrive: false,
    exposureAdapt: 1, snapExposure: true, jumped: false, valleyBase: null, throttle: 0,
  };

  const camContext = () => ({
    sFront: state.sFront,
    speed: state.speed,
    apply(s) {
      state.sFront = s;
      consist.update(s, state.time, state.speed);
      origin.update(consist.vehicles[0].position.z);
    },
  });

  const unsubscribe = [
    cameraman.on('cut', (id) => {
      state.snapExposure = true;
      for (const module of moduleList) module.onCut?.(id);
    }),
    cameraman.on('jump', () => { state.jumped = true; }),
  ].filter((dispose) => typeof dispose === 'function');

  let controls = null;
  const loop = rideLoopFactory({
    state,
    getThrottle: () => controls?.throttle ?? 0,
    cameraman, camContext, consist, origin, tod, shots, track, atmosphere,
    lighting, renderer, post, terrain, streamer, world, moduleList, camera, canvas,
  });

  return {
    shots, cameraman, state, camContext,
    frame: loop.frame, step: loop.step, render: loop.render,
    setControls(value) { controls = value; },
    dispose() { while (unsubscribe.length) unsubscribe.pop()(); controls = null; },
  };
}
