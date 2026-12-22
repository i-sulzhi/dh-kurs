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
const SVGNS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v);
  for (const c of kids.flat()) {
    if (typeof c === 'string' || typeof c === 'number') n.append(String(c));
    else if (c) n.append(c);
  }
  return n;
};
/** The first word of a sampled continuation (for counting how different the answers are). */
export const firstWord = (s) => s.trim().split(/[\s,.:;!?]+/)[0].toLowerCase();
/** A sampled answer cut by the length limit ends in an ellipsis. */
export const ending = (s) => (/[.!?]$/.test(s.trim()) ? s : `${s.trimEnd()}…`);
const pct = (p) => (p >= 0.1 ? `${Math.round(p * 100)}%` : p >= 0.001 ? `${(p * 100).toFixed(1).replace('.', ',')}%` : 'меньше 0,1%');
/** A token as the page shows it: a leading space is drawn as a dot, so that it is visible. */
/** What the ten shown pieces leave to the rest of the vocabulary. */
export const restOf10 = (P) => 1 - P.next.slice(0, 10).reduce((a, x) => a + x.p, 0);
export const showTok = (t) => t.replace(/^ /, '·').replace(/\n/g, '⏎');

function bars(list, n = 10, scale) {
  const top = list.slice(0, n);
  const max = scale || Math.max(...top.map((x) => x.p));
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
    // the model proposes pieces: find the longest of the top ten that your word starts with
    const hit = P.next.slice(0, 10).filter((x) => ` ${g}`.startsWith(x.tok)).sort((a, b) => b.tok.length - a.tok.length)[0];
    yours.textContent = hit
      ? `Ваше слово «${g}» начинается с куска «${showTok(hit.tok)}». Модель даёт этому куску ${pct(hit.p)}, и из него может выйти и ваше слово, и другие.`
      : `Ваше слово «${g}». Куска, с которого оно начинается, нет среди 10 самых вероятных у модели.`;
  };
  const sentence = (extra) => el('p', { class: 'lm-prompt' }, P.text, ' ', extra || el('span', { class: 'gap', text: '…' }));

  const s0 = layer('0', title('Какое слово будет дальше'), sentence(),
    el('div', { class: 'chips-pick' }, guesses.map((g) => {
      const b = el('button', { type: 'button', 'aria-pressed': 'false', text: g });
      b.addEventListener('click', () => pick(g, b));
      return b;
    })), yours);

  const s1 = layer('1', title(`Вероятности следующего куска у модели ${lm.name}`), sentence(),
    bars(P.next), el('p', { class: 'note', text: `Точка означает пробел, после стрелки слово, которое модель вероятнее всего сложит из куска. На остальные куски словаря вместе приходится ${pct(restOf10(P))}.` }));

  // the chain, step by step: the candidates of each step, the winner joins the sentence
  let k2 = 0;
  const grown = el('span', { class: 'grown' });
  const cand = el('ol', { class: 'pbars cand' });
  const stepInfo = el('p', { class: 'note', 'aria-live': 'polite' });
  const drawStep = () => {
    grown.replaceChildren(...P.chain.slice(0, k2).map((c, i) => el('span', { class: `gt${i === k2 - 1 ? ' new' : ''}`, text: c[0].tok })));
    if (k2 < P.chain.length) {
      const c = P.chain[k2];
      fill(cand, c.map((x, i) => el('li', { class: i === 0 ? 'right' : '' }, el('span', { class: 'tok', text: /^\p{P}+$/u.test(x.tok) ? `знак «${x.tok}»` : showTok(x.tok) }),
        el('span', { class: 'bar' }, el('i', { style: `width:${(100 * x.p).toFixed(1)}%` })), el('span', { class: 'p', text: pct(x.p) }))));
      stepInfo.textContent = `Шаг ${k2 + 1} из ${P.chain.length}. Показаны четыре самых вероятных куска. Здесь мы обошлись без жребия, модель берёт первый из них.`;
    } else {
      fill(cand);
      stepInfo.textContent = `Готово, ${P.chain.length} ${plural(P.chain.length, 'шаг', 'шага', 'шагов')}. Дальше мы модель не запускали, поэтому фраза обрывается. Полосы на каждом шаге в одном масштабе, от 0 до 100%.`;
    }
    stepBtn.disabled = k2 >= P.chain.length;
  };
  const stepBtn = el('button', { type: 'button', class: 'primary', text: 'Шаг', onclick: () => { k2 += 1; drawStep(); } });
  const again2 = el('button', { type: 'button', text: 'Заново', onclick: () => { k2 = 0; drawStep(); } });
  drawStep();
  const s2 = layer('2', title('Ответ складывается по одному куску'),
    el('p', { class: 'lm-sample' }, el('span', { class: 'pre', text: P.text }), grown),
    el('div', { class: 'train-row' }, stepBtn, again2), cand, stepInfo);

  // temperature: bars from the saved scores, and continuations the model really sampled
  const temps = Object.keys(P.samples); // as saved, "0.3" ... "1.5"
  let t = temps.find((x) => Number(x) === 1), k = 0;
  const tMax = Math.max(...temps.map((v) => P.next[0].pT[v])); // one scale for every temperature
  const tBars = el('div');
  const sample = el('p', { class: 'lm-sample', 'aria-live': 'polite' });
  const tBtns = el('div', { class: 'seg', role: 'group', 'aria-label': 'Температура' });
  const draw = () => {
    fill(tBars, bars(P.next.map((x) => ({ tok: x.tok, word: x.word, p: x.pT[t] })), 4, tMax));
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
    el('p', { class: 'note', text: `Каждый ответ модель действительно написала, поэтому при высокой температуре в них встречается бессмыслица. Для каждой температуры сохранено ${P.samples[temps[0]].length} ответов. Нажимайте «Ещё ответ» и сравните их.` }));

  // 4: forty saved answers per temperature, one square each, grouped by the first word
  const W = 320, rowH = 30, cell = 8, step = 10.4, x0 = 42;
  const grid = svg('svg', { viewBox: `0 0 ${W} ${temps.length * rowH + 4}`, class: 'divgrid', role: 'group', 'aria-label': 'Первые слова сорока ответов при каждой температуре, стрелки выбирают ответ' });
  const shown = el('p', { class: 'lm-sample', 'aria-live': 'polite', text: 'Нажмите на квадрат, чтобы прочитать ответ.' });
  const cells = temps.map(() => []);
  let at = null;
  temps.forEach((v, r) => {
    const words = P.samples[v].map(firstWord);
    const count = (w) => words.filter((x) => x === w).length;
    const order = words.map((w, i) => i).sort((a, b) => count(words[b]) - count(words[a]) || words[a].localeCompare(words[b]) || a - b);
    const top = words[order[0]], uniq = new Set(words).size;
    const y = 4 + r * rowH;
    grid.append(svg('text', { x: 0, y: y + 13, class: 'lbl' }, `T ${String(Number(v)).replace('.', ',')}`),
      svg('text', { x: W, y: y + 13, class: 'lbl', 'text-anchor': 'end' }, `${uniq} ${plural(uniq, 'разное', 'разных', 'разных')}`));
    order.forEach((i, k) => {
      const w = words[i], kind = w === top && count(w) > 1 ? 'top' : count(w) > 1 ? 'rep' : 'one';
      const d = svg('rect', { x: x0 + (k % 20) * step, y: y + Math.floor(k / 20) * step, width: cell, height: cell, rx: 1.5, class: `dv ${kind}` },
        svg('title', {}, w));
      const pick = () => {
        if (at) at.classList.remove('cur');
        at = d; d.classList.add('cur');
        shown.replaceChildren(el('span', { class: 'pre', text: P.text }), el('strong', { text: ending(P.samples[v][i]) }));
      };
      d.addEventListener('click', pick);
      cells[r].push({ d, pick });
      grid.append(d);
    });
  });
  // one tab stop: arrows walk the squares, row by row
  grid.setAttribute('tabindex', '0');
  grid.addEventListener('keydown', (e) => {
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    if (!at) { cells[0][0].pick(); return; }
    let r = 0, k = 0;
    cells.forEach((row, ri) => row.forEach((c, ki) => { if (c.d === at) { r = ri; k = ki; } }));
    // a row of forty answers is drawn as two lines of twenty: Down goes to the second line first
    if (d[0]) {
      const k2 = k + 20 * d[0];
      if (k2 >= 0 && k2 < cells[r].length) k = k2;
      else { const r2 = r + d[0]; if (r2 < 0 || r2 >= cells.length) return; r = r2; k = d[0] > 0 ? k % 20 : Math.min(cells[r].length - 1, 20 + (k % 20)); }
    } else k = Math.max(0, Math.min(cells[r].length - 1, k + d[1]));
    cells[r][k].pick();
  });
  const firstTop = (() => { const w = P.samples[temps[0]].map(firstWord); return w.sort((a, b) => w.filter((x) => x === b).length - w.filter((x) => x === a).length)[0]; })();
  const s4 = layer('4', title('Сорок ответов при каждой температуре'), grid,
    el('p', { class: 'note wlegend' }, el('span', {}, el('i', { class: 'sw dtop' }), ' самое частое первое слово '), el('span', {}, el('i', { class: 'sw drep' }), ' повторилось '), el('span', {}, el('i', { class: 'sw done' }), ' один раз')),
    shown,
    el('p', { class: 'note', text: `Квадрат это один ответ. Справа число разных первых слов. Сорок ответов это случайная выборка, поэтому доли в ней отличаются от вероятностей на прошлом рисунке. При температуре 0,3 чаще всего ответ начинается со слова «${firstTop}».` }));

  return { node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Как модель продолжает фразу' }, s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 2.2

/** Token premiums against English in the GPT-4 dictionary, same sentences in 200 languages (research L12). */
export const PREMIUM = [
  { lang: 'английский', x: 1 }, { lang: 'польский', x: 1.91 }, { lang: 'литовский', x: 2.21 },
  { lang: 'русский', x: 2.49 }, { lang: 'украинский', x: 3.0 }, { lang: 'белорусский', x: 3.55 },
];
/** Context window of the large models of 2026, tokens (research L34, L35). */
export const WINDOW = 1e6;

export function stage22({ tokens, lm }) {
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
    const split = tokens.samples.some((x) => x.pieces[id].groups.some((g) => g[1] > 1));
    redNote.textContent = split ? 'Буква в красной рамке занимает два токена.' : 'В этом словаре каждая буква целиком входит в токен. В старом словаре буквы «ў» и «Š» занимали по два токена.';
  };
  const redNote = el('p', { class: 'note' });
  for (const e of tokens.encodings) encBtns.append(el('button', { type: 'button', 'data-e': e.id, text: e.label, onclick: () => setEnc(e.id) }));

  // counts in both dictionaries: one row per language, the old count and the new one on one scale
  const [eOld, eNew] = ['cl100k_base', 'o200k_base'];
  const maxN = Math.max(...tokens.samples.flatMap((x) => Object.values(x.pieces).map((p) => p.count)));
  const pos = (n) => `${(100 * n / maxN).toFixed(1)}%`;
  const slope = el('div', { class: 'dumb' },
    el('p', { class: 'dumb-legend note' }, el('span', {}, el('i', { class: 'd old' }), ` ${label(eOld)} `), el('span', {}, el('i', { class: 'd new' }), ` ${label(eNew)}`)),
    tokens.samples.map((x) => {
      const a = x.pieces[eOld].count, b = x.pieces[eNew].count;
      return el('div', { class: 'dumb-row' }, el('span', { class: 'tok', text: x.lang }),
        el('span', { class: 'track' }, el('i', { class: 'link', style: `left:${pos(Math.min(a, b))};width:calc(${pos(Math.max(a, b))} - ${pos(Math.min(a, b))})` }),
          el('i', { class: 'd old', style: `left:${pos(a)}` }), el('i', { class: 'd new', style: `left:${pos(b)}` })),
        el('span', { class: 'p', text: a === b ? `${b}` : `${a} → ${b}` }));
    }));
  const fit = el('ol', { class: 'pbars fit' }, tokens.samples.map((x) => {
    const n = Math.floor(WINDOW / x.pieces[eNew].count), top = WINDOW / tokens.samples.find((y) => y.id === 'en').pieces[eNew].count;
    return el('li', {}, el('span', { class: 'tok', text: x.lang }), el('span', { class: 'bar' }, el('i', { style: `width:${(100 * n / top).toFixed(1)}%` })), el('span', { class: 'p', text: ru(n) }));
  }));

  const node = el('div', { class: 'stage', role: 'group', 'aria-label': 'Одна фраза в токенах на разных языках' },
    layer('0', title('Фраза из раздела 2.1 в токенах модели Qwen3'),
      el('p', { class: 'toks big' }, lm.prompts.find((p) => p.id === 'arch').promptTokens.map((t, i) => el('span', { class: `tk c${i % 4}${t.trim().length > 1 ? ' whole' : ''}`, text: showTok(t) }))),
      el('p', { class: 'note', text: 'Каждый цветной кусок один токен, точка означает пробел. Частые куски вроде «олог» и «атель» целые, редкое начало слова «Археолог» рассыпалось на буквы.' })),
    layer('1', title(`Подпись к пластине, ${label('o200k_base')}`), b1),
    layer('2', title('Одна подпись на разных языках'), el('div', { class: 'temp-row' }, el('span', { text: 'Словарь' }), encBtns), b2,
      redNote,
      el('p', { class: 's-title', text: 'Во сколько раз больше токенов, чем у английского, в среднем по многим предложениям' }),
      el('div', { class: 'premium' }, PREMIUM.map((r) => el('div', { class: 'prem-row' }, el('span', { class: 'tok', text: r.lang }),
        el('span', { class: 'units' }, Array.from({ length: Math.ceil(r.x) }, (_, i) => el('i', { style: `width:${(Math.min(1, r.x - i) * 100 / 4).toFixed(2)}%` }))),
        el('span', { class: 'p', text: `×${ru(r.x, 2).replace(/,?0+$/, '')}` })))),
      el('p', { class: 'note', text: 'Это измерение для старого словаря GPT-4. В новом словаре русский стал намного дешевле, поэтому в нём порядок языков другой.' })),
    layer('3', title('Сколько токенов в старом и новом словаре'), slope,
      el('p', { class: 's-title', text: `Сколько таких подписей поместится в окно в ${ru(WINDOW)} токенов, ${label(eNew)}` }), fit));
  const show = () => setEnc('o200k_base');
  setEnc('o200k_base');
  return { node, show };
}

