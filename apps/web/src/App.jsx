import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useScrollReveal, useTheme } from './appearance.js';
import { useClickSakura } from './click-sakura.js';
import { WeatherLayer } from './RainLayer.jsx';
import { useTokyoWeather } from './tokyo-weather.js';
import { WeatherControl } from './WeatherControl.jsx';
import { makePlaceSearch } from './place-search.js';
import { useSceneryCatalog } from './use-scenery-catalog.js';
import { MapLookup, useExternalScenery } from './SceneryGuide.jsx';
import { GuideDirectory } from './GuideDirectory.jsx';
import { getNearby } from './nearby.js';
import { animeWorks, worksFor } from './anime.js';
import { shouldPlayOpening, SiteOpening } from './SiteOpening.jsx';
import { animePosters } from './anime-posters.js';
import { useSeasonPlayback } from './season-playback.js';
import { JP, KanaContext, KanaToggle } from './Furigana.jsx';
import { places, seasons, seasonScenes } from './destinations.js';
import { photos } from './photos.js';
import './styles.css';

const copy = {
  brand: ['日本风物', '日本の風景'],
  openingPlay: ['播放开场', 'オープニングを見る'],
  openingSkip: ['跳过开场', 'オープニングをスキップ'],
  openingDescription: ['山海、街巷、四季与动漫巡礼', '山と海、街角、四季、そしてアニメ聖地巡礼'],
  openingShots: [['雪线之上', '雪化粧の山'], ['向海而行', '海の向こうへ'], ['街灯初上', '街に灯りがともる']],
  nav: ['发现景观', '風景を探す'],
  skip: ['跳到景观图鉴', '風景図鑑へ移動'],
  search: ['查找景观', '景観を検索'],
  placeholder: ['搜索地名或动漫（如孤独摇滚）', '地名や作品名を検索（例：ぼっち）'],
  clear: ['清空搜索', '検索語を消去'],
  missing: ['没有找到匹配的景观', '一致する風景が見つかりません'],
  anime: ['动漫巡礼', 'アニメ聖地巡礼'],
  animePoster: ['官方宣传图', '公式ビジュアル'],
  posterSource: ['宣传图来源', 'ビジュアルの出典'],
  posterCredit: ['官方宣传图用于标识对应作品，版权归各权利方；不是景观实拍。', '公式ビジュアルは作品の紹介用です。著作権は各権利者に帰属し、現地の写真ではありません。'],
  animeWorks: ['关联动漫', '関連アニメ'],
  animeOfficial: ['作品官网', '作品公式サイト'],
  animeScene: ['片中出现的地点', '作中に登場する場所'],
  animeModel: ['场景原型', '舞台のモデル'],
  animeComparison: ['风景对照 · 非官方确认原型', '風景の比較・公式設定ではありません'],
  animeArea: ['作品相关地区', '作品ゆかりのエリア'],
  nearby: ['周边景观', '周辺スポット'],
  nearbyIntro: ['把同一带的景观安排进一趟行程。', '近くの見どころも、同じ旅で。'],
  backToPlace: ['返回上一处', '前のスポットへ'],
  relatedMain: ['关联景观', '関連スポット'],
  kanaHelp: ['日语模式可查看假名', '漢字にマウスを合わせるか、「あ」でふりがなを表示できます。'],
  searchHint: ['试试其他地名、动漫名或英文拼写，也可以切换到全部分类。', '別の地名や作品名を試すか、カテゴリーを「すべて」に切り替えてください。'],
  reset: ['清空搜索和筛选', '検索と絞り込みを解除'],
  filteredMissing: ['当前分类没有匹配的景观', '選んだカテゴリーに一致する風景がありません'],
  allSearchCategories: ['查看全部分类的结果', 'すべてのカテゴリーの結果を見る'],
  weather: ['天气设置', '天気演出の設定'],
  weatherAuto: ['跟随东京', '東京の天気に合わせる'],
  weatherTestClear: ['晴天测试', '晴れを試す'],
  weatherTestRain: ['雨天测试', '雨を試す'],
  weatherTestSnow: ['下雪测试', '雪を試す'],
  weatherTesting: ['正在预览特效，不代表当前天气。', '演出のプレビュー中です。現在の天気とは異なります。'],
  weatherOff: ['关闭特效', '演出をオフにする'],
  weatherCity: ['东京', '東京'],
  weatherPending: ['正在获取天气', '天気を取得中'],
  weatherUnavailable: ['天气暂不可用', '天気を取得できません'],
  weatherStale: ['最近一次更新', '前回の情報'],
  weatherClear: ['晴', '晴れ'],
  weatherCloudy: ['多云', 'くもり'],
  weatherFog: ['雾', '霧'],
  weatherRain: ['雨', '雨'],
  weatherStorm: ['雷雨', '雷雨'],
  weatherSnow: ['雪', '雪'],
  night: ['夜间模式', 'ダークモード'],
  toNight: ['切换到夜间模式', 'ダークモードに切り替える'],
  toDay: ['切换到日间模式', 'ライトモードに切り替える'],
  seasonal: ['四季手帖', '四季の手帖'],
  language: ['切换语言', '言語を切り替える'],
  title: [['山海之间，', '山と海のあいだ、'], ['遇见日本。', '日本に出会う。']],
  hero: [
    '从富士山的雪线到道顿堀的灯火，沿着山海与街巷，收集属于日本的风景。',
    '富士山の雪化粧から道頓堀の灯りまで。山、海、街角に、日本の風景を探しに。',
  ],
  explore: ['探索景观', '風景を探す'],
  heroPlace: ['富士山 · 日本', '富士山・日本'],
  guideNav: ['AI 导览', 'AI ガイド'],
  featured: ['实景精选', '写真で選ぶ風景'],
  remaining: ['更多景观', 'ほかの風景'],
  previewCount: ['图鉴共 {total} 处 · 首页展示 {shown} 处', '図鑑全 {total} 件・ホームに {shown} 件を表示'],
  showCatalog: ['展开完整图鉴', '図鑑をすべて見る'],
  hideCatalog: ['收起完整图鉴', '図鑑を閉じる'],
  localResults: ['图鉴搜索结果', '図鑑の検索結果'],
  catalogLoading: ['正在抽取景观…', '風景を選んでいます…'],
  photoSource: ['照片来源', '写真の出典'],
  collection: ['日本景观图鉴', '日本の風景図鑑'],
  intro: ['从安静山野到热闹街角，挑一处想去的地方。', '静かな山あいからにぎやかな街角まで。次に訪れたい場所を見つけよう。'],
  locations: ['处景观', '件の風景'],
  reading: ['查看景观', '風景の詳細'],
  close: ['关闭景观详情', '風景の詳細を閉じる'],
  local: ['当地旅行资讯', '現地の観光情報'],
  maps: ['在地图上查看', '地図で見る'],
  sources: ['照片来源与许可', '写真の出典とライセンス'],
  sourceIntro: ['照片已为网页压缩，页面展示可能裁切。作者和授权见原始文件页。', '写真はウェブ用に圧縮し、表示時にトリミングする場合があります。撮影者とライセンスは各ファイルページをご覧ください。'],
  seasonIntro: ['同一个日本，四种不同的相遇。', '同じ日本で、四季それぞれの出会いを。'],
  seasonPlay: ['播放四季', '四季の自動再生'],
  seasonPause: ['暂停轮换', '自動再生を一時停止'],
  seasonScenes: ['选择本季风景', 'この季節の風景を選ぶ'],
  seasonGuide: ['阅读景观详情', '風景の詳細を読む'],
  back: ['回到顶部', 'ページ上部へ'],
  footer: ['一份关于日本山海、街巷与四季的旅行手帖。', '日本の山、海、街角、そして四季をめぐる旅の手帖。'],
  newTab: ['（在新标签页打开）', '（新しいタブで開きます）'],
  illustration: ['旅行插画', 'イラスト'],
  alt: ['的照片', 'の写真'],
  sketchCredit: ['标记为「旅行插画」的画面为本站绘制的示意图，并非实景或动画剧照。', '「イラスト」と表示された画像は当サイトのイメージ画で、実景の写真やアニメの場面写真ではありません。'],
};

