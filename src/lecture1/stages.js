/**
 * The stages of lecture 1: one schematic picture per section that follows the text, a state
 * per paragraph (see src/lecture/scrolly.js). Pictures come from the real files (data.js,
 * plate-00805.js); numbers from their facts. Everything drawn "for the lecture" (example
 * labels, an example description) says so on the stage.
 */

import { el, jpeg, fill } from '../lecture/ui.js';
import { FIELD, SCALES, LABS, chainSteps } from './figures.js';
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
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', `Снимок, уменьшенный до ${width} пикселей в ширину`);
  return c;
}

// ---------------------------------------------------------------- 1.1

export function stage11({ images }) {
  const photo = el('img', { src: jpeg(images.rendering), alt: 'Цветной снимок Прокудина-Горского' });
  const pixCard = el('div');
  photo.addEventListener('load', () => fill(pixCard, pixelated(photo, 26)), { once: true });
  const lines = (n, cls) => el('div', { class: `lines ${cls || ''}` }, Array.from({ length: n }, (_, i) => el('i', { style: `width:${70 + ((i * 37) % 30)}%` })));
  const sources = layer('0',
    title('Старые вопросы'),
    el('div', { class: 's-grid3' },
      el('div', { class: 's-card' }, el('h3', { text: 'Романы' }), lines(9), el('p', { class: 'q', text: 'Как менялся язык писателей за сто лет?' })),
      el('div', { class: 's-card' }, el('h3', { text: 'Письма' }), lines(8, 'hand'), el('p', { class: 'q', text: 'Кто с кем переписывался?' })),
      el('div', { class: 's-card' }, el('h3', { text: 'Фотографии' }), photo, el('p', { class: 'q', text: 'Что фотографы считали достойным снимка?' }))));
  const data = layer('1',
    title('Источник становится данными'),
    el('div', { class: 's-grid3' },
      el('div', { class: 's-card' }, el('h3', { text: 'Последовательность слов' }),
        el('div', { class: 'chips-row' }, ['старый', 'дом', 'стоял', 'у', 'реки', 'и', 'смотрел', 'на', 'город'].map((w) => el('span', { text: w })))),
      el('div', { class: 's-card' }, el('h3', { text: 'Строка таблицы' }),
        el('table', { class: 'mini-table' }, el('tr', {}, ['кто', 'кому', 'когда', 'откуда'].map((x) => el('th', { text: x }))),
          el('tr', {}, ['А.', 'Б.', '1762', 'Париж'].map((x) => el('td', { text: x }))))),
      el('div', { class: 's-card' }, el('h3', { text: 'Цветные квадратики' }), pixCard,
        el('p', { class: 'q', text: 'Цвет каждого квадратика компьютер записывает числами' }))));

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
          el('p', {}, el('strong', { text: 'Что проверять. ' }), f.check),
          el('p', { class: 'note', text: `Подробнее об этом ${topics.length > 1 ? 'в темах курса' : 'в теме курса'} ${topics.map((s) => `«${s}»`).join(' и ')}.` }));
      } });
    return b;
  });
  const field = layer('2', title('Что ИИ уже умеет'),
    el('div', { class: 'orbit' }, lineSvg, el('div', { class: 'core', text: 'Наследие' }), nodes), detail);
  const chainL = layer('3', title('Цепочка решений, в которую входит ИИ'),
    el('div', { class: 'dchain' },
      ['Выбрали, что оцифровать', 'Выбрали, как снимать', 'Описали в каталоге'].flatMap((d) => [el('span', { class: 'd', text: d }), el('span', { class: 'arrow', text: '→' })]),
      ['ИИ прочитал текст', 'ИИ раскрасил', 'ИИ описал'].flatMap((d, i, a) => [el('span', { class: 'd ai', text: d }), i < a.length - 1 ? el('span', { class: 'arrow', text: '→' }) : null])),
    el('p', { class: 'note', text: 'На белом фоне решения людей, в пунктирной рамке работа, которую всё чаще делает ИИ.' }));
  const coll = layer('4', title('Коллекция лекции'),
    el('img', { src: jpeg(images.composite), alt: 'Цветная сборка снимка Далматова', style: 'max-height:78%;max-width:100%;display:block;margin:0 auto' }),
    el('p', { class: 'note', text: 'Прокудин-Горский, Далматов, 1912. Цвет собран из трёх кадров стеклянной пластины.' }));
  return { node: el('div', { class: 'stage' }, sources, data, field, chainL, coll), show(i) { if (i === 2 && !nodes.some((b) => b.getAttribute('aria-pressed') === 'true')) nodes[1].click(); } };
}

