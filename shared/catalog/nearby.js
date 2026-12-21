import { places } from './destinations.js';
import { animePlaces } from './anime.js';
import { regionalPlaces } from './regional-places.js';

export const nearbyPlaces = [
  {
    id: 'shaboten', type: 'nature', name: ['伊豆仙人掌动物公园', '伊豆シャボテン動物公園'],
    romaji: 'Izu Shaboten Zoo', area: ['静冈 · 伊东', '静岡・伊東'],
    map: 'Izu Shaboten Zoo, Ito, Shizuoka',
    aliases: ['大室山动物园', '大室山 動物園', '伊豆动物园', '水豚', 'カピバラ', 'Capybara', 'Ito'],
    teaser: ['从大室山缆椅山麓站下来，顺路去看水豚和仙人掌。', '大室山リフトの山麓駅から、水辺のカピバラやサボテンを見に。'],
    text: [
      '伊豆仙人掌动物公园就在大室山缆椅山麓站附近，适合和大室山安排在同一天。园内能看到水豚等动物，也有栽培多种仙人掌的温室。「水豚露天泡汤」是季节性活动，开放时间、门票和活动场次请以官网为准。',
      '伊豆シャボテン動物公園は大室山登山リフトの山麓駅のすぐ近く。大室山と同じ日に訪れやすい場所です。園内ではカピバラなどの動物や、温室で育つさまざまなサボテンを見られます。「カピバラの露天風呂」は季節限定なので、営業時間・入園料・開催時間は公式サイトでご確認ください。',
    ],
    urls: ['https://izushaboten.com/', 'https://izushaboten.com/'],
    link: ['伊豆仙人掌动物公园官网', '伊豆シャボテン動物公園 公式サイト'],
    image: 'shaboten.svg',
  },
  {
    id: 'jogasaki', type: 'nature', name: ['城崎海岸', '城ヶ崎海岸'],
    romaji: 'Jōgasaki Coast', area: ['静冈 · 伊东', '静岡・伊東'],
    map: 'Kadowaki Suspension Bridge, Jogasaki Coast, Ito',
    aliases: ['城之崎海岸', '门胁吊桥', '門脇つり橋', 'Jogasaki', 'Ito'],
    teaser: ['沿火山熔岩形成的岩岸走到门胁吊桥。', '溶岩がつくった岩の海岸を歩き、門脇つり橋へ。'],
    text: [
      '城崎海岸（又译城之崎海岸）是大室山喷发的熔岩流入海中后形成的岩岸。门胁一带有吊桥、灯塔和海边步道。它不像动物公园那样紧挨山麓站，可作为同一片伊豆高原的下一站；建议先查公交或驾车路线。',
      '城ヶ崎海岸は、大室山の噴火で流れ出た溶岩が海に達してできた岩場の海岸です。門脇周辺にはつり橋や灯台、遊歩道があります。リフト乗り場の隣ではないので、伊豆高原のもう一つの立ち寄り先として、バスや車での行き方を先に確認しましょう。',
    ],
    urls: ['https://itospa.com/spot/detail_54002.html', 'https://itospa.com/spot/detail_54002.html'],
    link: ['伊东官方旅游指南 · 城崎海岸', '伊東観光ガイド・城ヶ崎海岸'],
  },
  {
    id: 'kawaguchiko', type: 'nature', name: ['河口湖', '河口湖'],
    romaji: 'Lake Kawaguchi', area: ['山梨 · 富士河口湖', '山梨・富士河口湖'],
    map: 'Oishi Park, Lake Kawaguchi, Yamanashi',
    aliases: ['富士五湖', '逆富士', '倒影富士', '大石公园', '大石公園', 'Yamanashi'],
    teaser: ['在湖的北岸远望富士山，晴天有机会看见倒影。', '北岸から富士山を眺め、条件がよければ湖面に逆さ富士。'],
    text: [
      '河口湖是富士五湖之一，不登山也能欣赏富士山。北岸大石公园一带视野开阔；湖面平静时有机会看见倒影。想兼顾湖边散步和拍照，可以把这里作为富士山周边行程的一站。',
      '富士五湖の一つ、河口湖。登山をしなくても富士山の姿を楽しめます。北岸の大石公園周辺は視界が開けており、水面が穏やかな日は逆さ富士が見られることも。湖畔の散歩や撮影にぴったりです。',
    ],
    urls: ['https://fujisan.ne.jp/', 'https://fujisan.ne.jp/'], link: ['富士河口湖町官方旅游信息', '富士河口湖町観光情報サイト'],
  },
  {
    id: 'mihara', type: 'nature', name: ['三原山', '三原山'],
    romaji: 'Mount Mihara', area: ['东京 · 伊豆大岛', '東京・伊豆大島'],
    map: 'Mount Mihara, Izu Oshima, Tokyo',
    aliases: ['火山口', '溶岩', 'Izu Islands', 'Tokyo'],
    teaser: ['登上伊豆大岛的火山，看看熔岩留下的地貌。', '伊豆大島の火山で、溶岩が残した地形を見に行く。'],
    text: [
      '三原山位于伊豆大岛中部。从山上步道可以观察火山岩和熔岩地貌。它是伊豆群岛中的一个具体行程点，并不是所有岛屿都能直达；请先确认到大岛的船班、登山道路状况和火山信息。',
      '伊豆大島の中央にある三原山。遊歩道では火山岩や溶岩がつくった地形を観察できます。伊豆諸島の中でも大島にあるスポットなので、島への交通、登山道の状況、火山情報を事前に確認してください。',
    ],
    urls: ['https://www.izu-oshima.or.jp/', 'https://www.izu-oshima.or.jp/'], link: ['大岛观光协会', '大島観光協会'],
  },
  {
    id: 'hachiko', type: 'city', name: ['忠犬八公像', '忠犬ハチ公像'],
    romaji: 'Hachikō Statue', area: ['东京 · 涩谷', '東京・渋谷'],
    map: 'Hachiko Statue, Shibuya Station, Tokyo',
    aliases: ['八公', '忠犬', 'しぶや', 'Shibuya', 'Tokyo'],
    teaser: ['涩谷站八公口外，与大路口挨在一起的会合地标。', '渋谷駅ハチ公口を出てすぐ、スクランブル交差点のそばの待ち合わせ場所。'],
    text: [
      '八公像就在涩谷站八公口外的广场。雕像纪念曾在车站等待主人的秋田犬八公，也是东京人熟悉的会合地点。从雕像向外走，就能到涩谷十字路口。',
      '渋谷駅ハチ公口の広場にある像。飼い主を駅で待ち続けた秋田犬のハチを記念し、東京の待ち合わせ場所として親しまれています。広場からスクランブル交差点まですぐです。',
    ],
    urls: ['https://www.gotokyo.org/cn/spot/86/index.html', 'https://www.gotokyo.org/jp/spot/86/index.html'],
    link: ['GO TOKYO · 八公像', 'GO TOKYO・ハチ公像'],
  },
  {
    id: 'kiyomizu', type: 'culture', name: ['清水寺', '清水寺'],
    romaji: 'Kiyomizu-dera', area: ['京都 · 东山', '京都・東山'],
    map: 'Kiyomizu-dera, Higashiyama, Kyoto',
    aliases: ['清水舞台', '音羽瀑布', 'きょうと', 'Kyoto'],
    teaser: ['沿三年坂上行，到东山高处看清水舞台。', '三年坂を上り、東山の高台にある清水の舞台へ。'],
    text: [
      '从三年坂沿清水坂往上走，会到清水寺。站在著名的木构舞台上，可以望见东山林木和京都市街。夜间特别参拜、开放时间和门票请查寺院公告。',
      '三年坂から清水坂を上ると清水寺に着きます。本堂から張り出す木造の「清水の舞台」からは、東山の木々や京都の町並みを一望できます。夜間特別拝観や開門時間、拝観料は寺院の案内をご確認ください。',
    ],
    urls: ['https://www.kiyomizudera.or.jp/', 'https://www.kiyomizudera.or.jp/'], link: ['清水寺官网', '音羽山 清水寺 公式サイト'],
  },
  {
    id: 'hozenji', type: 'culture', name: ['法善寺横丁', '法善寺横丁'],
    romaji: 'Hōzenji Yokocho', area: ['大阪 · 难波', '大阪・難波'],
    map: 'Hozenji Yokocho, Namba, Osaka',
    aliases: ['水挂不动尊', '水掛不動尊', 'Namba', 'Osaka'],
    teaser: ['从道顿堀拐个弯，走进石板小巷。', '道頓堀のにぎわいから一歩入った、石畳の路地。'],
    text: [
      '法善寺横丁是道顿堀附近的石板小巷，聚集了老字号餐馆和小酒馆。路过法善寺时，可以看看被苔藓覆盖的水挂不动尊。和河边的巨型招牌相比，这里更适合放慢脚步。',
      '道頓堀に近い石畳の路地に、老舗の料理店や小さな飲食店が並ぶ法善寺横丁。法善寺では苔に覆われた水掛不動尊も見られます。大看板が並ぶ川沿いとは違う、落ち着いたミナミの風景です。',
    ],
    urls: ['https://osaka-info.jp/spot/hozenji-yokocho/', 'https://osaka-info.jp/spot/hozenji-yokocho/'],
    link: ['大阪官方旅游指南 · 法善寺横丁', 'OSAKA-INFO・法善寺横丁'],
  },
  {
    id: 'gundampark', type: 'city', name: ['福冈高达乐园', 'ガンダムパーク福岡'],
    romaji: 'Gundam Park Fukuoka', area: ['福冈 · 博多', '福岡・博多'],
    map: 'Gundam Park Fukuoka, LaLaport Fukuoka',
    aliases: ['高达公园', '钢普拉', 'ガンプラ', 'Hakata', 'Gunpla'],
    teaser: ['看完广场的实物大立像，再到商场内看模型。', '屋外で実物大立像を見たあと、館内でガンプラの展示へ。'],
    text: [
      'Gundam Park 福冈在实物大立像旁的 LaLaport 福冈商场内。馆内有高达主题商店、模型展示以及娱乐体验区。和户外立像是不同的游览点，部分体验和商品有各自的开放或发售安排。',
      'ガンダムパーク福岡は、実物大立像のそばにあるららぽーと福岡の館内施設です。ガンダム関連のショップやガンプラ展示、アミューズメントなどを楽しめます。屋外の立像とは別のスポットで、体験や商品の案内は公式サイトをご確認ください。',
    ],
    urls: ['https://www.gundampark.net/', 'https://www.gundampark.net/'], link: ['Gundam Park 福冈官网', 'ガンダムパーク福岡 公式サイト'],
  },
  {
    id: 'orgel', type: 'culture', name: ['小樽音乐盒堂', '小樽オルゴール堂'],
    romaji: 'Otaru Music Box Museum', area: ['北海道 · 小樽', '北海道・小樽'],
    map: 'Otaru Music Box Museum Main Building, Otaru',
    aliases: ['音乐盒', '八音盒', '蒸汽钟', 'Otaru', 'Hokkaido'],
    teaser: ['从运河沿堺町通走到老建筑里的音乐盒展售空间。', '運河から堺町通りへ。古い建物の中に並ぶオルゴール。'],
    text: [
      '从小樽运河一带沿堺町通散步，可以到小樽音乐盒堂本馆。历史建筑里陈列着设计各异的音乐盒，门口还有蒸汽钟。冬季如果运河边风大，可以把这里当作室内休息的一站。',
      '小樽運河の周辺から堺町通りを歩いて、小樽オルゴール堂本館へ。歴史ある建物にさまざまなオルゴールが並び、入口には蒸気時計があります。風の強い冬の日にも立ち寄りやすい屋内スポットです。',
    ],
    urls: ['https://www.otaru-orgel.co.jp/', 'https://www.otaru-orgel.co.jp/'], link: ['小樽音乐盒堂官网', 'オルゴール堂 公式サイト'],
  },
  {
    id: 'tofukuji', type: 'culture', name: ['东福寺', '東福寺'],
    romaji: 'Tōfuku-ji', area: ['京都 · 东山', '京都・東山'],
    map: 'Tofuku-ji Temple, Kyoto',
    aliases: ['通天桥', '通天橋', 'Tofukuji'],
    teaser: ['与伏见稻荷相邻一带的禅寺，通天桥以秋色闻名。', '伏見稲荷に近い禅寺。通天橋からの紅葉で知られます。'],
    text: [
      '东福寺是京都的禅宗寺院，可以参观方丈庭园，也能在通天桥一带欣赏溪谷景色。和伏见稻荷大社是不同的游览点，可乘当地铁路或步行串联。秋季人流较多，请提前查看参观安排。',
      '東福寺は京都の禅寺で、方丈庭園や、通天橋から眺める渓谷の風景が見どころです。伏見稲荷大社とは別のスポットですが、電車や徒歩で組み合わせられます。紅葉シーズンは混みやすいため、拝観案内を事前に確認しましょう。',
    ],
    urls: ['https://tofukuji.jp/', 'https://tofukuji.jp/'], link: ['东福寺官网', '大本山 東福寺 公式サイト'],
  },
  {
    id: 'ogimachi', type: 'culture', name: ['荻町城迹展望台', '荻町城跡展望台'],
    romaji: 'Ogimachi Castle Ruins Viewpoint', area: ['岐阜 · 白川乡', '岐阜・白川郷'],
    map: 'Ogimachi Castle Ruins Observatory, Shirakawa-go',
    aliases: ['白川乡展望台', '白川郷展望台', 'Ogimachi', 'Gifu'],
    teaser: ['从村落附近的高处俯看整片合掌造屋顶。', '集落のそばの高台から、合掌造りの屋根を一望。'],
    text: [
      '荻町城迹展望台位于白川乡荻町聚落上方，是俯瞰合掌造村落与山谷的地点。到达路线可能随积雪等情况调整，出发前请查观光协会的步道和交通信息。',
      '荻町城跡展望台は白川郷・荻町集落の高台にあり、合掌造りの家並みと山あいの景色を見渡せます。積雪などで行き方が変わる場合があるため、観光協会の歩道・交通案内を確認しましょう。',
    ],
    urls: ['https://shirakawa-go.gr.jp/', 'https://shirakawa-go.gr.jp/'], link: ['白川乡观光协会', '白川郷観光協会'],
  },
  {
    id: 'momijidani', type: 'nature', name: ['红叶谷公园', '紅葉谷公園'],
    romaji: 'Momijidani Park', area: ['广岛 · 宫岛', '広島・宮島'],
    map: 'Momijidani Park, Miyajima, Hiroshima',
    aliases: ['枫叶', 'もみじ', 'Miyajima', 'Hiroshima'],
    teaser: ['从海边的严岛神社向山里走，到红叶谷沿溪散步。', '海沿いの嚴島神社から山側へ。紅葉谷の小川沿いを散策。'],
    text: [
      '红叶谷公园在宫岛弥山山脚，从严岛神社一带可以走过去。一路的溪流、石桥和枫树，与海边神社是很不同的景色。秋叶转红的时间每年不同。',
      '紅葉谷公園は宮島の弥山の麓にあり、嚴島神社の周辺から歩いて向かえます。小川や石橋、モミジが、海辺の神社とは違った景色を見せてくれます。紅葉の見頃は年によって変わります。',
    ],
    urls: ['https://www.miyajima.or.jp/', 'https://www.miyajima.or.jp/'], link: ['宫岛观光协会', '宮島観光協会'],
  },
  {
    id: 'todaiji', type: 'culture', name: ['东大寺', '東大寺'],
    romaji: 'Tōdai-ji', area: ['奈良 · 奈良市', '奈良・奈良市'],
    map: 'Todai-ji Temple, Nara',
    aliases: ['奈良大佛', '大佛殿', '大仏殿', 'Todaiji'],
    teaser: ['顺着奈良公园的参道，走到大佛殿。', '奈良公園の参道を歩いて、大仏殿へ。'],
    text: [
      '东大寺与奈良公园连在一起。沿参道经过南大门，就会来到供奉奈良大佛的大佛殿。想看完大佛再回公园散步，记得先查各堂宇的参观时间和购票要求。',
      '東大寺は奈良公園と隣り合っています。参道の南大門をくぐると、奈良の大仏を安置する大仏殿へ。公園の散策と組み合わせるなら、各お堂の拝観時間や拝観料を先に確認しておきましょう。',
    ],
    urls: ['https://www.todaiji.or.jp/', 'https://www.todaiji.or.jp/'], link: ['东大寺官网', '華厳宗大本山 東大寺 公式サイト'],
  },
].map(place => ({ image: `field-sketches/${place.id}.svg`, ...place }));

