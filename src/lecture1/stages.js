/**
 * The stages of lecture 1: one schematic picture per section that follows the text, a state
 * per paragraph (see src/lecture/scrolly.js). Pictures come from the real files (data.js,
 * plate-00805.js); numbers from their facts. Everything drawn "for the lecture" (example
 * labels, an example description) says so on the stage.
 */

import { el, jpeg, fill } from '../lecture/ui.js';
import { FIELD, SCALES, chainSteps } from './figures.js';
import { plural } from '../i18n/ru.js';

const layer = (on, ...kids) => el('div', { class: 'layer-s', 'data-on': on }, ...kids);
const title = (text) => el('p', { class: 's-title', text });
const pxw = (n) => `${n} ${plural(n, 'пиксель', 'пикселя', 'пикселей')}`;
const SVGNS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

function pixelated(img, width) {
  const c = document.createElement('canvas');
  const h = Math.max(1, Math.round(img.height * width / img.width));
  c.width = width; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, width, h);
  c.className = 'pix';
  return c;
}

// ---------------------------------------------------------------- 1.1

export function stage11({ images }) {
  const album = el('img', { src: jpeg(images.album), alt: 'Отпечаток из альбома Прокудина-Горского' });
  const pixCard = el('div');
  album.addEventListener('load', () => fill(pixCard, pixelated(album, 26)), { once: true });
  const lines = (n, cls) => el('div', { class: `lines ${cls || ''}` }, Array.from({ length: n }, (_, i) => el('i', { style: `width:${70 + ((i * 37) % 30)}%` })));
  const sources = layer('0',
    title('Старые вопросы'),
    el('div', { class: 's-grid3' },
      el('div', { class: 's-card' }, el('h4', { text: 'Романы' }), lines(9), el('p', { class: 'q', text: 'Как менялся язык писателей за сто лет?' })),
      el('div', { class: 's-card' }, el('h4', { text: 'Письма' }), lines(8, 'hand'), el('p', { class: 'q', text: 'Кто с кем переписывался?' })),
      el('div', { class: 's-card' }, el('h4', { text: 'Фотографии' }), album, el('p', { class: 'q', text: 'Что фотографы считали достойным снимка?' }))));
  const data = layer('1',
    title('Источник становится данными'),
    el('div', { class: 's-grid3' },
      el('div', { class: 's-card' }, el('h4', { text: 'Последовательность слов' }),
        el('div', { class: 'chips-row' }, ['старый', 'дом', 'стоял', 'у', 'реки', 'и', 'смотрел', 'на', 'город'].map((w) => el('span', { text: w })))),
      el('div', { class: 's-card' }, el('h4', { text: 'Строка таблицы' }),
        el('table', { class: 'mini-table' }, el('tr', {}, ['кто', 'кому', 'когда', 'откуда'].map((x) => el('th', { text: x }))),
          el('tr', {}, ['А.', 'Б.', '1762', 'Париж'].map((x) => el('td', { text: x }))))),
      el('div', { class: 's-card' }, el('h4', { text: 'Пиксели и запись' }), pixCard,
        el('p', { class: 'q', text: 'Снимок шириной 26 пикселей' }))));

  // field map: nine directions around the heritage
  const detail = el('div', { class: 'orbit-detail', 'aria-live': 'polite' }, el('p', { class: 'note', text: 'Нажмите на направление.' }));
  const lineSvg = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const n = FIELD.length;
  const nodes = FIELD.map((f, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const x = 50 + 40 * Math.cos(a), y = 50 + 40 * Math.sin(a);
    lineSvg.append(svg('line', { x1: 50, y1: 50, x2: x, y2: y }));
    const b = el('button', { type: 'button', class: 'node', 'aria-pressed': 'false', style: `left:${x}%;top:${y}%`, text: f.title,
      onclick: () => {
        for (const o of nodes) o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
        const topics = f.topic.split('; ');
        fill(detail, el('p', {}, el('strong', { text: `${f.title}. ` }), f.can),
          el('p', {}, el('strong', { text: 'Проверять: ' }), f.check),
          el('p', { class: 'note', text: `${topics.length > 1 ? 'Темы курса' : 'Тема курса'}: ${topics.map((s) => `«${s}»`).join(' и ')}.` }));
      } });
    return b;
  });
  const field = layer('2', title('Что ИИ уже умеет'),
    el('div', { class: 'orbit' }, lineSvg, el('div', { class: 'core', text: 'Наследие' }), nodes), detail);
  const chainL = layer('3', title('Цепочка решений, и в ней ИИ'),
    el('div', { class: 'dchain' },
      ['Выбрали, что оцифровать', 'Выбрали, как снимать', 'Описали в каталоге', 'Распознали текст'].flatMap((d) => [el('span', { class: 'd', text: d }), el('span', { class: 'arrow', text: '→' })]),
      ['ИИ раскрасил', 'ИИ описал', 'ИИ нашёл'].flatMap((d, i, a) => [el('span', { class: 'd ai', text: d }), i < a.length - 1 ? el('span', { class: 'arrow', text: '→' }) : null])),
    el('p', { class: 'note', text: 'Сплошные рамки: решения людей. Пунктир: звенья, которые всё чаще делает ИИ.' }));
  const coll = layer('4', title('Коллекция лекции'),
    el('img', { src: jpeg(images.composite), alt: 'Цветная сборка снимка Далматова', style: 'max-height:78%;max-width:100%;display:block;margin:0 auto' }),
    el('p', { class: 'note', text: 'Прокудин-Горский, Далматов, 1912. Цвет собран из трёх кадров стеклянной пластины.' }));
  return { node: el('div', { class: 'stage' }, sources, data, field, chainL, coll), show(i) { if (i === 2 && !nodes.some((b) => b.getAttribute('aria-pressed') === 'true')) nodes[1].click(); } };
}

