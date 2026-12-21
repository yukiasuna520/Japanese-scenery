import assert from 'node:assert/strict';
import test from 'node:test';
import { places, seasons, seasonScenes } from '../src/destinations.js';
import { SCENE_INTERVAL, nextSeasonScene } from '../src/season-playback.js';
import { animeWorks, animePlaces } from '../src/anime.js';
import { animePosters } from '../src/anime-posters.js';
import { arrangeFeaturedPlaces, shufflePlaces, findPlaces } from '../src/place-search.js';
import { photos } from '../src/photos.js';
import { existsSync } from 'node:fs';

test('the eight 3.5-second scenes play through the four seasons in order, then loop', () => {
  assert.equal(SCENE_INTERVAL, 3500);
  const counts = seasons.map(season => {
    const scenes = seasonScenes[season.key];
    assert.equal(scenes.length, 2);
    assert(scenes.every(scene => places.some(place => place.id === scene.place)));
    assert.equal(new Set(scenes.map(scene => scene.image ?? scene.place)).size, 2);
    return scenes.length;
  });
  let position = { active: 0, scene: 0 };
  for (let step = 0; step < 8; step += 1) {
    assert.deepEqual(position, { active: Math.floor(step / 2), scene: step % 2 });
    position = nextSeasonScene(position, counts);
  }
  assert.deepEqual(position, { active: 0, scene: 0 });
});

test('each anime location references a local cover with an official source link', () => {
  for (const place of animePlaces) {
    for (const { work } of place.anime) {
      assert(animeWorks[work]);
      assert(animePosters[work].source.startsWith('https://'));
      assert(existsSync(new URL(`../public/images/anime/${work}.webp`, import.meta.url)));
    }
  }
});

test('all-view shuffling preserves each catalog entry without mutating search results', () => {
  const original = findPlaces('');
  const shuffled = shufflePlaces(original, () => 0);
  assert.notDeepEqual(shuffled, original);
  assert.equal(new Set(shuffled.map(place => place.id)).size, original.length);
  assert.deepEqual(new Set(shuffled), new Set(original));
  assert.deepEqual(original, findPlaces(''));
  assert.equal(findPlaces('大室山')[0].id, 'omuro');
});


test('the shuffled catalog highlights three real photographs without repeating any place', () => {
  const original = findPlaces('');
  const hasPhoto = place => Object.hasOwn(photos, place.id);
  const first = arrangeFeaturedPlaces(original, hasPhoto, () => 0);
  const second = arrangeFeaturedPlaces(original, hasPhoto, () => .999);
  for (const { featured, rest } of [first, second]) {
    assert.equal(featured.length, 3);
    assert(featured.every(hasPhoto));
    assert.equal(rest.length, original.length - 3);
    assert.deepEqual(new Set([...featured, ...rest]), new Set(original));
  }
  assert.notDeepEqual(first.featured, second.featured);
  assert.notDeepEqual(first.rest, second.rest);
});
