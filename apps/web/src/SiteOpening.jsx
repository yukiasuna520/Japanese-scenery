import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { JP } from './Furigana.jsx';
import './opening.css';

const sessionKey = 'japan-field-notes-opening-seen-v1';
const preference = '(prefers-reduced-motion: reduce)';
const runningMs = 4650;
const exitMs = 360;
const frames = [
  { id: 'mountain', label: '01 / MOUNT FUJI' },
  { id: 'ocean', label: '02 / IZU ISLANDS' },
  { id: 'city', label: '03 / SHIBUYA' },
];

export function shouldPlayOpening() {
  // Deep links should take the reader directly to the requested section.
  if (location.hash || window.matchMedia(preference).matches) return false;
  try { return sessionStorage.getItem(sessionKey) !== 'yes'; }
  catch { return false; }
}

export function SiteOpening({ lang, copy, mark, onDismiss, focusFallback }) {
  const dialog = useRef(null);
  const skip = useRef(null);
  const firstImage = useRef(null);
  const [reduced, setReduced] = useState(() => window.matchMedia(preference).matches);
  const [started, setStarted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const isPlaying = started && !reduced;

  useLayoutEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    try { sessionStorage.setItem(sessionKey, 'yes'); } catch { /* Storage is optional. */ }
    node.showModal();
    document.body.classList.add('opening-active');
    skip.current.focus({ preventScroll: true });
    return () => {
      node.close();
      document.body.classList.remove('opening-active');
      const target = previous instanceof HTMLElement && previous !== document.body ? previous : focusFallback.current;
      target?.focus({ preventScroll: true });
    };
  }, [focusFallback]);

  useEffect(() => {
    // A slow or failed image must not hold the visitor on a loading screen.
    const timeout = window.setTimeout(() => setStarted(true), 420);
    let active = true;
    firstImage.current?.decode().then(() => { if (active) setStarted(true); }).catch(() => {});
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia(preference);
    const sync = () => setReduced(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (leaving) {
      if (reduced) { onDismiss(); return; }
      const exit = window.setTimeout(onDismiss, exitMs);
      return () => window.clearTimeout(exit);
    }
    if (!isPlaying) return;
    const timeout = window.setTimeout(() => setLeaving(true), runningMs);
    return () => window.clearTimeout(timeout);
  }, [isPlaying, leaving, reduced, onDismiss]);

  return (
    <dialog
      ref={dialog}
      className={`site-opening${isPlaying ? ' is-playing' : ''}${leaving ? ' is-leaving' : ''}`}
      style={{ '--film-length': `${runningMs}ms`, '--film-exit': `${exitMs}ms` }}
      aria-labelledby="opening-heading"
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
    >
      <div className="opening-frames" aria-hidden="true">
        {frames.map((frame, index) => (
          <div key={frame.id} className={`opening-frame frame-${frame.id}`}>
            <img ref={index === 0 ? firstImage : undefined}
              src={`${import.meta.env.BASE_URL}images/opening/${frame.id}.webp`}
              fetchPriority={index === 0 ? 'high' : 'auto'} alt="" />
            <div className="opening-shot">
              <small>{frame.label}</small>
              <span>{copy.openingShots[index][lang]}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="opening-matte" aria-hidden="true" />
      <div className="opening-guide" aria-hidden="true"><span /><span /><span /><span /></div>
      <header className="opening-top">
        <span className="opening-index" aria-hidden="true"><span /> JAPAN FIELD NOTES <b> / </b> VOL. 01</span>
        <button type="button" ref={skip} className="opening-skip" onClick={onDismiss} aria-label={copy.openingSkip[lang]}>
          <JP>{copy.openingSkip[lang]}</JP>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5v14l11-7-11-7Zm15 0v14" /></svg>
        </button>
      </header>
      <div className="opening-title">
        <div className="opening-seal">{mark}</div>
        <div className="opening-edition" aria-hidden="true">— JAPAN FIELD NOTES —</div>
        <h2 id="opening-heading"><JP>{copy.brand[lang]}</JP></h2>
        <p><JP>{copy.openingDescription[lang]}</JP></p>
      </div>
      <div className="opening-bottom" aria-hidden="true">
        <span>35° 21′ N <b>/</b> 138° 44′ E</span>
        <hr />
        <span>FIELD GUIDE <b>/</b> 01</span>
      </div>
    </dialog>
  );
}