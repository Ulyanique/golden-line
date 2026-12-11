// Classic inline worker (module workers cannot start from file://).
import { createWorld } from './world.js';
import { buildChunk, buildWater } from './chunk.js';
import { createChunkWorkerHandler } from './chunk-worker-handler.js';

self.onmessage = createChunkWorkerHandler({ createWorld, buildChunk, buildWater, postMessage: (...args) => self.postMessage(...args) });
