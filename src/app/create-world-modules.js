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
  const unsubscribe = [];
  for (const module of moduleList) {
    if (module.addChunk) {
      const remove = streamer.onChunk({
        add: (data) => module.addChunk(data),
        remove: (index) => module.removeChunk(index),
      });
      if (typeof remove === 'function') unsubscribe.push(remove);
    }
    if (module.addSegment) {
      const remove = streamer.onSegment({
        add: (segment, water) => module.addSegment(segment, water),
        remove: (segment) => module.removeSegment(segment),
      });
      if (typeof remove === 'function') unsubscribe.push(remove);
    }
  }
  let disposed = false;
  return {
    modules,
    moduleList,
    dispose() {
      if (disposed) return;
      disposed = true;
      const errors = [];
      while (unsubscribe.length) {
        try { unsubscribe.pop()(); } catch (error) { errors.push(error); }
      }
      if (errors.length) throw new AggregateError(errors, 'failed to unsubscribe world modules');
    },
  };
}
