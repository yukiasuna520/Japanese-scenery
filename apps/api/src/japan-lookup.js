import { Converter } from 'opencc-js';

const toJapanese = Converter({ from: 'cn', to: 'jp' });
const toChinese = Converter({ from: 'jp', to: 'cn' });
const aliases = new Map(Object.entries({
  '浅草寺': 'Sensō-ji', '浅草観音': 'Sensō-ji',
  '东京塔': '東京タワー', '東京塔': '東京タワー',
  '东京迪士尼': '東京ディズニーランド', '东京迪士尼乐园': '東京ディズニーランド',
  '环球影城': 'ユニバーサル・スタジオ・ジャパン', '日本环球影城': 'ユニバーサル・スタジオ・ジャパン',
}));
const compact = text => toJapanese(text.normalize('NFKC')).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const clean = (value, max = 160) => typeof value === 'string' ? value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, max) : '';
const known = {
  'amenity:place_of_worship': ['culture', ['寺社与宗教场所', '寺社・礼拝施設']],
  'historic:castle': ['culture', ['城郭', '城郭']],
  'historic:monument': ['culture', ['纪念建筑', '記念建造物']],
  'historic:ruins': ['culture', ['遗址', '遺跡']],
  'building:shrine': ['culture', ['神社', '神社']],
  'building:temple': ['culture', ['寺院', '寺院']],
  'tourism:museum': ['culture', ['博物馆', '博物館']],
  'tourism:gallery': ['culture', ['艺术馆', '美術館']],
  'tourism:artwork': ['culture', ['艺术景观', 'アート']],
  'tourism:viewpoint': ['city', ['观景点', '展望スポット']],
  'tourism:attraction': ['city', ['游览景点', '観光スポット']],
  'tourism:theme_park': ['city', ['主题乐园', 'テーマパーク']],
  'tourism:zoo': ['city', ['动物园', '動物園']],
  'tourism:aquarium': ['city', ['水族馆', '水族館']],
  'man_made:tower': ['city', ['塔与观景台', '塔・展望台']],
  'place:square': ['city', ['城市广场', '広場']],
  'leisure:stadium': ['city', ['体育场', '競技場']],
  'amenity:theatre': ['city', ['剧场', '劇場']],
  'leisure:park': ['nature', ['公园', '公園']],
  'leisure:garden': ['nature', ['庭园', '庭園']],
  'leisure:nature_reserve': ['nature', ['自然保护区', '自然保護区']],
  'natural:peak': ['nature', ['山峰', '山頂']],
  'natural:volcano': ['nature', ['火山', '火山']],
  'natural:water': ['nature', ['湖泊与水域', '湖沼・水域']],
  'natural:bay': ['nature', ['海湾', '湾']],
  'natural:beach': ['nature', ['海滩', '海岸']],
  'natural:wood': ['nature', ['森林', '森林']],
  'natural:cliff': ['nature', ['悬崖', '崖']],
  'waterway:waterfall': ['nature', ['瀑布', '滝']],
};

function categoryFor(key, value) {
  if (Object.hasOwn(known, `${key}:${value}`)) return known[`${key}:${value}`];
  if (key === 'historic') return ['culture', ['历史地点', '史跡']];
  if (key === 'natural' && ['valley', 'cape', 'cave_entrance'].includes(value)) return ['nature', ['自然地点', '自然景観']];
  if (key === 'place' && ['city', 'town', 'village', 'island'].includes(value)) return ['area', ['地区', '地域']];
  return null;
}

export function prepareJapanQuery(value) {
  if (typeof value !== 'string') return null;
  const original = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  if (original.length > 80 || !/[\p{L}\p{N}]/u.test(original) || /[\p{Cc}\p{Cf}]/u.test(original)) return null;
  return { original, providerQuery: aliases.get(original) ?? toJapanese(original) };
}

export function arrangeMapResults(payload, query) {
  if (!Array.isArray(payload?.features)) throw new Error('Unexpected map response');
  const results = [];
  const needle = compact(query.original);
  const provider = compact(query.providerQuery);
  for (const feature of payload.features.slice(0, 16)) {
    const p = feature.properties;
    const coords = feature.geometry?.coordinates;
    if (!p || p.countrycode !== 'JP' || feature.geometry?.type !== 'Point' || !Array.isArray(coords)) continue;
    const [lon, lat] = coords;
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || lon < 122 || lon > 154 || lat < 24 || lat > 46) continue;
    const name = clean(p.name);
    const [category, typeLabels] = categoryFor(p.osm_key, p.osm_value) ?? [];
    const type = ['N', 'W', 'R'].includes(p.osm_type) ? { N: 'node', W: 'way', R: 'relation' }[p.osm_type] : null;
    if (!name || !category || !type || !Number.isSafeInteger(p.osm_id) || p.osm_id < 1) continue;
    const folded = compact(name);
    const exact = folded === needle || folded === provider;
    // Do not pass along roads, addresses, or unrelated shops from the map response.
    const score = (exact ? 100 : folded.includes(needle) || folded.includes(provider) ? 35 : 0) + (category === 'area' ? 0 : 20);
    const locality = [...new Set([p.state, p.city, p.district].map(v => clean(v, 70)).filter(Boolean))].join(' · ');
    results.push({
      score, folded, id: `${type}-${p.osm_id}`, name, category, typeLabels, locality, lat, lon,
      zhName: toChinese(name), zhLocality: toChinese(locality),
      source: `https://www.openstreetmap.org/${type}/${p.osm_id}`,
    });
  }

  const unique = [];
  for (const result of results.sort((a, b) => b.score - a.score)) {
    const repeat = unique.some(item => item.id === result.id || (
      item.folded === result.folded && item.category === result.category &&
      Math.hypot(item.lon - result.lon, item.lat - result.lat) < .014
    ));
    if (!repeat) unique.push(result);
    if (unique.length >= 6) break;
  }
  return unique.map(({ score, folded, ...result }) => result);
}