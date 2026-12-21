import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { places } from '../../../shared/catalog/destinations.js';
import { animePlaces } from '../../../shared/catalog/anime.js';
import { nearbyPlaces } from '../../../shared/catalog/nearby.js';
import { regionalPlaces } from '../../../shared/catalog/regional-places.js';
import { photos } from '../../../shared/catalog/photos.js';

const seed = [...places, ...animePlaces, ...nearbyPlaces, ...regionalPlaces];
export const defaultSceneryDb = fileURLToPath(new URL('../../../data/scenery.sqlite', import.meta.url));
export const categories = ['nature', 'culture', 'city'];
export const qidPattern = /^Q[1-9][0-9]*$/;

export function sceneryDbPath() {
  return process.env.SCENERY_DB ? resolve(process.env.SCENERY_DB) : defaultSceneryDb;
}

export function validHttps(value) {
  try {
    const url = new URL(value);
    return typeof value === 'string' && url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}

export function openSceneryDb(filename = sceneryDbPath()) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  try {
    db.exec(`
      PRAGMA busy_timeout = 3000;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS public_scenery (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL CHECK (category IN ('nature','culture','city','anime')),
        detail TEXT NOT NULL CHECK (json_valid(detail)),
        has_photo INTEGER NOT NULL CHECK (has_photo IN (0,1)),
        origin TEXT NOT NULL CHECK (origin IN ('bundled','wikimedia'))
      ) STRICT;

      CREATE TABLE IF NOT EXISTS map_query_cache (
        query TEXT PRIMARY KEY,
        places TEXT NOT NULL CHECK (json_valid(places)),
        expires INTEGER NOT NULL
      ) STRICT;

      CREATE TABLE IF NOT EXISTS scenery_candidates (
        qid TEXT PRIMARY KEY,
        detail TEXT NOT NULL CHECK (json_valid(detail)),
        fetched_at TEXT NOT NULL,
        published_at TEXT
      ) STRICT;
    `);
    const insertSeed = db.prepare(`
      INSERT INTO public_scenery (id, category, detail, has_photo, origin)
      VALUES (?, ?, ?, ?, 'bundled')
      ON CONFLICT (id) DO UPDATE SET category=excluded.category, detail=excluded.detail, has_photo=excluded.has_photo
      WHERE public_scenery.origin = 'bundled' AND
      (public_scenery.detail <> excluded.detail OR public_scenery.has_photo <> excluded.has_photo
        OR public_scenery.category <> excluded.category)
    `);
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const place of seed) insertSeed.run(
        place.id, place.anime ? 'anime' : place.type, JSON.stringify(place), Number(Object.hasOwn(photos, place.id)),
      );
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    const findPlace = db.prepare('SELECT detail FROM public_scenery WHERE id = ?');
    const select = db.prepare('SELECT id, detail, has_photo FROM public_scenery ORDER BY RANDOM()');
    const stage = db.prepare(`
      INSERT INTO scenery_candidates (qid, detail, fetched_at) VALUES (?, ?, ?)
      ON CONFLICT (qid) DO UPDATE SET detail=excluded.detail, fetched_at=excluded.fetched_at
      WHERE scenery_candidates.published_at IS NULL
    `);
    const candidate = db.prepare('SELECT * FROM scenery_candidates WHERE qid = ?');
    const pending = db.prepare('SELECT * FROM scenery_candidates WHERE published_at IS NULL ORDER BY fetched_at DESC, qid');
    const add = db.prepare(`
      INSERT INTO public_scenery (id, category, detail, has_photo, origin)
      VALUES (?, ?, ?, 1, 'wikimedia')
    `);
    const mark = db.prepare('UPDATE scenery_candidates SET published_at=? WHERE qid=?');

    const readMap = db.prepare('SELECT places, expires FROM map_query_cache WHERE query = ? AND expires > ?');
    const writeMap = db.prepare('INSERT OR REPLACE INTO map_query_cache (query, places, expires) VALUES (?, ?, ?)');
    const trimMap = db.prepare('DELETE FROM map_query_cache WHERE expires <= ? OR query IN (SELECT query FROM map_query_cache ORDER BY expires DESC LIMIT -1 OFFSET 200)');

    function readCandidate(row) {
      return row ? { ...JSON.parse(row.detail), fetchedAt: row.fetched_at, publishedAt: row.published_at } : null;
    }

    return {
      explore() {
        const rows = select.all();
        const featured = rows.filter(row => row.has_photo).slice(0, 3).map(row => row.id);
        return { featured, places: rows.map(row => JSON.parse(row.detail)) };
      },
      find(id) {
        const record = findPlace.get(id);
        return record ? JSON.parse(record.detail) : null;
      },
      cachedLookup(query, now) {
        const entry = readMap.get(query, now);
        return entry ? { results: JSON.parse(entry.places), expires: entry.expires } : null;
      },
      cacheLookup(query, results, expires, now) {
        writeMap.run(query, JSON.stringify(results), expires);
        trimMap.run(now);
      },
      stage(item) {
        if (!qidPattern.test(item.qid) || !categories.includes(item.type)) throw new Error('候选景观缺少有效的 ID 或分类。');
        return stage.run(item.qid, JSON.stringify(item), new Date().toISOString()).changes > 0;
      },
      getCandidate(qid) { return readCandidate(candidate.get(qid)); },
      pending() { return pending.all().map(readCandidate); },
      publish(qid, review) {
        db.exec('BEGIN IMMEDIATE');
        try {
          const item = readCandidate(candidate.get(qid));
          if (!item || item.publishedAt) throw new Error('候选景观不存在或已发布。');
          const place = reviewedPlace(item, review);
          add.run(place.id, place.type, JSON.stringify(place));
          mark.run(new Date().toISOString(), qid);
          db.exec('COMMIT');
          return place;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      },
      close() { db.close(); },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

function pair(review, key, max = 1500) {
  const values = review?.[key];
  if (!Array.isArray(values) || values.length !== 2 || values.some(value => typeof value !== 'string' || !value.trim() || value.length > max)) {
    throw new Error(`请填写 ${key} 的中文和日文两项。`);
  }
  return values.map(value => value.trim());
}

function reviewedPlace(item, review) {
  if (review?.approved !== true) throw new Error('核对地点、翻译、图片授权和当地链接后，将 approved 设为 true。');
  const { photo, lat, lon } = item;
  if (!photo?.author || !photo.license || !validHttps(photo.licenseUrl) || !validHttps(photo.url)
    || !validHttps(photo.src) || new URL(photo.src).hostname !== 'upload.wikimedia.org'
    || !Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('候选缺少已验证的照片授权或坐标。');
  const urls = pair(review, 'urls', 1000);
  if (!urls.every(validHttps)) throw new Error('当地资讯链接必须为有效的 HTTPS URL。');
  return {
    id: `wiki-${item.qid.toLowerCase()}`,
    type: item.type,
    name: pair(review, 'name', 160),
    romaji: typeof review.romaji === 'string' ? review.romaji.trim().slice(0, 160) : item.name.en ?? '',
    area: pair(review, 'area', 120),
    teaser: pair(review, 'teaser', 250),
    text: pair(review, 'text', 1500),
    map: `${lat},${lon}`,
    urls,
    link: pair(review, 'link', 120),
    aliases: [...new Set([item.name.zh, item.name.ja, item.name.en].filter(Boolean))],
    photo,
    source: `https://www.wikidata.org/wiki/${item.qid}`,
  };
}