// ---------------------------------------------------------------- 1.2

const BOXES = [ // fractions of the rendering, drawn by hand for the lecture
  ['башня', 0.005, 0.40, 0.17, 0.81], ['корпус с аркадой', 0.48, 0.73, 0.85, 1.0], ['сараи', 0.17, 0.62, 0.6, 0.78],
  ['дорога', 0.27, 0.49, 0.5, 0.62], ['река', 0.2, 0.37, 1.0, 0.49],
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
  const range = el('input', { type: 'range', min: '0', max: '100', value: '0', 'aria-label': 'Масштаб от всего снимка до башни',
    oninput: () => { cam.style.transition = 'none'; look(slide(Number(range.value))); } });
  const q = el('p', { 'aria-live': 'polite' });
  const tabs = SCALES.map((s, i) => el('button', { type: 'button', text: s.label, 'aria-pressed': 'false',
    onclick: () => { cam.style.transition = ''; tabs.forEach((b) => b.setAttribute('aria-pressed', b === tabs[i] ? 'true' : 'false'));
      look([ZOOMS.whole, ZOOMS.monastery, ZOOMS.tower][i]); q.textContent = s.q; } }));
  const ui1 = el('div', { class: 'cam-ui layer-s', 'data-on': '1', style: 'top:auto;padding-top:32px' },
    range, el('p', { text: 'Двигайте ползунок, чтобы перейти от всей местности к одной постройке.' }));
  const ui2 = el('div', { class: 'cam-ui layer-s', 'data-on': '2', style: 'top:auto' },
    el('p', { text: 'Модель размечает снимок рамками и названиями примерно так, как здесь. Эти рамки нарисованы для лекции вручную.' }));
  const ui3 = el('div', { class: 'cam-ui layer-s', 'data-on': '3', style: 'top:auto' }, el('div', { class: 'tabs' }, tabs), q);
  const dots = layer('0', title('Дальнее чтение охватывает всю коллекцию'),
    el('div', { class: 'dots' }, Array.from({ length: 640 }, (_, i) => el('i', { class: i === 287 ? 'me' : '' }))),
    el('p', { class: 'note', text: 'Каждый квадрат обозначает один источник, например роман. При дальнем чтении смотрят на все квадраты сразу. При близком читают один, здесь он выделен цветом.' }));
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

// States: 0 the plate, 1 five copies, 2 paradata (same picture), 3 machines and AI, 4 the steps open.
export function stage13({ images, facts }) {
  const steps = chainSteps(facts);
  const did = {
    plate: 'Прокудин-Горский снял три кадра через три фильтра.',
    scan: 'Библиотека Конгресса отсканировала пластину целиком.',
    composite: 'Программа совместила кадры и сложила цвет.',
    rendering: 'Фотограф Уолтер Франкхаузер обрезал края, выровнял цвет, убрал царапины.',
    screen: 'Сайт уменьшил копию и сжал её для показа.',
    record: 'Сотрудник библиотеки описал снимок по-английски, а название записал латинскими буквами.',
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
  const branch = el('div', { class: 'ai-branch layer-s', 'data-on': '3', style: 'position:static;padding:0' },
    el('span', { text: 'ИИ может раскрасить копию' }), el('span', { text: 'ИИ может её описать' }), el('span', { text: 'ИИ может её найти' }));
  const node = el('div', { class: 'stage', style: 'padding:22px;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto' },
    title('Путь одной пластины'), el('div', { class: 'copies' }, cards), branch,
    el('div', { class: 'layer-s', 'data-on': '4', style: 'position:static;padding:0' }, detail));
  return { node, show(i) {
    cards.forEach((c, j) => { c.classList.toggle('lit', i >= 1 || j === 0); c.disabled = i < 4; });
    if (i === 4 && !cards.some((c) => c.getAttribute('aria-pressed') === 'true')) cards[1].click();
  } };
}

// ---------------------------------------------------------------- 1.4

export function stage14({ images, facts, plate }) {
  const n = facts.negative;
  // 0: loupe over the detail, reading pixels
  const base = el('canvas', { class: 'base', role: 'img', 'aria-label': 'Деталь снимка. Наведите или нажмите, чтобы измерить пиксель.' });
  const loupe = el('canvas', { class: 'loupe', width: '15', height: '15', hidden: true, 'aria-hidden': 'true' });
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
      el('div', { class: 'dim v' }, el('span', { text: `${n.height} = ${(n.height / n.ppi * 2.54).toFixed(1).replace('.', ',')} см` })),
      el('div', { class: 'dim h' }, el('span', { text: `${n.width} = ${(n.width / n.ppi * 2.54).toFixed(2).replace('.', ',')} см` }))),
    el('div', { class: 'facts-col' },
      el('b', { text: `${n.ppi}` }), 'пикселей на дюйм', el('br'), el('br'),
      el('b', { text: `${Math.round(n.bytes / 1e6)} МБ` }), 'файл скана, 2000 год')));

  // 2: resolution slider on the detail
  const res = el('canvas', { role: 'img', 'aria-label': 'Деталь при выбранной ширине снимка' });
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
  const l2 = layer('2', el('div', { class: 'res-stage' }, readRes, res, slider, el('p', { class: 'note', text: 'Двигайте ползунок вправо, и копия станет меньше.' })));

  // 3: three frames become three colours
  const disp = plate.facts.display;
  const frameCanvases = [1, 2, 3].map((k) => el('canvas', { width: String(disp.width), height: String(disp.height), role: 'img', 'aria-label': `Кадр ${k}, окрашенный в цвет своего фильтра` }));
  const mixed = el('canvas', { width: String(disp.width), height: String(disp.height), role: 'img', 'aria-label': 'Три окрашенных кадра, сложенные без сдвига' });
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
    el('div', { class: 'mixed' }, mixed, el('p', { class: 'note', text: 'Если сложить кадры без сдвига, у башни и крыш появятся цветные каймы. В рисунке ниже вы их уберёте.' })));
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

