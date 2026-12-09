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
  const abortController = new AbortController();
  const dispose = () => {
    if (!abortController.signal.aborted) abortController.abort(new Error('ride disposed'));
    disposal.dispose();
  };
  try {
    await loader.stage('boiler');
    renderer = await createRenderer({ trackTimestamp: config.perf });
    disposal.add(() => renderer.dispose?.());
    disposal.add(() => renderer.setAnimationLoop?.(null));
    const adapter = renderer.backend.device.adapterInfo;
    log(`adapter ${adapter?.vendor ?? 'unknown'} ${adapter?.architecture ?? ''}`);
    const canvas = renderer.domElement;
    disposal.add(() => canvas.remove?.());
    document.body.appendChild(canvas);

    viewport = createViewport({ THREE, renderer, noReflectLayer: LAYER.NO_REFLECT, pixelRatioFor });
    disposal.add(() => viewport.dispose?.());
    const { scene, camera } = viewport;
    const ownedWorldResources = new Set();
    const ownWorldResource = (resource) => {
      if (!resource || ownedWorldResources.has(resource) || typeof resource.dispose !== 'function') return;
      ownedWorldResources.add(resource);
      disposal.add(() => resource.dispose());
    };
    const world = await createRideWorldImpl({
      renderer, scene, camera, config, loader, THREE, LAYER, g, horizonVisibility,
      seed, params: config.query, ...worldOptions, onResource: ownWorldResource,
    });
    for (const resource of [world.textures, world.atmosphere, world.lighting, world.post, world.world, world.consist, world.origin, world.streamer, world.terrainMaterial, world.terrain]) ownWorldResource(resource);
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
    disposal.add(() => systems.dispose?.());
    return { renderer, canvas, viewport, scene, camera, ...world, ...systems, signal: abortController.signal, dispose, addCleanup: disposal.add };
  } catch (error) {
    dispose();
    throw error;
  }
}
