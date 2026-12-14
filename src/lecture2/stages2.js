/**
 * Stages of lecture 2, sections 2.5-2.8. Drawn from saved runs: runs-data.js
 * (tools/wsl/lecture2_runs.py: attention, word points, answers of three models, references)
 * and agent-data.js (tools/wsl/agent_run.py: a real agent run against Wikidata and Commons).
 * Facts from docs/research-lecture-2.md are named by their rows.
 */

import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';

const layer = (on, ...kids) => el('div', { class: 'layer-s', 'data-on': on }, ...kids);
const title = (text) => el('p', { class: 's-title', text });
const ru = (x, d = 0) => x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
const SVGNS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
};

// ---------------------------------------------------------------- 2.5

/** The groups the lecture gives the words (the model was not told them). */
export const GROUPS = [
  ['музей', 'галерея', 'выставка', 'экспонат'],
  ['архив', 'библиотека', 'рукопись', 'летопись'],
  ['раскопки', 'археолог', 'курган', 'керамика'],
  ['икона', 'фреска', 'собор', 'монастырь'],
  ['фотография', 'негатив', 'объектив', 'снимок'],
];
export const groupOf = (w) => GROUPS.findIndex((g) => g.includes(w));

/** Nearest words by the model's cosine similarity. */
export function neighbours(points, word, n = 3) {
  const i = points.words.indexOf(word);
  return points.words.map((w, j) => ({ w, s: points.sim[i][j] })).filter((x) => x.w !== word)
    .sort((a, b) => b.s - a.s).slice(0, n);
}

/** Share of a group's nearest neighbour that falls in the same group (how well the map sorts). */
export function sameGroupShare(points) {
  const hits = points.words.filter((w) => groupOf(neighbours(points, w, 1)[0].w) === groupOf(w)).length;
  return { hits, of: points.words.length };
}

/** Attention of one word to the earlier words, in one layer, strongest first. */
export function attentionOf(att, layerIx, wordIx) {
  return att.layers[layerIx][wordIx].map((a, j) => ({ j, w: att.words[j], a })).filter((x) => x.j < wordIx)
    .sort((a, b) => b.a - a.a);
}

/** The layer where a word looks most at a given earlier word. */
export function strongestLayer(att, wordIx, targetIx) {
  let best = 0;
  att.layers.forEach((L, k) => { if (L[wordIx][targetIx] > att.layers[best][wordIx][targetIx]) best = k; });
  return best;
}

const bare = (w) => w.replace(/[.,]/g, '');