// ---------------------------------------------------------------- 1.2

const BOXES = [ // fractions of the rendering, drawn by hand for the lecture
  ['башня', 0.005, 0.40, 0.17, 0.81], ['корпус с аркадой', 0.48, 0.73, 0.85, 1.0], ['сараи', 0.17, 0.62, 0.6, 0.78],
  ['дорога', 0.27, 0.49, 0.5, 0.62], ['река', 0.0, 0.37, 1.0, 0.49],
];
const ZOOMS = { whole: [0, 0, 1, 1], monastery: [0, 0.38, 0.55, 1.0], tower: [0, 0.38, 0.2, 0.84] };

export function stage12({ images }) {
  const img = el('img', { src: jpeg(images.rendering), alt: 'Вид на реку Исеть с колокольни монастыря, Далматов, 1912' });
  const boxes = el('div', { class: 'boxes layer-s', 'data-on': '2', style: 'padding:0' },
    BOXES.map(([name, x0, y0, x1, y1]) => el('div', { class: 'b', style: `left:${x0 * 100}%;top:${y0 * 100}%;width:${(x1 - x0) * 100}%;height:${(y1 - y0) * 100}%` }, el('span', { text: name }))));
  const cam = el('div', { class: 'cam' }, img, boxes);
  const vp = el('div', { class: 'viewport' }, cam);
  const stageNode = el('div', { class: 'stage' });
  const look = (box) => {
    const W = stageNode.clientWidth, H = stageNode.clientHeight;
    if (!W || !img.naturalWidth) return;
    const iw = W, ih = W * img.naturalHeight / img.naturalWidth;
    img.style.width = `${iw}px`;
    const [x0, y0, x1, y1] = box;
    const bw = (x1 - x0) * iw, bh = (y1 - y0) * ih;
    const k = Math.min(W / bw, (H - 70) / bh);
    const tx = (W - bw * k) / 2 - x0 * iw * k, ty = (H - 70 - bh * k) / 2 - y0 * ih * k;
    cam.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
  };
  const lerpBox = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const slide = (v) => (v <= 50 ? lerpBox(ZOOMS.whole, ZOOMS.monastery, v / 50) : lerpBox(ZOOMS.monastery, ZOOMS.tower, (v - 50) / 50));
  const range = el('input', { type: 'range', min: '0', max: '100', value: '0', 'aria-label': 'Масштаб: от всего снимка к башне',
    oninput: () => { cam.style.transition = 'none'; look(slide(Number(range.value))); } });
  const q = el('p', { 'aria-live': 'polite' });
  const tabs = SCALES.map((s, i) => el('button', { type: 'button', text: s.label, 'aria-pressed': 'false',
    onclick: () => { cam.style.transition = ''; tabs.forEach((b) => b.setAttribute('aria-pressed', b === tabs[i] ? 'true' : 'false'));
      look([ZOOMS.whole, ZOOMS.monastery, ZOOMS.tower][i]); q.textContent = s.q; } }));
  const ui1 = el('div', { class: 'cam-ui layer-s', 'data-on': '1', style: 'top:auto;padding-top:32px' },
    range, el('p', { text: 'Двигайте ползунок: от всей местности к одной постройке.' }));
  const ui2 = el('div', { class: 'cam-ui layer-s', 'data-on': '2', style: 'top:auto' },
    el('p', { text: 'Так выглядит разметка, которую делает модель: рамки и названия. Здесь рамки нарисованы вручную для лекции.' }));
  const ui3 = el('div', { class: 'cam-ui layer-s', 'data-on': '3', style: 'top:auto' }, el('div', { class: 'tabs' }, tabs), q);
  const dots = layer('0', title('Дальнее чтение: вся коллекция сразу'),
    el('div', { class: 'dots' }, Array.from({ length: 640 }, (_, i) => el('i', { class: i === 287 ? 'me' : '' }))),
    el('p', { class: 'note', text: 'Каждый квадрат один снимок. Дальнее чтение смотрит на все сразу, близкое на один.' }));
  const vpLayer = el('div', { class: 'layer-s', 'data-on': '1,2,3', style: 'padding:0' }, vp);
  fill(stageNode, dots, vpLayer, ui1, ui2, ui3);
  let state = 0;
  const reflow = () => {
    if (state === 1) look(slide(Number(range.value)));
    else if (state === 2) look(ZOOMS.whole);
    else if (state === 3) (tabs.find((b) => b.getAttribute('aria-pressed') === 'true') || tabs[0]).click();
  };
  img.addEventListener('load', reflow);
  new ResizeObserver(reflow).observe(stageNode);
  return { node: stageNode, show(i) { state = i; cam.style.transition = ''; reflow(); } };
}

