import { createControls } from '../ui/controls.js';
import { createHud } from '../ui/hud.js';

/** Build UI adapters around the ride state and route user input to the owning systems. */
export function createRideUi({
  enabled, element, world, topSpeed, trainLength, audio, cameraman, camContext,
  state, tod, track, onGesture, controlsFactory = createControls, hudFactory = createHud,
}) {
  let hud;
  const controls = controlsFactory({
    element,
    hud: enabled,
    onGesture,
    onSelect: (id) => cameraman.select(camContext(), id),
    onCab: () => {
      const into = cameraman.targetId !== 'cab';
      cameraman.select(camContext(), into ? 'cab' : 'drone');
      return into;
    },
    onDirector: () => cameraman.setDirector(camContext(), !cameraman.director),
    onMute: () => audio.toggleMute?.() ?? false,
    onLook: (dx, dy) => cameraman.addLook(dx, dy),
    isDirector: () => cameraman.director,
    isPhoto: () => hud.photo,
    onPhoto: () => hud.togglePhoto(),
    onLeavePhoto: () => hud.setPhoto(false),
  });

  hud = hudFactory({
    enabled,
    world,
    topSpeed,
    trainLength,
    onGesture,
    read: () => ({
      t: tod.t, stars: tod.params.stars, sFront: state.sFront, speed: state.speed,
      valley: world.terrain.biomeAt(track.zOfS(state.sFront)).viaduct,
    }),
    inCab: () => cameraman.targetId === 'cab',
    sound: {
      state() {
        const debug = audio.debug?.();
        if (!debug || debug.unavailable) return 'none';
        if (debug.muted) return 'off';
        return debug.audio?.state === 'running' ? 'on' : 'waiting';
      },
      toggle() {
        const debug = audio.debug?.();
        if (!debug) return;
        if (debug.audio?.state === 'running') audio.toggleMute();
        else { audio.start(); if (debug.muted) audio.toggleMute(); }
      },
    },
  });

  return { controls, hud };
}