const categories = [
  { id: 'all', label: ['全部', 'すべて'] },
  { id: 'nature', label: ['自然风光', '自然景観'] },
  { id: 'culture', label: ['人文古迹', '歴史と文化'] },
  { id: 'city', label: ['城市街景', '街の風景'] },
  { id: 'anime', label: copy.anime },
];
const langCodes = ['zh-CN', 'ja'];
const searchKeyHint = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
const illustrations = new Set(['gundam', 'nara']);
const img = (id) => `${import.meta.env.BASE_URL}images/${id}.${illustrations.has(id) ? 'svg' : 'webp'}`;
const category = (id) => categories.find(item => item.id === id).label;
const placeCategory = place => category(place.anime ? 'anime' : place.type);
const mapLink = (place) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.map)}`;

function Icon({ name, size = 20 }) {
  const paths = {
    play: 'm8 5 12 7-12 7Z',
    pause: 'M9 5v14m6-14v14',
    film: 'M4 4h16v16H4zM8 4v16m8-16v16M4 9h4m-4 6h4m8-6h4m-4 6h4',
    left: 'M21 12H4m6-6-6 6 6 6',
    arrow: 'M3 12h17m-6-6 6 6-6 6',
    diagonal: 'M6 18 18 6M7 6h11v11',
    down: 'M12 4v15m-6-6 6 6 6-6',
    up: 'M12 20V5m-6 6 6-6 6 6',
    close: 'm6 6 12 12M6 18 18 6',
    globe: 'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0Zm0 0h19M12 2.5c-5 5-5 14 0 19 5-5 5-14 0-19Z',
    pin: 'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Zm-8 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5Z',
    search: 'M16.5 16.5 21 21m-2.5-10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
    snow: 'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4.7l3 2 3-2M9 19.3l3-2 3 2M4.3 10.7l3.3-1.3-.4-3.5m12.5 7.4-3.3 1.3.4 3.5M4.3 13.3l3.3 1.3-.4 3.5m12.5-7.4-3.3-1.3.4-3.5',
    cloud: 'M6 17h12a3 3 0 1 0 0-6h-1a5 5 0 0 0-9.5-1.6A3.9 3.9 0 1 0 6 17Z',
    rain: 'M6 14a3.6 3.6 0 1 1 .8-7.1 5 5 0 0 1 9.3 1.6h.9a2.8 2.8 0 0 1 0 5.6H6m2 3-1.4 2.6m5.4-2.6-1.4 2.6m5.4-2.6-1.4 2.6',
    moon: 'M20.7 15A9 9 0 0 1 9 3.3 9 9 0 1 0 20.7 15Z',
    sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

function Mark() {
  return (
    <svg className="brand-mark" aria-hidden="true" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="23.5" fill="currentColor" />
      <circle cx="33" cy="15" r="3.5" fill="#edc38e" />
      <path d="m9 29 10.5-13 9 11 4-4.5L39 29M15.5 21l4 2 3.7-2M10 34h28m-23 4h18" stroke="#fff5e4" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Wordmark({ lang }) {
  return <><Mark /><span className="wordmark"><strong><JP>{copy.brand[lang]}</JP></strong><small>JAPAN FIELD NOTES</small></span></>;
}

function LanguageControl({ lang, setLang }) {
  return (
    <div className="language-control" role="group" aria-label={copy.language[lang]}>
      <Icon name="globe" size={16} />
      <button type="button" lang="zh-CN" aria-pressed={lang === 0} onClick={() => setLang(0)}>中文</button>
      <button type="button" lang="ja" aria-pressed={lang === 1} onClick={() => setLang(1)}>日本語</button>
    </div>
  );
}

const photoFor = place => place.photo ?? photos[place.id];

function posterFor(place) {
  const work = place.anime?.[0]?.work;
  return work && !photoFor(place) && animePosters[work] ? work : null;
}

function PlaceMedia({ place, lang, loading, decorative = true }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const photo = photoFor(place);
  const remote = photo?.src && photo.src !== failedPhoto ? photo.src : null;
  const poster = posterFor(place);
  if (poster) {
    const src = `${import.meta.env.BASE_URL}images/anime/${poster}.webp`;
    return (
      <div className="poster-media" style={{ '--poster-image': `url("${src}")` }}>
        <img src={src} loading={loading} decoding="async" alt={decorative ? '' : `${animeWorks[poster].title[lang]} · ${copy.animePoster[lang]}`} />
      </div>
    );
  }
  const art = illustrations.has(place.id) || !!place.image;
  if (!art && !photos[place.id] && !remote) {
    return (
      <div className={`atlas-media atlas-${place.type}${place.anime ? ' atlas-anime' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
          <path d="M-10 143c54 5 82-31 128-38s91 20 136-38 61-32 86-30M-10 152c64 7 95-32 124-35 52-7 107 16 152-37 38-45 56-40 74-27M-10 131c46 7 77-30 121-38s91 18 133-36 67-36 96-33M-10 119c46 4 71-28 117-40s87 12 117-27S286 6 340 10" opacity=".42" />
          <circle cx="160" cy="75" r="27" fill="var(--white)" strokeWidth="1.1" />
          {place.anime ? <path d="M147 65h26v20h-26zm5 0v20m16-20v20m-21-15h5m-5 9h5m16-9h5m-5 9h5m-16-9 7 5-7 5z" strokeWidth="1.3" strokeLinejoin="round" />
            : place.type === 'nature' ? <path d="m141 83 13-18 8 11 6-6 11 13Zm9-12 4 3 4-3" strokeWidth="1.7" strokeLinejoin="round" />
            : place.type === 'culture' ? <path d="M145 65q15 5 30 0m-27 9h24m-20-6v19m16-19v19m-8-18v6" strokeWidth="1.7" strokeLinecap="round" />
            : <path d="M149 88V66h11v22m0-16h11v16m-26 0h30m-22-17h3m-3 5h3m7 1h4" strokeWidth="1.7" strokeLinecap="round" />}
        </svg>
      </div>
    );
  }
  const src = remote ?? (place.image ? `${import.meta.env.BASE_URL}images/${place.image}` : img(place.id));
  return <img src={src} loading={loading} decoding="async" referrerPolicy={remote ? "no-referrer" : undefined}
    onError={remote ? () => setFailedPhoto(remote) : undefined}
    alt={decorative ? '' : art ? `${place.name[lang]} · ${copy.illustration[lang]}` : place.name[lang] + copy.alt[lang]}
    style={{ objectPosition: photo?.position }} />;
}

