/** Readiness and shader-warmup coordination for the first rendered frame. */
export function createRenderBootstrap({
  renderer, post, loader, moduleList, scene, atmosphere, streamer, render,
  now = () => performance.now(), sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log = (...args) => console.warn(...args),
}) {
  async function waitForWorld(z, behind = 600, ahead = 1500, timeoutMs = 25000) {
    const until = now() + timeoutMs;
    while (!streamer.isReady(z, behind, ahead)) {
      streamer.apply(6);
      if (now() > until) { log('[ride] world streaming timed out'); break; }
      await sleep(16);
    }
  }

  function renderOnce() {
    return new Promise((resolve, reject) => renderer.setAnimationLoop(() => {
      renderer.setAnimationLoop(null);
      try { render(); resolve(); } catch (error) { reject(error); }
    }));
  }

  /** Compile and draw each material variant once while the loading screen is still visible. */
  async function warmUp() {
    await post.scenePass.compileAsync(renderer);
    await loader.stage('frames');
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

  return { waitForWorld, renderOnce, warmUp };
}