// ---------------------------------------------------------------- 1.3

export function stage13({ images, facts }) {
  const steps = chainSteps(facts);
  const did = {
    plate: 'Прокудин-Горский снял три кадра через три фильтра.',
    scan: 'Библиотека Конгресса отсканировала пластину целиком.',
    composite: 'Программа совместила кадры и сложила цвет.',
    rendering: 'Люди обрезали края, выровняли цвет, убрали царапины.',
    screen: 'Сайт уменьшил копию и сжал её для показа.',
    record: 'Каталогизатор описал снимок по-английски и латиницей.',
  };
  const detail = el('div', { class: 'copy-detail', 'aria-live': 'polite' }, el('p', { class: 'note', text: 'Нажмите на шаг.' }));
  const thumb = (s) => {
    if (s.glass) return el('div', { class: 'thumb' }, el('div', { class: 'glass-mini' }));
    if (s.record) return el('div', { class: 'thumb' }, el('div', { class: 'rec-mini', text: 'g. Dalmatov. Vid na r. Isetʹ… 1912. LC-P87- 4556' }));
    return el('div', { class: 'thumb' }, el('img', { src: jpeg(images[s.image]), alt: '', style: s.small ? 'max-width:40%' : '' }));
  };
  const cards = steps.map((s) => {
    const b = el('button', { type: 'button', class: 'copy', 'aria-pressed': 'false', 'data-id': s.id }, thumb(s), el('span', { text: s.title }));
    b.addEventListener('click', () => {
      for (const c of cards) c.setAttribute('aria-pressed', c === b ? 'true' : 'false');
      fill(detail, el('p', {}, el('strong', { text: `${s.title}. ` }), did[s.id]), el('p', {}, el('strong', { text: 'Сохранилось. ' }), s.keep));
    });
    return b;
  });
  const branch = el('div', { class: 'ai-branch layer-s', 'data-on': '2', style: 'position:static;padding:0' },
    el('span', { text: 'дальше: ИИ раскрашивает' }), el('span', { text: 'ИИ описывает' }), el('span', { text: 'ИИ ищет' }));
  const node = el('div', { class: 'stage', style: 'padding:22px;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto' },
    title('Путь пластины prok.00805'), el('div', { class: 'copies' }, cards), branch,
    el('div', { class: 'layer-s', 'data-on': '3', style: 'position:static;padding:0' }, detail));
  return { node, show(i) {
    cards.forEach((c, j) => { c.classList.toggle('lit', i >= 1 || j === 0); c.disabled = i < 3; });
    if (i === 3 && !cards.some((c) => c.getAttribute('aria-pressed') === 'true')) cards[1].click();
  } };
}

