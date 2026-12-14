/** Readiness and shader-warmup coordination for the first rendered frame. */
export function createRenderBootstrap({
  renderer, post, loader, moduleList, scene, atmosphere, streamer, render,
  now = () => performance.now(), sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log = (...args) => console.warn(...args),
}) {
  let disposed = false;
  let pendingRender = null;
  const assertActive = () => {
    if (disposed) throw new Error('render bootstrap is disposed');
  };

  async function waitForWorld(z, behind = 600, ahead = 1500, timeoutMs = 25000) {
    const until = now() + timeoutMs;
    assertActive();
    while (!streamer.isReady(z, behind, ahead)) {
      streamer.apply(6);
      if (now() > until) { log('[ride] world streaming timed out'); break; }
      await sleep(16);
      assertActive();
    }
  }

  function renderOnce() {
    if (disposed) return Promise.reject(new Error('render bootstrap is disposed'));
    return new Promise((resolve, reject) => {
      const finish = (error) => {
        if (pendingRender !== finish) return;
        pendingRender = null;
        renderer.setAnimationLoop(null);
        if (error) reject(error); else resolve();
      };
      pendingRender = finish;
      renderer.setAnimationLoop(() => {
        if (disposed || pendingRender !== finish) return;
        try { render(); finish(); } catch (error) { finish(error); }
      });
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    pendingRender?.(new Error('render bootstrap disposed before warm-up completed'));
  }

  /** Compile and draw each material variant once while the loading screen is still visible. */
  async function warmUp() {
    assertActive();
    await post.scenePass.compileAsync(renderer);
    assertActive();
    await loader.stage('frames');
    assertActive();
    const changed = [];
    try {
      for (const module of moduleList) module.warmup?.(true);
      scene.traverse((object) => {
        if (object.isLight) return;
        changed.push([object, object.visible, object.frustumCulled]);
        object.visible = true;
        object.frustumCulled = false;
      });
      await renderOnce();
    } finally {
      for (const [object, visible, frustumCulled] of changed) {
        object.visible = visible;
        object.frustumCulled = frustumCulled;
      }
      for (const module of moduleList) module.warmup?.(false);
    }
    atmosphere.refreshEnvironment();
    await renderOnce();
    await renderer.backend.device.queue.onSubmittedWorkDone();
  }

  return { waitForWorld, renderOnce, warmUp, dispose };
}
