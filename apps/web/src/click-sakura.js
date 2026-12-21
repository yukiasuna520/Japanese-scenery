import { useEffect, useLayoutEffect, useRef } from 'react';
import './click-sakura.css';

const duration = 840;
const jitter = (amount) => (Math.random() * 2 - 1) * amount;
const maxBursts = 6;
const designs = {
  bloom: {
    flowers: [[0, 0, 31, 0]],
    petals: [[-22, -20, -36, 4, -108], [9, -27, 18, -10, 86], [26, -8, 45, 18, 131], [18, 10, 29, 43, 163], [-12, 16, -21, 43, -150]],
  },
  breeze: {
    flowers: [[0, 0, 24, 0]],
    petals: [[15, -19, 34, 3, -70], [24, -28, 48, -6, 92], [36, -19, 62, 12, 178], [40, -8, 70, 28, 124], [26, 1, 54, 35, -130], [18, 10, 43, 44, 71]],
  },
  orbit: {
    flowers: [[0, 0, 25, 0]],
    petals: Array.from({ length: 7 }, (_, index) => {
      const angle = (index * 2 * Math.PI) / 7;
      return [24 * Math.cos(angle), 24 * Math.sin(angle), 40 * Math.cos(angle + 1.48), 40 * Math.sin(angle + 1.48), index * 29 + 124];
    }),
  },
  bouquet: {
    flowers: [[0, 0, 29, 0], [-18, -15, 21, 50], [19, -17, 23, 80]],
    petals: [[-26, -10, -41, 17, -125], [25, -12, 42, 12, 120], [-11, 18, -21, 38, -105], [16, 18, 22, 45, 150]],
  },
  shower: {
    flowers: [[0, 0, 23, 0]],
    petals: [[-29, -18, -34, 36, -115], [-16, -5, -10, 53, 124], [-5, -22, 2, 50, -138], [10, -13, 23, 55, 107], [24, -23, 40, 43, 155], [35, -11, 48, 39, -73]],
  },
};

function setOffsets(node, offsets) {
  for (const [name, value] of Object.entries(offsets)) node.style.setProperty(name, value);
}

function addDesign(burst, design, direction) {
  const { flowers, petals } = designs[design];
  burst.dataset.sakuraStyle = design;
  for (const [x, y, size, delay] of flowers) {
    const flower = document.createElement('span');
    flower.className = 'sakura-flower';
    setOffsets(flower, {
      '--size': `${(size * .87 + jitter(2)).toFixed(1)}px`,
      '--flower-x': `${x * direction}px`, '--flower-y': `${y}px`, '--delay': `${delay}ms`,
    });
    burst.append(flower);
  }
  petals.forEach(([x, y, endX, endY, turn], index) => {
    const petal = document.createElement('span');
    petal.className = 'sakura-petal';
    setOffsets(petal, {
      '--drift-x': `${(x * direction * .83 + jitter(3)).toFixed(1)}px`,
      '--drift-y': `${(y * .75 + jitter(4)).toFixed(1)}px`,
      '--end-x': `${(endX * direction * .85 + jitter(7)).toFixed(1)}px`,
      '--end-y': `${(endY + 8 + jitter(5)).toFixed(1)}px`,
      '--turn': `${(turn * direction * .7 + jitter(21)).toFixed(1)}deg`,
      '--size': `${(8.6 + jitter(2)).toFixed(1)}px`,
      '--delay': `${Math.round(index * 8 + Math.random() * 58)}ms`,
      '--petal-duration': `${Math.round(685 + jitter(78))}ms`,
      '--flutter': `${(.62 + jitter(.21)).toFixed(2)}`,
    });
    burst.append(petal);
  });
}

