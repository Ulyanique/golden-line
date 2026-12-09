function transferables(value, out = [], seen = new WeakSet()) {
  if (!value || typeof value !== 'object') return out;
  if (ArrayBuffer.isView(value)) {
    if (value.buffer instanceof ArrayBuffer) out.push(value.buffer);
    return out;
  }
  if (value instanceof ArrayBuffer) { out.push(value); return out; }
  if (seen.has(value)) return out;
  seen.add(value);
  for (const child of Object.values(value)) transferables(child, out, seen);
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
      if (msg.type !== 'chunk' && msg.type !== 'water') throw new Error(`unsupported worker task: ${msg.type}`);
      const data = msg.type === 'chunk' ? buildChunk(world, msg.index) : buildWater(world, msg.index);
      postMessage({ id: msg.id, data }, [...new Set(transferables(data))]);
    } catch (error) {
      postMessage({ id: msg.id, error: `${error.message}\n${error.stack}` });
    }
  };
}
