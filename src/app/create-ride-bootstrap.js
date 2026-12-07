import { createRideWorld } from './create-ride-world.js';
import { createWorldModules } from './create-world-modules.js';

/** Boot the renderer, viewport, world systems, and streamed feature modules as one lifecycle stage. */
export async function createRideBootstrap({
  config, loader, log, document, THREE, LAYER, g, horizonVisibility, pixelRatioFor, seed,
  createRenderer, createViewport, worldFactories, worldOptions,
  createRideWorldImpl = createRideWorld, createWorldModulesImpl = createWorldModules,
}) {
  let renderer;
  let viewport;
  try {
    await loader.stage('boiler');
    renderer = await createRenderer({ trackTimestamp: config.perf });
    const adapter = renderer.backend.device.adapterInfo;
    log(`adapter ${adapter?.vendor ?? 'unknown'} ${adapter?.architecture ?? ''}`);
    const canvas = renderer.domElement;
    document.body.appendChild(canvas);

    viewport = createViewport({ THREE, renderer, noReflectLayer: LAYER.NO_REFLECT, pixelRatioFor });
    const { scene, camera } = viewport;
    const world = await createRideWorldImpl({
      renderer, scene, camera, config, loader, THREE, LAYER, g, horizonVisibility,
      seed, params: config.query, ...worldOptions,
    });
    const systems = await createWorldModulesImpl({
      context: world.context, loader, streamer: world.streamer, log, factories: worldFactories,
    });
    return { renderer, canvas, viewport, scene, camera, ...world, ...systems };
  } catch (error) {
    viewport?.dispose?.();
    renderer?.dispose?.();
    throw error;
  }
}
