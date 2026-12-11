import { clamp } from '../core/math.js';
import { summarizeSamples, meanMetric, worstFrames } from './performance.js';

/** Public inspection/control surface used by capture scripts and the world-check tools. */
export function createRideApi({
  state, cameraman, camContext, tod, track, renderer, recent, perf, modules, world, consist,
  scene, camera, post, atmosphere, lighting, streamer, controls, compose, maxSpeed, gpuMs,
}) {
  return {
    compose,
    setTime(time) { tod.set(time); state.envDirty = true; },
    setTimeScale(scale) { state.timeScale = scale; },
    setSpeed(speed) { state.speed = clamp(speed, 0, maxSpeed); },
    setShot(id) { state.timeScale = 1; cameraman.select(camContext(), id); },
    setDirector(on) { state.timeScale = 1; cameraman.setDirector(camContext(), on); controls.syncDirector(); },
    info: () => ({
      shot: cameraman.shotId, director: cameraman.director, travelling: cameraman.travelling,
      s: state.sFront, z: track.zOfS(state.sFront), speed: state.speed, tod: tod.t,
      camera: cameraman.truePosition.toArray(),
    }),
    stats: () => ({
      drawCalls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, gpuMs: gpuMs(),
      fps: Math.round(1000 / (recent.reduce((sum, sample) => sum + sample.interval, 0) / Math.max(1, recent.length))),
    }),
    perfStart({ director = true } = {}) {
      perf.samples.length = 0; perf.cuts = 0; perf.drawCalls = 0; perf.triangles = 0;
      state.timeScale = 1;
      if (director) { cameraman.setDirector(camContext(), true); controls.syncDirector(); }
      perf.on = true;
    },
    perfPeek() {
      return {
        fps: Math.round(1000 / meanMetric(recent, 'interval')),
        cpu: meanMetric(recent, 'cpu'), gpu: meanMetric(recent, 'gpu'),
        shot: cameraman.shotId, tod: tod.t.toFixed(2),
      };
    },
    perfStop() {
      perf.on = false;
      const samples = perf.samples.slice(2);
      const shotsSeen = {};
      for (const sample of samples) (shotsSeen[sample.shot] ||= []).push(sample);
      return {
        all: summarizeSamples(samples),
        shots: Object.fromEntries(Object.entries(shotsSeen).map(([shot, values]) => [shot, summarizeSamples(values)])),
        cuts: perf.cuts, jumps: perf.jumps, drawCalls: perf.drawCalls, triangles: perf.triangles,
        worst: worstFrames(samples),
      };
    },
    modules, world, consist, scene, camera, renderer, post, atmosphere, lighting, tod, cameraman, streamer,
  };
}