export function stage25({ runs }) {
  const P = runs.points, A = runs.attention;
  // 0, 1: the map of words
  const W = 320, H = 290, pad = 34;
  const yMax = H - 44; // room below for labels pushed down
  const xs = P.xy.map((p) => p[0]), ys = P.xy.map((p) => p[1]);
  const sx = (x) => pad + (W - 2 * pad) * (x - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs));
  const sy = (y) => pad / 2 + (yMax - pad / 2) * (y - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys));
  const map = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'wmap', role: 'img', 'aria-label': 'Слова как точки, расставленные моделью' });
  // labels that would overlap are moved down, one line at a time
  const placed = [];
  // each label is a box [left, right] beside its dot (to the left near the right edge)
  const boxes = P.words.map((w, i) => {
    const x = sx(P.xy[i][0]), wd = 6.6 * w.length + 4, end = x + 6 + wd > W;
    return { i, x, y: sy(P.xy[i][1]), end, l: end ? x - 6 - wd : x + 6, r: end ? x - 6 : x + 6 + wd };
  });
  const labelDy = boxes.slice().sort((p, q) => p.y - q.y).reduce((acc, p) => {
    let dy = 4;
    while (placed.some((q) => p.l < q.r && q.l < p.r && Math.abs(q.ly - (p.y + dy)) < 13)) dy += 13;
    placed.push({ l: p.l, r: p.r, ly: p.y + dy });
    acc[p.i] = dy;
    return acc;
  }, []);
  const dots = P.words.map((w, i) => {
    const g = svg('g', { class: `wpt g${groupOf(w)}`, transform: `translate(${sx(P.xy[i][0]).toFixed(1)},${sy(P.xy[i][1]).toFixed(1)})`, tabindex: '0', role: 'button', 'aria-label': w });
    if (labelDy[i] !== 4) g.append(svg('line', { x1: 0, y1: 0, x2: boxes[i].end ? -6 : 6, y2: labelDy[i] - 4, class: 'lead' }));
    g.append(svg('circle', { r: 4 }), svg('text', { x: boxes[i].end ? -6 : 6, y: labelDy[i], 'text-anchor': boxes[i].end ? 'end' : 'start' }, w));
    g.addEventListener('click', () => pickWord(w));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickWord(w); } });
    map.append(g);
    return g;
  });
  const legend = el('p', { class: 'note wlegend' }, GROUPS.map((g, i) => el('span', {}, el('i', { class: `sw g${i}` }), ` ${g[0]}, ${g[1]}… `)));

  const nb = el('ol', { class: 'pbars nb' });
  const nbSay = el('p', { class: 'note', 'aria-live': 'polite' });
  const pickWord = (w) => {
    for (const b of chips.children) b.setAttribute('aria-pressed', String(b.textContent === w));
    dots.forEach((d, i) => d.classList.toggle('dim', P.words[i] !== w && !neighbours(P, w).some((n) => n.w === P.words[i])));
    const list = neighbours(P, w, 3);
    fill(nb, list.map((x) => el('li', { class: groupOf(x.w) === groupOf(w) ? 'right' : '' },
      el('span', { class: 'tok', text: x.w }), el('span', { class: 'bar' }, el('i', { style: `width:${Math.max(2, 100 * x.s / list[0].s).toFixed(1)}%` })),
      el('span', { class: 'p', text: ru(x.s, 2) }))));
    const same = list.filter((x) => groupOf(x.w) === groupOf(w)).length;
    nbSay.textContent = `Из трёх ближайших слов ${same} из той же группы, что и «${w}». Сходство меряется от −1 до 1. У этой модели оно и у близких слов невелико, поэтому смотрите на порядок соседей.`;
  };
  const chips = el('div', { class: 'chips' }, ['рукопись', 'икона', 'музей', 'курган', 'негатив'].map((w) =>
    el('button', { type: 'button', class: 'chip', text: w, onclick: () => pickWord(w) })));
  const nbBox = el('div', { class: 'nb-box' }, el('p', { class: 'note', text: 'Нажмите на любое слово на карте или на кнопку.' }), chips, nb, nbSay);
  const s0 = layer('0,1', title('Слова как точки'), map, legend, nbBox,
    el('p', { class: 'note map-note', text: `Положение слов посчитала модель Qwen3 1,7B, цвета групп выбрали мы. Пространство из ${ru(P.dims)} осей сжато до двух.` }));

  // 2, 3: attention in the Corinth label
  const city = A.words.findIndex((w) => bare(w) === 'Город');
  const corinth = A.words.findIndex((w) => bare(w).startsWith('Коринф'));
  const best = strongestLayer(A, city, corinth);
  let cur = { L: best, w: city };
  const sentence = el('p', { class: 'att-text' });
  const att = el('ol', { class: 'pbars att' });
  const attSay = el('p', { class: 'note', 'aria-live': 'polite' });
  const slider = el('input', { type: 'range', min: '1', max: String(A.layers.length), value: String(best + 1), 'aria-label': 'Слой модели' });
  const layerOut = el('span', { class: 'note' });
  const draw = () => {
    const list = attentionOf(A, cur.L, cur.w);
    const max = list.length ? list[0].a : 1;
    fill(sentence, A.words.flatMap((w, j) => {
      const a = j < cur.w ? A.layers[cur.L][cur.w][j] : 0;
      const b = el('button', { type: 'button', class: `aw${j === cur.w ? ' me' : ''}${j > cur.w ? ' later' : ''}`, text: w,
        style: j < cur.w ? `--a:${(a / max).toFixed(3)}` : null, onclick: () => { if (j > 0) { cur.w = j; draw(); } } });
      return [b, ' '];
    }));
    fill(att, list.slice(0, 3).map((x) => el('li', {}, el('span', { class: 'tok', text: bare(x.w) }),
      el('span', { class: 'bar' }, el('i', { style: `width:${(100 * x.a / max).toFixed(1)}%` })),
      el('span', { class: 'p', text: `${Math.round(100 * x.a)}%` }))));
    layerOut.textContent = ` слой ${cur.L + 1} из ${A.layers.length}`;
    attSay.textContent = cur.w === 0 ? 'Первому слову смотреть не на что.' : `Слово «${bare(A.words[cur.w])}» в слое ${cur.L + 1} больше всего смотрит на «${bare(list[0].w)}».`;
  };
  slider.addEventListener('input', () => { cur.L = Number(slider.value) - 1; draw(); });
  draw();
  const s2 = layer('2,3', title('Внимание в подписи к сосуду'), sentence,
    el('div', { class: 'att-ctl' }, slider, layerOut), att, attSay,
    el('p', { class: 'note', text: `Нажмите на слово, чтобы увидеть, куда оно смотрит. Внимание показано средним по ${A.heads} головам слоя. Первый токен любого текста получает большую долю внимания почти независимо от смысла, поэтому мы его не учитываем и считаем доли без него.` }));

  return {
    node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Слова как точки и внимание модели' }, s0, s2),
    show(i) {
      if (i === 1 && !chips.querySelector('[aria-pressed="true"]')) pickWord('рукопись');
      if (i === 0) { dots.forEach((d) => d.classList.remove('dim')); for (const b of chips.children) b.setAttribute('aria-pressed', 'false'); }
      if (i === 2) { cur = { L: best, w: city }; slider.value = String(best + 1); draw(); }
    },
  };
}