// ---------------------------------------------------------------- 1.4

export function stage14({ images, facts, plate }) {
  const n = facts.negative;
  // 0: loupe over the detail, reading pixels
  const base = el('canvas', { class: 'base', 'aria-label': 'Деталь снимка. Наведите или нажмите, чтобы измерить пиксель.' });
  const loupe = el('canvas', { class: 'loupe', width: '15', height: '15', hidden: true });
  const read = el('div', { class: 'readout', 'aria-live': 'polite', text: 'Наведите на картинку или нажмите на неё.' });
  const detailImg = el('img', { src: jpeg(images.detail_3337), alt: '' });
  let dctx = null;
  detailImg.addEventListener('load', () => {
    base.width = detailImg.naturalWidth; base.height = detailImg.naturalHeight;
    dctx = base.getContext('2d', { willReadFrequently: true });
    dctx.drawImage(detailImg, 0, 0);
  });
  const measure = (e) => {
    if (!dctx) return;
    const r = base.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * base.width), y = Math.floor((e.clientY - r.top) / r.height * base.height);
    if (x < 0 || y < 0 || x >= base.width || y >= base.height) return;
    const [R, G, B] = dctx.getImageData(x, y, 1, 1).data;
    fill(read, `Пиксель ${x}, ${y}: `, el('span', { class: 'r', text: `красный ${R}` }), ', ', el('span', { class: 'g', text: `зелёный ${G}` }), ', ', el('span', { class: 'b', text: `синий ${B}` }));
    const lc = loupe.getContext('2d');
    lc.imageSmoothingEnabled = false;
    lc.clearRect(0, 0, 15, 15);
    lc.drawImage(base, x - 7, y - 7, 15, 15, 0, 0, 15, 15);
    lc.strokeStyle = '#ff0000'; lc.lineWidth = 0.3; lc.strokeRect(7, 7, 1, 1);
    const wr = base.parentNode.getBoundingClientRect();
    loupe.hidden = false;
    loupe.style.left = `${e.clientX - wr.left + 20}px`;
    loupe.style.top = `${e.clientY - wr.top - 170}px`;
  };
  base.addEventListener('pointermove', measure);
  base.addEventListener('pointerdown', measure);
  base.addEventListener('pointerleave', () => { loupe.hidden = true; });
  const l0 = layer('0', el('div', { class: 'loupe-wrap' }, base, loupe, read));

  // 1: the plate as a drawing with its dimensions
  const l1 = layer('1', el('div', { class: 'drawing' },
    el('div', { class: 'strip-box' },
      el('img', { src: jpeg(images.strip), alt: 'Скан стеклянной пластины, три кадра' }),
      el('div', { class: 'dim v' }, el('span', { text: `${pxw(n.height)} = ${(n.height / n.ppi * 2.54).toFixed(1).replace('.', ',')} см` })),
      el('div', { class: 'dim h' }, el('span', { text: `${n.width} = ${(n.width / n.ppi * 2.54).toFixed(2).replace('.', ',')} см` }))),
    el('div', { class: 'facts-col' },
      el('b', { text: `${n.ppi}` }), 'пикселей на дюйм', el('br'), el('br'),
      el('b', { text: `${Math.round(n.bytes / 1e6)} МБ` }), 'файл скана, 2000 год')));

  // 2: resolution slider on the detail
  const res = el('canvas', { 'aria-label': 'Деталь при выбранной ширине снимка' });
  const det = facts.detail;
  const levels = [facts.rendering.width, ...det.levels.map((l) => l.whole_width)].filter((v, i, a) => a.indexOf(v) === i);
  const MAXW = levels[0], MINW = levels[levels.length - 1];
  const readRes = el('p', { class: 'res-read', 'aria-live': 'polite' });
  const slider = el('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Ширина всего снимка в пикселях' });
  const drawRes = () => {
    if (!detailImg.naturalWidth) return;
    const k = Number(slider.value) / 1000;
    const whole = Math.round(Math.exp(Math.log(MAXW) + (Math.log(MINW) - Math.log(MAXW)) * k));
    const dw = Math.max(2, Math.round(detailImg.naturalWidth * whole / MAXW));
    const dh = Math.max(2, Math.round(detailImg.naturalHeight * whole / MAXW));
    const small = document.createElement('canvas');
    small.width = dw; small.height = dh;
    small.getContext('2d').drawImage(detailImg, 0, 0, dw, dh);
    res.width = detailImg.naturalWidth; res.height = detailImg.naturalHeight;
    const c = res.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(small, 0, 0, res.width, res.height);
    fill(readRes, 'Весь снимок ', el('b', { text: String(whole) }), ` ${plural(whole, 'пиксель', 'пикселя', 'пикселей')} в ширину, на эту деталь ${pxw(dw)}.`);
  };
  slider.addEventListener('input', drawRes);
  detailImg.addEventListener('load', drawRes);
  const l2 = layer('2', el('div', { class: 'res-stage' }, readRes, res, slider));

  // 3: three frames become three colours
  const disp = plate.facts.display;
  const frameCanvases = [1, 2, 3].map(() => el('canvas', { width: String(disp.width), height: String(disp.height) }));
  const mixed = el('canvas', { width: String(disp.width), height: String(disp.height) });
  const chans = plate.facts.channel_of_frame;
  const PURE = { blue: '#0000ff', green: '#00ff00', red: '#ff0000' };
  const NAME = { blue: 'синий', green: 'зелёный', red: 'красный' };
  const frameImgs = [1, 2, 3].map((k) => el('img', { src: jpeg(plate.images[`frame${k}`]), alt: '' }));
  let tintK = 0;
  const drawFrames = () => {
    if (!frameImgs.every((im) => im.complete && im.naturalWidth)) return;
    const mc = mixed.getContext('2d');
    mc.globalCompositeOperation = 'source-over';
    mc.fillStyle = '#000'; mc.fillRect(0, 0, disp.width, disp.height);
    const tint = (x, i, k) => {
      x.globalCompositeOperation = 'source-over';
      x.drawImage(frameImgs[i], 0, 0, disp.width, disp.height);
      if (k > 0) {
        x.globalCompositeOperation = 'multiply';
        x.globalAlpha = k;
        x.fillStyle = PURE[chans[i]];
        x.fillRect(0, 0, disp.width, disp.height);
        x.globalAlpha = 1;
      }
    };
    // The mix always adds fully tinted frames (grey frames added together would be white);
    // it fades in as the frames take their colours.
    const off = document.createElement('canvas');
    off.width = disp.width; off.height = disp.height;
    frameCanvases.forEach((c, i) => {
      tint(c.getContext('2d'), i, tintK);
      tint(off.getContext('2d'), i, 1);
      mc.globalCompositeOperation = 'lighter';
      mc.drawImage(off, 0, 0);
    });
    mixed.style.opacity = String(0.15 + 0.85 * tintK);
  };
  frameImgs.forEach((im) => im.addEventListener('load', drawFrames));
  const l3 = layer('3', title('Три чёрно-белых кадра становятся тремя цветами'),
    el('div', { class: 'frames3' }, frameCanvases.map((c, i) => el('figure', {}, c, el('figcaption', { text: `кадр ${i + 1}, ${NAME[chans[i]]} фильтр` })))),
    el('div', { class: 'mixed' }, mixed, el('p', { class: 'note', text: 'Кадры, сложенные без сдвига: цветные каймы у башни и крыш. Уберите их в рисунке ниже.' })));
  let anim = 0;
  const animateTint = () => {
    cancelAnimationFrame(anim);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    const step = (now) => {
      tintK = reduce ? 1 : Math.min(1, (now - t0) / 1400);
      drawFrames();
      if (tintK < 1) anim = requestAnimationFrame(step);
    };
    tintK = 0; drawFrames();
    anim = requestAnimationFrame(step);
  };
  return { node: el('div', { class: 'stage' }, l0, l1, l2, l3), show(i) { if (i === 3) animateTint(); if (i === 2) drawRes(); } };
}

