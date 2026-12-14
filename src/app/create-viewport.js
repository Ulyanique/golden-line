/** Create the camera/scene pair and keep their drawing-buffer dimensions in sync with the window. */
export function createViewport({
  THREE, renderer, noReflectLayer, pixelRatioFor,
  getSize = () => ({ width: innerWidth, height: innerHeight }),
  addListener = (type, callback) => globalThis.addEventListener(type, callback),
  removeListener = (type, callback) => globalThis.removeEventListener(type, callback),
}) {
  const scene = new THREE.Scene();
  const size = getSize();
  const camera = new THREE.PerspectiveCamera(40, size.width / size.height, 0.5, 14000);
  camera.layers.enable(noReflectLayer);
  let onResize = () => {};
  let disposed = false;

  function resize() {
    if (disposed) return;
    const { width, height } = getSize();
    renderer.setPixelRatio(pixelRatioFor(width, height));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  const handleResize = () => {
    if (disposed) return;
    resize();
    onResize();
  };
  resize();
  addListener('resize', handleResize);

  return {
    scene,
    camera,
    resize,
    onResize(callback) { if (!disposed) onResize = callback || (() => {}); },
    dispose() {
      if (disposed) return;
      disposed = true;
      onResize = () => {};
      removeListener('resize', handleResize);
    },
  };
}
