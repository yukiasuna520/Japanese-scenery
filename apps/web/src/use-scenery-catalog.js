import { useEffect, useState } from 'react';
import { arrangeFeaturedPlaces, findPlaces } from './place-search.js';
import { photos } from './photos.js';

function unpack({ places, featured: featuredIds }) {
  if (!Array.isArray(places) || !places.length || !Array.isArray(featuredIds) || featuredIds.length > 3) {
    throw new Error('Missing scenery catalog');
  }
  const byId = new Map(places.map(place => [place.id, place]));
  if (byId.size !== places.length || new Set(featuredIds).size !== featuredIds.length
      || !featuredIds.every(id => byId.has(id))) throw new Error('Invalid scenery catalog');
  const featured = featuredIds.map(id => byId.get(id));
  const featuredSet = new Set(featuredIds);
  return { places, featured, rest: places.filter(place => !featuredSet.has(place.id)) };
}

export function useSceneryCatalog() {
  const [catalog, setCatalog] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2500);
    let active = true;
    async function load() {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}api/scenery/explore`, {
          signal: controller.signal, cache: 'no-store',
        });
        if (!response.ok) throw new Error('Scenery API unavailable');
        const result = unpack(await response.json());
        if (active) setCatalog(result);
      } catch {
        if (active) {
          const places = findPlaces('');
          setCatalog({ places, ...arrangeFeaturedPlaces(places, place => Object.hasOwn(photos, place.id)) });
        }
      } finally { window.clearTimeout(timeout); }
    }
    load();
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);
  return catalog;
}