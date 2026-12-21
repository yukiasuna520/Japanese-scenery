import { useEffect, useRef, useState } from 'react';

export const SCENE_INTERVAL = 3500;
const motionQuery = '(prefers-reduced-motion: reduce)';

export function nextSeasonScene({ active, scene }, counts) {
  return scene + 1 < counts[active]
    ? { active, scene: scene + 1 }
    : { active: (active + 1) % counts.length, scene: 0 };
}

export function useSeasonPlayback(counts, blocked) {
  const [position, setPosition] = useState({ active: 0, scene: 0 });
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  const [playing, setPlaying] = useState(null);
  const [hovered, setHovered] = useState(false);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const frameRef = useRef(null);
  const clock = useRef({ position: null, remaining: SCENE_INTERVAL });
  const wantsPlayback = playing ?? !reduced;
  const autoplay = wantsPlayback && inView && tabVisible && !hovered && !keyboardInside && !blocked;

  useEffect(() => {
    const sync = () => setTabVisible(!document.hidden);
    const media = window.matchMedia(motionQuery);
    const syncMotion = () => setReduced(media.matches);
    document.addEventListener('visibilitychange', sync);
    media.addEventListener('change', syncMotion);
    sync();
    syncMotion();
    return () => {
      document.removeEventListener('visibilitychange', sync);
      media.removeEventListener('change', syncMotion);
    };
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const watcher = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.28), {
      threshold: 0.28, rootMargin: '-80px 0px 0px 0px',
    });
    watcher.observe(frameRef.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const timer = clock.current;
    if (timer.position !== position) {
      timer.position = position;
      timer.remaining = SCENE_INTERVAL;
    }
    if (!autoplay) return;
    const start = performance.now();
    const timeout = window.setTimeout(() => setPosition(current => nextSeasonScene(current, counts)), timer.remaining);
    return () => {
      window.clearTimeout(timeout);
      timer.remaining = Math.max(0, timer.remaining - (performance.now() - start));
    };
  }, [position, autoplay, counts]);

  return {
    ...position,
    frameRef,
    wantsPlayback,
    togglePlayback: () => setPlaying(current => !(current ?? !reduced)),
    selectSeason: (active) => setPosition(current => current.active === active && current.scene === 0 ? current : { active, scene: 0 }),
    selectScene: (scene) => setPosition(current => current.scene === scene ? current : { ...current, scene }),
    pauseHandlers: {
      onPointerEnter: event => { if (event.pointerType === 'mouse') setHovered(true); },
      onPointerLeave: () => setHovered(false),
      onFocus: event => { if (event.target.matches(':focus-visible')) setKeyboardInside(true); },
      onBlur: event => { if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardInside(false); },
    },
  };
}