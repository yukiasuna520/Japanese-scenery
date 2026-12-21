import { Router } from 'express';

const endpoint = 'https://api.open-meteo.com/v1/forecast';
const tokyo = [35.6895, 139.6917];

export function isJapanWeatherPoint(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= 20 && lat <= 46 && lon >= 122 && lon <= 154;
}
const freshFor = 5 * 60_000;
const staleFor = 30 * 60_000;

export function decodeWeather(current) {
  const code = current?.weather_code;
  const measuredAt = new Date(`${current?.time}Z`);
  if (!Number.isInteger(code) || code < 0 || code > 99 || Number.isNaN(measuredAt.getTime())) {
    throw new Error('Invalid weather report');
  }
  const precipitation = Math.max(0, current.precipitation || 0);
  const condition = [71, 73, 75, 77, 85, 86].includes(code) ? 'snow'
    : [95, 96, 99].includes(code) ? 'storm'
    : [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code) || precipitation > 0 ? 'rain'
    : code === 45 || code === 48 ? 'fog'
    : code <= 1 ? 'clear' : 'cloudy';
  const wind = Math.min(80, Math.max(0, current.wind_speed_10m || 0));
  const from = (current.wind_direction_10m || 0) * Math.PI / 180;
  return {
    condition,
    precipitation,
    temperature: Number.isFinite(current.temperature_2m) ? current.temperature_2m : null,
    windEast: -Math.sin(from) * wind,
    observedAt: measuredAt.toISOString(),
  };
}

export function createWeatherLookup({ request = fetch, now = Date.now } = {}) {
  const cache = new Map();
  let active = 0;

  async function update(entry, lat, lon) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      latitude: lat, longitude: lon,
      current: 'temperature_2m,weather_code,precipitation,wind_speed_10m,wind_direction_10m',
      timezone: 'GMT',
    });
    const response = await request(url, { signal: AbortSignal.timeout(5000), redirect: 'error' });
    if (!response.ok) throw new Error('Weather service unavailable');
    const data = decodeWeather((await response.json()).current);
    if (now() - Date.parse(data.observedAt) > staleFor) throw new Error('Weather report is too old');
    entry.data = data;
    entry.expires = now() + freshFor;
  }

  return async function lookupWeather(lat, lon) {
    if (!isJapanWeatherPoint(lat, lon)) return null;
    const key = [lat.toFixed(4), lon.toFixed(4)].join(',');
    let entry = cache.get(key);
    if (!entry) {
      if (cache.size >= 128) {
        const oldest = [...cache].find(([, state]) => !state.inFlight);
        if (!oldest) return null;
        cache.delete(oldest[0]);
      }
      entry = { data: null, expires: 0, retryAfter: 0, inFlight: null };
      cache.set(key, entry);
    }
    const time = now();
    if (time >= entry.expires && time >= entry.retryAfter) {
      if (!entry.inFlight && active < 6) {
        active += 1;
        entry.inFlight = update(entry, lat, lon).catch(() => {
          entry.retryAfter = now() + 45_000;
        }).finally(() => { entry.inFlight = null; active -= 1; });
      }
      if (entry.inFlight) await entry.inFlight;
    }
    if (!entry.data || now() - Date.parse(entry.data.observedAt) > staleFor) return null;
    return { ...entry.data, stale: now() >= entry.expires };
  };
}

export function createWeatherRouter(lookupWeather = createWeatherLookup()) {
  const router = Router();
  router.get('/weather/tokyo', async (_request, response) => {
    const reading = await lookupWeather(...tokyo);
    if (!reading) return response.status(503).set('Cache-Control', 'no-store').json({ error: 'WEATHER_UNAVAILABLE' });
    return response.set('Cache-Control', reading.stale ? 'no-store' : 'public, max-age=60')
      .json({ city: 'Tokyo', ...reading });
  });
  return router;
}