function Card({ place, lang, showPlace, eager }) {
  const linkedWorks = worksFor(place);
  return (
    <article className="place-card" data-reveal>
      <button type="button" className="card-trigger" onClick={() => showPlace(place)} aria-label={`${copy.reading[lang]}：${place.name[lang]}`}>
        <div className="card-photo">
          <PlaceMedia place={place} lang={lang} loading={eager ? 'eager' : 'lazy'} />
          <span className="category-tag"><JP>{placeCategory(place)[lang]}</JP></span>
          {posterFor(place) ? <span className="illustration-tag"><JP>{copy.animePoster[lang]}</JP></span>
            : (illustrations.has(place.id) || place.image) && <span className="illustration-tag"><JP>{copy.illustration[lang]}</JP></span>}
        </div>
        <div className="card-content">
          <p className="card-location"><Icon name="pin" size={13} /> <span><JP>{place.area[lang]}</JP></span></p>
          <div className="card-heading">
            <h3><JP>{place.name[lang]}</JP></h3>
            <span className="card-arrow"><Icon name="diagonal" size={17} /></span>
          </div>
          <p className="card-romaji" lang="en">{place.romaji}</p>
          {linkedWorks.length > 0 && (
            <div className="anime-card-label"><Icon name="film" size={14} /><span>{linkedWorks.map(({ work }, index) => <span key={work}>{index > 0 && ' / '}<JP>{animeWorks[work].title[lang]}</JP></span>)}</span></div>
          )}
          <p className="card-teaser"><JP>{place.teaser[lang]}</JP></p>
        </div>
      </button>
    </article>
  );
}

