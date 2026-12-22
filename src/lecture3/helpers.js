/** Small builders shared by the stages of lecture 3. */
import { el } from '../lecture/ui.js';

export const layer = (on, ...kids) => el('div', { class: 'layer-s', 'data-on': on }, ...kids);
export const title = (text) => el('p', { class: 's-title', text });
export const note = (text) => el('p', { class: 'note', text });
export const ru = (x, d = 0) => x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d }).replace('-', '−');
export const stageNode = (label, ...layers) => el('div', { class: 'stage', role: 'group', 'aria-label': label }, ...layers);

const SVGNS = 'http://www.w3.org/2000/svg';
export const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v);
  for (const c of kids.flat()) if (c !== null && c !== undefined) n.append(typeof c === 'number' ? String(c) : c);
  return n;
};

/** A row of buttons, one pressed at a time; pick(i) runs on a click and once at the start. */
export function choice(labels, pick, label) {
  const btns = labels.map((t, i) => el('button', { type: 'button', text: t, onclick: () => set(i) }));
  function set(i) {
    btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    pick(i);
  }
  const node = el('div', { class: 'seg', role: 'group', 'aria-label': label }, btns);
  set(0);
  return { node, set };
}

/** A labelled bar row; share is 0..1 of the bar. */
export const bar = (label, share, value, cls) => el('li', { class: cls || '' }, el('span', { class: 'tok', text: label }),
  el('span', { class: 'bar' }, el('i', { style: `width:${(100 * Math.max(0, Math.min(1, share))).toFixed(1)}%` })), el('span', { class: 'p', text: value }));

/** Small seeded generator, so a figure behaves the same for every student. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const cards = (items) => el('ul', { class: 'checks' }, items.map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }))));
/** One side of a conversation; cls adds base, sys or code. */
export const said = (who, text, cls = 'chat') => el('div', { class: `chat-a ${cls} long` }, el('span', { class: 'who', text: who }), el('p', { text }));
/** Sort items yourself: every item has buttons with the groups, and says at once whether the choice is right. items = [text, right, why]. */
export function sorter(groups, items, label) {
  return el('ol', { class: 'sorter', 'aria-label': label }, items.map(([text, right, why]) => {
    const say = el('span', { class: 'say', 'aria-live': 'polite' });
    const btns = groups.map((g, i) => el('button', { type: 'button', text: g, 'aria-pressed': 'false', onclick: () => {
      btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      say.setAttribute('class', `say ${i === right ? 'ok' : 'off'}`);
      say.textContent = i === right ? `Верно. ${why}` : 'Подумайте ещё.';
    } }));
    return el('li', {}, el('span', { class: 'what', text }), el('span', { class: 'seg' }, btns), say);
  }));
}
