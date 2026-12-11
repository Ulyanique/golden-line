const DEFAULT_START_TIME = 0.1;
const DEFAULT_DAY_SPEED = 1;
const clamp01 = (value) => Math.min(1, Math.max(0, value));

/** Parse and normalize browser URL options at the application boundary. */
export function readRideConfig(search = '') {
  const query = new URLSearchParams(search);
  const numberParam = (key, fallback) => {
    if (!query.has(key)) return fallback;
    const value = Number(query.get(key));
    return Number.isFinite(value) ? value : fallback;
  };
  const startTime = clamp01(numberParam('time', DEFAULT_START_TIME));
  const requestedDaySpeed = numberParam('dayspeed', DEFAULT_DAY_SPEED);

  return Object.freeze({
    query,
    hud: query.get('hud') !== '0',
    startTime,
    daySpeed: requestedDaySpeed >= 0 ? requestedDaySpeed : DEFAULT_DAY_SPEED,
    perf: query.has('perf'),
    director: query.get('director') === '1',
    camera: query.get('cam'),
  });
}