export function stage15() {
  // one board of seven laboratories; each paragraph lights a group (1 texts, 2 manuscripts and
  // newspapers, 3 images, cities, catalogues); the first paragraph shows all of them
  const cards = LABS.map((l) => el('div', { class: 'lab', 'data-group': String(l.group) },
    el('b', { text: l.name }), el('span', { class: 'lab-who', text: l.who }),
    el('span', { class: 'what', text: l.what }), el('p', { text: l.result })));
  const board = el('div', { class: 'labs-board' }, cards);
  const node = el('div', { class: 'stage', style: 'padding:22px;display:grid;grid-template-rows:auto minmax(0,1fr)' },
    title('Восемь лабораторий и их результаты'), board);
  return { node, show(i) {
    for (const c of cards) c.classList.toggle('lit', i === 0 || c.dataset.group === String(i));
    board.classList.toggle('all', i === 0); // on a phone: all names first, then one group in full (audit U4)
    // on a phone the board scrolls: bring the first lit card into view
    const first = cards.find((c) => c.classList.contains('lit'));
    if (first && board.scrollHeight > board.clientHeight) board.scrollTop = first.offsetTop - board.offsetTop - 6;
  } };
}

// ---------------------------------------------------------------- 1.6

export function stage16() {
  const tl = layer('0', title('Кто хранит и описывает пластины лекции'),
    el('div', { class: 'timeline' },
      el('div', {}, el('b', { text: 'Начало XX века' }), 'Прокудин-Горский снимает на стеклянные пластины по три кадра для цвета.'),
      el('div', {}, el('b', { text: '1948' }), 'Коллекцию покупает Библиотека Конгресса США.'),
      el('div', {}, el('b', { text: '2000' }), 'Пластины и альбомы сканируют. Заглавия пишут латиницей, описания по-английски.'),
      el('div', {}, el('b', { text: '2021–2022' }), 'Фотограф Уолтер Франкхаузер дарит библиотеке свои цветные версии.'),
      el('div', { class: 'ai' }, el('b', { text: '2026' }), 'Библиотека испытывает модели ИИ на своём каталоге.')));
  // the Lithuanian Metrica: numbers from docs/ai-landscape.md, F17
  const fact = (big, small) => el('div', { class: 'mfact' }, el('b', { text: big }), el('span', { text: small }));
  const metrica = layer('1', title('Книги Литовской метрики'),
    el('div', { class: 'metrica' },
      fact('XV–XVIII века', 'канцелярия Великого княжества Литовского'),
      fact('3 языка', 'западнорусский, латынь, польский'),
      fact('около 700', 'известных книг, в архивах разных стран'),
      el('div', { class: 'mfact open' }, el('b', { text: '115' }), el('span', { text: 'книг открыто в системе EAIS Литовского государственного исторического архива' }))),
    el('p', { class: 'note', text: 'Исследователь и модель прочитают только те книги, которые отсканировали и открыли.' }));
  // schematic: the press of the time and the digitised part, liberal titles over-represented
  const row = (counts, label) => el('div', { class: 'press-row' }, el('span', { class: 'press-label', text: label }),
    el('div', { class: 'press-cells' }, [['lib', counts[0]], ['neu', counts[1]], ['con', counts[2]]].flatMap(([k, n]) => Array.from({ length: n }, () => el('i', { class: k })))));
  const press = layer('2', title('Вся пресса и её оцифрованная часть'),
    el('div', { class: 'press' },
      row([10, 12, 8], 'Все газеты эпохи'),
      row([7, 3, 2], 'Оцифрованные'),
      el('p', { class: 'press-key' }, el('i', { class: 'lib' }), ' либеральные ', el('i', { class: 'neu' }), ' нейтральные ', el('i', { class: 'con' }), ' консервативные'),
      el('p', { class: 'note', text: 'Это схема для лекции, данных исследования в ней нет. Она показывает только, что либеральных газет среди оцифрованных больше, чем должно быть.' })));
  const steps = ['Вся коллекция', 'Что оцифровали', 'Корпус данных', 'Модель ИИ', 'Ответ модели'];
  const inherit = layer('3', title('Выбор переходит к модели'),
    el('div', { class: 'dchain' }, steps.flatMap((d, i) => [el('span', { class: i >= 3 ? 'd ai' : 'd', text: d }), i < steps.length - 1 ? el('span', { class: 'arrow', text: '→' }) : null])),
    el('p', { class: 'note', text: 'Если чего-то нет во втором звене, этого не будет и в ответе модели.' }));
  const open = layer('4', title('Открывать ли наследие для ИИ'),
    el('div', { class: 'lanes' },
      el('div', { class: 'lane' }, el('b', { text: 'Кто решает' }), 'Музеи, библиотеки, архивы и те, чьё наследие хранится в них.'),
      el('div', { class: 'lane' }, el('b', { text: 'На каких условиях' }), 'Лицензии, ссылка на источник, запрет или разрешение коммерческого использования.'),
      el('div', { class: 'lane' }, el('b', { text: 'Чьё наследие попадёт в модели' }), 'В модели попадёт то, что оцифровали и открыли. Остального модели не увидят.')),
    el('p', { class: 'note', text: 'Этот спор ведут Europeana, общий сайт коллекций европейских музеев и библиотек, и её партнёры. Мы вернёмся к нему в теме об этике и правах.' }));
  return { node: el('div', { class: 'stage' }, tl, metrica, press, inherit, open) };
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

// ---------------------------------------------------------------- the chain of copies above 1.3 and 1.4

const SPINE_SHORT = { plate: 'Пластина, 1912', scan: 'Скан, 2000', composite: 'Сборка программой',
  rendering: 'Версия Франкхаузера', screen: 'Копия на экране', record: 'Запись в каталоге' };

/**
 * A strip of the six copies of plate prok.00805 that stays above the stage while sections 1.3
 * and 1.4 are read. lit[i] lists the copies the paragraph i is about; label[i] says it in words.
 */
export function spine({ images, facts }, lit, label) {
  const steps = chainSteps(facts).map((s) => {
    const t = s.glass ? el('span', { class: 't glass' }) : s.record ? el('span', { class: 't rec' })
      : el('span', { class: 't' }, el('img', { src: jpeg(images[s.image]), alt: '' }));
    return el('li', { class: 'spine-step', 'data-id': s.id, title: s.title }, t, el('span', { class: 'n', text: SPINE_SHORT[s.id] }));
  });
  const say = el('p', { class: 'spine-label', 'aria-live': 'polite' });
  const node = el('div', { class: 'spine', role: 'group', 'aria-label': 'Путь пластины prok.00805 от стекла до каталога' },
    el('ol', { class: 'spine-steps' }, steps), say);
  const show = (i) => {
    const on = lit[i] || [];
    for (const s of steps) s.classList.toggle('on', on.includes(s.dataset.id));
    say.textContent = label[i] || '';
  };
  return { node, show };
}
