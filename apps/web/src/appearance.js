import { useEffect, useLayoutEffect, useState } from 'react';

const storageKey = 'japan-field-notes-theme';
const defaultTheme = 'dark';

function savedTheme() {
  try {
    const value = localStorage.getItem(storageKey);
    return value === 'light' || value === 'dark' ? value : null;
  } catch { return null; }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#151e19' : '#f7f5ed');
}

export function initializeTheme() {
  applyTheme(savedTheme() ?? defaultTheme);
}

export function useTheme() {
  const [theme, setTheme] = useState(() => savedTheme() ?? defaultTheme);

  useLayoutEffect(() => { applyTheme(theme); }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem(storageKey, next); } catch { /* Keep the current tab's choice. */ }
  }

  return [theme, toggleTheme];
}

export function useScrollReveal(ref, browsing, catalog) {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let observer;
    let targets = [];

    function clear() {
      observer?.disconnect();
      for (const target of targets) target.removeAttribute('data-reveal-pending');
    }

    function setup() {
      clear();
      if (media.matches) return;
      const line = window.innerHeight - 26;
      targets = [...ref.current.querySelectorAll('[data-reveal]')].filter(element =>
        (browsing || !element.classList.contains('place-card')) &&
        !element.hasAttribute('data-revealed') &&
        element.getBoundingClientRect().top >= line,
      );
      observer = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting || !target.isConnected) continue;
          target.removeAttribute('data-reveal-pending');
          target.setAttribute('data-revealed', '');
          observer.unobserve(target);
        }
      }, { rootMargin: '0px 0px -26px 0px', threshold: 0.03 });
      for (const target of targets) {
        target.setAttribute('data-reveal-pending', '');
        observer.observe(target);
      }
    }

    setup();
    media.addEventListener('change', setup);
    return () => {
      clear();
      media.removeEventListener('change', setup);
    };
  }, [ref, browsing, catalog]);
}
