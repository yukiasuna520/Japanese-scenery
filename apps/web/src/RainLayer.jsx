import { useEffect, useRef } from 'react';
import { createWeatherEdge } from './weather-edge.js';
import { createSnowflakePaths, drawSnowflake } from './snowflakes.js';
import { createRainStreaks, drawRainStreak } from './rain-streaks.js';
import './rain.css';

const random = (min, max) => min + Math.random() * (max - min);

export function WeatherLayer({ dark, mode, reading, atScreenEdge = false }) {
  const canvas = useRef(null);
  const snow = mode === 'snow';
  const windEast = reading?.windEast ?? 0;
  const amount = reading?.precipitation ?? 0;

  useEffect(() => {
    const node = canvas.current;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    const crystals = snow ? createSnowflakePaths() : null;
    const streaks = snow ? null : createRainStreaks(dark);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const forced = window.matchMedia('(forced-colors: active)');
    const wind = Math.max(-78, Math.min(78, windEast * 4));
    const intensity = Math.min(1.5, .76 + Math.sqrt(Math.max(0, amount)) * .34);
    let width = 0;
    let height = 0;
    let particles = [];
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let edge;
    let pixelRatio;

    function spawn(particle, initial = false) {
      const depth = snow ? Math.random() : Math.pow(Math.random(), 1.45);
      particle.x = random(-44, width + 44);
      particle.y = initial ? random(0, Math.max(0, (edge?.surface(particle.x) ?? height) - 4)) : random(-165, -14);
      particle.speed = snow ? 17 + depth * 39 + random(1, 12) : 185 + depth * 555 + random(0, 105);
      particle.size = snow ? 3.6 + depth * 4.8 : particle.speed * random(.035, .058);
      particle.depth = depth;
      particle.phase = random(0, 2 * Math.PI);
      particle.slant = random(-1, 1);
      if (snow) {
        particle.crystal = depth < .24 ? 0 : 1 + Math.floor(Math.random() * 2);
        particle.rotation = random(0, 2 * Math.PI);
        particle.spin = random(-.46, .46);
      }
    }

    function draw(seconds) {
      ctx.clearRect(0, 0, width, height);
      if (forced.matches) return;
      elapsed += seconds;
      const gust = snow
        ? Math.sin(elapsed * .55) * 10 + Math.sin(elapsed * 1.47) * 4
        : Math.sin(elapsed * .73) * 18 + Math.sin(elapsed * 1.8 + .7) * 9;

      for (const p of particles) {
        const drift = (wind + gust) * (.46 + p.depth * .5) + (snow
          ? Math.sin(elapsed * (.75 + p.depth) + p.phase) * (12 + p.depth * 13)
          : Math.sin(elapsed * 1.2 + p.x * .004 - p.y * .002) * 9 + p.slant * 14);
        p.x += drift * seconds;
        p.y += p.speed * seconds;
        const bottom = edge ? edge.surface(p.x) : height + p.size;
        if (p.y >= bottom) {
          if (seconds > 0) edge?.land(p.x, p.depth);
          spawn(p);
        }
        if (p.x < -55) p.x = width + 44;
        else if (p.x > width + 55) p.x = -44;

        if (snow) {
          p.rotation += p.spin * seconds;
          drawSnowflake(ctx, crystals[p.crystal], p, dark);
        } else {
          drawRainStreak(ctx, streaks, p, drift);
        }
      }
      ctx.globalAlpha = 1;
      edge?.draw(seconds);
    }

    function resize() {
      const bounds = node.getBoundingClientRect();
      const w = Math.max(1, node.clientWidth || bounds.width);
      const h = Math.max(1, node.clientHeight || bounds.height);
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      if (width === w && height === h && pixelRatio === ratio) return;
      width = w;
      height = h;
      pixelRatio = ratio;
      node.width = Math.ceil(width * ratio);
      node.height = Math.ceil(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = 'round';
      edge = atScreenEdge ? createWeatherEdge(ctx, { width, height, snow, dark }) : undefined;
      const count = Math.round(Math.min(snow ? 112 : 158, Math.max(snow ? 23 : 29, width * height / 12500 * intensity)));
      particles = Array.from({ length: count }, () => {
        const p = {};
        spawn(p, true);
        return p;
      });
      draw(0);
    }

    function tick(now) {
      draw(previous ? Math.min(.044, (now - previous) / 1000) : 0);
      previous = now;
      frame = window.requestAnimationFrame(tick);
    }

    function sync() {
      window.cancelAnimationFrame(frame);
      previous = 0;
      draw(0);
      if (!document.hidden && !reduced.matches && !forced.matches) frame = window.requestAnimationFrame(tick);
    }

    let sweep = null;
    function interact(event, force) {
      if (reduced.matches || forced.matches || document.hidden) return;
      if (force ? !event.detail || event.button !== 0 : (event.pointerType !== 'mouse' && !event.isPrimary) || (event.buttons & ~1)) return;
      const dragging = !force && Boolean(event.buttons & 1);
      // Use the visible edge, not the document's bottom; browser chrome may resize the viewport.
      const bounds = node.getBoundingClientRect();
      if (event.clientY < bounds.bottom - 29 || event.clientY > bounds.bottom + 1) {
        if (!force) sweep = null;
        return;
      }
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const now = performance.now();
      const dx = sweep ? x - sweep.x : 0;
      const threshold = dragging ? 8 : 12;
      if (!force && sweep && (now - sweep.time < (dragging ? 45 : 70) || Math.abs(dx) < threshold)) return;
      const offsets = { force, dragging, direction: Math.sign(dx) };
      if (edge?.stir(x, y, offsets) && !force) sweep = { x, time: now };
    }
    const sweepEdge = event => interact(event, false);
    const pressEdge = event => interact(event, true);
    if (atScreenEdge) {
      document.addEventListener('pointermove', sweepEdge, { passive: true });
      document.addEventListener('click', pressEdge, { capture: true, passive: true });
    }

    resize();
    sync();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    forced.addEventListener('change', sync);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      if (atScreenEdge) {
        document.removeEventListener('pointermove', sweepEdge);
        document.removeEventListener('click', pressEdge, true);
      }
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      forced.removeEventListener('change', sync);
    };
  }, [dark, snow, windEast, amount, atScreenEdge]);

  return <canvas ref={canvas} className="rain-layer" data-weather={mode} aria-hidden="true" />;
}