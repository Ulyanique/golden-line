/** Notify every subscriber while containing individual module failures. */
export function notifyStreamListeners(listeners, method, args, onError = () => {}) {
  let failures = 0;
  for (const listener of listeners) {
    try { listener[method]?.(...args); }
    catch (error) {
      failures++;
      try { onError(error); } catch {}
    }
  }
  return failures;
}

/** Fail queued work when no worker remains able to service it. */
export function rejectQueuedJobsIfUnavailable({ pool, queue, jobs, onError = () => {} }) {
  if (pool.some((slot) => !slot.failed)) return false;
  const error = new Error('all chunk workers have failed');
  while (queue.length) {
    const job = queue.shift();
    const pending = jobs.get(job.id);
    jobs.delete(job.id);
    try { pending?.reject(error); } catch (failure) { try { onError(failure); } catch {} }
  }
  return true;
}

/** Fail the job currently assigned to one worker and retire that worker. */
export function failStreamerWorker({ slot, jobs, error, onError = () => {} }) {
  if (slot.failed) return false;
  slot.failed = true;
  slot.busy = false;
  const failure = error instanceof Error ? error : new Error(error?.message || 'chunk worker failed');
  const job = jobs.get(slot.jobId);
  jobs.delete(slot.jobId);
  slot.jobId = null;
  try { job?.reject(failure); } catch (rejectError) { try { onError(rejectError); } catch {} }
  try { slot.worker.terminate(); } catch (cleanupError) { try { onError(cleanupError); } catch {} }
  return true;
}

/** Remove a queued job and settle its promise when it is no longer needed. */
export function cancelQueuedJob({ queue, jobs, onError = () => {} }, id, reason) {
  const index = queue.findIndex((job) => job.id === id);
  if (index < 0) return false;
  queue.splice(index, 1);
  const pending = jobs.get(id);
  jobs.delete(id);
  try { pending?.reject(reason); } catch (failure) { try { onError(failure); } catch {} }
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
      if (!slot.failed) {
        try { slot.worker.terminate(); } catch (failure) { try { onError(failure); } catch {} }
      }
      slot.busy = false;
      slot.jobId = null;
    }
  };
}
