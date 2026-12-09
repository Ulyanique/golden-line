/** Remove a queued job and settle its promise when it is no longer needed. */
export function cancelQueuedJob({ queue, jobs }, id, reason) {
  const index = queue.findIndex((job) => job.id === id);
  if (index < 0) return false;
  queue.splice(index, 1);
  const pending = jobs.get(id);
  jobs.delete(id);
  pending?.reject(reason);
  return true;
}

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
