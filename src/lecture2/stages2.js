/**
 * Stages of lecture 2, sections 2.5-2.8. Drawn from saved runs: runs-data.js
 * (tools/wsl/lecture2_runs.py: attention, word points, answers of three models, references)
 * and agent-data.js (tools/wsl/agent_run.py: a real agent run against Wikidata and Commons).
 * Facts from docs/research-lecture-2.md are named by their rows.
 */

import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';
import { showTok } from './stages.js';

const layer = (on, ...kids) => el('div', { class: 'layer-s', 'data-on': on }, ...kids);
const title = (text) => el('p', { class: 's-title', text });
const ru = (x, d = 0) => x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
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
/** How the Qwen3 tokenizer cuts the closest pair (research row L88). */
export const TOKENIZED = { архив: [' а', 'р', 'х', 'ив'], археолог: [' а', 'р', 'х', 'е', 'олог'] };

export function stage25({ runs }) {
  const P = runs.points, A = runs.attention;
  // 0: the map of words; a click draws lines to the three nearest words
  const wide = !(typeof innerWidth === 'number' && innerWidth < 700); // a phone gets a narrower map, so the labels stay readable
  const W = wide ? 540 : 340, H = 290, pad = 34;
  const yMax = H - 44; // room below for labels pushed down
  const xs = P.xy.map((p) => p[0]), ys = P.xy.map((p) => p[1]);
  const sx = (x) => pad + (W - 2 * pad) * (x - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs));
  const sy = (y) => pad / 2 + (yMax - pad / 2) * (y - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys));
  const map = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'wmap', role: 'group', 'aria-label': 'Двадцать слов как точки' });
  const links = svg('g', { class: 'links' });
  map.append(links);
  const placed = [];
  const boxes = P.words.map((w, i) => {
    const x = sx(P.xy[i][0]), wd = 7.8 * w.length + 4, end = x + 6 + wd > W;
    return { i, x, y: sy(P.xy[i][1]), end, l: end ? x - 6 - wd : x + 6, r: end ? x - 6 : x + 6 + wd };
  });
  const labelDy = boxes.slice().sort((p, q) => p.y - q.y).reduce((acc, p) => {
    // the nearest free place, right or left of the dot, below or above; no label covers a label or a dot
    const wd = 7.8 * P.words[p.i].length + 4;
    const at = (end) => ({ end, l: end ? p.x - 6 - wd : p.x + 6, r: end ? p.x - 6 : p.x + 6 + wd });
    const taken = (s, d) => s.l < 0 || s.r > W || p.y + d < 12
      || placed.some((q) => s.l < q.r && q.l < s.r && Math.abs(q.ly - (p.y + d)) < 15)
      || boxes.some((q) => q !== p && q.x > s.l - 5 && q.x < s.r + 3 && Math.abs(q.y - (p.y + d - 4)) < 10);
    const places = [4, 14, -6, 20, -12, 28, -20, 36, -28, 44, 52, 60].flatMap((d) => [p.end, !p.end].map((end) => ({ s: at(end), d })));
    const free = places.find(({ s, d }) => !taken(s, d)) || { s: at(p.end), d: 4 };
    Object.assign(p, free.s);
    const dy = free.d;
    placed.push({ l: p.l, r: p.r, ly: p.y + dy });
    acc[p.i] = dy;
    return acc;
  }, []);
  const dots = P.words.map((w, i) => {
    const g = svg('g', { class: `wpt g${groupOf(w)}`, transform: `translate(${boxes[i].x.toFixed(1)},${boxes[i].y.toFixed(1)})`, tabindex: '0', role: 'button', 'aria-label': w });
    if (labelDy[i] !== 4) g.append(svg('line', { x1: 0, y1: 0, x2: boxes[i].end ? -6 : 6, y2: labelDy[i] - 4, class: 'lead' }));
    g.append(svg('circle', { r: 4 }), svg('text', { x: boxes[i].end ? -6 : 6, y: labelDy[i], 'text-anchor': boxes[i].end ? 'end' : 'start' }, w));
    g.addEventListener('click', () => pickWord(w));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickWord(w); } });
    map.append(g);
    return g;
  });
  const legend = el('p', { class: 'note wlegend' }, GROUPS.map((g, i) => el('span', {}, el('i', { class: `sw g${i}` }), ` ${g[0]}, ${g[1]}… `)));
  const mapSay = el('p', { class: 'note', 'aria-live': 'polite', text: 'Нажмите на слово, и линии покажут три самых близких к нему слова.' });
  const pickWord = (w) => {
    const i = P.words.indexOf(w), list = neighbours(P, w, 3);
    links.replaceChildren(...list.map((n) => { const j = P.words.indexOf(n.w); return svg('line', { x1: boxes[i].x, y1: boxes[i].y, x2: boxes[j].x, y2: boxes[j].y, class: groupOf(n.w) === groupOf(w) ? 'same' : 'other' }); }));
    dots.forEach((d, k) => d.classList.toggle('dim', k !== i && !list.some((n) => n.w === P.words[k])));
    const same = list.filter((x) => groupOf(x.w) === groupOf(w)).length;
    mapSay.textContent = `Ближе всего к слову «${w}» ${list.map((x) => `«${x.w}»`).join(', ')}. Из своей группы ${same} из 3.`;
  };
  const s0 = layer('0', title('Двадцать слов внутри модели'), map, legend, mapSay,
    el('p', { class: 'note map-note', text: `Цвет показывает группу, группы составили мы. Карта упрощена, поэтому самые близкие слова не всегда стоят рядом.` }));

  // 1: every pair at once, words in the order of the groups
  const order = GROUPS.flat(), ix = order.map((w) => P.words.indexOf(w));
  const HW = 330, lab = 74, cs = (HW - lab - 4) / order.length;
  const heat = svg('svg', { viewBox: `0 0 ${HW} ${lab / 4 + cs * order.length + 4}`, class: 'simheat', role: 'group', 'aria-label': 'Сходство каждой пары слов, стрелки выбирают пару' });
  const top = 4;
  const offDiag = P.sim.flatMap((r, a) => r.filter((_, b) => a !== b)).sort((x, y) => x - y);
  const lo = offDiag[0], hiOff = offDiag[Math.floor(0.95 * (offDiag.length - 1))];
  const pairSay = el('p', { class: 'note', 'aria-live': 'polite' });
  const pickPair = (a, b, cell) => {
    for (const c of heat.querySelectorAll('.cell.sel')) c.classList.remove('sel');
    if (cell) cell.classList.add('sel');
    pairSay.textContent = a === b ? `«${order[a]}» с самим собой, 1.` : `«${order[a]}» и «${order[b]}», сходство ${ru(P.sim[ix[a]][ix[b]], 2)}. У обычной пары из этого списка около 0, у слова с самим собой 1.`;
  };
  order.forEach((w, a) => {
    heat.append(svg('text', { x: lab - 4, y: top + cs * a + cs * 0.75, 'text-anchor': 'end', class: `rl g${groupOf(w)}` }, w));
    order.forEach((v, b) => {
      const s = P.sim[ix[a]][ix[b]], t = a === b ? 1 : Math.min(1, Math.max(0, (s - lo) / (hiOff - lo)));
      const c = svg('rect', { x: lab + cs * b, y: top + cs * a, width: cs - 0.6, height: cs - 0.6, class: `cell${a === b ? ' diag' : ''}`, style: `--t:${t.toFixed(3)}`, 'aria-label': a < b ? `«${w}» и «${v}», ${ru(s, 2)}` : null });
      c.addEventListener('click', () => { const lo2 = Math.min(a, b), hi2 = Math.max(a, b); pickPair(lo2, hi2, heat.querySelector(`[data-ab="${lo2},${hi2}"]`) || c); });
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickPair(a, b, c); } });
      c.dataset.ab = `${a},${b}`;
      heat.append(c);
    });
  });
  // one tab stop for the whole table: arrows move the selected pair
  heat.setAttribute('tabindex', '0');
  heat.addEventListener('keydown', (e) => {
    const sel = heat.querySelector('.cell.sel'), [a, b] = (sel ? sel.dataset.ab : '0,1').split(',').map(Number);
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const na = Math.max(0, Math.min(order.length - 1, a + d[0])), nb = Math.max(0, Math.min(order.length - 1, b + d[1]));
    if (na === nb) return;
    pickPair(Math.min(na, nb), Math.max(na, nb), heat.querySelector(`[data-ab="${Math.min(na, nb)},${Math.max(na, nb)}"]`));
  });
  GROUPS.forEach((g, k) => heat.append(svg('rect', { x: lab + cs * 4 * k, y: top + cs * 4 * k, width: cs * 4 - 0.6, height: cs * 4 - 0.6, class: 'gbox' })));
  const best = P.words.flatMap((w, i) => P.words.map((v, j) => ({ i, j, s: P.sim[i][j] }))).filter((x) => x.i < x.j).sort((p, q) => q.s - p.s)[0];
  const a0 = order.indexOf(P.words[best.i]), b0 = order.indexOf(P.words[best.j]);
  pickPair(Math.min(a0, b0), Math.max(a0, b0), heat.querySelector(`[data-ab="${Math.min(a0, b0)},${Math.max(a0, b0)}"]`));
  const s1 = layer('1', title('Сходство каждой пары слов'), heat, pairSay,
    el('div', { class: 'tok-pair' }, Object.entries(TOKENIZED).map(([w, ps]) => el('p', {}, el('span', { class: 'w', text: w }),
      el('span', { class: 'toks' }, ps.map((x, i) => el('span', { class: `tk c${i % 4}${i < 3 ? ' shared' : ''}`, text: x.replace(/^ /, '·') })))))),
    el('p', { class: 'note', text: `Чем гуще цвет клетки, тем ближе слова. Рамками обведены группы, которые составили мы. Архив и археолог близки, потому что начинаются с тех же трёх кусков.` }));

  // 2: attention in the Corinth label; 3: the same word in every layer
  const city = A.words.findIndex((w) => bare(w) === 'славился');
  const corinth = A.words.findIndex((w) => bare(w).startsWith('Коринф'));
  const bestL = strongestLayer(A, city, corinth);
  let cur = { L: bestL, w: city };
  const sentence = el('p', { class: 'att-text' });
  const att = el('ol', { class: 'pbars att' });
  const attSay = el('p', { class: 'note', 'aria-live': 'polite' });
  const slider = el('input', { type: 'range', min: '1', max: String(A.layers.length), value: String(bestL + 1), 'aria-label': 'Слой модели' });
  const layerOut = el('span', { class: 'note' });
  const grid = svg('svg', { class: 'attheat', role: 'group', 'aria-label': 'Внимание слова во всех слоях' });
  const gridSay = el('p', { class: 'note', 'aria-live': 'polite' });
  const drawGrid = () => {
    const cols = A.words.map((w, j) => j).filter((j) => j > 0 && j < cur.w);
    const GW = 320, head = 64, left = 34, ch = 7.4, cw = Math.min(34, (GW - left) / Math.max(1, cols.length));
    grid.setAttribute('viewBox', `0 0 ${GW} ${head + ch * A.layers.length + 4}`);
    const mx = Math.max(...A.layers.flatMap((L) => cols.map((j) => L[cur.w][j])), 0.01);
    const kids = [];
    cols.forEach((j, c) => kids.push(svg('text', { x: left + cw * c + cw / 2, y: head - 4, transform: `rotate(-55 ${left + cw * c + cw / 2} ${head - 4})`, class: j === corinth && cur.w === city ? 'hl' : '' }, bare(A.words[j]))));
    A.layers.forEach((L, k) => {
      if (k % 4 === 0 || k === A.layers.length - 1) kids.push(svg('text', { x: left - 4, y: head + ch * k + ch - 1, 'text-anchor': 'end', class: 'ln' }, String(k + 1)));
      cols.forEach((j, c) => {
        const r = svg('rect', { x: left + cw * c, y: head + ch * k, width: cw - 1, height: ch - 0.8, class: `cell${k === cur.L ? ' cur' : ''}`, style: `--t:${(L[cur.w][j] / mx).toFixed(3)}` });
        r.addEventListener('click', () => { cur.L = k; slider.value = String(k + 1); draw(); });
        kids.push(r);
      });
    });
    grid.replaceChildren(...kids);
    gridSay.textContent = cols.length ? `Строки это слои, от 1-го до ${A.layers.length}-го. Столбцы это слова, на которые смотрит слово «${bare(A.words[cur.w])}». Рамкой выделен слой ${cur.L + 1}.` : 'Первому слову смотреть не на что.';
  };
  const draw = () => {
    const list = attentionOf(A, cur.L, cur.w).filter((x) => x.j > 0);
    const max = list.length ? list[0].a : 1;
    fill(sentence, A.words.flatMap((w, j) => {
      const a = j < cur.w && j > 0 ? A.layers[cur.L][cur.w][j] : 0;
      const b = el('button', { type: 'button', class: `aw${j === cur.w ? ' me' : ''}${j > cur.w ? ' later' : ''}${j <= 1 ? ' off' : ''}`, text: w, 'aria-pressed': String(j === cur.w),
        style: j < cur.w ? `--a:${(a / max).toFixed(3)}` : null, disabled: j <= 1 ? '' : null, onclick: () => { if (j > 1) { cur.w = j; draw(); } } });
      return [b, ' '];
    }));
    fill(att, list.slice(0, 3).map((x) => el('li', {}, el('span', { class: 'tok', text: bare(x.w) }),
      el('span', { class: 'bar' }, el('i', { style: `width:${(100 * x.a / max).toFixed(1)}%` })),
      el('span', { class: 'p', text: `${Math.round(100 * x.a)}%` }))));
    layerOut.textContent = ` слой ${cur.L + 1} из ${A.layers.length}`;
    attSay.textContent = list.length ? `Слово «${bare(A.words[cur.w])}» в слое ${cur.L + 1} больше всего смотрит на «${bare(list[0].w)}».` : 'Этому слову смотреть не на что.';
    drawGrid();
  };
  slider.addEventListener('input', () => { cur.L = Number(slider.value) - 1; draw(); });
  draw();
  const s2 = layer('2', title('Внимание в подписи к сосуду'), sentence,
    el('div', { class: 'att-ctl' }, slider, layerOut), att, attSay,
    el('p', { class: 'note', text: `Нажмите на слово. Часто слово больше всего смотрит на соседнее слово слева, и это ещё не связь по смыслу. Первое слово «${bare(A.words[0])}» получает много внимания почти при любом смысле, поэтому его первый кусок мы убрали, а остальное внимание пересчитали до 100%.` }));
  const s3 = layer('3', title('Одно слово во всех слоях'), grid, gridSay,
    el('p', { class: 'note', text: 'Чем гуще цвет клетки, тем больше внимания. Нажмите на строку, чтобы выбрать слой.' }));

  return {
    node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Слова как точки и внимание модели' }, s0, s1, s2, s3),
    show(i) {
      if (i === 0) { links.replaceChildren(); dots.forEach((d) => d.classList.remove('dim')); }
      if (i === 2 || i === 3) { if (cur.w !== city) { cur = { L: bestL, w: city }; slider.value = String(bestL + 1); draw(); } }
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

/** Errors we mark in the saved answers: a pattern and why it is wrong. */
export const MARKS = {
  chat: [
    [/это документ/, 'Провенанс это история владения предметом. Документы её только подтверждают.'],
    [/музыкального/, 'Модель спутала «музейного» и «музыкального».'],
  ],
  think: [
    [/служит важным документом/, 'И здесь провенанс назван документом.'],
    [/Кто его создал \(автор, мастер, производитель\)/, 'Это скорее атрибуция. Провенанс прослеживает владельцев предмета.'],
  ],
};

/** A text with the marked errors wrapped in <mark>, and the list of their explanations in order. */
export function marked(text, marks) {
  const hits = marks.map(([re, why]) => { const m = re.exec(text); return m && { at: m.index, len: m[0].length, why }; }).filter(Boolean).sort((a, b) => a.at - b.at);
  const out = []; let pos = 0;
  hits.forEach((h, k) => {
    out.push(text.slice(pos, h.at), el('mark', { class: 'err', title: h.why }, text.slice(h.at, h.at + h.len), el('sup', { text: String(k + 1) })));
    pos = h.at + h.len;
  });
  out.push(text.slice(pos));
  return { nodes: out, notes: hits.map((h) => h.why) };
}

export function stage26({ runs }) {
  const Q = runs.question, Ans = runs.answers;
  const q = () => el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос' }), Q);
  const errList = (notes) => el('ol', { class: 'errs' }, notes.map((t) => el('li', { text: t })));

  // 0: the base model writes more questions; they are highlighted
  const baseParts = plain(Ans.base.text).split(/(?<=[.?!])\s+/);
  const added = baseParts.filter((x) => x.endsWith('?')).length;
  const s0 = layer('0', title('Базовая модель продолжает текст'), q(),
    el('div', { class: 'chat-a base' }, el('span', { class: 'who', text: 'Qwen3 1,7B, базовая' }),
      el('p', {}, baseParts.slice(0, added + 1).flatMap((x) => [x.endsWith('?') ? el('mark', { class: 'added', text: x }) : x, ' ']), '…')),
    el('p', { class: 'note' }, el('mark', { class: 'added', text: 'Выделены' }), ` ${added} ${plural(added, 'вопрос', 'вопроса', 'вопросов')}, которые модель дописала сама, как в анкете.`));

  // 1: the assistant, with its errors marked
  const chatText = plain(Ans.chat.text), chatCut = chatText.search(/\n\s*Зачем/);
  const chatM = marked(chatCut > 0 ? `${chatText.slice(0, chatCut).trim()}\n…` : chatText, MARKS.chat);
  const s1 = layer('1', title('Ассистент отвечает'), q(),
    el('div', { class: 'chat-a chat long' }, el('span', { class: 'who', text: 'Qwen3 1,7B, ассистент, начало ответа' }), el('p', {}, chatM.nodes),
      el('details', { class: 'full' }, el('summary', { text: 'Весь ответ, обрезан на 400 токенах' }), el('p', { text: `${chatText}…` }))),
    errList(chatM.notes));

  // 2: reasoning first, then the answer; the lengths as bars
  const thinkText = plain(Ans.think.text), cutAt = thinkText.search(/\n\s*2\. /);
  const thinkM = marked(cutAt > 0 ? `${thinkText.slice(0, cutAt).trim()}\n…` : thinkText, MARKS.think);
  const thinkWords = Ans.think.thinking.split(/\s+/).filter(Boolean).length;
  const maxT = Math.max(Ans.base.tokens, Ans.chat.tokens, Ans.think.tokens);
  const lens = el('ol', { class: 'pbars lens' }, [['базовая', Ans.base.tokens, 160], ['ассистент', Ans.chat.tokens, 400], ['с рассуждением', Ans.think.tokens, 1500]].map(([t, n, cap]) =>
    el('li', {}, el('span', { class: 'tok', text: t }), el('span', { class: 'bar' }, el('i', { style: `width:${(100 * n / maxT).toFixed(1)}%` })), el('span', { class: 'p', text: n >= cap ? `${n}, обрезан` : `${n}` }))));
  const s2 = layer('2', title('Модель рассуждает перед ответом'), q(),
    el('p', { class: 'q', text: 'Сколько токенов написала модель, рассуждение входит в счёт' }), lens,
    el('p', { class: 'note', text: 'Первые два ответа мы сами обрезали.' }),
    el('details', { class: 'chat-a think' }, el('summary', { text: `Рассуждение, ${thinkWords} ${plural(thinkWords, 'слово', 'слова', 'слов')}` }), el('p', { text: plain(Ans.think.thinking) })),
    el('div', { class: 'chat-a chat long' }, el('span', { class: 'who', text: 'Ответ после рассуждения, начало' }), el('p', {}, thinkM.nodes),
      el('details', { class: 'full' }, el('summary', { text: 'Весь ответ' }), el('p', { text: thinkText }))),
    errList(thinkM.notes));

  // 3: three stages of training as one pipeline
  const stages = [
    ['Предобучение', 'угадывать следующий кусок на триллионах токенов', 'базовая модель'],
    ['Дообучение на диалогах', 'образцы ответов и оценки людей', 'ассистент'],
    ['Задачи с проверяемым ответом', 'награда за верный итог', 'рассуждающая модель'],
  ];
  const s3 = layer('3', title('Три этапа обучения'),
    el('ol', { class: 'pipeline' }, stages.map(([h, t, r]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }), el('em', { text: r })))),
    el('p', { class: 'note', text: 'Почти все знания модель получает на первом этапе. Маленькие модели Qwen3 учились отвечать и рассуждать на готовых ответах больших моделей Qwen3.' }));
  return { node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Ответы трёх видов модели на один вопрос' }, s0, s1, s2, s3) };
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

/** The agent's final answer in run 2 checked against the tool results and research row L84. */
export const AGENT_FACTS = [
  { what: 'Где', said: 'Литва, «Кайнас»', truth: 'Каунас', mark: 'wrong' },
  { what: 'Основан', said: '1667', truth: 'основан в 1662, строить начали в 1667', mark: 'wrong' },
  { what: 'Фото, год', said: '2023', truth: '2023', mark: 'right' },
  { what: 'Автор фото', said: 'Augustas Didžgalvis', truth: 'Augustas Didžgalvis', mark: 'right' },
  { what: 'Лицензия', said: 'CC BY-SA 4.0', truth: 'CC BY-SA 4.0', mark: 'right' },
  { what: 'Источники', said: 'не названы', truth: 'их просили', mark: 'wrong' },
];

/** A run as one strip: a block per step, as wide as the step took, a mark per call. */
function swimlane(run, onPick) {
  const total = run.steps.reduce((a, s) => a + s.seconds, 0);
  const seen = new Set();
  return el('div', { class: 'lane', role: 'group', 'aria-label': 'Шаги запуска' }, run.steps.map((s, k) => {
    const sig = s.calls.map((c) => `${c.name}${JSON.stringify(c.arguments)}`).join('|');
    const again = s.calls.length && seen.has(sig);
    if (s.calls.length) seen.add(sig);
    return el('button', { type: 'button', class: `lb${again ? ' again' : ''}${s.calls.length ? '' : ' answer'}`, style: `flex:${s.seconds.toFixed(1)}`, 'aria-label': s.calls.length ? `Шаг ${k + 1}, ${s.calls.length} ${plural(s.calls.length, 'вызов', 'вызова', 'вызовов')}, ошибок ${s.calls.filter((c) => c.result && c.result.error).length}${again ? ', повтор' : ''}` : `Шаг ${k + 1}, ответ`, onclick: () => onPick(k) },
      s.calls.length ? s.calls.map((c) => el('span', { class: c.result && c.result.error ? 'x' : 'v', text: c.result && c.result.error ? '✗' : '✓' })) : el('span', { class: 'a', text: 'ответ' }));
  }), el('span', { class: 'lane-t', text: `${Math.round(total / 60)} мин` }));
}

export function stage27({ agent, agentOne }) {
  // 0: the loop as a circle: three nodes on a ring, arrows between them
  const LW = 320, LH = 190, cx = 160, cy = 100, R = 56;
  const at = (deg) => [cx + R * Math.cos(deg * Math.PI / 180), cy + R * Math.sin(deg * Math.PI / 180)];
  const nodes = [[-90, 'Модель', 'пишет вызов или ответ'], [30, 'Программа', 'выполняет вызов'], [150, 'Разговор', 'дописан результат']];
  const loop = svg('svg', { viewBox: `0 0 ${LW} ${LH}`, class: 'loopsvg', role: 'img', 'aria-label': 'Цикл агента. Модель, программа, разговор и снова модель' });
  const mk = svg('marker', { id: 'lp-arrow', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0L10 5L0 10z', class: 'ah' }));
  loop.append(svg('defs', {}, mk));
  nodes.forEach(([a, h, t], k) => {
    const b = nodes[(k + 1) % 3][0] + (k === 2 ? 360 : 0);
    const [x1, y1] = at(a + 22), [x2, y2] = at(b - 22);
    loop.append(svg('path', { d: `M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`, class: 'arc', 'marker-end': 'url(#lp-arrow)' }));
    const [nx, ny] = at(a);
    loop.append(svg('circle', { cx: nx, cy: ny, r: 6, class: 'nd' }));
    const anchor = a === -90 ? 'middle' : a === 30 ? 'start' : 'end', lx = a === -90 ? nx : a === 30 ? nx + 12 : nx - 12, ly = a === -90 ? ny - 26 : ny + 4;
    loop.append(svg('text', { x: lx, y: ly, 'text-anchor': anchor, class: 'h' }, h), svg('text', { x: lx, y: ly + 15, 'text-anchor': anchor, class: 't' }, t));
  });
  loop.append(svg('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', class: 't' }, 'до ответа'));
  const tools = el('ul', { class: 'tools-l' }, agent.tools.map((t) => el('li', {}, el('code', { text: t.name }), ` ${t.description}`)));
  const s0 = layer('0', title('Агент это модель, инструменты и цикл'), loop, el('p', { class: 'q', text: 'Инструменты в этом запуске' }), tools);

  // 1, 2: two recorded runs, a strip of steps and the step itself
  const runView = (run, label, extra) => {
    const steps = run.steps;
    let k = 0;
    const pos = el('span', { class: 'note', 'aria-live': 'polite' });
    const body = el('div', { class: 'agent-step' });
    const prev = el('button', { type: 'button', class: 'step-btn', text: '‹', 'aria-label': 'Предыдущий шаг' });
    const next = el('button', { type: 'button', class: 'step-btn', text: '›', 'aria-label': 'Следующий шаг' });
    const lane = swimlane(run, (j) => { k = j; draw(); });
    const draw = () => {
      const s = steps[k];
      pos.textContent = `Шаг ${k + 1} из ${steps.length}`;
      [...lane.querySelectorAll('.lb')].forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
      fill(body,
        s.thinking ? el('details', { class: 'think' }, el('summary', { text: 'Рассуждение модели (по-английски)' }), el('p', { text: s.thinking })) : null,
        s.calls.flatMap((c) => [el('p', { class: 'call' }, el('span', { class: 'who', text: 'Вызов' }), el('code', { text: callText(c) })),
          el('pre', { class: `result${c.result && c.result.error ? ' err' : ''}`, text: resultText(c.result) })]),
        s.text && !s.calls.length ? el('div', { class: 'chat-a chat' }, el('span', { class: 'who', text: 'Ответ агента' }), el('p', { text: plain(s.text) })) : null,
        s.text && !s.calls.length && extra ? extra : null);
      prev.disabled = k === 0;
      next.disabled = k === steps.length - 1;
    };
    prev.addEventListener('click', () => { k = Math.max(0, k - 1); draw(); });
    next.addEventListener('click', () => { k = Math.min(steps.length - 1, k + 1); draw(); });
    draw();
    return { node: [title(label), lane, el('div', { class: 'stepper' }, prev, pos, next), body], reset() { k = 0; draw(); } };
  };
  const factTable = el('div', {}, el('table', { class: 'facts' }, el('thead', {}, el('tr', {}, el('th', { text: '' }), el('th', { text: 'Агент' }), el('th', { text: 'На самом деле' }))),
    el('tbody', {}, AGENT_FACTS.map((f) => el('tr', { class: f.mark }, el('th', { text: f.what }), el('td', { text: f.said }), el('td', { text: f.truth }))))),
    el('p', { class: 'note', text: 'Поле Викиданных с 1667 годом наш инструмент сам назвал «дата основания». Так ошибка инструмента стала ошибкой ответа.' }));
  const RA = runView(agent, 'Запуск 1. Без дополнительной просьбы', el('p', { class: 'note', text: 'Это итоговый ответ агента пользователю. Первый инструмент уже нашёл запись Q1775811, но после двух ошибок модель не стала пробовать снова и вместо сведений о монастыре сообщила об ошибке.' }));
  const RB = runView(agentOne, 'Запуск 2. С просьбой вызывать по одному', factTable);
  const legend = el('p', { class: 'note wlegend' }, el('span', {}, el('b', { class: 'v', text: '✓' }), ' инструмент ответил '), el('span', {}, el('b', { class: 'x', text: '✗' }), ' ошибка '), el('span', {}, el('i', { class: 'sw again' }), ' те же вызовы ещё раз '));
  const task = el('p', { class: 'task-l' }, el('span', { class: 'who', text: 'Задача' }), agent.task);
  const s1 = layer('1', task.cloneNode(true), RA.node, legend.cloneNode(true));
  const s2 = layer('2', task, RB.node, legend);

  // 3: time horizons on a log scale, every point named
  const W = 320, H = 210, L = 46, B = 26;
  const yH = (h) => H - B - (H - B - 8) * (Math.log10(h) - Math.log10(0.25)) / (Math.log10(3000) - Math.log10(0.25));
  const xD = (d) => L + (W - L - 10) * (d - 2025) / 2;
  const ch = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'horizon', role: 'img', 'aria-label': 'Длина задач, которые агенты решают в половине случаев' });
  for (const [h, t] of [[1, '1 ч'], [16, '16 ч'], [160, '160 ч'], [2000, '2000 ч']]) {
    ch.append(svg('line', { x1: L, x2: W - 6, y1: yH(h), y2: yH(h), class: 'grid' }), svg('text', { x: L - 4, y: yH(h) + 3, 'text-anchor': 'end' }, t));
  }
  ch.append(svg('rect', { x: L, y: 8, width: W - L - 6, height: yH(16) - 8, class: 'unsure' }),
    svg('text', { x: L + 6, y: 20, class: 'unsure-t' }, 'выше 16 ч METR не доверяет замеру'));
  for (const [d, t] of [[2025, '2025'], [2026, '2026'], [2027, '2027']]) ch.append(svg('text', { x: xD(d), y: H - 8, 'text-anchor': 'middle' }, t));
  HORIZON.forEach((p, i) => {
    const x = xD(p.date) + (i === 3 ? 7 : 0);
    if (p.lo) ch.append(svg('line', { x1: x, x2: x, y1: yH(p.hi), y2: yH(p.lo), class: 'ci' }));
    ch.append(svg('circle', { cx: x, cy: yH(p.h), r: 4, class: 'pt' }));
    const name = p.model.replace('Claude ', ''), hrs = p.h < 1 ? `${Math.round(p.h * 60)} мин` : `${ru(p.h, p.h < 10 ? 1 : 0)} ч`;
    ch.append(svg('text', { x: i >= 2 ? xD(p.date) - 8 : x + 7, y: yH(p.h) + (i === 2 ? -5 : i === 3 ? 15 : 4), 'text-anchor': i >= 2 ? 'end' : 'start', class: 'pl' }, `${name}, ${hrs}`));
  });
  const s3 = layer('3', title('Насколько длинные задачи решают агенты'), ch,
    el('p', { class: 'note', text: 'Длина задачи это время специалиста. Точка показывает задачи, которые агент решает в половине случаев, линия показывает, в каких пределах может лежать настоящее число. Деления шкалы растут в несколько раз, поэтому соседние точки отличаются сильнее, чем кажется. Точки измерены на трёх разных наборах задач METR, для Claude 3.7 Sonnet диапазон мы не приводим.' }));
  return { node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Агент, запись его работы и рост длины задач' }, s0, s1, s2, s3), show(i) { if (i === 1) RA.reset(); if (i === 2) RB.reset(); } };
}

// ---------------------------------------------------------------- 2.8

/** SimpleQA answers of two OpenAI models, per cent (research row L41). */
export const SIMPLEQA = [
  { model: 'o4-mini', abstain: 1, right: 24, wrong: 75 },
  { model: 'gpt-5-thinking-mini', abstain: 52, right: 22, wrong: 26 },
];
/** Papers with at least one fabricated reference, one in N (research row L45). */
export const FABRICATED = [{ year: '2023', n: 2828 }, { year: '2025', n: 458 }, { year: '2026', n: 277 }];

/** Vladimir Fours, research row L85. */
export const FOURS = { born: 1963, died: 2009 };
/** Score of a model when every wrong answer costs k right ones. */
export const score = (p, k) => p.right - k * p.wrong;
/** The penalty at which the two models of SIMPLEQA score the same. */
export const breakEven = (a, b) => (a.right - b.right) / (a.wrong - b.wrong);

export function stage28({ runs, refsChecked, refsIntro, lm }) {
  // 0: the references on the line of Fours's life
  const years = refsChecked.map((r) => Number(r.text.match(/(19|20)\d\d/)[0]));
  const y0 = 1995, y1 = 2015, LW = 320, xY = (y) => 10 + (LW - 20) * (y - y0) / (y1 - y0);
  const life = svg('svg', { viewBox: `0 0 ${LW} 60`, class: 'life', role: 'img', 'aria-label': 'Годы жизни Владимира Фурса и годы статей, которые назвала модель' },
    svg('defs', {}, svg('linearGradient', { id: 'life-fade' }, svg('stop', { offset: '0', 'stop-opacity': '0', class: 'gs' }), svg('stop', { offset: '0.25', 'stop-opacity': '1', class: 'gs' }))),
    svg('rect', { x: xY(y0), y: 22, width: xY(FOURS.died) - xY(y0), height: 8, class: 'span', fill: 'url(#life-fade)' }),
    svg('text', { x: xY(y0), y: 15, class: 'lt' }, `жизнь Фурса, ${FOURS.born}–${FOURS.died}`),
    svg('line', { x1: xY(FOURS.died), x2: xY(FOURS.died), y1: 18, y2: 34, class: 'death' }),
    ...years.map((y) => svg('g', { class: y > FOURS.died ? 'late' : 'in' }, svg('circle', { cx: xY(y), cy: 26, r: 5 }), svg('text', { x: xY(y), y: 50, 'text-anchor': 'middle', class: 'lt' }, `${y}`))));
  const s0 = layer('0', title('Модель называет статьи'),
    el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос' }), runs.refs.prompt),
    el('div', { class: 'refs-intro' }, el('p', { text: refsIntro.text }), el('p', { class: 'verdict', text: refsIntro.verdict })),
    el('p', { class: 'q', text: 'Годы статей и годы жизни Фурса' }), life,
    el('ol', { class: 'refs' }, refsChecked.map((r) => el('li', { class: r.found ? 'ok' : 'no' },
      el('p', { text: r.text }), el('p', { class: 'verdict', text: r.verdict })))),
    el('p', { class: 'note', text: 'Ответ модели Qwen3 1,7B, сокращены вступительная и заключительная фразы. Каждую ссылку мы искали по названию и автору.' }));

  // 1: a rule and a choice, from the chain of 2.1
  const P = lm.prompts.find((p) => p.id === 'arch');
  const steps = P.chain.map((c, k) => ({ k, top: c[0], c }));
  const sure = steps.slice().sort((a, b) => b.top.p - a.top.p)[0], open = steps[0];
  const show = (s, h, t) => el('div', { class: 'rule' }, el('p', { class: 'q', text: h }),
    el('p', { class: 'lm-sample' }, el('span', { class: 'pre', text: `…${P.text.split(' ').at(-1)}${P.chain.slice(0, s.k).map((c) => c[0].tok).join('')}` }), el('strong', { text: s.top.tok })),
    el('ol', { class: 'pbars' }, s.c.map((x, i) => el('li', { class: i === 0 ? 'right' : '' }, el('span', { class: 'tok', text: showTok(x.tok) }),
      el('span', { class: 'bar' }, el('i', { style: `width:${(100 * x.p).toFixed(1)}%` })), el('span', { class: 'p', text: `${Math.round(100 * x.p)}%` })))),
    el('p', { class: 'note', text: t }));
  const s1 = layer('1', title('Правило и выбор'),
    show(sure, 'Окончание слова', 'Так пишут в тысячах текстов, и модель почти уверена.'),
    show(open, 'Какое слово выбрать', 'Здесь верного ответа нет, и вероятность делится между многими кусками.'),
    el('p', { class: 'note', text: 'Базовая модель на каждом шаге выдаёт вероятности. Редкий факт она выбирает так же, как слово во втором примере. Отвечать «не знаю» модель учат при дообучении.' }));

  // 2: SimpleQA, and a score that punishes wrong answers
  const [A, B] = SIMPLEQA;
  const seg = (p) => el('div', { class: 'sqa' }, el('span', { class: 'tok', text: p.model }),
    el('span', { class: 'sqa-bar' }, el('i', { class: 'right', style: `width:${p.right}%` }, `${p.right}`), el('i', { class: 'wrong', style: `width:${p.wrong}%` }, `${p.wrong}`), el('i', { class: 'abstain', style: `width:${p.abstain}%` }, p.abstain > 5 ? `${p.abstain}` : '')));
  const k = el('input', { type: 'range', min: '0', max: '1', step: '0.02', value: '0', 'aria-label': 'Штраф за ошибку' });
  const kOut = el('span', { class: 'note' });
  const scores = el('ol', { class: 'pbars scores' });
  const verdict = el('p', { class: 'note', 'aria-live': 'polite' });
  const drawScore = () => {
    const v = Number(k.value);
    kOut.textContent = v === 0 ? ' ошибка ничего не стоит' : ` ошибка отнимает ${ru(v, 2)} верного ответа`;
    const list = [A, B].map((p) => ({ p, s: score(p, v) }));
    const span = Math.max(...SIMPLEQA.map((p) => Math.abs(p.right)), ...SIMPLEQA.map((p) => Math.abs(score(p, 1))));
    fill(scores, list.map(({ p, s }) => el('li', { class: s < 0 ? 'neg' : '' }, el('span', { class: 'tok', text: p.model }),
      el('span', { class: 'bar two' }, el('i', { style: `width:${(50 * Math.abs(s) / span).toFixed(1)}%;${s < 0 ? `margin-left:${(50 - 50 * Math.abs(s) / span).toFixed(1)}%` : 'margin-left:50%'}` })),
      el('span', { class: 'p', text: ru(s, 1) }))));
    const win = list[0].s > list[1].s ? A : B;
    verdict.textContent = `${v === 0 ? 'Пока за ошибку не штрафуют' : 'При таком штрафе'}, выигрывает ${win.model}. ${win === A ? 'Она почти всегда гадает. Сдвиньте ползунок, и её обгонит та, что честно пишет «не знаю».' : 'Она в половине случаев честно пишет «не знаю» и потому реже ошибается.'}`;
  };
  k.addEventListener('input', drawScore);
  drawScore();
  const s2 = layer('2', title('Угадывать выгоднее, чем молчать'), [A, B].map(seg),
    el('p', { class: 'note wlegend' }, el('span', {}, el('i', { class: 'sw right' }), ' верно '), el('span', {}, el('i', { class: 'sw wrong' }), ' неверно '), el('span', {}, el('i', { class: 'sw abstain' }), ' «не знаю», % вопросов')),
    el('p', { class: 's-title', text: 'Счёт, верные ответы минус штраф за ошибки' }), el('div', { class: 'att-ctl' }, k, kOut), scores, el('p', { class: 'note', text: 'Тонкая линия посередине полосы это ноль. Полоса влево от неё значит счёт ниже нуля.' }), verdict);

  // 3: fabricated references and what a researcher checks
  const checks = [
    ['Ссылка', 'найдите работу в каталоге сами'],
    ['Цитата', 'найдите эти слова в источнике'],
    ['Число и дата', 'сверьте с первоисточником'],
    ['Повтор', 'если ответы разные, полагаться на них нельзя, а одинаковые ещё не доказательство'],
  ];
  const maxR = 1 / FABRICATED[2].n;
  const s3 = layer('3', title('Выдуманные ссылки в медицинских статьях'),
    el('ol', { class: 'pbars fab' }, FABRICATED.map((f) => el('li', {}, el('span', { class: 'tok', text: f.year }),
      el('span', { class: 'bar' }, el('i', { style: `width:${(100 * (1 / f.n) / maxR).toFixed(1)}%` })),
      el('span', { class: 'p', text: `1 из ${ru(f.n)}` })))),
    el('p', { class: 'note', text: 'Доля статей в PubMed Central хотя бы с одной ссылкой на несуществующую работу. 2026 год это первые семь недель.' }),
    el('div', { class: 'checks-box' }, el('p', { class: 's-title', text: 'Что проверяет исследователь' }), el('ul', { class: 'checks' }, checks.map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }))))));
  return { node: el('div', { class: 'stage', role: 'group', 'aria-label': 'Ошибки моделей и их проверка' }, s0, s1, s2, s3) };
}