// ---------------------------------------------------------------- 1.5

export function stage15({ images, facts }) {
  const l0 = layer('0', title('Что не попадает в кадр сканера'),
    el('div', { class: 'page-model' },
      el('div', { class: 'album-page' },
        el('img', { src: jpeg(images.album), alt: 'Отпечаток на листе альбома' }),
        el('div', { class: 'scanframe', style: 'left:29%;top:10%;width:48%;height:80%' }, el('span', { text: 'кадр сканера' })),
        el('div', { class: 'ghost', style: 'left:79%;top:14%;width:17%;height:62%', text: 'подпись на поле' }),
        el('div', { class: 'ghost', style: 'left:3%;top:20%;width:23%;height:46%', text: 'что рядом на листе' }),
        el('div', { class: 'ghost', style: 'left:4%;top:76%;width:38%;height:17%', text: 'оборот, толщина, фактура' }))));
  const l1 = layer('1', title('Скан отпечатка из альбома'),
    el('img', { src: jpeg(images.album), alt: 'Скан отпечатка из альбома', style: 'max-height:84%;max-width:100%;display:block;margin:0 auto' }),
    el('p', { class: 'note', text: 'Скан цветной: видны коричневый тон отпечатка и пятна на бумаге.' }));
  const l2 = layer('2', title(`Правый край, ${facts.album_edge.width_px} пикселей`),
    el('div', { class: 'edge-pair' },
      el('div', { class: 'whole' }, el('img', { src: jpeg(images.album), alt: '' }), el('div', { class: 'hl' })),
      el('div', { class: 'zoomed' }, el('img', { src: jpeg(images.album_edge), alt: 'Край скана с началом подписи', class: 'pix' }))));
  const D = [
    ['seen', 'Молодая женщина сидит среди кустов и сосен.', 'видно на снимке'],
    ['seen', 'На ней кружевной головной убор и белая блузка.', 'видно на снимке'],
    ['record', 'Олонецкая губерния.', 'взято из записи каталога'],
    ['guess', 'Её зовут Мария, она дочь местного старосты.', 'догадка: на снимке этого нет'],
    ['guess', 'Снимок сделан летом, в праздник.', 'догадка: не проверить по снимку'],
  ];
  const l3 = layer('3', title('Пример описания, которое мог бы написать ИИ'),
    el('div', { class: 'descr' },
      el('img', { src: jpeg(images.album), alt: '' }),
      el('div', {}, el('ol', {}, D.map(([k, s, why]) => el('li', { class: k }, s, el('small', { text: why })))),
        el('p', { class: 'legend', text: 'Описание составлено для лекции. Зелёное видно, синее из каталога, пунктир придумано.' }))));
  return { node: el('div', { class: 'stage' }, l0, l1, l2, l3) };
}

