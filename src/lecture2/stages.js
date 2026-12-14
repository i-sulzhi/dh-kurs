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
    const hit = P.next.slice(0, 10).find((x) => x.word && x.word.trim() === g);
    yours.textContent = hit
      ? `Ваше продолжение «${g}». Модель тоже его предлагает, с вероятностью ${pct(hit.p)}. Её выбор на следующем шаге.`
      : `Ваше продолжение «${g}». Среди 10 самых вероятных продолжений модели его нет. Её выбор на следующем шаге.`;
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
  const s3 = layer('3,4', title('Жребий и температура'),
    el('div', { class: 'temp-row' }, el('span', { text: 'Температура' }), tBtns),
    tBars, sample, again,
    el('p', { class: 'note', text: `Длина полос в одном масштабе для всех температур. Каждый ответ модель действительно написала, для каждой температуры сохранено ${P.samples[temps[0]].length} ответов. Нажимайте «Ещё ответ» и сравните их.` }));

  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Как модель продолжает фразу' }, s0, s1, s2, s3) };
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
      el('p', { class: 'note', text: 'Буква в красной рамке занимает два токена.' })),
    layer('3', title('Сколько токенов в двух словарях'), compare,
      el('p', { class: 'note', text: 'Английской фразе в обоих словарях нужно 10 токенов. Остальным языкам новый словарь помог по-разному.' })));
  const show = (i) => setEnc(i === 2 ? 'cl100k_base' : 'o200k_base');
  setEnc('o200k_base');
  return { node, show };
}

// ---------------------------------------------------------------- 2.3

/** Volumes of the Harvard collection and tokens per volume (research L58), training sets (L1, L4). */
export const LIBRARY = { volumes: 983004, tokens: 242e9, llama3: 15e12, llama4: 30e12 };
export const volumesFor = (tokens) => tokens / (LIBRARY.tokens / LIBRARY.volumes);
const ru = (x, d = 0) => x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });

