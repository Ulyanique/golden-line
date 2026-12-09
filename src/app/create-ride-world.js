/** Assemble the render, time-of-day, train, world-streaming, and terrain systems. */
export async function createRideWorld({
  renderer, scene, camera, config, loader, THREE, LAYER, g, horizonVisibility,
  createNoiseTextures, createAtmosphere, createLighting, createPipeline, createTimeOfDay,
  createWorld, createConsist, createOrigin, createStreamer, createTerrainMaterial, createTerrainChunks,
  seed, params, onResource = () => {},
}) {
  await loader.stage('survey');
  const own = (name, resource) => { onResource(resource, name); return resource; };
  const textures = own('textures', createNoiseTextures());
  const atmosphere = own('atmosphere', createAtmosphere({ renderer, scene, textures }));
  const lighting = own('lighting', createLighting({ scene, camera, renderer, atmosphere }));
  const post = own('post', createPipeline({ renderer, scene, camera }));
  const tod = own('tod', createTimeOfDay({ start: config.startTime, speed: config.daySpeed }));
  atmosphere.apply(tod.params);
  lighting.apply(tod.params);

  const world = own('world', createWorld(seed));
  const { track } = world;
  const consist = own('consist', createConsist(track));
  const origin = own('origin', createOrigin());
  const streamer = own('streamer', createStreamer(world));
  const terrainMaterial = own('terrainMaterial', createTerrainMaterial({ textures, atmosphere }));
  const terrain = own('terrain', createTerrainChunks({ scene, origin, material: terrainMaterial, trackY: track.Y }));
  const unsubscribeTerrain = streamer.onChunk(terrain);
  if (typeof unsubscribeTerrain === 'function') {
    let subscribed = true;
    onResource({
      dispose() {
        if (!subscribed) return;
        subscribed = false;
        unsubscribeTerrain();
      },
    }, 'terrainSubscription');
  }

  const context = {
    THREE, renderer, scene, camera, post, world, consist, origin, streamer, atmosphere, lighting, textures, tod,
    LAYER, g, horizonVisibility, params: config.query,
  };
  return {
    textures, atmosphere, lighting, post, tod, world, track, consist, origin, streamer, terrain,
    context,
  };
}
