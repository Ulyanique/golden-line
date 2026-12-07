import { clamp } from '../core/math.js';

const MAX_SPEED = 36;
const EYE_OPEN = 3.8;

/** Owns the per-frame simulation and render handoff. All platform/GPU services are injected. */
export function createRideLoop({
  state, getThrottle, cameraman, camContext, consist, origin, tod, shots, track, atmosphere,
  lighting, renderer, post, terrain, streamer, world, moduleList, camera, canvas,
}) {
  const frame = {
    dt: 0, time: 0, sFront: 0, speed: 0, originZ: 0, camera, cameraTrue: cameraman.truePosition,
    shotId: 'drone', interior: false, tunnelFactor: 0, trainInTunnel: false, params: tod.params, director: false,
    jumped: false, cut: 0, clearPoles: null,
  };

  function step(dt) {
    state.time += dt;
    const throttle = getThrottle();
    if (throttle) state.speed = clamp(state.speed + throttle * 7.5 * dt, 0, MAX_SPEED);

    cameraman.update(camContext(), dt);
    state.sFront += state.speed * dt;
    consist.update(state.sFront, state.time, state.speed);
    const trainZ = consist.vehicles[0].position.z;
    origin.update(trainZ);

    tod.update(dt);
    const cameraMoved = cameraman.frame(camContext(), dt, origin.z);
    if (cameraMoved) lighting.cameraChanged();
    const cameraTrue = cameraman.truePosition;
    const inside = shots.insideTunnel(cameraTrue);

    // Restart the day inside a tunnel so the train emerges into golden hour.
    if (tod.wantsNewDay && inside > 0.9) { tod.newDay(); state.envDirty = true; }
    atmosphere.apply(tod.params);
    const base = track.Y(trainZ) - 33;
    state.valleyBase = state.valleyBase === null || state.jumped
      ? base
      : state.valleyBase + (base - state.valleyBase) * (1 - Math.exp(-dt * 0.4));
    atmosphere.uniforms.valleyBase.value = state.valleyBase;
    atmosphere.uniforms.hazeScale.value = 1 - inside * 0.9;
    lighting.apply(tod.params);

    // Adapt exposure like an eye moving between a dark tunnel and the changing daylight.
    const interior = !!cameraman.rig?.interior;
    const daylight = 1 - 0.8 * tod.params.lamps;
    const dazzle = ((cameraman.rig?.exposure ?? 1) - 1) * daylight;
    const target = interior ? (1 + inside * 2.2) * 1.06 : 1 + shots.eye.dark * (EYE_OPEN - 1);
    if (state.snapExposure) { state.exposureAdapt = target; state.snapExposure = false; }
    const tau = target > state.exposureAdapt ? 1.3 : 0.62;
    state.exposureAdapt += (target - state.exposureAdapt) * (1 - Math.exp(-dt / tau));
    renderer.toneMappingExposure = tod.params.exposure * state.exposureAdapt * (1 + dazzle);
    frame.dazzle = dazzle;
    const open = interior ? 0 : clamp((state.exposureAdapt - 1) / (EYE_OPEN - 1), 0, 1);
    post.setGlare(open, (cameraman.rig?.glare ?? 0) * daylight);

    terrain.follow(cameraTrue.z, origin.z);
    streamer.apply(1);

    frame.dt = dt;
    frame.time = state.time;
    frame.sFront = state.sFront;
    frame.speed = state.speed;
    frame.originZ = origin.z;
    frame.shotId = cameraman.shotId;
    frame.interior = interior;
    frame.tunnelFactor = inside;
    frame.trainInTunnel = world.terrain.lineStateAt(consist.vehicles[0].position.z).tunnel;
    frame.director = cameraman.director;
    frame.jumped = state.jumped;
    frame.cut = cameraman.cuts;
    frame.clearPoles = cameraman.rig?.clearPoles ?? null;
    if (state.jumped) {
      for (const module of moduleList) module.onJump?.(frame);
      state.envDirty = true;
      state.jumped = false;
    }
    for (const module of moduleList) module.update?.(frame);
    atmosphere.follow(cameraTrue, camera, canvas.height);
    atmosphere.update(dt, tod.params, state.envDirty);
    state.envDirty = false;
  }

  function render() {
    lighting.beforeRender();
    post.render();
  }

  return { frame, step, render };
}
