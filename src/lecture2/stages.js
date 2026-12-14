/**
 * The stages of lecture 2: one picture per section that follows the text, a state per
 * paragraph (src/lecture/scrolly.js). Everything is drawn from saved runs of real tools:
 * lm-data.js (a real base model, tools/wsl/next_token.py) and tokens-data.js (real
 * tokenizers, tools/tokenize_samples.py). Probabilities at each temperature were saved by the
 * run (pT), over the whole vocabulary.
 */

import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';

const layer = (on, ...kids) => el('div', { class: 'layer-s', 'data-on': on }, ...kids);
const title = (text) => el('p', { class: 's-title', text });
/** A sampled answer cut by the length limit ends in an ellipsis. */
export const ending = (s) => (/[.!?]$/.test(s.trim()) ? s : `${s.trimEnd()}…`);
const pct = (p) => (p >= 0.1 ? `${Math.round(p * 100)}%` : p >= 0.001 ? `${(p * 100).toFixed(1).replace('.', ',')}%` : 'меньше 0,1%');
/** A token as the page shows it: a leading space is drawn as a dot, so that it is visible. */
export const showTok = (t) => t.replace(/^ /, '·').replace(/\n/g, '⏎');

function bars(list, n = 10) {
  const top = list.slice(0, n);
  const max = Math.max(...top.map((x) => x.p));
  return el('ol', { class: 'pbars' }, top.map((x) => el('li', {},
    el('span', { class: 'tok' }, showTok(x.tok), x.word && x.word !== x.tok ? el('span', { class: 'word', text: ` → ${x.word.trim()}` }) : null),
    el('span', { class: 'bar' }, el('i', { style: `width:${(100 * x.p / max).toFixed(1)}%` })),
    el('span', { class: 'p', text: pct(x.p) }))));
}

// ---------------------------------------------------------------- 2.1

export function stage21({ lm }) {
  const P = lm.prompts.find((p) => p.id === 'arch');
  const guesses = ['гробницу', 'крепость', 'стоянку', 'керамику'];
  const yours = el('p', { class: 'note', 'aria-live': 'polite', text: 'Выберите своё продолжение.' });
  const pick = (g, b) => {
    for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b));
    yours.textContent = `Ваше продолжение «${g}». На следующем шаге сравните его с выбором модели.`;
  };
  const sentence = (extra) => el('p', { class: 'lm-prompt' }, P.text, ' ', extra || el('span', { class: 'gap', text: '…' }));

  const s0 = layer('0', title('Какое слово дальше?'), sentence(),
    el('div', { class: 'chips-pick' }, guesses.map((g) => {
      const b = el('button', { type: 'button', 'aria-pressed': 'false', text: g });
      b.addEventListener('click', () => pick(g, b));
      return b;
    })), yours);

  const s1 = layer('1', title(`Вероятности следующего куска у модели ${lm.name}`), sentence(),
    bars(P.next), el('p', { class: 'note', text: `Показаны 10 самых вероятных кусков. Точка означает пробел перед куском, после стрелки слово, которое модель вероятнее всего из него сложит. На остальные куски словаря вместе приходится ${pct(P.restP)}.` }));

  // the chain: the most likely piece at each step, with the runners-up below it
  const chainRow = el('ol', { class: 'lm-chain' }, P.chain.map((step, i) => el('li', {},
    el('span', { class: 'win', text: showTok(step[0].tok) }),
    el('span', { class: 'pw', text: pct(step[0].p) }),
    el('ul', { class: 'alts' }, step.slice(1).map((a) => el('li', {}, showTok(a.tok), ' ', el('span', { class: 'pw', text: pct(a.p) })))),
    el('span', { class: 'sr-only', text: `шаг ${i + 1}` }))));
  const s2 = layer('2', title('Ответ складывается по одному куску'), chainRow,
    el('p', { class: 'lm-sample' }, el('span', { class: 'pre', text: P.text }), el('strong', { text: P.chain.map((c) => c[0].tok).join('') })),
    el('p', { class: 'note', text: `${P.chain.length} ${plural(P.chain.length, 'шаг', 'шага', 'шагов')}. На каждом шаге модель берёт самый вероятный кусок, под ним другие варианты.` }));

  // temperature: bars from the saved scores, and continuations the model really sampled
  const temps = Object.keys(P.samples); // as saved, "0.3" ... "1.5"
  let t = temps.find((x) => Number(x) === 1), k = 0;
  const tBars = el('div');
  const sample = el('p', { class: 'lm-sample', 'aria-live': 'polite' });
  const tBtns = el('div', { class: 'seg', role: 'group', 'aria-label': 'Температура' });
  const draw = () => {
    fill(tBars, bars(P.next.map((x) => ({ tok: x.tok, word: x.word, p: x.pT[t] })), 4));
    const list = P.samples[t];
    sample.replaceChildren(el('span', { class: 'pre', text: P.text }), el('strong', { text: ending(list[k % list.length]) }));
    for (const b of tBtns.children) b.setAttribute('aria-pressed', String(b.dataset.t === t));
  };
  for (const v of temps) {
    tBtns.append(el('button', { type: 'button', 'data-t': v, text: String(Number(v)).replace('.', ','), onclick: () => { t = v; k = 0; draw(); } }));
  }
  const again = el('button', { type: 'button', class: 'primary', text: 'Ещё ответ', onclick: () => { k += 1; draw(); } });
  draw();
  const s3 = layer('3', title('Жребий и температура'),
    el('div', { class: 'temp-row' }, el('span', { text: 'Температура' }), tBtns),
    tBars, sample, again,
    el('p', { class: 'note', text: `Каждый ответ модель действительно написала. Для каждой температуры сохранено ${P.samples[temps[0]].length} ответов.` }));

  const three = P.samples[temps.find((x) => Number(x) === 1)].slice(0, 3);
  const s4 = layer('4', title('Три ответа на один запрос, температура 1'),
    el('ol', { class: 'lm-three' }, three.map((s) => el('li', {}, el('span', { class: 'pre', text: P.text }), el('strong', { text: ending(s) })))),
    el('p', { class: 'note', text: 'Каждый ответ звучит правдоподобно. Какой из них верен, по ним самим сказать нельзя.' }));

  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Как модель продолжает фразу' }, s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 2.2