// ---------------------------------------------------------------- 2.6

/** First n sentences of a text (for long answers), with an ellipsis when cut. */
export function firstSentences(s, n) {
  const parts = s.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["»)]?\s*/g) || [s];
  const cut = parts.slice(0, n).join('').trim();
  return cut.length < s.replace(/\s+/g, ' ').trim().length ? `${cut} …` : cut;
}

/** Markdown of a chat answer as plain text: no **, no #, list marks kept. */
export const plain = (s) => s.replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim();

export function stage26({ runs }) {
  const Q = runs.question, Ans = runs.answers;
  const q = () => el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос' }), Q);
  const box = (cls, who, text, full) => el('div', { class: `chat-a ${cls}` }, el('span', { class: 'who', text: who }), el('p', { text }),
    full && full !== text ? el('details', { class: 'full' }, el('summary', { text: 'Весь ответ' }), el('p', { text: full })) : null);
  const s0 = layer('0', title('Базовая модель продолжает текст'), q(), box('base', 'Qwen3 1,7B, базовая', firstSentences(plain(Ans.base.text), 5)),
    el('p', { class: 'note', text: 'Базовая модель не знает, что её спросили. Она продолжает документ, в котором встретился такой вопрос.' }));
  const s1 = layer('1', title('Ассистент отвечает'), q(), box('chat', 'Qwen3 1,7B, ассистент', firstSentences(plain(Ans.chat.text), 6), plain(Ans.chat.text)),
    el('p', { class: 'note', text: 'Та же модель после дообучения на диалогах. Ответ построен как ответ, с определением и списком.' }));
  const thinkWords = Ans.think.thinking.split(/\s+/).filter(Boolean).length;
  const s2 = layer('2', title('Модель рассуждает перед ответом'), q(),
    el('details', { class: 'chat-a think' }, el('summary', { text: `Рассуждение, ${thinkWords} ${plural(thinkWords, 'слово', 'слова', 'слов')}` }), el('p', { text: plain(Ans.think.thinking) })),
    box('chat', 'Ответ после рассуждения', firstSentences(plain(Ans.think.text), 6), plain(Ans.think.text)),
    el('p', { class: 'note', text: 'Рассуждение тоже текст, который модель пишет по кускам. Его можно прочитать, но это не отчёт о том, как модель на самом деле считала.' }));
  const stages = [
    ['Предобучение', 'Угадывать следующий кусок на триллионах токенов', 'базовая модель'],
    ['Дообучение на диалогах', 'Примеры хороших ответов, оценки людей или принципы', 'ассистент'],
    ['Обучение на задачах с проверяемым ответом', 'Награда за верный итог в математике, коде, головоломках', 'рассуждающая модель'],
  ];
  const s3 = layer('3', title('Три этапа обучения'),
    el('ol', { class: 'train-stages' }, stages.map(([h, t, r]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }), el('em', { text: `→ ${r}` })))),
    el('p', { class: 'note', text: 'Почти все знания модель получает на первом этапе. Следующие этапы меняют то, как она ими пользуется.' }));
  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Ответы трёх видов модели на один вопрос' }, s0, s1, s2, s3) };
}

