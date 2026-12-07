/** Initialize world systems in the established loading order and connect their streaming hooks. */
export async function createWorldModules({ context, loader, streamer, factories, log = () => {}, onModule = () => {}, now = () => performance.now() }) {
  const modules = {};
  for (const [name, factory] of factories) {
    await loader.stage(name);
    const started = now();
    modules[name] = (await factory(context)) || {};
    onModule(modules[name], name);
    log(`${name} ready in ${(now() - started).toFixed(0)} ms`);
  }

  const moduleList = Object.values(modules);
  for (const module of moduleList) {
    if (module.addChunk) {
      streamer.onChunk({
        add: (data) => module.addChunk(data),
        remove: (index) => module.removeChunk(index),
      });
    }
    if (module.addSegment) {
      streamer.onSegment({
        add: (segment, water) => module.addSegment(segment, water),
        remove: (segment) => module.removeSegment(segment),
      });
    }
  }
  return { modules, moduleList };
}
