/** Idempotent LIFO cleanup for resources acquired during staged application startup. */
export function createDisposalStack({ onError = () => {} } = {}) {
  const disposers = [];
  let disposed = false;

  function report(error) {
    try { onError(error); } catch { /* Cleanup must not be interrupted by its error reporter. */ }
  }

  function add(dispose) {
    if (typeof dispose !== 'function') return;
    if (disposed) {
      try { dispose(); } catch (error) { report(error); }
      return;
    }
    disposers.push(dispose);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    while (disposers.length) {
      try { disposers.pop()(); } catch (error) { report(error); }
    }
  }

  return { add, dispose, get disposed() { return disposed; } };
}
