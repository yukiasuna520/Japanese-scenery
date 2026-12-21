import test from 'node:test';
import assert from 'node:assert/strict';
import { findPlaces } from '../src/place-search.js';
import { places } from '../src/destinations.js';
import { regionalPlaces } from '../src/regional-places.js';
import { photos } from '../src/photos.js';
import { existsSync } from 'node:fs';
import { animePlaces, animeWorks } from '../src/anime.js';
import { getNearby, nearbyPlaces } from '../src/nearby.js';
import { readings } from '../src/kana-data.js';

const ids = (query, category) => findPlaces(query, category).map(({ id }) => id);

test('finds translated names, regions, and common spellings independently of page language', () => {
  assert.deepEqual(ids('富士山'), ['fuji']);
  assert.deepEqual(ids('  ＭＴ． FÚJI  '), ['fuji']);
  assert.deepEqual(ids('涉谷'), ['shibuya']);
  assert.deepEqual(ids('ドウトンボリ'), ['osaka']);
  assert.deepEqual(ids('二年坂 三年坂'), ['kyoto']);
  assert.deepEqual(ids('北海道 HOKKAIDO'), ['otaru', 'orgel', 'bluepond', 'hakodate']);
  assert.deepEqual(ids('Fukuoka Gundam'), ['gundam', 'gundampark']);
});

test('intersects query results with the chosen category', () => {
  assert.deepEqual(ids('Kyoto', 'culture'), ['kyoto', 'fushimi', 'kiyomizu', 'tofukuji']);
  assert.deepEqual(ids('京都', 'nature'), []);
  assert.deepEqual(ids('oz-travel-80'), []);
});

test('clearing the query restores the list, while punctuation-only queries have no match', () => {
  assert.equal(ids('  ').length, places.length + animePlaces.length + nearbyPlaces.length + regionalPlaces.length);
  assert(ids('', 'nature').includes('kamikochi'));
  assert(!ids('', 'nature').includes('hitsujiyama'));
  assert.deepEqual(ids('！？'), []);
});


test('indexes anime titles and aliases with optional genre and location terms', () => {
  assert.deepEqual(ids('Bocchi the Rock'), ['shimokitazawa']);
  assert.deepEqual(ids('ぼっち・ざ・ろっく！', 'anime'), ['shimokitazawa']);
  assert.deepEqual(ids('你的名字。'), ['suwa']);
  assert.deepEqual(ids('你的名字 诹访湖'), ['suwa']);
  assert.deepEqual(ids('上伊娜牡丹的秩父', 'anime'), ['hitsujiyama']);
  assert.deepEqual(ids('Makeine', 'nature'), []);
  assert.equal(ids('', 'anime').length, animePlaces.length);
});

test('primary destinations link to local places; all links resolve to unique catalog entries', () => {
  const catalog = [...places, ...nearbyPlaces, ...animePlaces, ...regionalPlaces];
  assert.equal(new Set(catalog.map(p => p.id)).size, catalog.length);
  assert(getNearby('omuro').some(({ place }) => place.id === 'shaboten'));
  assert(getNearby('shaboten').some(({ place }) => place.id === 'omuro'));
  assert.deepEqual(ids('水豚'), ['shaboten']);
  for (const place of places) assert(getNearby(place.id).length);
  for (const place of catalog) {
    for (const related of getNearby(place.id)) assert(related.place && related.place.id !== place.id);
    for (const { work } of place.anime ?? []) assert(animeWorks[work]?.url.startsWith('https://'));
  }
});

test('ruby annotations preserve Japanese text and contain correct readings for key locations', () => {
  for (const [original, parts] of Object.entries(readings)) {
    assert.equal(parts.map(part => typeof part === 'string' ? part : part[0]).join(''), original);
    for (const part of parts) if (Array.isArray(part)) assert.match(part[1], /^[ぁ-ゖー]+$/u);
  }
  for (const place of [...places, ...animePlaces, ...nearbyPlaces]) {
    assert(readings[place.name[1]], place.name[1]);
    assert(readings[place.text[1]], place.name[1]);
  }
  assert.deepEqual(readings['大室山'], [['大室山', 'おおむろやま']]);
  assert.deepEqual(readings['諏訪湖・立石公園'][0], ['諏訪湖', 'すわこ']);
  assert.deepEqual(readings['秩父・羊山公園 芝桜の丘'][0], ['秩父', 'ちちぶ']);
});


test('the main catalog includes 47 distinct places across four non-overlapping categories', () => {
  const all = findPlaces('');
  assert.equal(all.length, 47);
  const sizes = { nature: 14, culture: 14, city: 14, anime: 5 };
  const categories = Object.entries(sizes).flatMap(([category, count]) => {
    const selected = findPlaces('', category);
    assert.equal(selected.length, count);
    return selected;
  });
  assert.equal(new Set(categories.map(({ id }) => id)).size, all.length);
  assert.deepEqual(new Set(categories), new Set(all));
  for (const place of all) {
    assert(place.map.length > 0 && place.urls.every(url => new URL(url).protocol === 'https:'));
    if (!place.anime && !photos[place.id] && !['gundam', 'nara'].includes(place.id)) {
      assert(place.image && existsSync(new URL(`../public/images/${place.image}`, import.meta.url)), place.id);
    }
  }
  assert.deepEqual(ids('Kamikochi', 'nature'), ['kamikochi']);
  assert.deepEqual(ids('姫路城', 'culture'), ['himeji']);
  assert.deepEqual(ids('天空树', 'city'), ['skytree']);
});


test('both catalog and guide search resolve anime titles, aliases and pilgrimage terms', () => {
  assert.deepEqual(ids('动漫 孤独摇滚'), ['shimokitazawa']);
  assert.deepEqual(ids('你的名字圣地'), ['suwa']);
  assert.deepEqual(ids('摇曳露营'), ['motosuko']);
  assert.deepEqual(ids('あの花'), ['chichibu-bridge']);
  assert.deepEqual(ids('灌篮高手'), ['kamakura-kokomae']);
  assert(ids('动漫').length >= 5);
  assert.equal(ids('动漫', 'anime').length, 5);
});

test('regional search includes every Tokyo category but ranks city spots before the islands', () => {
  const tokyo = ['shibuya', 'hachiko', 'skytree', 'sumida', 'shimokitazawa', 'izu', 'mihara'];
  for (const term of ['东京', '东京都', '東京', '東京都', 'Tokyo', 'とうきょう']) {
    assert.deepEqual(ids(term), tokyo);
  }
  assert.deepEqual(ids('东京', 'city'), tokyo.slice(0, 4));
  assert.deepEqual(ids('东京', 'anime'), ['shimokitazawa']);
  assert.deepEqual(ids('东京', 'nature'), ['izu', 'mihara']);
  assert.deepEqual(ids('东京都 涩谷'), ['shibuya', 'hachiko']);
  assert(ids('京都府').includes('uji'));
  assert(ids('Nagasaki').includes('nagasaki'));
});
