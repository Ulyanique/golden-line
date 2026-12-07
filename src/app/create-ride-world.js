/** Assemble the render, time-of-day, train, world-streaming, and terrain systems. */
export async function createRideWorld({
  renderer, scene, camera, config, loader, THREE, LAYER, g, horizonVisibility,
  createNoiseTextures, createAtmosphere, createLighting, createPipeline, createTimeOfDay,
  createWorld, createConsist, createOrigin, createStreamer, createTerrainMaterial, createTerrainChunks,
  seed, params,
}) {
  await loader.stage('survey');
  const textures = createNoiseTextures();
  const atmosphere = createAtmosphere({ renderer, scene, textures });
  const lighting = createLighting({ scene, camera, renderer, atmosphere });
  const post = createPipeline({ renderer, scene, camera });
  const tod = createTimeOfDay({ start: config.startTime, speed: config.daySpeed });
  atmosphere.apply(tod.params);
  lighting.apply(tod.params);

  const world = createWorld(seed);
  const { track } = world;
  const consist = createConsist(track);
  const origin = createOrigin();
  const streamer = createStreamer(world);
  const terrainMaterial = createTerrainMaterial({ textures, atmosphere });
  const terrain = createTerrainChunks({ scene, origin, material: terrainMaterial, trackY: track.Y });
  streamer.onChunk(terrain);

  const context = {
    THREE, renderer, scene, camera, post, world, consist, origin, streamer, atmosphere, lighting, textures, tod,
    LAYER, g, horizonVisibility, params: config.query,
  };
  return {
    textures, atmosphere, lighting, post, tod, world, track, consist, origin, streamer, terrain,
    context,
  };
}
