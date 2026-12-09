function transferables(value, out = []) {
  if (!value || typeof value !== 'object') return out;
  if (ArrayBuffer.isView(value)) { out.push(value.buffer); return out; }
  for (const key in value) transferables(value[key], out);
  return out;
}

/** Create the message handler for one isolated world-generation worker. */
export function createChunkWorkerHandler({ createWorld, buildChunk, buildWater, postMessage }) {
  let world = null;
  return (event) => {
    const msg = event.data;
    if (msg.type === 'init') {
      world = createWorld(msg.seed);
      return;
    }
    try {
      if (!world) throw new Error('chunk worker has not been initialized');
      const data = msg.type === 'chunk' ? buildChunk(world, msg.index) : buildWater(world, msg.index);
      postMessage({ id: msg.id, data }, [...new Set(transferables(data))]);
    } catch (error) {
      postMessage({ id: msg.id, error: `${error.message}\n${error.stack}` });
    }
  };
}