export function stage22({ tokens }) {
  const enc = { cur: 'o200k_base' };
  const label = (id) => tokens.encodings.find((e) => e.id === id).label;
  const row = (s) => {
    const p = s.pieces[enc.cur];
    return el('div', { class: 'tok-row' },
      el('span', { class: 'lang', text: s.lang }),
      el('span', { class: 'toks' }, p.groups.map(([text, n], i) => el('span', {
        class: `tk c${i % 4}${n > 1 ? ' split' : ''}`,
        title: n > 1 ? `Одна буква, ${n} ${plural(n, 'токен', 'токена', 'токенов')}` : null,
      }, showTok(text), n > 1 ? el('sup', { text: `×${n}` }) : null))),
      el('span', { class: 'cnt', text: String(p.count) }));
  };
  const S = (...ids) => tokens.samples.filter((s) => ids.includes(s.id));
  const box = (ids) => {
    const b = el('div', { class: 'tok-box' });
    b.redraw = () => fill(b, S(...ids).map(row));
    b.redraw();
    return b;
  };
  const b0 = box(['en']), b1 = box(['en', 'ru']), b2 = box(['en', 'ru', 'be', 'lt', 'pl']);
  const encBtns = el('div', { class: 'seg', role: 'group', 'aria-label': 'Словарь' });
  const setEnc = (id) => {
    enc.cur = id;
    for (const b of encBtns.children) b.setAttribute('aria-pressed', String(b.dataset.e === id));
    [b0, b1, b2].forEach((b) => b.redraw());
  };
  for (const e of tokens.encodings) encBtns.append(el('button', { type: 'button', 'data-e': e.id, text: e.label, onclick: () => setEnc(e.id) }));

  // counts in both dictionaries, as bars
  const maxN = Math.max(...tokens.samples.flatMap((s) => Object.values(s.pieces).map((p) => p.count)));
  const compare = el('table', { class: 'tok-compare' },
    el('tr', {}, el('th', { text: 'язык' }), tokens.encodings.map((e) => el('th', { text: e.label }))),
    tokens.samples.map((s) => el('tr', {}, el('td', { text: s.lang }), tokens.encodings.map((e) => {
      const n = s.pieces[e.id].count;
      return el('td', {}, el('span', { class: 'hbar', style: `width:${(100 * n / maxN).toFixed(1)}%` }), el('span', { text: String(n) }));
    }))));

  const node = el('div', { class: 'stage', role: 'img', 'aria-label': 'Одна фраза в токенах на разных языках' },
    layer('0', title(`Фраза в токенах, ${label('o200k_base')}`), b0,
      el('p', { class: 'note', text: 'Каждый цветной кусок один токен. Точка означает пробел. Справа число токенов.' })),
    layer('1', title('Одна подпись на двух языках'), b1),
    layer('2', title('Пять языков'), el('div', { class: 'temp-row' }, el('span', { text: 'Словарь' }), encBtns), b2,
      el('p', { class: 'note', text: 'Знак ×2 значит, что одна буква занимает два токена.' })),
    layer('3', title('Сколько токенов в двух словарях'), compare,
      el('p', { class: 'note', text: 'Английской фразе в обоих словарях нужно 10 токенов. Остальным языкам новый словарь помог по-разному.' })));
  const show = (i) => setEnc(i === 2 ? 'cl100k_base' : 'o200k_base');
  setEnc('o200k_base');
  return { node, show };
}