function ExternalLink({ href, label, lang, className }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer" aria-label={label + copy.newTab[lang]}>
    <span><JP>{label}</JP></span><Icon name="diagonal" size={16} />
  </a>;
}

function NearbySection({ place, lang, onChoose }) {
  const nearby = getNearby(place.id);
  if (!nearby.length) return null;
  return (
    <section className="nearby-section" aria-labelledby="nearby-title">
      <div className="nearby-kicker"><Icon name="pin" size={14} /> NEARBY / FIELD NOTES</div>
      <h3 id="nearby-title"><JP>{copy.nearby[lang]}</JP></h3>
      <p className="nearby-intro"><JP>{copy.nearbyIntro[lang]}</JP></p>
      <ul className="nearby-list">
        {nearby.map(({ place: destination, note }) => (
          <li key={destination.id}>
            <button type="button" className="nearby-card" data-nearby-id={destination.id} onClick={() => onChoose(destination)}>
              <div className="nearby-thumb"><PlaceMedia place={destination} lang={lang} loading="lazy" /></div>
              <span className="nearby-copy">
                <span className="nearby-note"><JP>{note?.[lang] ?? copy.relatedMain[lang]}</JP></span>
                <strong><JP>{destination.name[lang]}</JP></strong>
                <span className="nearby-teaser"><JP>{destination.teaser[lang]}</JP></span>
              </span>
              <span className="nearby-arrow"><Icon name="arrow" size={18} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const relationLabels = { scene: 'animeScene', model: 'animeModel', comparison: 'animeComparison', area: 'animeArea' };

function AnimeSection({ entries, lang }) {
  if (!entries?.length) return null;
  return (
    <section className="anime-section" aria-labelledby="anime-title">
      <h3 id="anime-title"><Icon name="film" size={17} /><span><JP>{copy.animeWorks[lang]}</JP></span></h3>
      <ul>
        {entries.map(({ work, relation }) => {
          const item = animeWorks[work];
          return (
            <li key={work}>
              <div>
                <strong><JP>{item.title[lang]}</JP></strong>
                <span className="anime-relation"><JP>{copy[relationLabels[relation]][lang]}</JP></span>
              </div>
              <div className="anime-actions">
                {animePosters[work] && <ExternalLink className="button button-outline" href={animePosters[work].source} lang={lang} label={copy.posterSource[lang]} />}
                <ExternalLink className="button button-outline" href={item.url} lang={lang} label={item.officialLabel?.[lang] ?? copy.animeOfficial[lang]} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PlaceDialog({ trail, lang, setLang, onClose, onBack, onNearby, weatherControl, weatherLayer }) {
  const dialog = useRef(null);
  const close = useRef(null);
  const entry = trail.at(-1);
  const place = entry?.place;
  const isOpen = !!place;
  const other = 1 - lang;

  useLayoutEffect(() => {
    if (!isOpen) return;
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    document.body.classList.add('dialog-open');
    return () => {
      if (node.open) node.close();
      document.body.classList.remove('dialog-open');
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!entry) return;
    const node = dialog.current;
    const { resume } = entry;
    node.scrollTop = resume?.scrollTop ?? 0;
    const target = resume && node.querySelector(`[data-nearby-id="${resume.id}"]`);
    (target || close.current)?.focus({ preventScroll: true });
  }, [entry]);

  return (
    <dialog
      className="place-dialog"
      ref={dialog}
      aria-labelledby="place-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      {place && (
        <div className="dialog-inner">
          <div className="dialog-toolbar">
            {trail.length > 1 && (
              <button className="dialog-back" type="button" onClick={onBack} title={trail.at(-2).place.name[lang]}>
                <Icon name="left" size={16} /><span><JP>{copy.backToPlace[lang]}</JP></span>
              </button>
            )}
            <button className="dialog-close" type="button" ref={close} aria-label={copy.close[lang]} onClick={onClose}><Icon name="close" /></button>
          </div>
          <div key={place.id} className={`dialog-photo${posterFor(place) ? ' is-poster' : (!photoFor(place) && !illustrations.has(place.id) && !place.image) ? ' is-atlas' : ''}`}>
            <PlaceMedia place={place} lang={lang} decorative={false} />
            {weatherLayer}
            {posterFor(place) ? <span className="illustration-tag"><JP>{copy.animePoster[lang]}</JP></span>
              : (illustrations.has(place.id) || place.image) && <span className="illustration-tag"><JP>{copy.illustration[lang]}</JP></span>}
          </div>
          <div className="dialog-content" key={`${place.id}-content`} data-resume={!!entry.resume}>
            <div className="dialog-meta">
              <span className="card-location"><Icon name="pin" size={15} /><span><JP>{place.area[lang]}</JP></span><span aria-hidden="true">·</span><span><JP>{placeCategory(place)[lang]}</JP></span></span>
              <div className="dialog-controls"><KanaToggle /><LanguageControl lang={lang} setLang={setLang} />{weatherControl}</div>
            </div>
            <h2 id="place-dialog-title"><JP>{place.name[lang]}</JP></h2>
            <p className="card-romaji" lang="en">{place.romaji}</p>
            <p className="dialog-description"><JP>{place.text[lang]}</JP></p>
            <div className="translation" lang={langCodes[other]}>
              <strong>{other === 0 ? '简体中文' : '日本語'} <span>{place.name[other]}</span></strong>
              <p>{place.text[other]}</p>
            </div>
            <div className="local-info">
              <h3><JP>{copy.local[lang]}</JP></h3>
              <div className="local-actions">
                <ExternalLink className="button button-pine" href={place.urls[lang]} lang={lang} label={place.link[lang]} />
                <ExternalLink className="button button-outline" href={mapLink(place)} lang={lang} label={copy.maps[lang]} />
              </div>
            </div>
            {place.photo && (
              <p className="place-photo-credit">
                <a href={place.photo.url} target="_blank" rel="noopener noreferrer"><JP>{copy.photoSource[lang]}</JP></a>
                {' · '}{place.photo.author}{' · '}
                <a href={place.photo.licenseUrl} target="_blank" rel="noopener noreferrer">{place.photo.license}</a>
              </p>
            )}
            <AnimeSection entries={worksFor(place)} lang={lang} />
            <NearbySection place={place} lang={lang} onChoose={next => onNearby(next, dialog.current.scrollTop)} />
          </div>
        </div>
      )}
    </dialog>
  );
}

const seasonalStories = seasons.map(season => seasonScenes[season.key].map(scene => {
  const place = places.find(item => item.id === scene.place);
  return { ...season, ...scene, place, image: scene.image ?? place.id };
}));
const sceneCounts = seasonalStories.map(stories => stories.length);

function SeasonGuide({ lang, showPlace, blocked }) {
  const { active, scene, frameRef, wantsPlayback, togglePlayback, selectSeason, selectScene, pauseHandlers } =
    useSeasonPlayback(sceneCounts, blocked);
  const story = seasonalStories[active][scene];
  return (
    <section id="seasons" className={`season-section season-${story.key}`} aria-labelledby="season-title" {...pauseHandlers}>
      <div className="container">
        <div className="season-heading" data-reveal>
          <div className="eyebrow"><span /> 02 / SEASONAL NOTES</div>
          <h2 id="season-title"><JP>{copy.seasonal[lang]}</JP></h2>
          <p className="section-intro"><JP>{copy.seasonIntro[lang]}</JP></p>
        </div>
        <div className="season-options" role="group" aria-label={copy.seasonal[lang]}>
          {seasons.map((item, index) => (
            <button key={item.key} type="button" aria-label={item.name[lang]} aria-pressed={active === index} onClick={() => selectSeason(index)}>
              <span><JP>{item.name[lang]}</JP></span><small>{item.months}</small>
            </button>
          ))}
        </div>
        <div className="season-story-frame" ref={frameRef} data-reveal>
          <div className="season-story">
            <div className="season-photos" aria-hidden="true">
              {seasonalStories.flatMap((items, seasonIndex) => items.map((item, index) => (
                <img key={`${item.key}-${index}`} className={active === seasonIndex && scene === index ? 'is-current' : ''}
                  src={img(item.image)} loading="lazy" decoding="async" alt="" style={{ objectPosition: photos[item.image]?.position }} />
              )))}
            </div>
            <div className="season-story-text">
              <div className="season-narrative" key={`${story.key}-${scene}`} aria-live={wantsPlayback ? 'off' : 'polite'}>
                <p className="card-location"><Icon name="pin" size={15} /> <span><JP>{story.place.area[lang]}</JP></span></p>
                <h3><JP>{story.title[lang]}</JP></h3>
                <p className="season-lede"><JP>{story.text[lang]}</JP></p>
              </div>
              <button type="button" className="button button-outline" onClick={() => showPlace(story.place)}>
                <span><JP>{copy.seasonGuide[lang]}</JP></span><Icon name="arrow" size={17} />
              </button>
            </div>
          </div>
          <div className="season-controls">
            <div className="scene-select" role="group" aria-label={copy.seasonScenes[lang]}>
              {seasonalStories[active].map((item, index) => (
                <button key={index} type="button" aria-pressed={scene === index} aria-label={item.title[lang]} onClick={() => selectScene(index)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                </button>
              ))}
            </div>
            <button className="season-playback" type="button" onClick={togglePlayback} aria-label={copy[wantsPlayback ? 'seasonPause' : 'seasonPlay'][lang]}>
              <Icon name={wantsPlayback ? 'pause' : 'play'} size={15} />
              <span><JP>{copy[wantsPlayback ? 'seasonPause' : 'seasonPlay'][lang]}</JP></span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function PhotoCredits({ lang, catalog }) {
  return (
    <details className="photo-credits">
      <summary><JP>{copy.sources[lang]}</JP></summary>
      <p><JP>{copy.sourceIntro[lang]}</JP></p>
      <ul>
        {[{ id: 'hero', name: copy.heroPlace }, ...(catalog ?? places)].map(place => {
          const { id, name } = place;
          const photo = photoFor(place);
          return photo && (
            <li key={id}><a href={photo.url} target="_blank" rel="noopener noreferrer"><JP>{name[lang]}</JP><span className="sr-only">{copy.newTab[lang]}</span></a> — {photo.author} · {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}<span className="sr-only">{copy.newTab[lang]}</span></a> : photo.license}</li>
          );
        })}
      </ul>
      <p><JP>{copy.sketchCredit[lang]}</JP></p>
      <p><JP>{copy.posterCredit[lang]}</JP></p>
    </details>
  );
}

export default function App() {
  const weather = useTokyoWeather();
  useClickSakura(weather.mode);

  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('japan-field-notes-language') === 'ja' ? 1 : 0; }
    catch { return 0; }
  });
  const conditionLabel = {
    clear: copy.weatherClear, cloudy: copy.weatherCloudy, fog: copy.weatherFog,
    rain: copy.weatherRain, storm: copy.weatherStorm, snow: copy.weatherSnow,
  }[weather.reading?.condition];
  const weatherDetail = conditionLabel
    ? [conditionLabel[lang], Number.isFinite(weather.reading.temperature) && `${Math.round(weather.reading.temperature)} °C`,
        weather.status !== 'ready' && copy.weatherStale[lang]].filter(Boolean).join(' · ')
    : copy[weather.status === 'loading' ? 'weatherPending' : 'weatherUnavailable'][lang];
  const weatherTitle = `${copy.weatherCity[lang]} · ${weatherDetail} | ${copy.weather[lang]}`;
  const weatherIcon = weather.mode === 'snow' ? 'snow' : weather.mode === 'rain' ? 'rain'
    : weather.selection === 'sakura' || weather.reading?.condition === 'clear' ? 'sun' : 'cloud';
  const [alwaysKana, setAlwaysKana] = useState(() => {
    try { return localStorage.getItem('japan-field-notes-furigana') === 'always'; }
    catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('japan-field-notes-furigana', alwaysKana ? 'always' : 'hover'); }
    catch { /* Keep the current tab's preference. */ }
  }, [alwaysKana]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const lookup = useExternalScenery(query);
  const [trail, setTrail] = useState([]);
  const place = trail.at(-1)?.place;
  const [opening, setOpening] = useState(shouldPlayOpening);
  const endOpening = useCallback(() => setOpening(false), []);
  const heroExplore = useRef(null);

  function showPlace(destination) { setTrail([{ place: destination }]); }

  function showNearby(destination, scrollTop) {
    setTrail(current => {
      const existing = current.findIndex(entry => entry.place.id === destination.id);
      if (existing >= 0) return current.slice(0, existing + 1);
      return [
        ...current.slice(0, -1),
        { ...current.at(-1), resume: { id: destination.id, scrollTop } },
        { place: destination },
      ];
    });
  }
  const [theme, toggleTheme] = useTheme();
  const main = useRef(null);
  const search = useRef(null);
  const catalog = useSceneryCatalog();
  const searchCatalog = useMemo(() => catalog ? makePlaceSearch(catalog.places) : null, [catalog]);
  const typed = !!query.trim();
  const browsing = filter === 'all' && !typed;
  const preview = browsing && !showAll;
  const allMatches = typed ? searchCatalog?.(query) ?? [] : [];
  const visible = browsing ? (preview ? catalog?.rest.slice(0, 6) : catalog?.rest) ?? []
    : typed ? (filter === 'all' ? allMatches : allMatches.filter(place => (place.anime ? 'anime' : place.type) === filter))
    : searchCatalog?.('', filter) ?? [];
  const featured = browsing ? catalog?.featured ?? [] : [];
  const resultCount = featured.length + visible.length;
  const searchGroups = typed ? categories.slice(1).map(item => {
    const inGroup = place => (place.anime ? 'anime' : place.type) === item.id;
    return {
      ...item, items: visible.filter(inGroup), count: allMatches.filter(inGroup).length,
      firstRank: visible.findIndex(inGroup),
    };
  }) : [];
  const visibleGroups = searchGroups.filter(group => group.items.length).sort((a, b) => a.firstRank - b.firstRank);
  const isDark = theme === 'dark';
  useScrollReveal(main, browsing, catalog);
  const weatherControl = <WeatherControl weather={weather} actual={weatherDetail} title={weatherTitle} lang={lang}
    icon={<Icon name={weatherIcon} size={19} />}
    labels={{ settings: copy.weather, city: copy.weatherCity, auto: copy.weatherAuto, sakura: copy.weatherTestClear,
      rain: copy.weatherTestRain, snow: copy.weatherTestSnow, off: copy.weatherOff, testing: copy.weatherTesting }} />;
  const precipitation = weather.mode === 'rain' || weather.mode === 'snow';
  const weatherLayer = precipitation ? <WeatherLayer dark={isDark} mode={weather.mode}
    reading={weather.selection === 'auto' ? weather.reading : undefined} /> : null;

  const focusSearch = useCallback(() => {
    const input = search.current;
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center', inline: 'nearest' });
  }, []);

  useEffect(() => {
    const shortcut = (event) => {
      if (place || opening || event.defaultPrevented || event.isComposing || event.key.toLowerCase() !== 'k' ||
          !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      focusSearch();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [focusSearch, place, opening]);

  function resetSearch() {
    setQuery('');
    lookup.clear();
    setFilter('all');
    focusSearch();
  }

  useEffect(() => {
    document.documentElement.lang = langCodes[lang];
    document.title = `${copy.brand[lang]} · Japan Field Notes`;
    try { localStorage.setItem('japan-field-notes-language', langCodes[lang]); } catch { /* Optional preference persistence. */ }
  }, [lang]);

  return (
    <KanaContext.Provider value={{ enabled: lang === 1, always: alwaysKana, toggle: () => setAlwaysKana(current => !current) }}>
      <a href="#places" className="skip-link"><JP>{copy.skip[lang]}</JP></a>
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand"><Wordmark lang={lang} /></a>
          <nav className="main-nav" aria-label={lang === 0 ? '主导航' : 'メインナビゲーション'}>
            <a href="#places"><JP>{copy.nav[lang]}</JP></a>
            <a href="#seasons"><JP>{copy.seasonal[lang]}</JP></a>
            <a href="#guide"><JP>{copy.guideNav[lang]}</JP></a>
            <button className="nav-search" type="button" onClick={focusSearch} aria-keyshortcuts="Control+K Meta+K">
              <Icon name="search" size={15} /><span><JP>{copy.search[lang]}</JP></span>
            </button>
            {weatherControl}
          </nav>
          <div className="header-controls">
            <KanaToggle />
            <LanguageControl lang={lang} setLang={setLang} />
            <button className="theme-toggle" type="button" onClick={toggleTheme} aria-pressed={isDark}
              aria-label={copy.night[lang]} title={copy[isDark ? 'toDay' : 'toNight'][lang]}>
              <Icon name={isDark ? 'sun' : 'moon'} size={19} />
            </button>
          </div>
        </div>
        <div className="scroll-progress" aria-hidden="true" />
      </header>

      <main ref={main}>
        <section className="hero" aria-labelledby="hero-title">
          <img className="hero-image" src={img('hero')} fetchPriority="high" alt="" />
          <div className="hero-shade" />
          <div className="container hero-inner">
            <div className="hero-copy">
              <div className="eyebrow hero-eyebrow"><span /> JAPAN FIELD NOTES <i /> VOL. 01</div>
              <h1 id="hero-title"><span><JP>{copy.title[0][lang]}</JP></span><span><JP>{copy.title[1][lang]}</JP></span></h1>
              <p><JP>{copy.hero[lang]}</JP></p>
              <div className="hero-actions">
                <a ref={heroExplore} className="button button-ivory" href="#places"><span><JP>{copy.explore[lang]}</JP></span><Icon name="down" size={17} /></a>
                <button type="button" className="button button-opening" onClick={() => setOpening(true)} aria-label={copy.openingPlay[lang]}>
                  <Icon name="play" size={15} /><span><JP>{copy.openingPlay[lang]}</JP></span>
                </button>
              </div>
            </div>
            <button className="hero-caption" type="button" onClick={() => showPlace(places[0])}>
              <span className="caption-index">01</span>
              <span><strong><JP>{copy.heroPlace[lang]}</JP></strong><small>MOUNT FUJI <b> / </b> 3,776 M</small></span>
              <Icon name="diagonal" size={16} />
            </button>
          </div>
        </section>

        <section className="collection container" id="places" aria-labelledby="collection-title" tabIndex={-1}>
          <div className="section-header" data-reveal>
            <div className="eyebrow"><span /> 01 / DESTINATIONS</div>
            <h2 id="collection-title"><JP>{copy.collection[lang]}</JP></h2>
            <p className="section-intro"><JP>{copy.intro[lang]}</JP></p>
            {lang === 1 && <p className="kana-help"><span aria-hidden="true">あ</span><JP>{copy.kanaHelp[lang]}</JP></p>}
          </div>
          <div className="discovery-tools">
            <form className="search-box" role="search" aria-label={copy.search[lang]} onSubmit={(event) => {
              event.preventDefault();
              if (catalog && !allMatches.length) lookup.submit(query);
            }}>
              <label className="sr-only" htmlFor="place-search"><JP>{copy.search[lang]}</JP></label>
              <Icon name="search" size={18} />
              <input
                id="place-search"
                ref={search}
                type="search"
                value={query}
                maxLength={80}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  lookup.clear();
                  setQuery(nextQuery);
                  if (nextQuery.trim() && nextQuery.trim() !== query.trim()) setFilter('all');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && query && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    lookup.clear();
                    setQuery('');
                  }
                }}
                placeholder={copy.placeholder[lang]}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                aria-controls="destination-results"
              />
              {query ? (
                <button type="button" className="search-clear" aria-label={copy.clear[lang]} title={copy.clear[lang]} onClick={() => {
                  lookup.clear();
                  setQuery('');
                  search.current.focus({ preventScroll: true });
                }}>
                  <Icon name="close" size={17} />
                </button>
              ) : <kbd aria-hidden="true">{searchKeyHint}</kbd>}
            </form>
            <div className="filters" role="group" aria-label={copy.collection[lang]}>
              {categories.map((item) => (
                <button key={item.id} type="button" onClick={() => setFilter(item.id)} aria-pressed={filter === item.id}>
                  <span><JP>{item.label[lang]}</JP></span>
                  {typed && catalog && <small className="search-filter-count" aria-hidden="true">
                    {item.id === 'all' ? allMatches.length : searchGroups.find(group => group.id === item.id)?.count ?? 0}
                  </small>}
                </button>
              ))}
            </div>
          </div>
          <div className="result-count" role="status"><Icon name="grid" size={14} /> <span>{catalog ? (preview
            ? copy.previewCount[lang].replace('{total}', catalog.places.length).replace('{shown}', resultCount)
            : <>{resultCount} <JP>{copy.locations[lang]}</JP></>) : <JP>{copy.catalogLoading[lang]}</JP>}</span></div>
          {typed && allMatches.length > visible.length && (
            <button type="button" className="button button-outline catalog-clear-filter" onClick={() => setFilter('all')}>
              <span><JP>{copy.allSearchCategories[lang]}</JP> ({allMatches.length})</span>
            </button>
          )}
          <div id="destination-results" aria-busy={!catalog}>
            {browsing && featured.length > 0 && (
              <section className="featured-places" aria-labelledby="featured-title">
                <div className="catalog-kicker"><span>{`01 — ${String(featured.length).padStart(2, '0')} / FEATURED`}</span><h3 id="featured-title"><JP>{copy.featured[lang]}</JP></h3></div>
                <div className="card-grid">
                  {featured.map(item => <Card key={item.id} place={item} lang={lang} showPlace={showPlace} eager />)}
                </div>
              </section>
            )}
            {browsing && featured.length > 0 && visible.length > 0 && (
              <div className="catalog-kicker catalog-more"><span>MORE / FIELD NOTES</span><h3><JP>{copy.remaining[lang]}</JP></h3></div>
            )}
            {visible.length ? (typed ? (
              <section className="organized-results" aria-labelledby="local-results-title">
                <div className="catalog-kicker"><span>CATALOG MATCHES</span><h3 id="local-results-title"><JP>{copy.localResults[lang]}</JP></h3></div>
                {visibleGroups.map(group => (
                  <section className="search-category" key={group.id} aria-labelledby={`query-group-${group.id}`}>
                    <h4 id={`query-group-${group.id}`}><JP>{group.label[lang]}</JP><span>{group.items.length}</span></h4>
                    <div className="card-grid">
                      {group.items.map((item, index) => <Card key={item.id} place={item} lang={lang} showPlace={showPlace} eager={index < 3} />)}
                    </div>
                  </section>
                ))}
              </section>
            ) : (
              <div className="card-grid">
                {visible.map((item, index) => <Card key={item.id} place={item} lang={lang} showPlace={showPlace} eager={!browsing && index < 3} />)}
              </div>
            )) : catalog && resultCount === 0 && (
              <div className="no-results">
                <span className="empty-mark"><Icon name="search" size={23} /></span>
                <h3><JP>{copy[allMatches.length ? 'filteredMissing' : 'missing'][lang]}</JP></h3>
                <p><JP>{copy.searchHint[lang]}</JP></p>
                {!typed && <button className="button button-outline" type="button" onClick={resetSearch}><JP>{copy.reset[lang]}</JP></button>}
              </div>
            )}
            {browsing && !!catalog && catalog.rest.length > 6 && (
              <button type="button" className="button button-outline catalog-expand" aria-expanded={showAll} onClick={() => {
                setShowAll(!showAll);
                if (showAll) document.querySelector('#places')?.scrollIntoView({ block: 'start' });
              }}>
                <JP>{copy[showAll ? 'hideCatalog' : 'showCatalog'][lang]}</JP> <Icon name={showAll ? 'up' : 'down'} size={17} />
              </button>
            )}
            {typed && catalog && <MapLookup query={query} lang={lang} lookup={lookup} hasLocal={!!allMatches.length} />}
          </div>
        </section>

        <SeasonGuide lang={lang} showPlace={showPlace} blocked={!!place || opening} />
        <GuideDirectory lang={lang} searchCatalog={searchCatalog} />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div><a href="#top" className="brand"><Wordmark lang={lang} /></a><p><JP>{copy.footer[lang]}</JP></p></div>
            <a className="back-top" href="#top"><span><JP>{copy.back[lang]}</JP></span><Icon name="up" size={17} /></a>
          </div>
          <PhotoCredits lang={lang} catalog={catalog?.places} />
          <p className="weather-credit"><JP>{copy.weatherCity[lang]}</JP> · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p>
        </div>
      </footer>
      {precipitation && <WeatherLayer atScreenEdge dark={isDark} mode={weather.mode}
        reading={weather.selection === 'auto' ? weather.reading : undefined} />}
      {opening && <SiteOpening lang={lang} copy={copy} mark={<Mark />} onDismiss={endOpening} focusFallback={heroExplore} />}
      <PlaceDialog trail={trail} lang={lang} setLang={setLang} weatherControl={weatherControl} weatherLayer={weatherLayer}
        onClose={() => setTrail([])} onBack={() => setTrail(current => current.slice(0, -1))} onNearby={showNearby} />
    </KanaContext.Provider>
  );
}
