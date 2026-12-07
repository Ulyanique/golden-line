const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
const round2 = (value) => Math.round(value * 100) / 100;

export function summarizeSamples(samples) {
  const intervals = samples.map((sample) => sample.interval).sort((a, b) => a - b);
  const cpu = samples.map((sample) => sample.cpu).sort((a, b) => a - b);
  const gpu = samples.map((sample) => sample.gpu).sort((a, b) => a - b);
  return {
    frames: samples.length,
    p50: round2(percentile(intervals, 0.5)),
    p95: round2(percentile(intervals, 0.95)),
    p99: round2(percentile(intervals, 0.99)),
    max: round2(intervals[intervals.length - 1] ?? 0),
    over20: intervals.filter((value) => value > 20).length,
    over34: intervals.filter((value) => value > 34).length,
    cpu95: round2(percentile(cpu, 0.95)),
    gpu50: round2(percentile(gpu, 0.5)),
    gpu95: round2(percentile(gpu, 0.95)),
  };
}

export function meanMetric(samples, key) {
  return (samples.reduce((sum, sample) => sum + sample[key], 0) / Math.max(1, samples.length)).toFixed(2);
}

export function worstFrames(samples, limit = 12) {
  return samples.map((sample, i) => ({
    i,
    ms: Math.round(sample.interval * 10) / 10,
    cpu: Math.round(sample.cpu * 10) / 10,
    shot: sample.shot,
    cut: !!sample.cut,
  })).sort((a, b) => b.ms - a.ms).slice(0, limit);
}