// ---------------------------------------------------------------- 2.7

/** One tool call as the page shows it: name(arguments). */
export const callText = (c) => `${c.name}(${Object.values(c.arguments).map((v) => `"${v}"`).join(', ')})`;

/** The result of a call, shortened for the stage. */
export function resultText(r) {
  const s = JSON.stringify(r, null, 1).replace(/^\[|\]$|^\{|\}$/g, '').replace(/[{}[\]"]/g, '').replace(/\n\s*\n/g, '\n');
  // one paragraph, every field kept: the student must see what the tool returned
  return s.split('\n').map((x) => x.trim().replace(/,$/, '')).filter(Boolean).join('; ');
}

/** METR 50% time horizons with 95% intervals, in hours (research rows L30-L32). */
export const HORIZON = [
  { model: 'Claude 3.7 Sonnet', date: 2025.2, h: 50 / 60 },
  { model: 'Claude Opus 4.5', date: 2025.9, h: 320 / 60, lo: 170 / 60, hi: 729 / 60 },
  { model: 'Claude Opus 5.5', date: 2026.85, h: 39, lo: 12, hi: 1253 },
  { model: 'GPT-6 Astra', date: 2026.88, h: 40, lo: 13, hi: 2645 },
];

export function stage27({ agent, agentOne }) {
  // 0: the loop
  const loop = el('ol', { class: 'loop' },
    el('li', {}, el('strong', { text: 'Модель' }), el('span', { text: 'читает задачу и всё, что уже произошло, и пишет следующий шаг' })),
    el('li', {}, el('strong', { text: 'Вызов инструмента' }), el('span', { text: 'например, поиск в Викиданных' })),
    el('li', {}, el('strong', { text: 'Программа' }), el('span', { text: 'выполняет вызов и дописывает результат в разговор' })),
    el('li', { class: 'back' }, el('strong', { text: 'И снова модель' }), el('span', { text: 'пока она не напишет ответ вместо вызова' })));
  const tools = el('ul', { class: 'tools-l' }, agent.tools.map((t) => el('li', {}, el('code', { text: t.name }), ` ${t.description}`)));
  const s0 = layer('0', title('Агент это модель, инструменты и цикл'), loop, el('p', { class: 'q', text: 'Инструменты в этом запуске' }), tools);

  // 1, 2: two recorded runs, step by step
  const runView = (run, label) => {
    const steps = run.steps;
    let k = 0;
    const pos = el('span', { class: 'note' });
    const body = el('div', { class: 'agent-step' });
    const prev = el('button', { type: 'button', class: 'step-btn', text: '‹', 'aria-label': 'Предыдущий шаг' });
    const next = el('button', { type: 'button', class: 'step-btn', text: '›', 'aria-label': 'Следующий шаг' });
    const draw = () => {
      const s = steps[k];
      pos.textContent = `Шаг ${k + 1} из ${steps.length}`;
      fill(body,
        s.thinking ? el('details', { class: 'think' }, el('summary', { text: 'Рассуждение модели (по-английски)' }), el('p', { text: s.thinking })) : null,
        s.calls.flatMap((c) => [el('p', { class: 'call' }, el('span', { class: 'who', text: 'Вызов' }), el('code', { text: callText(c) })),
          el('pre', { class: `result${c.result && c.result.error ? ' err' : ''}`, text: resultText(c.result) })]),
        s.text && !s.calls.length ? el('div', { class: 'chat-a chat' }, el('span', { class: 'who', text: 'Ответ агента' }), el('p', { text: plain(s.text) })) : null);
      prev.disabled = k === 0;
      next.disabled = k === steps.length - 1;
    };
    prev.addEventListener('click', () => { k = Math.max(0, k - 1); draw(); });
    next.addEventListener('click', () => { k = Math.min(steps.length - 1, k + 1); draw(); });
    draw();
    return { node: [title(label), el('div', { class: 'stepper' }, prev, pos, next), body], reset() { k = 0; draw(); } };
  };
  const RA = runView(agent, 'Запуск 1. Без дополнительной просьбы');
  const RB = runView(agentOne, 'Запуск 2. С просьбой вызывать по одному');
  const task = el('p', { class: 'task-l' }, el('span', { class: 'who', text: 'Задача' }), agent.task);
  const s1 = layer('1', task.cloneNode(true), RA.node);
  const s2 = layer('2', task, RB.node);

  // 3: time horizons on a log scale
  const W = 320, H = 200, L = 46, B = 26;
  const yH = (h) => H - B - (H - B - 8) * (Math.log10(h) - Math.log10(0.25)) / (Math.log10(3000) - Math.log10(0.25));
  const xD = (d) => L + (W - L - 10) * (d - 2025) / 2;
  const ch = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'horizon', role: 'img', 'aria-label': 'Длина задач, которые агенты решают в половине случаев' });
  for (const [h, t] of [[1, '1 ч'], [16, '16 ч'], [40, '40 ч'], [160, '4 нед'], [2000, '1 год']]) {
    ch.append(svg('line', { x1: L, x2: W - 6, y1: yH(h), y2: yH(h), class: 'grid' }), svg('text', { x: L - 4, y: yH(h) + 3, 'text-anchor': 'end' }, t));
  }
  ch.append(svg('rect', { x: L, y: 8, width: W - L - 6, height: yH(16) - 8, class: 'unsure' }),
    svg('text', { x: L + 6, y: 20, class: 'unsure-t' }, 'выше 16 ч METR не доверяет замеру'));
  for (const [d, t] of [[2025, '2025'], [2026, '2026'], [2027, '2027']]) ch.append(svg('text', { x: xD(d), y: H - 8, 'text-anchor': 'middle' }, t));
  HORIZON.forEach((p, i) => {
    const x = xD(p.date) + (i === 3 ? 7 : 0);
    if (p.lo) ch.append(svg('line', { x1: x, x2: x, y1: yH(p.hi), y2: yH(p.lo), class: 'ci' }));
    ch.append(svg('circle', { cx: x, cy: yH(p.h), r: 4, class: 'pt' }));
  });
  const s3 = layer('3', title('Насколько длинные задачи решают агенты'), ch,
    el('p', { class: 'note', text: 'Длина задачи измерена временем, которое на неё тратит специалист. Точка показывает задачи, которые агент решает в половине случаев, вертикальная линия диапазон, в котором METR уверен на 95%. Шкала логарифмическая, каждое деление больше предыдущего в несколько раз. Две точки справа это Claude Opus 5.5 и GPT-6 Astra.' }));
  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Агент, запись его работы и рост длины задач' }, s0, s1, s2, s3), show(i) { if (i === 1) RA.reset(); if (i === 2) RB.reset(); } };
}

