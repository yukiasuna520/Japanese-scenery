import { Router } from 'express';
import { arrangeMapResults, prepareJapanQuery } from '../japan-lookup.js';

const maxEntries = 200;
const cacheTime = 12 * 60 * 60_000;

export function createMapLookupRouter({ request = fetch, now = Date.now, store } = {}) {
  const router = Router();
  const cache = new Map();
  const inFlight = new Map();
  let nextRequestAt = 0;

  async function lookup(query) {
    const endpoint = new URL('https://photon.komoot.io/api/');
    endpoint.search = new URLSearchParams({
      q: query.providerQuery, limit: '14', countrycode: 'JP', bbox: '122,24,154,46',
    });
    const response = await request(endpoint, {
      signal: AbortSignal.timeout(5500),
      headers: { Accept: 'application/json', 'User-Agent': 'JapanFieldNotes/1.0 (user-submitted Japan place search)' },
    });
    if (!response.ok) throw new Error('Map search unavailable');
    return arrangeMapResults(await response.json(), query);
  }

  function remember(key, results) {
    if (cache.size >= maxEntries) cache.delete(cache.keys().next().value);
    const time = now();
    const expires = time + (results.length ? cacheTime : 5 * 60_000);
    cache.set(key, { results, expires });
    // Only successful map data identifying public places is stored on disk.
    if (results.length) {
      try { store?.cacheLookup(key, results, expires, time); } catch { /* memory cache still works */ }
    }
    return results;
  }

  router.get('/scenery/lookup', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const query = prepareJapanQuery(req.query.q);
    if (!query) return res.status(400).json({ error: 'INVALID_PLACE_QUERY' });
    const key = query.original.toLowerCase();
    const saved = cache.get(key);
    if (saved?.expires > now()) return res.json({ places: saved.results });
    cache.delete(key);
    try {
      const stored = store?.cachedLookup(key, now());
      if (stored) return res.json({ places: stored.results });
    } catch { /* a busy SQLite connection does not prevent an online lookup */ }

    let task = inFlight.get(key);
    if (!task) {
      // The public Photon instance is meant for modest, user-initiated workloads.
      if (inFlight.size >= 2 || now() < nextRequestAt) {
        return res.status(429).set('Retry-After', '1').json({ error: 'LOOKUP_BUSY' });
      }
      nextRequestAt = now() + 850;
      task = lookup(query).then(results => remember(key, results)).finally(() => inFlight.delete(key));
      inFlight.set(key, task);
    }

    try {
      res.json({ places: await task });
    } catch {
      res.status(503).json({ error: 'LOOKUP_UNAVAILABLE' });
    }
  });
  return router;
}