export function useClickSakura(mode) {
  const weather = useRef(mode);
  const clearEffects = useRef(null);
  useLayoutEffect(() => {
    weather.current = mode;
    clearEffects.current?.();
  }, [mode]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const forcedColors = window.matchMedia('(forced-colors: active)');
    const live = new Map();
    const pending = new Set();
    let remaining = [];
    let previous;
    let lastTrail = null;

    function effectsMuted() {
      return weather.current === 'off' || reducedMotion.matches || forcedColors.matches || document.hidden;
    }

    function mountAt(node, x, y, dialog) {
      const host = dialog ?? document.body;
      host.append(node);
      let positionedInViewport = !dialog;
      if (dialog && typeof node.showPopover === 'function') {
        node.setAttribute('popover', 'manual');
        try {
          node.showPopover();
          positionedInViewport = true;
        } catch {
          node.removeAttribute('popover');
        }
      }
      if (positionedInViewport) {
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
      } else {
        const bounds = dialog.getBoundingClientRect();
        node.classList.add('click-sakura-local');
        node.style.left = `${x - bounds.left - dialog.clientLeft + dialog.scrollLeft}px`;
        node.style.top = `${y - bounds.top - dialog.clientTop + dialog.scrollTop}px`;
      }
    }

    function createEffect(className, x, y, dialog, lifetime) {
      const node = document.createElement('span');
      node.className = `click-sakura ${className}`;
      node.setAttribute('aria-hidden', 'true');
      mountAt(node, x, y, dialog);
      node.addEventListener('animationend', event => {
        if (event.target === node) remove(node);
      });
      live.set(node, window.setTimeout(() => remove(node), lifetime + 80));
      return node;
    }

    function nextDesign() {
      if (remaining.length === 0) remaining = Object.keys(designs);
      const eligible = remaining.filter(key => key !== previous);
      const design = eligible[Math.floor(Math.random() * eligible.length)];
      remaining = remaining.filter(key => key !== design);
      previous = design;
      return design;
    }

    function remove(burst) {
      window.clearTimeout(live.get(burst));
      live.delete(burst);
      burst.remove();
    }

    function clear() {
      for (const frame of pending) window.cancelAnimationFrame(frame);
      pending.clear();
      lastTrail = null;
      for (const burst of live.keys()) remove(burst);
    }

    function onClick(event) {
      const { target, clientX, clientY, detail, button } = event;
      if (!detail || button !== 0 || effectsMuted()) return;
      if (!(target instanceof Element) || target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;

      // Wait until the click's action (such as opening or closing a dialog) has rendered.
      const frame = window.requestAnimationFrame(() => {
        pending.delete(frame);
        const bursts = [...live.keys()].filter(node => !node.classList.contains('pointer-trail'));
        if (bursts.length >= maxBursts) remove(bursts[0]);

        if (effectsMuted()) return;
        const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
        if (weather.current === 'rain') {
          createEffect('rain-ripple', clientX, clientY, dialog, 630);
        } else if (weather.current === 'snow') {
          createEffect('snow-puff', clientX, clientY, dialog, 610);
        } else {
          const burst = createEffect('sakura-burst', clientX, clientY, dialog, duration);
          addDesign(burst, nextDesign(), Math.random() < .5 ? -1 : 1);
        }
      });
      pending.add(frame);
    }

    function onPointerMove(event) {
      const { clientX: x, clientY: y, target } = event;
      if (effectsMuted() || event.pointerType !== 'mouse' || event.buttons || !(target instanceof Element)) return;
      if (target.closest('.site-opening, input, textarea, select, [contenteditable], a, button, .dialog-description, .translation p')) return;

      const now = performance.now();
      if (!lastTrail) { lastTrail = { x, y, time: now }; return; }
      const age = now - lastTrail.time;
      if (age > 800) { lastTrail = { x, y, time: now }; return; }
      const dx = x - lastTrail.x;
      const dy = y - lastTrail.y;
      const distance = Math.hypot(dx, dy);
      if (age < 95 || distance < 25) return;

      const trails = [...live.keys()].filter(node => node.classList.contains('pointer-trail'));
      if (trails.length >= 5) remove(trails[0]);
      const trail = createEffect(`pointer-trail ${weather.current}-trail`, x, y, target.closest('dialog[open]'), 440);
      setOffsets(trail, { '--trail-x': `${-dx / distance * 10}px`, '--trail-y': `${-dy / distance * 10 + 9}px` });
      lastTrail = { x, y, time: now };
    }

    function guardRepeatedClick(event) {
      if (event.button !== 0 || event.detail < 2 || !(event.target instanceof Element)) return;
      if (event.target.closest('#root')) event.preventDefault();
    }

    clearEffects.current = clear;
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', clear);
    document.addEventListener('mousedown', guardRepeatedClick, true);
    document.addEventListener('click', onClick, true);
    reducedMotion.addEventListener('change', clear);
    forcedColors.addEventListener('change', clear);
    return () => {
      clearEffects.current = null;
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', clear);
      document.removeEventListener('mousedown', guardRepeatedClick, true);
      document.removeEventListener('click', onClick, true);
      reducedMotion.removeEventListener('change', clear);
      forcedColors.removeEventListener('change', clear);
      clear();
    };
  }, []);
}