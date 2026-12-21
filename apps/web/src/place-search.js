import { places } from './destinations.js';
import { nearbyPlaces } from './nearby.js';
import { animePlaces, animeWorks, worksFor } from './anime.js';
import { regionalPlaces } from './regional-places.js';

const aliases = {
  fuji: ['河口湖', '山中湖', 'ふじさん', 'Mt Fuji', 'Fujisan', 'Kawaguchiko', 'Yamanashi', 'Shizuoka'],
  omuro: ['伊豆高原', 'おおむろやま', 'Omuroyama', 'Ito', 'Shizuoka'],
  izu: ['伊豆诸岛', '伊豆大岛', '伊豆大島', '新岛', '新島', '三原山', 'いずしょとう', 'Izu Oshima', 'Niijima', 'とうきょう', 'Tokyo'],
  shibuya: ['涉谷', '渋谷交差点', 'しぶや', 'Shibuya Scramble', 'とうきょう', 'Tokyo'],
  kyoto: ['二三间坂', '二三年坂', '二三坂', '产宁坂', '産寧坂', '清水寺', '八坂塔', '二寧坂', '二年坂三年坂', 'きょうと', 'Kyoto', 'Kiyomizu', 'Sanneizaka'],
  osaka: ['道顿窟', '道顿崛', '戎桥', '章鱼烧', 'ど頓堀', 'どうとんぼり', 'Dotonburi', 'Namba', 'おおさか', 'Osaka'],
  gundam: ['福岡高達', '福冈的高达', '拉拉宝都', 'ららぽーと福岡', 'Gundam Park', 'ふくおか', 'Fukuoka', 'Hakata', 'Gunpla'],
  otaru: ['北海道的雪', '雪景', '小樽运河', '小樽運河', '雪灯之路', '雪あかりの路', 'ほっかいどう', 'Hokkaido', 'Otaru Canal', 'snow'],
  fushimi: ['千本鸟居', '千本鳥居', '伏見稲荷', 'きょうと', 'Kyoto', 'Senbon Torii'],
  shirakawa: ['合掌造', '荻町', '世界遗产', '世界遺産', 'Shirakawago', 'Gifu'],
  miyajima: ['严岛', '厳島', '海上鸟居', '瀬戸内海', 'Itsukushima', 'Hiroshima', 'Torii'],
  nara: ['奈良鹿', '东大寺', '東大寺', '春日大社', 'ならこうえん', 'Nara deer', 'Todai-ji'],
};

function normalize(text) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    // Treat Hiragana and Katakana input as equivalent.
    .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const compact = text => normalize(text).replaceAll(' ', '');
// The first part of each area is the prefecture. Match its common Chinese,
// Japanese and romanized spellings without treating unrelated aliases as regions.
const regionGroups = [
  ['东京', '东京都', '東京', '東京都', 'とうきょう', 'Tokyo', 'Tokyo Metropolis'],
  ['京都', '京都府', 'きょうと', 'Kyoto', 'Kyoto Prefecture'],
  ['大阪', '大阪府', 'おおさか', 'Osaka', 'Osaka Prefecture'],
  ['北海道', 'ほっかいどう', 'Hokkaido'],
  ['静冈', '静冈县', '静岡', '静岡県', 'Shizuoka'],
  ['山梨', '山梨县', '山梨県', 'Yamanashi'],
  ['长野', '长野县', '長野', '長野県', 'Nagano'],
  ['岐阜', '岐阜县', '岐阜県', 'Gifu'],
  ['广岛', '广岛县', '広島', '広島県', 'Hiroshima'],
  ['奈良', '奈良县', '奈良県', 'Nara'],
  ['福冈', '福冈县', '福岡', '福岡県', 'Fukuoka'],
  ['埼玉', '埼玉县', '埼玉県', 'Saitama'],
  ['爱知', '爱知县', '愛知', '愛知県', 'Aichi'],
  ['宫崎', '宫崎县', '宮崎', '宮崎県', 'Miyazaki'],
  ['鹿儿岛', '鹿儿岛县', '鹿児島', '鹿児島県', 'Kagoshima'],
  ['兵库', '兵库县', '兵庫', '兵庫県', 'Hyogo'],
  ['石川', '石川县', '石川県', 'Ishikawa'],
  ['神奈川', '神奈川县', '神奈川県', 'Kanagawa'],
  ['长崎', '长崎县', '長崎', '長崎県', 'Nagasaki'],
  ['宫城', '宫城县', '宮城', '宮城県', 'Miyagi'],
].map(group => group.map(compact));