// ---------------------------------------------------------------- 1.6

const PAIRS = [['О', 'O'], ['л', 'l'], ['о', 'o'], ['н', 'n'], ['е', 'e'], ['ц', 't︠s︡', 'U+FE20 U+FE21'], ['к', 'k'], ['о', 'o'], ['й', 'ĭ', 'U+012D']];
const PAIRS2 = [['к', 'k'], ['р', 'r'], ['е', 'e'], ['с', 's'], ['т', 't'], ['ь', 'ʹ', 'U+02B9'], ['я', 'i︠a︡', 'U+FE20 U+FE21'], ['н', 'n'], ['к', 'k'], ['и', 'i']];

export function stage16() {
  const tl = layer('0', title('Кто хранит и описывает коллекцию'),
    el('div', { class: 'timeline' },
      el('div', {}, el('b', { text: 'Начало XX века' }), 'Прокудин-Горский снимает Российскую империю на стеклянные пластины.'),
      el('div', {}, el('b', { text: '1948' }), 'Коллекцию покупает Библиотека Конгресса США.'),
      el('div', {}, el('b', { text: '2000' }), 'Пластины и альбом сканируют. Каталог по-английски, названия латиницей.'),
      el('div', {}, el('b', { text: '2022' }), 'Новые цветные версии снимков.'),
      el('div', { class: 'ai' }, el('b', { text: '2026' }), 'Библиотека испытывает языковые модели на своём каталоге.')));
  const word = (pairs) => el('div', { class: 'row' }, pairs.map(([c, l, cp]) => el('div', { class: `ch ${cp ? 'special' : ''}` },
    el('span', { class: 'cy', text: c }), el('span', { class: 'arrow', text: '↓' }), el('span', { class: 'la', text: l }), el('span', { class: 'cp', text: cp || '' }))));
  const tr = layer('1', title('Как русское слово становится записью каталога'),
    el('div', { class: 'translit' }, word(PAIRS), word(PAIRS2),
      el('p', { class: 'note', text: 'Красным отмечены особые знаки. Дужка над парой букв состоит из двух невидимых служебных знаков Unicode.' })));
  // exact search vs similarity, as a diagram
  const map = svg('svg', { viewBox: '0 0 300 120', 'aria-hidden': 'true' });
  const pts = [[60, 40, 'Olonet︠s︡koĭ', 1], [80, 62, 'Olonetskoi', 1], [100, 34, 'Олонецкой', 1], [210, 80, 'Dalmatov', 0], [240, 40, 'Isetʹ', 0], [180, 30, 'kolokolʹni', 0]];
  map.append(svg('circle', { cx: 80, cy: 46, r: 40, fill: 'none', stroke: 'currentColor', 'stroke-dasharray': '4 3', opacity: '0.6' }));
  for (const [x, y, t, near] of pts) {
    map.append(svg('circle', { cx: x, cy: y, r: 4, fill: near ? 'currentColor' : 'none', stroke: 'currentColor' }));
    const tx = svg('text', { x: x + 7, y: y + 4, 'font-size': '10', fill: 'currentColor', 'font-family': 'Bahnschrift, sans-serif' });
    tx.textContent = t;
    map.append(tx);
  }
  const lanes = layer('2', title('Два способа искать «Олонецкой»'),
    el('div', { class: 'lanes' },
      el('div', { class: 'lane' }, el('b', { text: 'По буквам' }), 'Запрос сравнивается с записью знак за знаком. ', el('span', { class: 'miss', text: 'Кириллица не совпадает с латиницей: 0 записей.' })),
      el('div', { class: 'lane' }, el('b', { text: 'По смыслу' }), 'Модель ставит слова на «карту смыслов» и ищет соседей. ', el('span', { class: 'hit', text: 'Разные написания одного слова оказываются рядом.' }), map,
        el('p', { class: 'note', text: 'Схема для лекции, а не настоящая карта модели.' }))));
  const forms = layer('3', title('Пять записей одного названия'),
    el('div', { class: 'lanes' }, ['По-русски', 'Запись каталога, с дужками', 'Без дужек', 'Простыми латинскими буквами', 'Английский перевод'].map((s, i) =>
      el('div', { class: 'lane', style: i === 1 ? 'outline:3px solid var(--accent)' : '' }, s))),
    el('p', { class: 'note', text: 'Найдите запрос, который находит вторую запись. Рисунок ниже.' }));
  return { node: el('div', { class: 'stage' }, tl, tr, lanes, forms) };
}

// ---------------------------------------------------------------- 1.7

export function stage17() {
  const f = (label, v, ai) => el('div', { class: `f ${ai ? 'ai' : ''}` }, el('span', { text: label }), el('span', {}, el('i', { text: v })));
  const l = (on, extra) => layer(on, title('Карточка проекта, шаг 1'), el('div', { class: 'pcard' },
    f('Коллекция', 'фотоархив, письма, газеты, карты, ноты...'),
    f('Кто хранит', 'музей, библиотека, архив'),
    f('Адрес в сети', 'ссылка'),
    f('Условия использования', 'раздел о правах на сайте коллекции'),
    extra ? f('Что ИИ мог бы сделать', 'прочитать, описать, найти, сравнить', true) : null,
    extra ? f('В чём ИИ может ошибиться', 'что модель не увидит или додумает', true) : null));
  return { node: el('div', { class: 'stage' }, l('0', false), l('1,2', true)) };
}