// ---------------------------------------------------------------- 2.3

/** Volumes of the Harvard collection and tokens per volume (research L58), training sets (L1, L4). */
export const LIBRARY = { volumes: 983004, tokens: 242e9, llama3: 15e12, llama4: 30e12 };
export const volumesFor = (tokens) => tokens / (LIBRARY.tokens / LIBRARY.volumes);
const ru = (x, d = 0) => x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });

/** Court rulings and agreements on training data (research L53-L56, L59), for the 2.3 timeline. */
export const COURTS = [
  { date: 2025.47, label: 'июнь 2025', who: 'Судья в США, дело против Anthropic', kind: 'mixed', text: 'Обучать на купленных книгах законно, собирать библиотеку из пиратских копий нет.', row: 'L53' },
  { date: 2025.48, label: 'июнь 2025', who: 'Другой судья в США, дело против Meta', kind: 'mixed', text: 'Авторы проиграли, потому что не доказали ущерба. Судья подчеркнул, что законным такое обучение это не делает.', row: 'L55' },
  { date: 2025.86, label: 'ноябрь 2025', who: 'Суд в Мюнхене, дело против OpenAI', kind: 'no', text: 'Модель запомнила тексты песен и выдавала их. Это нарушение авторского права.', row: 'L56' },
  { date: 2025.97, label: 'декабрь 2025', who: 'Национальная библиотека Норвегии', kind: 'pay', text: 'С 2026 года платит правообладателям 45 миллионов крон в год за обучение норвежских моделей.', row: 'L59' },
  { date: 2026.55, label: 'июль 2026', who: 'Суд утвердил соглашение Anthropic с авторами', kind: 'pay', text: '1,5 миллиарда долларов, около 3000 долларов за книгу.', row: 'L54' },
];
/** Models for one's own language (research L68, L70). */
export const NATIONAL = [
  { name: 'Литовские модели Neurotechnology', year: 2024, row: 'L68' },
  { name: 'EuroLLM, все 24 официальных языка Евросоюза', year: 2025, row: 'L70' },
];

