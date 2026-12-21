import { useEffect, useRef, useState } from 'react';
import { animeRelationFor, animeWorks, worksFor } from './anime.js';
import { JP } from './Furigana.jsx';

const copy = {
  title: ['景观资料与问答', 'スポット情報と質問'],
  pick: ['请选择要了解的景观', '知りたいスポットを選択'],
  about: ['介绍一下这个景观', 'このスポットを紹介して'],
  topic: ['问答主题', '質問のテーマ'],
  scenery: ['景观问答', 'スポットについて'],
  anime: ['动漫介绍', 'アニメの紹介'],
  pickWork: ['请选择作品', '作品を選択'],
  animeAbout: ['介绍一下这部动漫（无剧透）', 'この作品をネタバレなしで紹介して'],
  animeCharacters: ['有哪些主要角色？', '主な登場人物は？'],
  animeLink: ['作品和这里有什么关系？', '作品とこの場所の関係は？'],
  animeQuestion: ['询问当前动漫作品', 'この作品について質問'],
  animePlaceholder: ['例如：这部动漫讲了什么？', '例：どんな物語ですか？'],
  animeRefused: ['仅限当前关联作品', '選んだ作品についてのみ'],
  animeLoading: ['正在整理作品资料…', '作品の資料を整理中…'],
  animeSource: ['作品官网', '作品の公式サイト'],
  animeNotice: ['仅回答当前关联作品的无剧透简介、主要角色或实地关联等问题。', '選んだ関連作品のあらすじ（ネタバレなし）、主な登場人物、現地との関係などについてお答えします。'],
  directions: ['这个景观在哪里？', 'どこにありますか？'],
  nearby: ['这个景观周边有什么？', '周辺には何がありますか？'],
  nowWeather: ['现在天气如何？', '今の天気は？'],
  weather: ['当地天气 · Open-Meteo', '現地の天気・Open-Meteo'],
  weatherUnavailable: ['暂无天气数据', '天気情報なし'],
  question: ['询问当前景观', 'このスポットについて質問'],
  placeholder: ['例如：这里有哪些看点？', '例：見どころは何ですか？'],
  ask: ['提问', '質問する'],
  ai: ['AI 答复 · 基于现有资料', 'AI の回答・登録資料に基づく'],
  local: ['资料整理 · 非 AI 答复', '資料の要約・AI 未使用'],
  refused: ['仅限当前景观', 'このスポットについてのみ'],
  loading: ['正在整理景观资料…', 'スポットの資料を整理中…'],
  error: ['暂时无法回答，请稍后重试。', '現在は回答できません。しばらくしてからお試しください。'],
  works: ['关联动漫', '関連作品'],
  map: ['查看地图', '地図を見る'],
  source: ['资料来源', '出典'],
  notice: ['可查询当前景观附近的天气；实时票价、班次请以当地公告为准。', '選んだスポット周辺の天気も確認できます。料金・時刻は現地の案内をご確認ください。'],
};
const endpoint = path => `${import.meta.env.BASE_URL}api/scenery/${path}`;
const mapUrl = place => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.map ?? `${place.lat},${place.lon}`)}`;

export function SceneryGuide({ targets, lookupQuery, lang }) {
  const [chosen, setChosen] = useState('');
  const [question, setQuestion] = useState('');
  const [topic, setTopic] = useState('scenery');
  const [chosenWork, setChosenWork] = useState('');
  const [reply, setReply] = useState(null);
  const [pending, setPending] = useState(false);
  const request = useRef(null);
  const place = targets.find(item => item.id === chosen) ?? targets[0];
  const works = place && !place.external ? worksFor(place) : [];
  const work = works.find(item => item.work === chosenWork)?.work ?? works[0]?.work;
  const isAnime = topic === 'anime' && !!work;
  const selectedAnime = isAnime ? animeWorks[work] : null;
  const presets = isAnime ? ['animeAbout', 'animeCharacters', 'animeLink'] : ['about', 'directions', 'nearby', 'nowWeather'];

  useEffect(() => () => request.current?.abort(), []);

  async function ask(value) {
    const text = value.trim();
    if (!text || !place) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setReply(null);
    const timer = window.setTimeout(() => controller.abort('timeout'), 15_000);
    try {
      const response = await fetch(endpoint('ask'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ id: place.id, lang, question: text,
          ...(isAnime ? { topic: 'anime', work } : {}),
          ...(place.external ? { lookupQuery } : {}),
        }),
      });
      if (!response.ok) throw new Error('Guide unavailable');
      const answer = await response.json();
      if (request.current === controller && !controller.signal.aborted) setReply(answer);
    } catch {
      if (request.current === controller && (!controller.signal.aborted || controller.signal.reason === 'timeout')) setReply({ mode: 'error' });
    } finally {
      window.clearTimeout(timer);
      if (request.current === controller && (!controller.signal.aborted || controller.signal.reason === 'timeout')) {
        setPending(false);
        request.current = null;
      }
    }
  }

  function clearAnswer() {
    request.current?.abort();
    request.current = null;
    setQuestion('');
    setReply(null);
    setPending(false);
  }

  function select(event) {
    clearAnswer();
    setChosen(event.target.value);
    setChosenWork('');
    const nextPlace = targets.find(item => item.id === event.target.value);
    if (!nextPlace || nextPlace.external || !worksFor(nextPlace).length) setTopic('scenery');
  }

  function chooseTopic(nextTopic) {
    if (nextTopic === topic) return;
    clearAnswer();
    setTopic(nextTopic);
  }

  if (!place) return null;
  const displayName = place.external ? (lang === 0 ? place.zhName : place.name) : place.name[lang];
  const source = place.external ? place.source : place.urls?.[lang];
  return (
    <section className="scenery-guide" aria-labelledby="scenery-guide-title">
      <div className="lookup-heading">
        <div className="eyebrow"><span /> FIELD GUIDE / Q&amp;A</div>
        <h3 id="scenery-guide-title"><JP>{copy.title[lang]}</JP></h3>
        <p className="lookup-copy"><JP>{copy[isAnime ? 'animeNotice' : 'notice'][lang]}</JP></p>
      </div>
      <label className="guide-target">
        <span><JP>{copy.pick[lang]}</JP></span>
        <select aria-label={copy.pick[lang]} value={place.id} onChange={select}>
          {targets.map(item => <option key={item.id} value={item.id}>{item.external ? (lang === 0 ? item.zhName : item.name) : item.name[lang]}</option>)}
        </select>
      </label>
      {!!works.length && (
        <div className="guide-topics" role="group" aria-label={copy.topic[lang]}>
          {['scenery', 'anime'].map(item => (
            <button type="button" key={item} className="button button-outline" aria-pressed={item === topic}
              onClick={() => chooseTopic(item)}><JP>{copy[item][lang]}</JP></button>
          ))}
        </div>
      )}
      {selectedAnime ? (
        <>
          {works.length > 1 && (
            <label className="guide-target">
              <span><JP>{copy.pickWork[lang]}</JP></span>
              <select aria-label={copy.pickWork[lang]} value={work} onChange={event => {
                clearAnswer();
                setChosenWork(event.target.value);
              }}>
                {works.map(item => <option key={item.work} value={item.work}>{animeWorks[item.work].title[lang]}</option>)}
              </select>
            </label>
          )}
          <div className="guide-summary guide-anime-summary">
            <strong><JP>{selectedAnime.title[lang]}</JP></strong>
            <p><JP>{selectedAnime.synopsis[lang]}</JP></p>
            <p className="guide-area"><JP>{displayName}</JP> · <JP>{animeRelationFor(place, work, lang)}</JP></p>
            <div className="lookup-links">
              <a href={selectedAnime.url} target="_blank" rel="noopener noreferrer"><JP>{selectedAnime.officialLabel?.[lang] ?? copy.animeSource[lang]}</JP> ↗</a>
              <a href={mapUrl(place)} target="_blank" rel="noopener noreferrer"><JP>{copy.map[lang]}</JP> ↗</a>
            </div>
          </div>
        </>
      ) : (
        <div className="guide-summary">
          <strong><JP>{displayName}</JP></strong>
          {!place.external && <p className="guide-area"><JP>{place.area[lang]}</JP></p>}
          <p><JP>{place.external
            ? (lang === 0 ? `${place.zhLocality || '日本'} · ${place.typeLabels[0]}` : `${place.locality || '日本'} ・ ${place.typeLabels[1]}`)
            : place.text?.[lang] ?? place.teaser[lang]}</JP></p>
          {!!works.length && <p className="guide-area"><JP>{copy.works[lang]}</JP>：{works.map(({work}, index) => <span key={work}>{index > 0 && ' / '}<JP>{animeWorks[work].title[lang]}</JP></span>)}</p>}
          <div className="lookup-links">
            <a href={mapUrl(place)} target="_blank" rel="noopener noreferrer"><JP>{copy.map[lang]}</JP> ↗</a>
            {source && <a href={source} target="_blank" rel="noopener noreferrer"><JP>{copy.source[lang]}</JP> ↗</a>}
            {place.external && <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>}
          </div>
        </div>
      )}
      <div className="guide-prompts">
        {presets.map(key => (
          <button key={key} type="button" className="button button-outline" disabled={pending} onClick={() => ask(copy[key][lang])}><JP>{copy[key][lang]}</JP></button>
        ))}
      </div>
      <form className="guide-form" onSubmit={event => { event.preventDefault(); ask(question); }}>
        <label className="sr-only" htmlFor="guide-question"><JP>{copy[isAnime ? 'animeQuestion' : 'question'][lang]}</JP></label>
        <input id="guide-question" value={question} onChange={event => setQuestion(event.target.value)} maxLength={220}
          placeholder={copy[isAnime ? 'animePlaceholder' : 'placeholder'][lang]} />
        <button className="button button-pine" type="submit" disabled={!question.trim() || pending}><JP>{copy.ask[lang]}</JP></button>
      </form>
      <div aria-live="polite" className="guide-answer" aria-busy={pending}>
        {pending ? <p><JP>{copy[isAnime ? 'animeLoading' : 'loading'][lang]}</JP></p> : reply && (
          reply.mode === 'error' ? <p><JP>{copy.error[lang]}</JP></p> : <>
            <small>{reply.mode === 'weather' ? (
              <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer"><JP>{copy.weather[lang]}</JP></a>
            ) : <JP>{copy[isAnime && reply.mode === 'refused' ? 'animeRefused' : reply.mode]?.[lang]}</JP>}</small>
            <p>{reply.answer}</p>
          </>
        )}
      </div>
    </section>
  );
}

const lookupCopy = {
  title: ['图鉴之外 · 日本地点', '図鑑の外・日本のスポット'],
  search: ['搜索日本地图', '日本の地図を検索'],
  more: ['也搜日本地图', '日本の地図でも検索'],
  data: ['数据来自 OpenStreetMap，经 Photon 查找、去重和分类。外部地点不计入图鉴。', 'OpenStreetMap のデータを Photon で検索し、重複を整理しています。図鑑には追加されません。'],
  pending: ['正在查询日本地图…', '日本の地図を検索中…'],
  empty: ['地图也没有合适结果。试试日文地名、英文名，或加上城市名。', '地図に一致する場所がありません。日本語・英語の地名や都市名でお試しください。'],
  failed: ['地图服务暂不可用，请稍后再试。站内图鉴不受影响。', '地図サービスを利用できません。図鑑内の検索は引き続き使えます。'],
  atlas: ['外部地点', '外部スポット'],
  maps: ['查看地图', '地図を見る'],
  source: ['地图来源', '地図の出典'],
  description: ['外部地点提供地图资料，未收录实景照片和详细简介。', '外部スポットには地図情報のみを掲載し、写真と詳しい紹介文はありません。'],
};

export function useExternalScenery(query) {
  const [state, setState] = useState(null);
  const request = useRef(null);
  const key = query.trim();
  useEffect(() => {
    if (request.current?.key !== key) {
      request.current?.controller.abort();
      request.current = null;
    }
  }, [key]);
  useEffect(() => () => request.current?.controller.abort(), []);

  async function submit(value) {
    const text = value.trim();
    if (!text || !/[\p{L}\p{N}]/u.test(text) || text.length > 80) return;
    request.current?.controller.abort();
    const controller = new AbortController();
    request.current = { key: text, controller };
    setState({ key: text, status: 'pending', places: [] });
    const timer = window.setTimeout(() => controller.abort('timeout'), 7500);
    try {
      const response = await fetch(`${endpoint('lookup')}?q=${encodeURIComponent(text)}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Lookup unavailable');
      const { places } = await response.json();
      if (!Array.isArray(places)) throw new Error('Lookup unavailable');
      if (request.current?.controller === controller && !controller.signal.aborted) {
        setState({ key: text, status: 'ready', places: places.map(place => ({ ...place, external: true })) });
      }
    } catch {
      if (request.current?.controller === controller && (!controller.signal.aborted || controller.signal.reason === 'timeout')) {
        setState({ key: text, status: 'failed', places: [] });
      }
    } finally { window.clearTimeout(timer); }
  }
  function clear() {
    request.current?.controller.abort();
    request.current = null;
    setState(null);
  }
  return { state: state?.key === key ? state : null, submit, clear };
}