export function stage23({ langs }) {
  // 0. one square is one Harvard collection (about a million volumes)
  const n = Math.round(volumesFor(LIBRARY.llama3) / LIBRARY.volumes);
  const squares = el('div', { class: 'vol-grid', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => el('i', { class: i === 0 ? 'one' : '' })));
  const s0 = layer('0', title('15 триллионов токенов в книгах'), squares,
    el('p', { class: 'note' }, el('span', { class: 'sw one' }), ` Один квадрат это гарвардское собрание, ${ru(LIBRARY.volumes)} ${plural(LIBRARY.volumes, 'том', 'тома', 'томов')}. Обучающий набор Llama 3 по объёму равен ${n} таким собраниям.`));

  // 1. from the crawl to a training set (a scheme of the steps in research rows L2, L5)
  const steps = [
    ['Обход интернета', 'Common Crawl, миллиарды страниц за каждый обход'],
    ['Только текст', 'из страниц убирают меню, рекламу и разметку'],
    ['Без повторов', 'одинаковые страницы и строки оставляют один раз'],
    ['Без личных данных', 'выбрасывают сайты, где много сведений о людях'],
    ['Отбор качества', 'программа-классификатор оценивает каждую страницу'],
    ['Обучающий набор', 'FineWeb, 15 триллионов английских токенов из 96 обходов'],
  ];
  const s1 = layer('1', title('Как из обхода интернета делают обучающий набор'),
    el('ol', { class: 'funnel' }, steps.map(([h, t], i) => el('li', { style: `--w:${100 - i * 9}%` }, el('strong', { text: h }), el('span', { text: t })))),
    el('p', { class: 'note', text: 'Схема по описаниям наборов Llama 3 и FineWeb. Ширина полос условная.' }));

  // 2. language shares of one crawl (data-sources/common-crawl)
  const max = Math.max(...langs.langs.map((l) => l.pct));
  const share = (p) => (p >= 1 ? ru(p, 1) : p >= 0.1 ? ru(p, 2) : ru(p, 3));
  const s2 = layer('2', title('Доля страниц по языкам, Common Crawl, ноябрь 2026'),
    el('ol', { class: 'pbars langs' }, langs.langs.map((l) => el('li', {},
      el('span', { class: 'tok', text: l.name }),
      el('span', { class: 'bar' }, el('i', { style: `width:${Math.max(0.15, 100 * l.pct / max).toFixed(2)}%` })),
      el('span', { class: 'p', text: `${share(l.pct)}%` })))),
    el('p', { class: 'note', text: `Язык каждой страницы определили автоматически. Английских страниц в ${ru(Math.round(langs.langs[0].pct / langs.langs.find((l) => l.id === 'bel').pct / 100) * 100)} раз больше, чем белорусских.` }));

  // 3. who pays for books (research L53, L54, L57, L59)
  const card = (h, ...t) => el('div', { class: 's-card' }, el('h3', { text: h }), t.map((x) => el('p', { class: 'q', text: x })));
  const s3 = layer('3', title('Кто платит за книги'), el('div', { class: 's-grid2' },
    card('Судья в США, дело Anthropic, 2025', 'Обучать на купленных книгах законно.', 'Собирать библиотеку из пиратских копий нет.'),
    card('Суд в Мюнхене, 2025', 'Модель OpenAI запомнила тексты песен и выдавала их.', 'Это нарушение авторского права.'),
    card('Мировое соглашение Anthropic с авторами', '1,5 миллиарда долларов.', 'Около 3000 долларов за книгу.'),
    card('Национальная библиотека Норвегии', '45 миллионов крон в год правообладателям.', 'Модели можно раздавать, сами тексты нет.'),
    card('Открытые собрания', 'Common Corpus, около 2 триллионов токенов без авторских прав или под открытыми лицензиями.')));

  // 4. models of the past (research L61-L63): what each one cannot know
  const yrs = [1800, 1950];
  const x = (y) => `${(100 * (y - yrs[0]) / (yrs[1] - yrs[0])).toFixed(2)}%`;
  const span = (from, to, label, cls) => el('div', { class: `tl-row ${cls || ''}` }, el('span', { class: 'tl-label', text: label }),
    el('span', { class: 'tl-track' }, el('i', { style: `left:${x(from)};width:calc(${x(to)} - ${x(from)})` })));
  const s4 = layer('4', title('Модели прошлого и годы их текстов'),
    el('div', { class: 'timeline-m' },
      span(1800, 1918, 'Wieszcz-XIX'),
      el('div', { class: 'tl-row' }, el('span', { class: 'tl-label', text: 'Ranke, пять моделей' }),
        el('span', { class: 'tl-track cuts' }, RANKE.map((y) => el('b', { style: `left:${x(y)}`, title: `до ${y}` }, el('span', { text: String(y) }))))),
      el('div', { class: 'tl-axis' }, [1800, 1850, 1900, 1950].map((y) => el('span', { style: `left:${x(y)}`, text: String(y) })))),
    el('p', { class: 'note', text: 'У Wieszcz-XIX показаны годы её текстов, у моделей Ranke только год, до которого изданы их тексты. Модель, которая читала тексты только до 1913 года, ничего не знает о Первой мировой войне. Насколько полно она знает свою эпоху, зависит от того, какие тексты оцифровали.' }));

  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Из чего состоит библиотека модели' }, s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 2.4

export const TRAIN_STEPS = 5000;
/** Knowledge cutoffs of the Ranke models (research L61). */
export const RANKE = [1913, 1929, 1933, 1939, 1946];
export const CHECKPOINTS = [0, 300, 1000, 2000, 5000];
const START = 'цифровая копия';

export function stage24({ makeModel }) {
  const model = makeModel();
  const before = model.sample(START, 50);
  const letters = (p, mark) => {
    const top = Array.from(p, (v, i) => ({ tok: ALPH[i] === ' ' ? 'пробел' : ALPH[i], p: v, i })).sort((a, b) => b.p - a.p).slice(0, 5);
    if (mark !== undefined && !top.some((t) => t.i === mark)) top[4] = { tok: ALPH[mark], p: p[mark], i: mark };
    return el('ol', { class: 'pbars' }, top.map((t) => el('li', { class: t.i === mark ? 'right' : '' },
      el('span', { class: 'tok', text: t.tok }), el('span', { class: 'bar' }, el('i', { style: `width:${(100 * t.p / top[0].p).toFixed(1)}%` })),
      el('span', { class: 'p', text: pct(t.p) }))));
  };
  const ALPH = model.alphabet;

  const s0 = layer('0', title('Модель до обучения'),
    el('p', { class: 'lm-sample' }, el('span', { class: 'pre', text: START }), el('strong', { text: before.slice(START.length) })),
    el('p', { class: 'note', text: `${ru(model.params)} параметров, пока это случайные числа. Модель читает по буквам, в её алфавите ${ALPH.length} знаков.` }));

  // one step: the same example before and after one correction, on a copy of the model
  const ctx = 'плас', right = ALPH.indexOf('т');
  const copy = model.copy();
  const pBefore = copy.probs(ctx);
  copy.update([[copy.context(ctx), right]], 0.5 / 32); // the share of one example in a training step
  const pAfter = copy.probs(ctx);
  const s1 = layer('1', title('Один шаг обучения'),
    el('p', { class: 'lm-prompt small' }, 'плас', el('span', { class: 'gap', text: 'т' })),
    el('div', { class: 's-grid2' },
      el('div', {}, el('p', { class: 'q', text: 'До шага' }), letters(pBefore, right)),
      el('div', {}, el('p', { class: 'q', text: 'После шага' }), letters(pAfter, right))),
    el('p', { class: 'note', text: `Правильная буква «т» выделена. После одного шага её вероятность выросла с ${pct(pBefore[right])} до ${pct(pAfter[right])}. Шаг маленький, поэтому их нужны тысячи.` }));

  // training, in chunks of up to 100 steps so that the page stays responsive (setTimeout keeps
  // going in a background tab, where requestAnimationFrame stops)
  const W = 300, H = 120;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const chart = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'curve', role: 'img', 'aria-label': 'Из скольких букв модель выбирает, по шагам обучения' });
  const line = svgEl('polyline', { points: '', fill: 'none' });
  const yOf = (c) => H - (H - 16) * (c / ALPH.length);
  function yOfTop() { return yOf(ALPH.length); }
  const label = (x, y, t, anchor) => { const n = svgEl('text', { x, y, 'text-anchor': anchor || 'start' }); n.textContent = t; return n; };
  chart.append(svgEl('line', { x1: 0, y1: H, x2: W, y2: H, class: 'axis' }), svgEl('line', { x1: 0, y1: yOfTop(), x2: W, y2: yOfTop(), class: 'axis dash' }),
    label(2, yOfTop() - 3, `${ALPH.length} знаков, наугад`), label(W, H - 4, 'шаги обучения', 'end'), line);
  const pts = [];
  const readout = el('p', { class: 'readout-l', 'aria-live': 'polite' });
  const samples = el('ol', { class: 'ckpts' });
  const addPoint = () => {
    const e = model.evaluate();
    pts.push([model.steps, e.choose]);
    line.setAttribute('points', pts.map(([s, c]) => `${(W * s / TRAIN_STEPS).toFixed(1)},${yOf(c).toFixed(1)}`).join(' '));
    readout.textContent = model.steps === 0
      ? `Шаг 0 из ${ru(TRAIN_STEPS)}. Модель гадает наугад, почти из всех ${ALPH.length} знаков.`
      : `Шаг ${ru(model.steps)} из ${ru(TRAIN_STEPS)}. Модель выбирает примерно из ${Math.round(e.choose)} ${plural(Math.round(e.choose), 'буквы', 'букв', 'букв')}.`;
    if (CHECKPOINTS.includes(model.steps)) {
      samples.append(el('li', {}, el('span', { class: 'pw', text: `шаг ${ru(model.steps)}` }), ' ',
        el('span', { class: 'pre', text: START }), model.sample(START, 50).slice(START.length)));
    }
  };
  addPoint();
  let running = false;
  const btn = el('button', { type: 'button', class: 'primary', text: 'Учить' });
  const tick = () => {
    if (!running) return;
    const next = Math.min(TRAIN_STEPS, model.steps + 100);
    const stop = CHECKPOINTS.find((c) => c > model.steps && c <= next) || next;
    model.train(stop - model.steps);
    addPoint();
    if (model.steps >= TRAIN_STEPS) { running = false; btn.textContent = 'Учить заново'; finish(); return; }
    setTimeout(tick, 150); // slow enough to follow the line, about 10 seconds in all
  };
  btn.addEventListener('click', () => {
    if (!running && model.steps >= TRAIN_STEPS) { model.reset(); pts.length = 0; samples.replaceChildren(); addPoint(); }
    running = !running;
    btn.textContent = running ? 'Пауза' : 'Учить дальше';
    if (running) setTimeout(tick, 0);
  });
  const result = el('p', { class: 'note', text: 'Нажмите «Учить», чтобы увидеть, что получится.' });
  const s2 = layer('2,3', title('Тысячи шагов обучения'), el('div', { class: 'train-row' }, btn, readout), chart, samples, result);
  function finish() {
    const e = model.evaluate();
    result.textContent = `После ${ru(TRAIN_STEPS)} шагов модель выбирает примерно из ${Math.round(e.choose)} букв. Слова похожи на русские, смысла в них нет. Модель запомнила, какие буквы стоят рядом, и только.`;
  }

  return { node: el('div', { class: 'stage', role: 'img', 'aria-label': 'Маленькая модель учится на тексте первой лекции' }, s0, s1, s2), model };
}
