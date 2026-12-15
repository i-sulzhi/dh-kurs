/**
 * Text beside a picture that follows it. Each paragraph is a step; when a step reaches the
 * middle of the screen (or is clicked), the stage shows that step's state. On a phone the
 * stage sits at the top of the screen and the text scrolls under it.
 *
 * A stage is { node, show(i) }. Layers inside it carry data-on="0,2" (the states that show
 * them); show() toggles them, then calls the stage's own code for anything more.
 */

import { el } from './ui.js';

export function layerStates(stageNode, i) {
  stageNode.dataset.state = String(i);
  for (const l of stageNode.querySelectorAll('[data-on]')) {
    const on = l.dataset.on.split(',').map(Number).includes(i);
    l.classList.toggle('on', on);
    l.toggleAttribute('inert', !on);
  }
}

export function scrolly(paragraphs, stage) {
  const steps = paragraphs.map((text, i) => el('div', { class: 'step', 'data-step': String(i) }, el('p', { text })));
  let current = -1;
  const activate = (i) => {
    if (i === current) return;
    current = i;
    steps.forEach((s, j) => s.classList.toggle('active', j === i));
    layerStates(stage.node, i);
    if (stage.show) stage.show(i);
    later(markMore);
  };
  // A layer taller than the stage scrolls inside it; a fade and a word at the bottom say so.
  const later = (f) => setTimeout(f, 30);
  const markMore = () => {
    const l = stage.node.querySelector && stage.node.querySelector('.layer-s.on');
    const more = !!l && l.scrollHeight - l.clientHeight - l.scrollTop > 4;
    stage.node.classList.toggle('more', more);
  };
  if (stage.node.addEventListener) {
    stage.node.addEventListener('scroll', markMore, true);
    stage.node.addEventListener('click', () => setTimeout(markMore, 60));
    stage.node.addEventListener('input', () => setTimeout(markMore, 60));
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => markMore()).observe(stage.node);
  steps.forEach((s, i) => s.addEventListener('click', () => activate(i)));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) activate(Number(e.target.dataset.step));
  }, { rootMargin: '-42% 0px -42% 0px' });
  steps.forEach((s) => io.observe(s));
  const node = el('div', { class: 'scrolly' },
    el('div', { class: 'steps' }, steps),
    el('div', { class: 'stage-wrap' }, stage.node));
  activate(0);
  node.activate = activate;
  return node;
}

/** Headings in three layers that snap into register when they come into view. */
export function regHeading(tag, text, cls) {
  const h = el(tag, { class: cls });
  const r = el('span', { class: 'reg', 'data-text': text, 'aria-hidden': 'false' }, el('span', { text }));
  h.append(r);
  const reduce = globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) r.classList.add('in');
  else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { setTimeout(() => r.classList.add('in'), 150); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(h);
  }
  return h;
}