export function MapLookup({ query, lang, lookup, hasLocal }) {
  if (!query.trim() || !/[\p{L}\p{N}]/u.test(query)) return null;
  const { state, submit } = lookup;
  return (
    <section className="external-lookup" aria-labelledby="lookup-title">
      <div className="lookup-heading">
        <div className="eyebrow"><span /> BEYOND THE CATALOG</div>
        <h3 id="lookup-title"><JP>{lookupCopy.title[lang]}</JP></h3>
        <p className="lookup-copy"><JP>{lookupCopy.description[lang]}</JP></p>
      </div>
      {state?.status !== 'ready' && (
        <button className="button button-outline" type="button" disabled={state?.status === 'pending'} onClick={() => submit(query)}>
          <JP>{lookupCopy[hasLocal ? 'more' : 'search'][lang]}</JP>
        </button>
      )}
      <div role="status" className="lookup-status">
        {state?.status === 'pending' && <JP>{lookupCopy.pending[lang]}</JP>}
        {state?.status === 'failed' && <JP>{lookupCopy.failed[lang]}</JP>}
        {state?.status === 'ready' && !state.places.length && <JP>{lookupCopy.empty[lang]}</JP>}
      </div>
      {!!state?.places.length && (
        <>
          <ul className="lookup-grid">
            {state.places.map(place => (
              <li key={place.id} className="lookup-card">
                <span className="lookup-type"><JP>{place.typeLabels[lang]}</JP></span>
                <h4>{lang === 0 ? place.zhName : place.name}</h4>
                {lang === 0 && place.zhName !== place.name && <p lang="ja">{place.name}</p>}
                <p>{(lang === 0 ? place.zhLocality : place.locality) || '日本'}</p>
                <div className="lookup-links">
                  <a href={mapUrl(place)} target="_blank" rel="noopener noreferrer"><JP>{lookupCopy.maps[lang]}</JP> ↗</a>
                  <a href={place.source} target="_blank" rel="noopener noreferrer"><JP>{lookupCopy.source[lang]}</JP> ↗</a>
                </div>
              </li>
            ))}
          </ul>
          <p className="lookup-copy"><JP>{lookupCopy.data[lang]}</JP> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></p>
        </>
      )}
    </section>
  );
}