export function stage23({ langs }) {
  // 0. one square is one Harvard collection (about a million volumes); Llama 3 or Llama 4
  const squares = el('div', { class: 'vol-grid', 'aria-hidden': 'true' });
  const volNote = el('p', { class: 'note', 'aria-live': 'polite' });
  const volTitle = el('p', { class: 's-title' });
  const segV = el('div', { class: 'seg', role: 'group', 'aria-label': 'Обучающий набор' });
  const drawVol = (key) => {
    const tokens = LIBRARY[key], n = Math.round(volumesFor(tokens) / LIBRARY.volumes), mln = Math.round(volumesFor(tokens) / 1e6);
    squares.replaceChildren(...Array.from({ length: n }, (_, i) => el('i', { class: i === 0 ? 'one' : '' })));
    squares.classList.add('dense'); // the same squares for both sets, so the sizes compare
    volTitle.textContent = `Что прочитала модель ${key === 'llama3' ? 'Llama 3' : 'Llama 4'} компании Meta, ${ru(tokens / 1e12)} триллионов токенов`;
    volNote.replaceChildren(el('span', { class: 'sw one' }), ` Один квадрат это ${ru(LIBRARY.volumes)} ${plural(LIBRARY.volumes, 'том', 'тома', 'томов')} старых книг из библиотек Гарварда, оцифрованных Google, в среднем по ${ru(Math.round(LIBRARY.tokens / LIBRARY.volumes / 1000))} тысяч токенов на том. Набор равен ${n} ${plural(n, 'такому собранию', 'таким собраниям', 'таким собраниям')}, это около ${mln} ${plural(mln, 'миллиона', 'миллионов', 'миллионов')} томов.`);
    for (const b of segV.children) b.setAttribute('aria-pressed', String(b.dataset.k === key));
  };
  for (const [k, t] of [['llama3', 'Llama 3'], ['llama4', 'Llama 4']]) segV.append(el('button', { type: 'button', 'data-k': k, text: t, onclick: () => drawVol(k) }));
  drawVol('llama3');
  const s0 = layer('0', volTitle, segV, squares, volNote);

  // 1. from the crawl to a training set: equal steps, no invented quantities (research L2, L5)
  const steps = [
    ['Обход интернета', 'программа сохраняет миллиарды страниц'],
    ['Только текст', 'убирают меню, рекламу и разметку'],
    ['Нужный язык', 'программа определяет язык страницы'],
    ['Без повторов', 'одинаковое оставляют один раз'],
    ['Отбор качества', 'убирают плохие тексты'],
    ['Готовый набор', 'например FineWeb, 15 триллионов английских токенов из 96 обходов'],
  ];
  const s1 = layer('1', title('Как из обхода интернета делают обучающий набор'),
    el('ol', { class: 'pipe' }, steps.map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t })))),
    el('p', { class: 'note', text: 'Схема по описаниям набора FineWeb и набора для модели Llama 3. Llama 3 ещё выбрасывает сайты, где много сведений о людях.' }));

  // 2. language shares of one crawl (data-sources/common-crawl), with a ×100 zoom for small languages
  const max = Math.max(...langs.langs.map((l) => l.pct));
  const share = (p) => (p >= 1 ? ru(p, 1) : p >= 0.1 ? ru(p, 2) : ru(p, 3));
  let zoom = 1;
  const list = el('ol', { class: 'pbars langs' });
  const zoomNote = el('p', { class: 'note', 'aria-live': 'polite' });
  const drawLangs = () => { zoomNote.textContent = zoom > 1 ? 'В увеличенном виде полосы с разрывом длиннее рисунка и обрезаны. Сравнивайте проценты справа.' : ''; fill(list, langs.langs.map((l) => {
    const w = 100 * zoom * l.pct / max;
    return el('li', { class: w > 100 ? 'cut' : '' }, el('span', { class: 'tok', text: l.name }),
      el('span', { class: 'bar' }, el('i', { style: `width:${Math.min(100, w).toFixed(3)}%` })), el('span', { class: 'p', text: `${share(l.pct)}%` }));
  })) };
  const zoomBtn = el('button', { type: 'button', text: 'Увеличить в 100 раз', 'aria-pressed': 'false', onclick: () => { zoom = zoom === 1 ? 100 : 1; zoomBtn.setAttribute('aria-pressed', String(zoom > 1)); zoomBtn.textContent = zoom > 1 ? 'Обычный масштаб' : 'Увеличить в 100 раз'; drawLangs(); } });
  drawLangs();
  const ratio = Math.round(langs.langs[0].pct / langs.langs.find((l) => l.id === 'bel').pct / 100) * 100;
  const s2 = layer('2', title('Доля страниц по языкам в архиве интернета Common Crawl, ноябрь 2026'), el('div', { class: 'train-row' }, zoomBtn), list, zoomNote,
    el('p', { class: 'note', text: `Английских страниц в ${ru(ratio)} раз больше, чем белорусских. Язык страниц определён автоматически.` }),
    el('p', { class: 's-title', text: 'Модели для своих языков' }),
    el('ul', { class: 'nat' }, NATIONAL.map((m) => el('li', {}, el('strong', { text: String(m.year) }), ` ${m.name}`))));

  // 3. rulings and agreements on a time line (research L53-L56, L59, L57)
  const s3 = layer('3', title('Суды и соглашения о книгах для обучения'),
    el('ol', { class: 'tlv' }, COURTS.map((c) => el('li', { class: c.kind }, el('span', { class: 'when', text: c.label }), el('i', { class: 'dot' }),
      el('span', { class: 'what' }, el('strong', { text: c.who }), el('span', { text: c.text }))))),
    el('p', { class: 'note wlegend' }, el('span', {}, el('i', { class: 'sw no' }), ' нарушение '),
      el('span', {}, el('i', { class: 'sw mixed' }), ' с оговорками '), el('span', {}, el('i', { class: 'sw pay' }), ' платят ')),
    el('p', { class: 'note', text: 'Общего правила пока нет. Есть и открытые собрания текстов без авторских прав или под открытыми лицензиями, например Common Corpus.' }));

  // 4. models of the past (research L61-L63): what each one read and what it cannot know
  const yrs = [1800, 2000];
  const x = (y) => `${(100 * (y - yrs[0]) / (yrs[1] - yrs[0])).toFixed(2)}%`;
  const row = (label, from, to) => el('div', { class: 'tl-row' }, el('span', { class: 'tl-label', text: label }),
    el('span', { class: 'tl-track' }, el('i', { class: from === null ? 'fade' : '', style: `left:${x(from ?? yrs[0])};width:calc(${x(to)} - ${x(from ?? yrs[0])})` }),
      el('span', { class: 'tl-unknown', style: `left:${x(to)};width:calc(100% - ${x(to)})` })));
  const s4 = layer('4', title('Модели прошлого и годы их текстов'),
    el('div', { class: 'timeline-m' },
      row('Wieszcz-XIX', 1800, 1918),
      RANKE.map((y) => row(`Ranke до ${y}`, null, y)),
      el('div', { class: 'tl-axis' }, [1800, 1850, 1900, 1950, 2000].map((y, k, a) => el('span', { class: k === a.length - 1 ? 'last' : '', style: `left:${x(y)}`, text: String(y) })))),
    el('p', { class: 'note wlegend' }, el('span', {}, el('i', { class: 'sw read' }), ' годы прочитанных текстов '), el('span', {}, el('i', { class: 'sw unk' }), ' модель об этом не знает')),
    el('p', { class: 'note', text: 'Польская Wieszcz-XIX училась на текстах 1800–1918 годов. Авторы Wieszcz-XIX и Ranke предупреждают, что их модели повторяют предрассудки эпохи, например антисемитизм.' }));

  return { node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Из чего состоит библиотека модели' }, s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 2.4

export const TRAIN_STEPS = 5000;
/** Knowledge cutoffs of the Ranke models (research L61). */
export const RANKE = [1913, 1929, 1933, 1939, 1946];
export const CHECKPOINTS = [0, 300, 1000, 2000, 5000];
const START = 'цифровая копия';

/** Text and parameters of real models (research rows in `row`) and of our tiny model. */
export const SCALE = (model, lm) => ({
  tokens: [
    { name: 'наша модель, буквы', v: model.data.length, ours: true },
    { name: 'Wieszcz-XIX', v: 6.75e9, row: 'L63' },
    { name: 'Ranke', v: 80e9, row: 'L61' },
    { name: 'книги Гарварда', v: LIBRARY.tokens, row: 'L58' },
    { name: 'Common Corpus', v: 2e12, row: 'L57' },
    { name: 'Llama 3', v: LIBRARY.llama3, row: 'L1' },
    { name: 'Llama 4', v: LIBRARY.llama4, row: 'L4' },
  ],
  params: [
    { name: 'наша модель', v: model.params, ours: true },
    { name: 'Qwen3 0,6B', v: lm.params },
    { name: 'InstructGPT', v: 1.3e9, row: 'L16' },
    { name: 'Qwen3 1,7B', v: 1.7e9 },
    { name: 'Ranke', v: 4e9, row: 'L61' },
    { name: 'GPT-3', v: 175e9, row: 'L16' },
  ],
});
/** A big number in words: 16 тыс., 1,3 млрд, 15 трлн. */
/** Powers of ten in words, for "about N times more". */
export const POW_WORDS = { 3: 'тысячу', 4: 'десять тысяч', 5: 'сто тысяч', 6: 'миллион', 7: 'десять миллионов', 8: 'сто миллионов', 9: 'миллиард', 10: 'десять миллиардов' };
export const big = (v) => (v >= 1e12 ? `${ru(v / 1e12, v < 1e13 ? 1 : 0)} трлн` : v >= 1e9 ? `${ru(v / 1e9, v < 1e10 ? 1 : 0)} млрд` : v >= 1e6 ? `${ru(v / 1e6, v < 1e7 ? 1 : 0)} млн` : `${ru(v / 1e3)} тыс.`);

export function stage24({ makeModel, lm }) {
  const model = makeModel();
  const before = model.sample(START, 50);
  const letters = (p, mark, scale) => {
    const top = Array.from(p, (v, i) => ({ tok: ALPH[i] === ' ' ? 'пробел' : ALPH[i], p: v, i })).sort((a, b) => b.p - a.p).slice(0, 5);
    if (mark !== undefined && !top.some((t) => t.i === mark)) top[4] = { tok: ALPH[mark], p: p[mark], i: mark };
    return el('ol', { class: 'pbars' }, top.map((t) => el('li', { class: t.i === mark ? 'right' : '' },
      el('span', { class: 'tok', text: t.tok }), el('span', { class: 'bar' }, el('i', { style: `width:${(100 * t.p / (scale || top[0].p)).toFixed(1)}%` })),
      el('span', { class: 'p', text: pct(t.p) }))));
  };
  const ALPH = model.alphabet;

  const s0 = layer('0', title('Что пишет модель до обучения'),
    el('p', { class: 'lm-sample' }, el('span', { class: 'pre', text: START }), el('strong', { text: before.slice(START.length) })),
    el('p', { class: 'note', text: `${ru(model.params)} параметров, пока это случайные числа. Модель читает по буквам, в её алфавите ${ALPH.length} знаков.` }));

  // one step: the same example before and after one correction, on a copy of the model
  const ctx = 'плас', right = ALPH.indexOf('т');
  const copy = model.copy();
  const pBefore = copy.probs(ctx);
  copy.update([[copy.context(ctx), right]], 0.5 / 32); // the share of one example in a training step
  const pAfter = copy.probs(ctx);
  const shared = Math.max(...pBefore, ...pAfter); // one scale before and after the step
  const s1 = layer('1', title('Один шаг обучения'),
    el('p', { class: 'lm-prompt small' }, 'плас', el('span', { class: 'gap', text: 'т' })),
    el('div', { class: 's-grid2' },
      el('div', {}, el('p', { class: 'q', text: 'До шага' }), letters(pBefore, right, shared)),
      el('div', {}, el('p', { class: 'q', text: 'После шага' }), letters(pAfter, right, shared))),
    el('p', { class: 'note', text: `Правильная буква «т» выделена. После одного шага её вероятность выросла с ${pct(pBefore[right])} до ${pct(pAfter[right])}. Шаг маленький, поэтому их нужны тысячи.` }));

  // training, in chunks of up to 100 steps so that the page stays responsive (setTimeout keeps
  // going in a background tab, where requestAnimationFrame stops)
  const W = 300, H = 120;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const chart = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'curve', role: 'img', 'aria-label': 'Из скольких знаков модель выбирает, по шагам обучения' });
  const line = svgEl('polyline', { points: '', fill: 'none' });
  const yTop = Math.max(ALPH.length, model.evaluate().choose) + 1; // the untrained model can be a little worse than random
  const yOf = (c) => H - (H - 16) * (c / yTop);
  function yOfTop() { return yOf(ALPH.length); }
  const label = (x, y, t, anchor) => { const n = svgEl('text', { x, y, 'text-anchor': anchor || 'start' }); n.textContent = t; return n; };
  chart.append(svgEl('line', { x1: 0, y1: H, x2: W, y2: H, class: 'axis' }), svgEl('line', { x1: 0, y1: yOfTop(), x2: W, y2: yOfTop(), class: 'axis dash' }),
    label(2, yOfTop() - 3, `${ALPH.length} знаков, наугад`), label(W, H - 4, 'шаги обучения', 'end'), label(2, yOf(6) - 3, '6 знаков'), svgEl('line', { x1: 0, y1: yOf(6), x2: W, y2: yOf(6), class: 'axis dash' }), line);
  const pts = [];
  const readout = el('p', { class: 'readout-l', 'aria-live': 'polite' });
  const samples = el('ol', { class: 'ckpts' });
  const addPoint = () => {
    const e = model.evaluate();
    pts.push([model.steps, e.choose]);
    line.setAttribute('points', pts.map(([s, c]) => `${(W * s / TRAIN_STEPS).toFixed(1)},${yOf(c).toFixed(1)}`).join(' '));
    readout.textContent = model.steps === 0
      ? `Шаг 0 из ${ru(TRAIN_STEPS)}. Модель гадает наугад, почти из всех ${ALPH.length} знаков.`
      : `Шаг ${ru(model.steps)} из ${ru(TRAIN_STEPS)}. Модель выбирает примерно из ${Math.round(e.choose)} ${plural(Math.round(e.choose), 'знака', 'знаков', 'знаков')}.`;
    if (CHECKPOINTS.includes(model.steps)) {
      samples.append(el('li', {}, el('span', { class: 'pw', text: `шаг ${ru(model.steps)}` }), ' ',
        el('span', { class: 'pre', text: START }), model.sample(START, 50).slice(START.length)));
    }
  };
  addPoint();
  let running = false, timer = 0;
  const btn = el('button', { type: 'button', class: 'primary', text: 'Учить' });
  const tick = () => {
    timer = 0;
    if (!running) return;
    const next = Math.min(TRAIN_STEPS, model.steps + 100);
    const stop = CHECKPOINTS.find((c) => c > model.steps && c <= next) || next;
    model.train(stop - model.steps);
    addPoint();
    if (model.steps >= TRAIN_STEPS) { running = false; btn.textContent = 'Учить заново'; finish(); return; }
    timer = setTimeout(tick, 150); // slow enough to follow the line, about 10 seconds in all
  };
  btn.addEventListener('click', () => {
    if (!running && model.steps >= TRAIN_STEPS) { model.reset(); pts.length = 0; samples.replaceChildren(); result.textContent = 'Обучение началось заново.'; addPoint(); }
    running = !running;
    btn.textContent = running ? 'Пауза' : 'Учить дальше';
    clearTimeout(timer);
    if (running) timer = setTimeout(tick, 0);
  });
  const result = el('p', { class: 'note', text: 'Нажмите «Учить», чтобы увидеть, что получится.' });
  const s2 = layer('2', title('Тысячи шагов обучения'), el('div', { class: 'train-row' }, btn, readout), chart, samples, result,
    el('p', { class: 'note', text: 'Чем ниже линия, тем увереннее модель угадывает следующую букву. Проверяем её на том же тексте первой лекции, на котором она учится.' }));

  // 3: the scale ladder, our model against real ones (research rows named in SCALE)
  const scale = SCALE(model, lm);
  const ladder = el('ol', { class: 'ladder' });
  const segL = el('div', { class: 'seg', role: 'group', 'aria-label': 'Что сравнить' });
  const drawLadder = (key) => {
    const rows = scale[key], hi = Math.log10(Math.max(...rows.map((r) => r.v))), lo = Math.log10(Math.min(...rows.map((r) => r.v))) - 0.5;
    fill(ladder, rows.map((r) => el('li', { class: r.ours ? 'ours' : '' }, el('span', { class: 'tok', text: r.name }),
      el('span', { class: 'bar' }, el('i', { style: `width:${(100 * (Math.log10(r.v) - lo) / (hi - lo)).toFixed(1)}%` })),
      el('span', { class: 'p', text: big(r.v) }))));
    for (const b of segL.children) b.setAttribute('aria-pressed', String(b.dataset.k === key));
    const ours = rows.find((r) => r.ours).v, other = key === 'tokens' ? rows.find((r) => r.name === 'Llama 3') : rows.find((r) => r.name === 'Qwen3 0,6B');
    const word = POW_WORDS[Math.round(Math.log10(other.v / ours))];
    ladderSay.textContent = `${other.name} ${key === 'tokens' ? 'прочитала текста' : 'имеет параметров'} примерно в ${word} раз больше нашей модели. Длину полос мы сжали, иначе нашу модель не было бы видно, поэтому сравнивайте числа.${key === 'tokens' ? ' Нашу модель мы считаем в буквах, остальные в токенах, а в токене обычно несколько букв.' : ''}`;
  };
  const ladderSay = el('p', { class: 'note', 'aria-live': 'polite' });
  for (const [k, t] of [['tokens', 'Сколько текста'], ['params', 'Сколько параметров']]) segL.append(el('button', { type: 'button', 'data-k': k, text: t, onclick: () => drawLadder(k) }));
  drawLadder('tokens');
  const s3 = layer('3', title('Наша модель и большие модели'), segL, ladder,
    ladderSay);
  function finish() {
    const e = model.evaluate();
    result.textContent = `После ${ru(TRAIN_STEPS)} шагов модель выбирает примерно из ${Math.round(e.choose)} ${plural(Math.round(e.choose), 'знака', 'знаков', 'знаков')}. Слова похожи на русские, смысла в них нет. Модель запомнила, какие буквы стоят рядом, и только.`;
  }

  return { node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Маленькая модель учится на тексте первой лекции' }, s0, s1, s2, s3), model };
}
