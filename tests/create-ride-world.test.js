import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideWorld } from '../src/app/create-ride-world.js';

test('assembles shared render/world systems and registers terrain with streaming', async () => {
  const calls = [];
  const renderer = {}, scene = {}, camera = {}, THREE = {}, LAYER = { NO_REFLECT: 8 }, g = {}, horizonVisibility = () => 1;
  const config = { startTime: 0.3, daySpeed: 2, query: new URLSearchParams('hud=0') };
  const textures = {}, atmosphere = { uniforms: {}, apply: (params) => calls.push(['atmosphereApply', params]) };
  const lighting = { apply: (params) => calls.push(['lightingApply', params]) };
  const post = {}, tod = { params: { sunElevation: 5 } };
  const track = { Y: () => 12 }, world = { track, terrain: {} }, consist = {}, origin = {};
  const terrainMaterial = {}, terrain = {};
  const streamer = { onChunk: (value) => {
    calls.push(['onChunk', value]);
    return () => calls.push(['offChunk', value]);
  } };
  const params = config.query;
  const resources = [];
  const result = await createRideWorld({
    renderer, scene, camera, config, loader: { stage: async (name) => calls.push(['stage', name]) },
    THREE, LAYER, g, horizonVisibility, seed: 42, params,
    onResource: (resource, name) => resources.push([name, resource]),
    createNoiseTextures: () => { calls.push(['noise']); return textures; },
    createAtmosphere: (value) => { calls.push(['atmosphere', value]); return atmosphere; },
    createLighting: (value) => { calls.push(['lighting', value]); return lighting; },
    createPipeline: (value) => { calls.push(['pipeline', value]); return post; },
    createTimeOfDay: (value) => { calls.push(['tod', value]); return tod; },
    createWorld: (seed) => { calls.push(['world', seed]); return world; },
    createConsist: (value) => { calls.push(['consist', value]); return consist; },
    createOrigin: () => { calls.push(['origin']); return origin; },
    createStreamer: (value) => { calls.push(['streamer', value]); return streamer; },
    createTerrainMaterial: (value) => { calls.push(['terrainMaterial', value]); return terrainMaterial; },
    createTerrainChunks: (value) => { calls.push(['terrainChunks', value]); return terrain; },
  });

  assert.deepEqual(calls.map(([name]) => name), [
    'stage', 'noise', 'atmosphere', 'lighting', 'pipeline', 'tod', 'atmosphereApply', 'lightingApply',
    'world', 'consist', 'origin', 'streamer', 'terrainMaterial', 'terrainChunks', 'onChunk',
  ]);
  assert.deepEqual(calls[0], ['stage', 'survey']);
  assert.deepEqual(calls.find(([name]) => name === 'tod')[1], { start: 0.3, speed: 2 });
  assert.deepEqual(calls.find(([name]) => name === 'terrainChunks')[1], {
    scene, origin, material: terrainMaterial, trackY: track.Y,
  });
  assert.deepEqual(calls.at(-1), ['onChunk', terrain]);
  assert.equal(result.context.params, params);
  assert.equal(result.context.THREE, THREE);
  assert.equal(result.context.world, world);
  assert.equal(result.context.tod, tod);
  assert.equal(result.track, track);
  assert.equal(result.terrain, terrain);
  assert.deepEqual(resources.map(([name]) => name), [
    'textures', 'atmosphere', 'lighting', 'post', 'tod', 'world', 'consist', 'origin', 'streamer', 'terrainMaterial', 'terrain', 'terrainSubscription',
  ]);
  resources.at(-1)[1].dispose();
  resources.at(-1)[1].dispose();
  assert.deepEqual(calls.at(-1), ['offChunk', terrain]);
  assert.equal(calls.filter(([name]) => name === 'offChunk').length, 1);
});
