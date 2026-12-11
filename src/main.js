// The endless line: wires the world, the renderer, the train, the cameras and the sound together.
import * as THREE from 'three/webgpu';
import { create as createTrain } from '@mod/train';
import { create as createStructures } from '@mod/structures';
import { create as createVegetation } from '@mod/vegetation';
import { create as createWater } from '@mod/water';
import { create as createEffects } from '@mod/effects';
import { create as createAudio } from '@mod/audio';
import { createRenderer, createPipeline, pixelRatioFor } from './render/pipeline.js';
import { createNoiseTextures } from './render/noise-textures.js';
import { createAtmosphere } from './render/atmosphere.js';
import { createLighting } from './render/lighting.js';
import { createTimeOfDay } from './render/timeofday.js';
import { createOrigin } from './render/origin.js';
import { createTerrainMaterial, horizonVisibility } from './render/terrain-material.js';
import { createTerrainChunks } from './render/terrain-chunks.js';
import { LAYER, g } from './render/globals.js';
import { createWorld } from './world/world.js';
import { createStreamer } from './world/streamer.js';
import { SEED, START_Z } from './world/config.js';
import { createConsist } from './train/consist.js';
import { OPENING, PRESETS } from './camera/presets.js';
import { createLoader } from './ui/loader.js';
import { createFilm } from './capture/film.js';
import { readRideConfig } from './core/app-config.js';
import { createShotComposer } from './app/shot-composer.js';
import { createRenderBootstrap } from './app/render-bootstrap.js';
import { createRideApi } from './app/ride-api.js';
import { createRideUi } from './app/create-ride-ui.js';
import { createFrameRunner } from './app/frame-runner.js';
import { createViewport } from './app/create-viewport.js';
import { createRideController } from './app/create-ride-controller.js';
import { installRideTools } from './app/install-ride-tools.js';
import { createRideBootstrap } from './app/create-ride-bootstrap.js';
import { startRide } from './app/start-ride.js';
import { showRideFailure } from './app/show-ride-failure.js';

const config = readRideConfig(location.search);
const HUD = config.hud;
const MAX_SPEED = 36;
const CRUISE = 18;
const log = (...args) => console.log('[ride]', ...args);
const loader = createLoader();
let readyResolve, readyReject;
let disposeRide = () => {};
const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
window.__ride = { ready };
// Present from the first moment so capture tools know to wait for it; filled in once the ride is ready.
window.__worldTaste = { ready, cameras: [] };

async function boot() {
  const startedAt = performance.now();
  const {
    renderer, canvas, viewport, scene, camera, textures, atmosphere, lighting, post, tod,
    world, track, consist, origin, streamer, terrain, modules, moduleList, dispose, addCleanup, signal,
  } = await createRideBootstrap({
    config, loader, log, document, THREE, LAYER, g, horizonVisibility, pixelRatioFor, seed: SEED,
    createRenderer, createViewport,
    worldFactories: [
      ['structures', createStructures], ['train', createTrain], ['vegetation', createVegetation],
      ['water', createWater], ['effects', createEffects], ['audio', createAudio],
    ],
    worldOptions: {
      createNoiseTextures, createAtmosphere, createLighting, createPipeline, createTimeOfDay,
      createWorld, createConsist, createOrigin, createStreamer, createTerrainMaterial, createTerrainChunks,
    },
  });
  disposeRide = dispose;
  window.__ride.dispose = disposeRide;
  viewport.onResize(() => lighting.cameraChanged());

  const controller = createRideController({
    camera, world, consist, streamer, moduleList, track, origin, tod, atmosphere, lighting,
    renderer, post, terrain, canvas, startZ: START_Z, cruiseSpeed: CRUISE,
  });
  addCleanup(() => controller.dispose?.());
  const { shots, cameraman, state, camContext, frame, step, render } = controller;
  let controls = null;

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

  const renderBootstrap = createRenderBootstrap({
    renderer, post, loader, moduleList, scene, atmosphere, streamer, render, log,
  });
  addCleanup(() => renderBootstrap.dispose());
  const { waitForWorld, warmUp } = renderBootstrap;

  // ---------------------------------------------------------------- main loop
  const perf = { on: false, samples: [], cuts: 0, jumps: 0, drawCalls: 0, triangles: 0 };

  // ---------------------------------------------------------------- controls
  const audio = modules.audio;
  const { controls: rideControls, hud } = createRideUi({
    enabled: HUD, element: canvas, world, topSpeed: MAX_SPEED, trainLength: consist.length,
    audio, cameraman, camContext, state, tod, track,
    onGesture: () => audio.start?.(),
  });
  controls = rideControls;
  controller.setControls(controls);
  addCleanup(() => hud.dispose?.());
  addCleanup(() => controls.dispose?.());

  const frameRunner = createFrameRunner({ renderer, step, render, hud, state, cameraman, perf });
  addCleanup(() => frameRunner.dispose());
  const startLoop = () => frameRunner.start();

  // ---------------------------------------------------------------- tool and capture API
  const shotComposer = createShotComposer({
    state, cameraman, camContext, tod, shots, track, streamer, consist, origin,
    waitForWorld, step, nextFrame, defaultSpeed: CRUISE, defaultBase: START_Z,
  });

  const rideApi = createRideApi({
    state, cameraman, camContext, tod, track, renderer, recent: frameRunner.recent, perf, modules, world, consist,
    scene, camera, post, atmosphere, lighting, streamer, controls,
    compose: shotComposer.compose, maxSpeed: MAX_SPEED, gpuMs: () => frameRunner.gpuMs,
  });
  installRideTools({
    ride: window.__ride, worldTaste: window.__worldTaste, rideApi, createFilm,
    filmOptions: {
      renderer, post, world, camera, cameraman, streamer, modules, audio: modules.audio,
      state, frame, tod, step, render,
    },
    resume: startLoop, cameraman, perf, state, presets: PRESETS, loader,
    onCleanup: addCleanup,
  });

  await startRide({
    loader, state, track, consist, origin, streamer, waitForWorld, cameraman, camContext,
    step, warmUp, startLoop, nextFrame, canvas, hud, startedAt, now: () => performance.now(),
    opening: OPENING, presets: PRESETS, config, rideApi, log, onReady: readyResolve, signal,
  });
}

boot().catch((error) => { disposeRide(); loader.remove(); readyReject(error); showRideFailure(error); });