// ---------------------------------------------------------------- 2.8

/** SimpleQA answers of two OpenAI models, per cent (research row L41). */
export const SIMPLEQA = [
  { model: 'o4-mini', abstain: 1, right: 24, wrong: 75 },
  { model: 'gpt-5-thinking-mini', abstain: 52, right: 22, wrong: 26 },
];
/** Papers with at least one fabricated reference, one in N (research row L45). */
export const FABRICATED = [{ year: '2023', n: 2828 }, { year: '2025', n: 458 }, { year: '2026', n: 277 }];

export function stage28({ runs, refsChecked, refsIntro }) {
  const s0 = layer('0,1', title('Модель называет статьи'),
    el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос' }), runs.refs.prompt),
    el('div', { class: 'refs-intro' }, el('p', { text: refsIntro.text }), el('p', { class: 'verdict', text: refsIntro.verdict })),
    el('ol', { class: 'refs' }, refsChecked.map((r) => el('li', { class: r.found ? 'ok' : 'no' },
      el('p', { text: r.text }), el('p', { class: 'verdict', text: r.verdict })))),
    el('p', { class: 'note', text: 'Ответ модели Qwen3 1,7B, начало и три ссылки без сокращений. Каждую ссылку мы искали в интернете по названию и автору.' }));
  const seg = (p) => el('div', { class: 'sqa' }, el('span', { class: 'tok', text: p.model }),
    el('span', { class: 'sqa-bar' }, el('i', { class: 'right', style: `width:${p.right}%` }), el('i', { class: 'wrong', style: `width:${p.wrong}%` }), el('i', { class: 'abstain', style: `width:${p.abstain}%` })),
    el('span', { class: 'p', text: `${p.right} / ${p.wrong} / ${p.abstain}` }));
  const s1 = layer('2', title('Угадывать выгоднее, чем молчать'), SIMPLEQA.map(seg),
    el('p', { class: 'note wlegend' }, el('span', {}, el('i', { class: 'sw right' }), ' верно '), el('span', {}, el('i', { class: 'sw wrong' }), ' неверно '), el('span', {}, el('i', { class: 'sw abstain' }), ' «не знаю»')),
    el('p', { class: 'note', text: 'Ответы двух моделей OpenAI на вопросы о фактах, проценты. Если считать только верные ответы, первая модель выглядит чуть лучше, хотя ошибается втрое чаще.' }));
  const checks = [
    ['Ссылка', 'Найдите работу в каталоге сами, по названию и автору.'],
    ['Цитата', 'Откройте источник и найдите эти слова.'],
    ['Число и дата', 'Сверьте с первоисточником. Правдоподобное число у модели не обязательно верное.'],
    ['Редкий факт', 'Чем реже о нём писали, тем вероятнее, что модель его угадала.'],
    ['Повтор', 'Спросите ещё раз. Если ответ меняется, модель не знает.'],
  ];
  const CHECKS_BOX = el('div', { class: 'checks-box' }, el('p', { class: 's-title', text: 'Что проверяет исследователь' }), el('ul', { class: 'checks' }, checks.map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t })))));
  const maxR = 1 / FABRICATED[2].n;
  const s2 = layer('3', title('Выдуманные ссылки в медицинских статьях'),
    el('ol', { class: 'pbars fab' }, FABRICATED.map((f) => el('li', {}, el('span', { class: 'tok', text: f.year }),
      el('span', { class: 'bar' }, el('i', { style: `width:${(100 * (1 / f.n) / maxR).toFixed(1)}%` })),
      el('span', { class: 'p', text: `1 из ${ru(f.n)}` })))),
    el('p', { class: 'note', text: 'Доля статей в PubMed Central, где есть хотя бы одна ссылка на несуществующую работу. 2026 год это первые семь недель.' }),
    CHECKS_BOX);
  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Ошибки моделей и их проверка' }, s0, s1, s2) };
}
