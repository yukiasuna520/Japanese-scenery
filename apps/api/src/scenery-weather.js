import { isJapanWeatherPoint } from './routes/weather.js';

// Approximate map anchors for the bundled catalog. Weather is for the area,
// not a reading from a sensor at the attraction or a guarantee for hiking.
const anchors = {
  fuji: [35.361, 138.727],
  omuro: [34.904, 139.094],
  izu: [34.724, 139.394], // Mount Mihara, the Izu Islands card's map anchor
  shibuya: [35.659, 139.701],
  kyoto: [34.997, 135.780],
  osaka: [34.669, 135.502],
  gundam: [33.566, 130.442],
  otaru: [43.198, 141.003],
  fushimi: [34.968, 135.773],
  shirakawa: [36.260, 136.907],
  miyajima: [34.296, 132.319],
  nara: [34.685, 135.845],
  shimokitazawa: [35.662, 139.669],
  hitsujiyama: [35.984, 139.091],
  suwa: [36.053, 138.121],
  toyohashi: [34.763, 137.382],
  uji: [34.892, 135.807],
  shaboten: [34.909, 139.096],
  jogasaki: [34.891, 139.140],
  kawaguchiko: [35.523, 138.747],
  mihara: [34.724, 139.394],
  hachiko: [35.659, 139.701],
  kiyomizu: [34.995, 135.785],
  hozenji: [34.668, 135.502],
  gundampark: [33.566, 130.442],
  orgel: [43.190, 141.007],
  tofukuji: [34.976, 135.774],
  ogimachi: [36.263, 136.907],
  momijidani: [34.294, 132.326],
  todaiji: [34.689, 135.840],
  kamikochi: [36.248, 137.636],
  bluepond: [43.494, 142.614],
  takachiho: [32.702, 131.300],
  yakushima: [30.380, 130.572],
  himeji: [34.839, 134.694],
  kenrokuen: [36.563, 136.663],
  hakodate: [41.759, 140.704],
  yokohama: [35.457, 139.633],
  nagasaki: [32.752, 129.849],
  skytree: [35.710, 139.811],
  kobe: [34.682, 135.190],
  sendai: [38.266, 140.868],
  'hida-furukawa': [36.237, 137.189],
  motosuko: [35.462, 138.586],
  sumida: [35.714, 139.807],
  'chichibu-bridge': [36.011, 139.085],
  'kamakura-kokomae': [35.306, 139.501],
};

export function sceneryWeatherPoint(place) {
  // Map-lookup and imported places have server-stored coordinates in lat,lon format.
  const numeric = typeof place.map === 'string' && place.map.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  const point = numeric ? numeric.slice(1).map(Number) : Object.hasOwn(anchors, place.id) ? anchors[place.id] : [];
  return isJapanWeatherPoint(...point) ? point : null;
}

const conditionLabels = {
  clear: ['晴朗', '晴れ'],
  cloudy: ['多云', '曇り'],
  fog: ['有雾', '霧'],
  rain: ['有雨', '雨'],
  storm: ['雷雨', '雷雨'],
  snow: ['有雪', '雪'],
};

export function formatSceneryWeather(place, reading, lang) {
  const name = place.name[lang];
  const area = place.id === 'izu' ? (lang === 0 ? '（以伊豆大岛三原山一带为参考）' : '（伊豆大島の三原山付近を参照）') : '';
  const condition = conditionLabels[reading.condition][lang];
  const time = new Intl.DateTimeFormat(lang === 0 ? 'zh-CN' : 'ja-JP', {
    timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(reading.observedAt));
  const temperature = reading.temperature !== null
    ? (lang === 0 ? `，气温 ${reading.temperature}°C` : `、気温 ${reading.temperature}℃`)
    : '';
  if (lang === 0) {
    return `${name}一带${area}：${condition}${temperature}。\n${reading.stale ? '上次可用数据' : '数据时间'}：${time}（日本时间）。这是景点附近的天气，山顶或海岸的情况可能不同。`;
  }
  return `${name}付近${area}：${condition}${temperature}。\n${reading.stale ? '前回取得したデータ' : 'データ時刻'}：${time}（日本時間）。周辺の天気のため、山頂や海岸では異なる場合があります。`;
}