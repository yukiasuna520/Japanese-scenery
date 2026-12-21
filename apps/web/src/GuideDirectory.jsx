import { useId, useState } from 'react';
import { JP } from './Furigana.jsx';
import { MapLookup, SceneryGuide, useExternalScenery } from './SceneryGuide.jsx';

const guide = {
  heading: ['AI 景观导览', 'AI 風景ガイド'],
  lede: ['先搜地点或作品名，再查看资料。景观有已收录的关联作品时，可切换到动漫介绍。', '地名や作品名を検索して資料を読めます。スポットに関連作品がある場合は、アニメの紹介に切り替えられます。'],
  query: ['搜索景观或动漫', '地名や作品名を検索'],
  hint: ['例如：大室山、金阁寺、孤独摇滚', '例：大室山、金閣寺、ぼっち・ざ・ろっく！'],
  action: ['查找景观资料', 'スポット情報を探す'],
  note: ['先搜图鉴；没有匹配时再查日本地图。地图结果不代表本站已收录。', 'まず図鑑を検索し、一致しない場合は日本の地図を検索します。地図の結果は図鑑には追加されません。'],
};

export function GuideDirectory({ lang, searchCatalog }) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [submitted, setSubmitted] = useState('');
  const lookup = useExternalScenery(submitted);
  const local = submitted ? searchCatalog?.(submitted, 'all') ?? [] : [];
  const targets = [...local, ...(lookup.state?.places ?? [])];

  function submit(event) {
    event.preventDefault();
    const query = draft.trim();
    if (!searchCatalog || !/[\p{L}\p{N}]/u.test(query)) return;
    lookup.clear();
    setSubmitted(query);
    if (!searchCatalog(query, 'all').length) lookup.submit(query);
  }

  return (
    <section className="guide-directory" id="guide" aria-labelledby="guide-directory-title">
      <div className="container">
        <div className="eyebrow"><span /> 03 / SCENERY GUIDE</div>
        <h2 id="guide-directory-title"><JP>{guide.heading[lang]}</JP></h2>
        <p className="lookup-copy"><JP>{guide.lede[lang]}</JP></p>
        <form role="search" className="guide-form guide-picker" aria-label={guide.query[lang]} onSubmit={submit}>
          <label htmlFor={id} className="sr-only">{guide.query[lang]}</label>
          <input id={id} type="search" maxLength={80} value={draft} placeholder={guide.hint[lang]}
            enterKeyHint="search" autoComplete="off" onChange={event => setDraft(event.target.value)} />
          <button className="button button-pine" type="submit" disabled={!searchCatalog || !draft.trim()}><JP>{guide.action[lang]}</JP></button>
        </form>
        <p className="lookup-copy"><JP>{guide.note[lang]}</JP></p>
        {submitted && !local.length && <MapLookup query={submitted} lang={lang} lookup={lookup} hasLocal={false} />}
        {!!targets.length && <SceneryGuide key={`${lang}/${submitted}`} targets={targets} lookupQuery={submitted} lang={lang} />}
      </div>
    </section>
  );
}