/**
 * A short film drawn live on a canvas from the real scans: play, pause, scrub, captions.
 * No video file: every frame is computed from the same images and numbers the lecture
 * uses, so the film cannot drift from the data. It never plays by itself.
 *
 * spec = { title, width, height, duration (s), captions: [[from, to, text]], load(): Promise,
 *          draw(ctx, t, w, h) }
 */

import { el } from './ui.js';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function clip(spec) {
  const canvas = el('canvas', { width: spec.width, height: spec.height, role: 'img', 'aria-label': spec.title });
  const ctx = canvas.getContext('2d');
  const btn = el('button', { type: 'button', text: '▶', 'aria-label': 'Смотреть' });
  const range = el('input', { type: 'range', min: '0', max: String(spec.duration * 10), step: '1', value: '0', 'aria-label': 'Время ролика' });
  const time = el('span', { text: `0:00 / ${fmt(spec.duration)}` });
  const cap = el('p', { class: 'clip-cap', 'aria-live': 'polite' });
  let t = 0;
  let playing = false;
  let last = 0;
  let ready = false;

  const caption = (s) => (spec.captions.find(([a, b]) => s >= a && s < b) || [0, 0, ''])[2];
  const render = () => {
    if (!ready) return;
    spec.draw(ctx, t, spec.width, spec.height);
    range.value = String(Math.round(t * 10));
    time.textContent = `${fmt(t)} / ${fmt(spec.duration)}`;
    const c = caption(t);
    if (cap.textContent !== c) cap.textContent = c;
  };
  const tick = (now) => {
    if (!playing) return;
    t = Math.min(spec.duration, t + (now - last) / 1000);
    last = now;
    render();
    if (t >= spec.duration) { stop(); return; }
    requestAnimationFrame(tick);
  };
  const play = () => {
    if (t >= spec.duration) t = 0;
    playing = true;
    btn.textContent = '❚❚';
    btn.setAttribute('aria-label', 'Пауза');
    last = performance.now();
    requestAnimationFrame(tick);
  };
  function stop() {
    playing = false;
    btn.textContent = '▶';
    btn.setAttribute('aria-label', 'Смотреть');
  }
  btn.addEventListener('click', () => (playing ? stop() : play()));
  range.addEventListener('input', () => { t = Number(range.value) / 10; render(); });
  const node = el('figure', { class: 'clip' },
    el('p', { class: 'clip-title', text: spec.title }), canvas,
    el('div', { class: 'clip-bar' }, btn, range, time), cap);
  // Pause when scrolled away.
  new IntersectionObserver((es) => { for (const e of es) if (!e.isIntersecting && playing) stop(); }).observe(node);
  node.ready = spec.load().then(() => { ready = true; t = spec.poster ?? 0; render(); t = 0; range.value = '0'; time.textContent = `0:00 / ${fmt(spec.duration)}`; });
  node.seek = (s) => { t = s; render(); };
  return node;
}

/** Easing and mixing helpers for the films. */
export const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const span = (t, a, b) => ease((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;

export function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
