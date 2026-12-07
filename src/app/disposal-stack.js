/** Idempotent LIFO cleanup for resources acquired during staged application startup. */
export function createDisposalStack({ onError = () => {} } = {}) {
  const disposers = [];
  let disposed = false;

  function add(dispose) {
    if (typeof dispose !== 'function') return;
    if (disposed) {
      try { dispose(); } catch (error) { onError(error); }
      return;
    }
    disposers.push(dispose);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    while (disposers.length) {
      try { disposers.pop()(); } catch (error) { onError(error); }
    }
  }

  return { add, dispose, get disposed() { return disposed; } };
}
