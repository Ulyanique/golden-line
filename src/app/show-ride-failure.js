/** Present the WebGPU boot failure without treating error text as markup. */
export function showRideFailure(error, { document = globalThis.document, logger = console } = {}) {
  logger.error(error);
  const box = document.createElement('div');
  box.id = 'failure';
  box.innerHTML = '<h1>This ride needs WebGPU</h1><p></p>';
  box.querySelector('p').textContent = `${error.message} Use a current Chrome or Edge with hardware acceleration switched on.`;
  document.body.appendChild(box);
  return box;
}