const regionByTerm = new Map(regionGroups.flatMap(group => group.map(term => [term, group])));
const categoryOf = place => place.anime ? 'anime' : place.type;
const animeKeywords = new Set(['动漫', '動漫', '动画', '動畫', '动漫巡礼', 'アニメ', 'アニメ聖地巡礼',
  '聖地巡礼', '圣地巡礼', 'anime', 'anime pilgrimage'].map(compact));
const animeQualifiers = /^(?:动漫|動漫|动画|動畫|アニメ|anime)\s*[:：]?\s*/iu;
const animeSuffixes = /\s*(?:动漫圣地|动漫巡礼|取景地|聖地巡礼|圣地巡礼|聖地|圣地|动漫|動畫|动画|アニメ|anime)$/iu;
export function makePlaceSearch(catalog) {
  const searchIndex = catalog.map(place => {
    const names = [...place.name, place.romaji].map(compact);
    const works = worksFor(place).flatMap(({ work }) => {
      const { title, aliases } = animeWorks[work];
      return [...title, ...aliases].map(compact);
    });
    const regions = new Set(place.area.flatMap(area => {
      const prefix = compact(area.split(/[·・]/u)[0]);
      return regionByTerm.get(prefix) ?? [prefix];
    }));
    return {
      place, names, works, regions,
      terms: [...names, ...works, ...[
        ...place.area, place.map, ...(aliases[place.id] ?? []), ...(place.aliases ?? []),
      ].map(compact)],
    };
  });

  function findPlaces(query, category = 'all') {
    const normalized = normalize(query);
    // An unsearchable query (e.g. only punctuation) is not the same as a blank query.
    if (query.trim() && !normalized) return [];
    const genericAnime = animeKeywords.has(compact(query));
    const qualified = query.trim().replace(animeQualifiers, '').replace(animeSuffixes, '');
    const lookup = normalize(qualified) || normalized;
    const tokens = lookup ? lookup.split(' ') : [];
    const exact = lookup.replaceAll(' ', '');
    const region = genericAnime ? null : regionByTerm.get(exact);
    const rank = item => {
      if (item.names.includes(exact)) return 4;
      if (item.works.includes(exact)) return 3;
      if (region?.[0] === '东京' && item.regions.has(exact)) {
        if (categoryOf(item.place) === 'city') return 2;
        if (categoryOf(item.place) === 'anime') return 1;
      }
      return 0;
    };
    return searchIndex.filter(({ place, terms, works, regions }) => {
      if (category !== 'all' && categoryOf(place) !== category) return false;
      if (genericAnime) return works.length > 0;
      if (region && regions.has(exact)) return true;
      return terms.includes(exact) || tokens.every(token =>
        regions.has(token) || terms.some(term => term.includes(token)));
    }).sort((a, b) => rank(b) - rank(a)).map(({ place }) => place);
  }
  return findPlaces;
}

export const findPlaces = makePlaceSearch([...places, ...animePlaces, ...nearbyPlaces, ...regionalPlaces]);


export function shufflePlaces(places, random = Math.random) {
  const order = [...places];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function arrangeFeaturedPlaces(places, hasPhoto, random = Math.random) {
  const order = shufflePlaces(places, random);
  const featured = order.filter(hasPhoto).slice(0, 3);
  const ids = new Set(featured.map(place => place.id));
  return { featured, rest: order.filter(place => !ids.has(place.id)) };
}
