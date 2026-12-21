import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { categories, openSceneryDb } from '../src/scenery-db.js';
import { createWikimediaSource } from '../src/wikimedia-scenery.js';
import { photos } from '../../../shared/catalog/photos.js';

const id = 'Q1234567';
const candidate = {
  qid: id, type: 'nature', name: { zh: '测试景观', ja: 'テストの風景', en: 'Sample View' },
  lat: 35.2, lon: 138.5, summary: [], official: [],
  photo: {
    author: 'Test Author', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    url: 'https://commons.wikimedia.org/wiki/File:Sample.jpg',
    src: 'https://upload.wikimedia.org/sample.jpg',
  },
};
const review = {
  approved: true, name: ['测试景观', 'テストの風景'], area: ['测试地区', 'テストの地域'],
  teaser: ['中文短介', '短い紹介'], text: ['中文简介', '日本語の紹介'],
  urls: ['https://example.com/zh', 'https://example.com/ja'], link: ['当地官网', '現地の公式サイト'],
};

test('SQLite serves a new catalog order and only three real photos in the featured group', async t => {
  const catalog = openSceneryDb(':memory:');
  const server = createApp({ catalog }).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    catalog.close();
  });
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/scenery/explore`;
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const { featured, places } = await response.json();
  assert.equal(places.length, 47);
  assert.equal(new Set(places.map(place => place.id)).size, places.length);
  assert.equal(new Set(featured).size, 3);
  assert(featured.every(id => Object.hasOwn(photos, id) && places.some(place => place.id === id)));
  for (const type of categories) assert.equal(places.filter(place => place.type === type && !place.anime).length, 14);
  assert.equal(places.filter(place => place.anime).length, 5);
  const another = await (await fetch(url)).json();
  assert.notDeepEqual(another.places.map(place => place.id), places.map(place => place.id));
});

test('a candidate stays private until reviewed, and a published place persists across connections', t => {
  const dir = mkdtempSync(join(tmpdir(), 'scenery-test-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const filename = join(dir, 'scenery.sqlite');
  const db = openSceneryDb(filename);
  const reader = openSceneryDb(filename);
  try {
    db.stage(candidate);
    assert.equal(db.pending().length, 1);
    assert.equal(reader.explore().places.length, 47);
    assert.throws(() => db.publish(id, { ...review, approved: false }), /approved/);
    assert.throws(() => db.publish(id, { ...review, urls: ['javascript:alert(1)', review.urls[1]] }), /HTTPS/);
    const added = db.publish(id, review);
    assert.equal(added.id, 'wiki-q1234567');
    assert.equal(db.pending().length, 0);
    assert.throws(() => db.publish(id, review), /已发布/);
    assert.equal(db.stage(candidate), false);
    assert.equal(reader.explore().places.length, 48);
    assert.deepEqual(reader.explore().places.find(place => place.id === added.id), added);
  } finally {
    reader.close();
    db.close();
  }
});

test('Wikidata/Commons importer keeps only Japanese places with a reusable, credited photo', async () => {
  const item = (country, filename) => ({
    labels: { en: { value: 'Sample View' }, ja: { value: 'テストの風景' } },
    claims: Object.fromEntries(Object.entries({ P17: { id: country }, P18: filename, P625: { latitude: 35, longitude: 137 } })
      .map(([key, value]) => [key, [{ mainsnak: { datavalue: { value } } }]])),
  });
  const calls = [];
  const source = createWikimediaSource({ request: async url => {
    calls.push(url);
    if (url.hostname === 'query.wikidata.org') return Response.json({
      results: { bindings: [{ place: { value: 'http://www.wikidata.org/entity/' + id } }] },
    });
    if (url.hostname === 'www.wikidata.org') return Response.json({
      entities: { [id]: item('Q17', 'Sample.jpg'), Q2: item('Q30', 'Other.jpg'), Q3: item('Q17', 'Restricted.jpg') },
    });
    return Response.json({ query: { redirects: [{ from: 'File:Sample.jpg', to: 'File:Corrected.jpg' }], pages: [
      { title: 'File:Corrected.jpg', imageinfo: [{ mime: 'image/jpeg', thumburl: candidate.photo.src, descriptionurl: candidate.photo.url,
        extmetadata: { Artist: { value: '<b>Test</b> Author' }, LicenseShortName: { value: 'CC BY 4.0' },
          LicenseUrl: { value: candidate.photo.licenseUrl } } }] },
      { title: 'File:Restricted.jpg', imageinfo: [{ mime: 'image/jpeg', thumburl: candidate.photo.src, descriptionurl: candidate.photo.url,
        extmetadata: { Artist: { value: 'Someone' }, LicenseShortName: { value: 'All rights reserved' } } }] },
    ] } });
  }});
  assert.deepEqual(await source.discover('nature'), [id]);
  const { candidates, skipped } = await source.fetchCandidates([id, 'Q2', 'Q3'], 'nature');
  assert.deepEqual(candidates.map(item => item.qid), [id]);
  assert.equal(candidates[0].photo.author, 'Test Author');
  assert.deepEqual(skipped.map(item => item.qid), ['Q2', 'Q3']);
  assert.equal(calls.length, 3);
});