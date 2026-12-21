import { useEffect, useLayoutEffect, useState } from 'react';

const storageKey = 'japan-field-notes-weather-effects';
const pollingMs = 5 * 60_000;
const maxAgeMs = 30 * 60_000;
const conditions = new Set(['clear', 'cloudy', 'fog', 'rain', 'storm', 'snow']);

function savedMode() {
  try { return localStorage.getItem(storageKey) === 'off' ? 'off' : 'auto'; }
  catch { return 'auto'; }
}

export function useTokyoWeather() {
  const [selection, setSelection] = useState(savedMode);
  const [reading, setReading] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let disposed = false;
    let controller;
    let retry;
    let nextCheck = 0;

    async function refresh() {
      if (document.hidden || controller) return;
      window.clearTimeout(retry);
      controller = new AbortController();
      const timeout = window.setTimeout(() => controller?.abort(), 6500);
      let delay = pollingMs;

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}api/weather/tokyo`, { signal: controller.signal });
        if (!response.ok) throw new Error('Weather unavailable');
        const data = await response.json();
        const observedAt = Date.parse(data.observedAt);
        if (!conditions.has(data.condition) || !Number.isFinite(observedAt) || Date.now() - observedAt > maxAgeMs) {
          throw new Error('Weather report expired');
        }
        if (disposed) return;
        setReading(data);
        setStatus(data.stale ? 'stale' : 'ready');
        if (data.stale) delay = 60_000;
      } catch {
        if (disposed) return;
        setReading(current => current && Date.now() - Date.parse(current.observedAt) <= maxAgeMs ? current : null);
        setStatus('unavailable');
        delay = 60_000;
      } finally {
        window.clearTimeout(timeout);
        controller = undefined;
        if (!disposed) {
          nextCheck = Date.now() + delay;
          retry = window.setTimeout(refresh, delay);
        }
      }
    }

    const onVisible = () => {
      if (!document.hidden && Date.now() >= nextCheck) refresh();
    };
    refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      disposed = true;
      window.clearTimeout(retry);
      controller?.abort();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  function select(next) {
    setSelection(next);
    try { localStorage.setItem(storageKey, next === 'off' ? 'off' : 'auto'); }
    catch { /* Keep the current tab's setting. */ }
  }

  const automatic = reading?.condition === 'snow' ? 'snow'
    : reading?.condition === 'rain' || reading?.condition === 'storm' ? 'rain' : 'sakura';
  const mode = selection === 'auto' ? automatic : selection;
  useLayoutEffect(() => {
    document.documentElement.dataset.weather = mode;
    return () => { delete document.documentElement.dataset.weather; };
  }, [mode]);
  return { selection, reading, status, mode, select };
}