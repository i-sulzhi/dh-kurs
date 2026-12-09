/**
 * The opening picture of lecture 1: the three grey frames of plate prok.00805 take their filter
 * colours, slide onto each other off register (colour fringes) and snap into register, so the
 * colour appears. The offsets are the ones of figure 1.4 (a) and the film "Путь пластины"
 * (plate.facts.shift_display), so the picture shows the real alignment, not a decoration.
 * Plays once when the page opens; a click replays it. Under reduced motion it shows the end.
 *
 * Design D21: the hero is full width. When the frames are in register, Walter Frankhauser's colour rendering
 * of the same plate (1600 px, tools/prepare_hero.py) fades in over the whole hero, with the
 * title on it; the caption names both.
 */

import { el, jpeg } from '../lecture/ui.js';
import { span, lerp, loadImg } from '../lecture/clip.js';

const PURE = { blue: '#0000ff', green: '#00ff00', red: '#ff0000' };
const DURATION = 6.4;

function tinted(img, w, h, channel) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, w, h);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = PURE[channel];
  x.fillRect(0, 0, w, h);
  return c;
}

export function hero({ plate, photo, overlay = [] }) {
  const disp = plate.facts.display;
  const chans = plate.facts.channel_of_frame;
  const shifts = plate.facts.shift_display;
  const W = 1200;
  const H = Math.round(W * disp.height / disp.width);
  const canvas = el('canvas', { width: String(W), height: String(H), role: 'img',
    'aria-label': 'Три чёрно-белых кадра пластины из Далматова окрашиваются в синий, зелёный и красный и, совмещённые, дают цветной снимок.' });
  const cap = el('figcaption', { class: 'hero-cap', text: 'Далматов, 1912. Три чёрно-белых кадра одной стеклянной пластины Прокудина-Горского дают цвет, только когда их совместить. На фоне цветная версия фотографа Уолтера Франкхаузера из Библиотеки Конгресса, ppem.02346. Нажмите на снимок, чтобы посмотреть ещё раз.' });
  const img = photo ? el('img', { class: 'hero-photo', src: jpeg(photo.jpeg), alt: '', width: String(photo.width), height: String(photo.height) }) : null;
  const stageNode = el('div', { class: 'hero-stage' }, canvas, img);
  const node = el('figure', { class: 'hero' }, stageNode, el('div', { class: 'hero-text' }, ...overlay, cap));
  const ctx = canvas.getContext('2d');
  let grey = null;
  let tint = null;

  const draw = (t) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0f1416';
    ctx.fillRect(0, 0, W, H);
    const apart = 1 - span(t, 2.6, 4.0);       // 1: side by side, 0: on top of each other
    const reg = span(t, 4.4, 5.4);             // 0: off register, 1: aligned
    const sc = lerp(1, 0.31, apart);
    const cw = W * sc, ch = H * sc;
    const gap = W * 0.335;
    // Once on top of each other, the edges where the frames cannot overlap are cut off,
    // as every colour version of the plate does.
    const m = (1 - apart) * Math.max(...shifts.flat().map(Math.abs)) * W / disp.width;
    ctx.save();
    ctx.beginPath();
    ctx.rect(m, m, W - 2 * m, H - 2 * m);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    chans.forEach((c, i) => {
      const k = span(t, 0.6 + i * 0.5, 1.4 + i * 0.5); // the frame takes its colour
      const x = (W - cw) / 2 + (i - 1) * gap * apart + shifts[i][1] * reg * W / disp.width;
      const y = (H - ch) / 2 + shifts[i][0] * reg * H / disp.height;
      // The grey frame fades out as its coloured copy fades in; all three have their colour
      // before they start to overlap, so grey light never adds up to white.
      ctx.globalAlpha = 1 - k;
      ctx.drawImage(grey[i], x, y, cw, ch);
      ctx.globalAlpha = k;
      ctx.drawImage(tint[i], x, y, cw, ch);
    });
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  let raf = 0;
  const play = () => {
    cancelAnimationFrame(raf);
    node.classList.remove('done');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(DURATION); node.classList.add('done'); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = (now - t0) / 1000;
      draw(Math.min(t, DURATION));
      if (t < DURATION) raf = requestAnimationFrame(step);
      else node.classList.add('done');
    };
    raf = requestAnimationFrame(step);
  };
  stageNode.addEventListener('click', play);
  node.ready = Promise.all([1, 2, 3].map((n) => loadImg(jpeg(plate.images[`frame${n}`])))).then((imgs) => {
    grey = imgs;
    tint = imgs.map((im, i) => tinted(im, disp.width, disp.height, chans[i]));
    draw(0);
    play();
  });
  node.seek = (t) => { cancelAnimationFrame(raf); if (grey) draw(t); };
  return node;
}
