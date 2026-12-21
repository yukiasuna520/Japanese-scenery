import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { decodeWeather } from '../src/routes/weather.js';

const observedAt = '2026-12-21T08:45';
const report = weather_code => ({
  time: observedAt, temperature_2m: 4.8, weather_code, precipitation: 0,
  wind_speed_10m: 12, wind_direction_10m: 270,
});

test('Tokyo weather distinguishes rain, snow, thunderstorms, and dry conditions', () => {
  for (const [code, label] of [[0, 'clear'], [3, 'cloudy'], [45, 'fog'], [61, 'rain'], [85, 'snow'], [95, 'storm']]) {
    const reading = decodeWeather(report(code));
    assert.equal(reading.condition, label);
    assert.equal(reading.windEast, 12);
    assert.equal(reading.observedAt, observedAt + ':00.000Z');
  }
  assert.throws(() => decodeWeather({ ...report(61), time: null }));
  assert.equal(decodeWeather({ ...report(3), precipitation: .2 }).condition, 'rain');
});

test('one upstream request serves concurrent readers; outage fallback expires', async t => {
  const start = Date.parse(observedAt + 'Z');
  let now = start;
  let available = true;
  let requests = 0;
  const server = createApp({
    weather: { now: () => now, request: async (url) => {
      assert.equal(url.searchParams.get('latitude'), '35.6895');
      assert.equal(url.searchParams.get('longitude'), '139.6917');
      requests += 1;
      await new Promise(resolve => setTimeout(resolve, 15));
      return available ? Response.json({ current: report(73) }) : new Response(null, { status: 503 });
    }},
  }).listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/weather/tokyo`;
  const values = await Promise.all(Array.from({ length: 4 }, async () => (await fetch(url)).json()));
  assert(values.every(x => x.condition === 'snow' && x.stale === false));
  assert.equal(requests, 1);
  available = false;
  now = start + 7 * 60_000;
  const stale = await fetch(url);
  assert.equal(stale.status, 200);
  assert.equal((await stale.json()).stale, true);
  assert.equal(requests, 2);
  now = start + 31 * 60_000;
  const expired = await fetch(url);
  assert.equal(expired.status, 503);
  assert.equal((await expired.json()).error, 'WEATHER_UNAVAILABLE');
});