import { categories, qidPattern, validHttps } from './scenery-db.js';

const endpoints = {
  wikidata: 'https://www.wikidata.org/w/api.php',
  commons: 'https://commons.wikimedia.org/w/api.php',
  sparql: 'https://query.wikidata.org/sparql',
};
const allowedLicenses = /^CC (?:BY(?:-SA)? (?:2\.0|2\.5|3\.0|4\.0)|0(?: 1\.0)?)$/i;
const classes = {
  nature: ['Q8502', 'Q23397', 'Q34038', 'Q35509', 'Q39816'], // mountains, lakes, waterfalls, bays, valleys
  culture: ['Q23413', 'Q839954', 'Q2977', 'Q33506'], // castles, archaeological sites, cathedrals, museums
  city: ['Q174782', 'Q11303', 'Q12518', 'Q194195'], // squares, observation towers, skyscrapers, amusement parks
};
const string = (value) => typeof value === 'string' ? value.trim() : '';
const valueOf = claim => claim?.mainsnak?.datavalue?.value;
const claims = (entity, property) => (entity.claims?.[property] ?? []).filter(claim => claim.rank !== 'deprecated').map(valueOf);
const language = (entity, lang) => string(entity.labels?.[lang]?.value);

function attributionName(html = '') {
  return string(html).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&(?:nbsp|#160);/g, ' ')
    .replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
}

function candidatePhoto(image) {
  if (image?.mime !== 'image/jpeg' && image?.mime !== 'image/png' && image?.mime !== 'image/webp') return null;
  const metadata = image.extmetadata ?? {};
  const license = string(metadata.LicenseShortName?.value).replace(/^CC0/i, 'CC 0');
  const licenseUrl = string(metadata.LicenseUrl?.value).replace(/^http:\/\/creativecommons\.org\//, 'https://creativecommons.org/');
  const sourceUrl = image.descriptionurl;
  const src = image.thumburl ?? (image.width <= 1024 ? image.url : undefined);
  const author = attributionName(metadata.Artist?.value || '');
  if (!allowedLicenses.test(license) || !validHttps(licenseUrl) || new URL(licenseUrl).hostname !== 'creativecommons.org'
      || !validHttps(sourceUrl) || new URL(sourceUrl).hostname !== 'commons.wikimedia.org'
      || !validHttps(src) || new URL(src).hostname !== 'upload.wikimedia.org'
      || !author || metadata.NonFree?.value === 'true' || metadata.Restrictions?.value?.trim()) return null;
  return { src, url: sourceUrl, license, licenseUrl, author: author.slice(0, 400) };
}

export function createWikimediaSource({ request = fetch, contact = process.env.WIKIMEDIA_CONTACT } = {}) {
  async function json(endpoint, params) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams(params);
    const response = await request(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': `JapanFieldNotes/1.0 (${contact || 'local scenery catalog importer'})`,
      },
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`${url.hostname} HTTP ${response.status}`);
    const data = await response.json();
    if (data.error) throw new Error(`${url.hostname}: ${data.error.code ?? 'API error'}`);
    return data;
  }

  return {
    async discover(type) {
      if (!categories.includes(type)) throw new Error('指定 nature、culture 或 city 分类。');
      // Exact classes keep the public query bounded. P17 narrows results to Japan.
      const query = `SELECT DISTINCT ?place WHERE {
        VALUES ?type { ${classes[type].map(id => `wd:${id}`).join(' ')} }
        ?place wdt:P31 ?type; wdt:P17 wd:Q17; wdt:P625 ?position; wdt:P18 ?image.
      } ORDER BY ?place LIMIT 12`;
      const data = await json(endpoints.sparql, { query, format: 'json' });
      return [...new Set((data.results?.bindings ?? []).map(row => row.place?.value?.split('/').at(-1))
        .filter(id => qidPattern.test(id)))].slice(0, 12);
    },
    async fetchCandidates(ids, type) {
      if (!categories.includes(type) || !ids.length || ids.length > 12 || ids.some(id => !qidPattern.test(id))) {
        throw new Error('每批指定一个有效分类和 1–12 个 Wikidata Q 编号。');
      }
      const data = await json(endpoints.wikidata, {
        action: 'wbgetentities', ids: ids.join('|'), props: 'labels|descriptions|claims',
        languages: 'zh-hans|zh|ja|en', format: 'json', maxlag: '5',
      });
      const base = [];
      const skipped = [];

      for (const qid of ids) {
        const entity = data.entities?.[qid];
        const position = entity && claims(entity, 'P625').find(item =>
          Number.isFinite(item?.latitude) && Number.isFinite(item?.longitude));
        const inJapan = entity && claims(entity, 'P17').some(item => item?.id === 'Q17');
        const name = entity && { zh: language(entity, 'zh-hans') || language(entity, 'zh'), ja: language(entity, 'ja'), en: language(entity, 'en') };
        const file = entity && claims(entity, 'P18').map(string).find(name => /\.(jpe?g|png|webp)$/i.test(name) && !name.includes('|'));
        if (!inJapan || !position || Math.abs(position.latitude) > 90 || Math.abs(position.longitude) > 180 || !file || !name.ja) {
          skipped.push({ qid, reason: '不是可验证的日本地点，或缺少坐标、图片、日文名称' });
          continue;
        }
        base.push({
          qid, type, name, lat: position.latitude, lon: position.longitude, file,
          summary: ['zh-hans', 'ja', 'en'].map(lang => string(entity.descriptions?.[lang]?.value)),
          official: claims(entity, 'P856').filter(validHttps).slice(0, 4),
        });
      }
      if (!base.length) return { candidates: [], skipped };
      const dataImages = await json(endpoints.commons, {
        action: 'query', titles: [...new Set(base.map(item => `File:${item.file}`))].join('|'),
        prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '960',
        iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|NonFree|Restrictions',
        format: 'json', formatversion: '2', redirects: '1', maxlag: '5',
      });
      const normalize = title => title.trim().replace(/_/g, ' ').normalize('NFC').toLowerCase();
      const changed = new Map([...dataImages.query?.normalized ?? [], ...dataImages.query?.redirects ?? []]
        .map(item => [normalize(item.from), normalize(item.to)]));
      const pages = new Map((dataImages.query?.pages ?? []).map(page => [normalize(page.title), page]));
      const candidates = [];
      for (const { file, ...item } of base) {
        let key = normalize(`File:${file}`);
        for (let i = 0; i < 4 && changed.has(key); i += 1) key = changed.get(key);
        const photo = candidatePhoto(pages.get(key)?.imageinfo?.[0]);
        if (!photo) skipped.push({ qid: item.qid, reason: '图片不符合授权、署名或来源要求' });
        else candidates.push({ ...item, photo });
      }
      return { candidates, skipped };
    },
  };
}