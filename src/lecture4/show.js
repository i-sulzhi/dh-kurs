/**
 * How lecture 4 shows its figures (D47): every paragraph is followed by its own figure, so text
 * and figure cannot drift apart at any width. A figure is { node, kind }:
 *   plate  a dark glass plate across the page, for what moves or is played step by step;
 *   wide   across the column, for screenshots and charts;
 *   side   beside the paragraph on a wide screen, under it on a narrow one.
 * Lectures 1 to 3 keep scrolly.js.
 */
import { el } from '../lecture/ui.js';

export const plate = (label, ...kids) => ({ kind: 'plate', node: el('div', { class: 'fig4 plate4', role: 'group', 'aria-label': label }, el('div', { class: 'in4' }, el('p', { class: 's-title', text: label }), ...kids)) });
const plain = (kind) => (label, ...kids) => ({ kind, node: el('div', { class: `fig4 ${kind}4`, role: 'group', 'aria-label': label }, el('p', { class: 's-title', text: label }), ...kids) });
export const wide = plain('wide');
export const side = plain('side');

export const flow = (paragraphs, figs) => el('div', { class: 'flow4' }, paragraphs.map((text, i) => el('div', { class: `beat4 ${figs[i].kind}` }, el('p', { class: 'text4', text }), figs[i].node)));

/**
 * Steps with play, pause, back and forward. Nothing moves until the student asks, and a figure
 * that leaves the screen stops.
 * @param {Object} a
 * @param {Function} a.count   () => number of steps now
 * @param {Function} a.draw    (n, forward) draws step n from scratch and returns its caption
 * @param {Function} [a.total] number of steps to show while a choice is still ahead
 * @param {Function} [a.gate]  (n) => [[words, action], ...] when the student has to choose first
 */
export function player({ count, draw, gate = () => null, total = count, every = 3800 }) {
  let n = 0, timer = 0;
  const node = el('div', { class: 'play4' });
  const btn = (text, cls, onclick) => el('button', { type: 'button', class: cls, text, onclick });
  const say = el('p', { class: 'cap-say', 'aria-live': 'polite' }), at = el('span', { class: 'at4' }), asks = el('span', { class: 'gate4' });
  const run = btn('Пуск', 'main', () => { if (timer) { stop(); paint(); } else play(n >= count() - 1 ? 0 : n + 1); });
  const back = btn('Назад', '', () => { stop(); go(n - 1); }), next = btn('Дальше', '', () => { stop(); go(n + 1); });
  function stop() { clearInterval(timer); timer = 0; }
  function paint(text) {
    if (text !== undefined) say.textContent = text;
    const g = gate(n), end = n >= count() - 1;
    asks.replaceChildren(...(g || []).map(([t, f]) => btn(t, 'main', f)));
    run.textContent = timer ? 'Пауза' : end && !g ? 'Ещё раз' : 'Пуск';
    run.hidden = !!g; next.hidden = !!g;
    next.disabled = end; back.disabled = n === 0;
    at.textContent = `Шаг ${n + 1} из ${total()}`;
  }
  function go(k) {
    const from = n;
    n = Math.max(0, Math.min(count() - 1, k));
    if (gate(n) || n === count() - 1) stop();
    paint(draw(n, n > from));
    if (n > from) follow();
  }
  /** A tall figure on a narrow screen: bring what has just appeared above the sticky controls. */
  function follow() {
    const now = node.parentNode && node.parentNode.querySelector('.fresh'), r = now && now.getBoundingClientRect && now.getBoundingClientRect();
    if (!r) return;
    const low = node.getBoundingClientRect().top - 12, by = r.bottom > low ? Math.min(r.bottom - low, r.top - 12) : r.top < 12 ? r.top - 12 : 0;
    if (by) window.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function play(k) { stop(); timer = setInterval(() => go(n + 1), every); go(k); }
  node.append(say, el('div', { class: 'bar4' }, asks, run, back, next, at));
  if (typeof IntersectionObserver === 'function') new IntersectionObserver((e) => { if (timer && !e[e.length - 1].isIntersecting) { stop(); paint(); } }).observe(node);
  go(0);
  return { node, go: (k) => { stop(); go(k); }, play, step: () => n };
}

/** A window of someone's context or a file: a heading in the owner's colour and blocks inside. */
export const box = (who, name, blocks, cls = '') => el('div', { class: `box4 ${who} ${cls}` }, el('h4', { text: name }), [blocks].flat(Infinity));
/** A block of text in the colour of the one who wrote it; fresh blocks slide in. */
export const blk = (who, text, cls = '') => el('div', { class: `blk4 ${who} ${cls}`, text });
