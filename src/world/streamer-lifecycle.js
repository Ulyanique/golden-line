/** Create idempotent teardown for worker-backed stream state. */
export function createStreamerDisposer({ pool, jobs, queue, chunkListeners, segmentListeners, chunks, segments, onError = () => {} }) {
  let disposed = false;
  return function dispose() {
    if (disposed) return;
    disposed = true;
    const error = new Error('streamer disposed');
    for (const job of jobs.values()) {
      try { job.reject(error); } catch (failure) { try { onError(failure); } catch {} }
    }
    jobs.clear();
    queue.length = 0;
    chunkListeners.length = 0;
    segmentListeners.length = 0;
    chunks.clear();
    segments.clear();
    for (const slot of pool) {
      try { slot.worker.terminate(); } catch (failure) { try { onError(failure); } catch {} }
      slot.busy = false;
    }
  };
}
