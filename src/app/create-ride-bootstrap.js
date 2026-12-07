import { createRideWorld } from './create-ride-world.js';
import { createWorldModules } from './create-world-modules.js';
import { createDisposalStack } from './disposal-stack.js';

/** Boot the renderer, viewport, world systems, and streamed feature modules as one lifecycle stage. */
export async function createRideBootstrap({
  config, loader, log, document, THREE, LAYER, g, horizonVisibility, pixelRatioFor, seed,
  createRenderer, createViewport, worldFactories, worldOptions,
  createRideWorldImpl = createRideWorld, createWorldModulesImpl = createWorldModules,
}) {
  let renderer;
  let viewport;
  const disposal = createDisposalStack({ onError: (error) => log('[ride] cleanup failed:', error) });
  try {
    await loader.stage('boiler');
    renderer = await createRenderer({ trackTimestamp: config.perf });
    disposal.add(() => { renderer.setAnimationLoop?.(null); renderer.dispose?.(); });
    const adapter = renderer.backend.device.adapterInfo;
    log(`adapter ${adapter?.vendor ?? 'unknown'} ${adapter?.architecture ?? ''}`);
    const canvas = renderer.domElement;
    document.body.appendChild(canvas);

    viewport = createViewport({ THREE, renderer, noReflectLayer: LAYER.NO_REFLECT, pixelRatioFor });
    disposal.add(() => viewport.dispose?.());
    const { scene, camera } = viewport;
    const world = await createRideWorldImpl({
      renderer, scene, camera, config, loader, THREE, LAYER, g, horizonVisibility,
      seed, params: config.query, ...worldOptions,
    });
    disposal.add(() => world.streamer.dispose?.());
    const ownedModules = new Set();
    const ownModule = (module) => {
      if (ownedModules.has(module)) return;
      ownedModules.add(module);
      disposal.add(() => module.dispose?.());
    };
    const systems = await createWorldModulesImpl({
      context: world.context, loader, streamer: world.streamer, log, factories: worldFactories,
      onModule: ownModule,
    });
    for (const module of systems.moduleList) ownModule(module);
    return { renderer, canvas, viewport, scene, camera, ...world, ...systems, dispose: disposal.dispose, addCleanup: disposal.add };
  } catch (error) {
    disposal.dispose();
    throw error;
  }
}