const connections = {
  fuji: [
    ['kawaguchiko', ['山脚湖畔 · 富士山观景地', '山麓の湖畔・富士山の展望地']],
    ['motosuko', ['富士五湖之一 · 另查交通', '富士五湖の一つ・交通手段を確認']],
  ],
  omuro: [
    ['shaboten', ['就在缆椅山麓站旁', 'リフト山麓駅のすぐそば']],
    ['jogasaki', ['伊豆高原一带 · 建议查交通', '伊豆高原エリア・交通手段を確認']],
  ],
  izu: [['mihara', ['伊豆大岛上的具体游览地', '伊豆大島で訪ねたい場所']]],
  shibuya: [['hachiko', ['路口旁 · 涩谷站八公口', '交差点のすぐそば・渋谷駅ハチ公口']]],
  osaka: [['hozenji', ['道顿堀旁的石板小巷', '道頓堀のそばの石畳の路地']]],
  gundam: [['gundampark', ['同一商场 · 从室外广场进入馆内', '同じ商業施設・屋外広場から館内へ']]],
  otaru: [['orgel', ['同城散步 · 从运河走向堺町通', '街歩き・運河から堺町通りへ']]],
  fushimi: [['tofukuji', ['附近一带 · 可乘铁路或步行串联', '周辺エリア・電車や徒歩で組み合わせ']]],
  shirakawa: [['ogimachi', ['合掌村附近的高处', '集落を見下ろす高台']]],
  miyajima: [['momijidani', ['同在宫岛 · 从神社往山脚走', '同じ宮島・神社から山の麓へ']]],
  nara: [['todaiji', ['和奈良公园相连', '奈良公園に隣接']]],
  hitsujiyama: [['chichibu-bridge', ['同在秩父 · 建议另查交通', '同じ秩父・交通手段を確認']]],
  kyoto: [['kiyomizu', ['从三年坂沿坡道步行上去', '三年坂から坂道を上る']]],
  kiyomizu: [['uji', ['京都府内延伸行程 · 需要另乘交通', '京都府内の寄り道・別途移動が必要']]],
  skytree: [['sumida', ['同在墨田区 · 沿河观景', '同じ墨田区・川沿いの散策']]],
  kawaguchiko: [['motosuko', ['同属富士五湖 · 需要另乘交通', '富士五湖の一つ・別途移動が必要']]],
  shaboten: [['jogasaki', ['同在伊东 · 需另外前往海岸', '同じ伊東・海岸へは別途移動']]],

};

const byId = new Map([...places, ...nearbyPlaces, ...animePlaces, ...regionalPlaces].map(place => [place.id, place]));
const nearbyById = new Map();
function connect(from, to, note = null) {
  const list = nearbyById.get(from) ?? [];
  list.push({ place: byId.get(to), note });
  nearbyById.set(from, list);
}

for (const [source, entries] of Object.entries(connections)) {
  for (const [target, note] of entries) {
    connect(source, target, note);
    connect(target, source);
  }
}

export function getNearby(id) {
  return nearbyById.get(id) ?? [];
}