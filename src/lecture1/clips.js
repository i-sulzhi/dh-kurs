/**
 * The two films of lecture 1, drawn from the real scans (see src/lecture/clip.js).
 *
 * "Путь пластины" (1.3): the negative scan, its three frames, colour from the frames by adding
 * the three tinted layers (the same rule as figure 1.4 a, offsets from tools/prepare_plate.py),
 * the Library's composite, Frankhauser's rendering, the small copy with its record.
 * "От света к числам" (1.4): from the whole picture to the cornice, to its pixels, to the
 * numbers the scan stores (raw values of PATCH in tools/prepare_lecture1.py).
 */

import { clip, span, lerp, loadImg } from '../lecture/clip.js';
import { jpeg } from '../lecture/ui.js';

const INK = '#e9eeec';
const MUTED = '#9fb0b5';
const FILTER = { blue: '#4f7bff', green: '#3fcf86', red: '#ff5a4a' };
const PURE = { blue: '#0000ff', green: '#00ff00', red: '#ff0000' };

function label(ctx, text, x, y, size = 22, color = INK, align = 'left') {
  ctx.font = `600 ${size}px Bahnschrift, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

/** A grey frame turned into one colour channel, on its own canvas. */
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

function fit(iw, ih, bw, bh) {
  const k = Math.min(bw / iw, bh / ih);
  return { w: iw * k, h: ih * k, x: (bw - iw * k) / 2, y: (bh - ih * k) / 2 };
}

export function platePath({ images, plate, facts }) {
  const W = 960, H = 540;
  const im = {};
  const disp = plate.facts.display;
  const chans = plate.facts.channel_of_frame;
  const shifts = plate.facts.shift_display;
  return clip({
    title: 'Ролик о пути пластины от стекла до экрана, 40 секунд',
    width: W, height: H, duration: 40, poster: 15.5,
    captions: [
      [0, 6, 'Далматов, 1912 год. Одна стеклянная пластина, на ней три чёрно-белых кадра одного вида.'],
      [6, 12, 'Кадры сняты по очереди через синий, зелёный и красный фильтры. В 2000 году их отсканировали с разрешением 1000 пикселей на дюйм.'],
      [12, 19, 'Каждый кадр окрашивают в свой цвет, и вместе они дают цветной снимок. Но кадры сдвинуты друг относительно друга.'],
      [19, 24, 'Если сдвинуть синий и красный кадры на место, цветные каймы исчезнут везде, кроме краёв.'],
      [24, 29, 'Так собрала цвет программа Библиотеки Конгресса. По краям остались полосы там, где кадры не совпали.'],
      [29, 34, 'В версии Франкхаузера края обрезаны, цвет выровнен, а царапины убраны. Так решил фотограф, который её делал.'],
      [34, 40.1, 'На экран попадают уменьшенная копия и запись в каталоге, сделанная латиницей. На каждом шаге что-то добавилось, а что-то потерялось.'],
    ],
    async load() {
      im.strip = await loadImg(jpeg(images.strip));
      im.frames = await Promise.all([1, 2, 3].map((n) => loadImg(jpeg(plate.images[`frame${n}`]))));
      im.tint = im.frames.map((f, i) => tinted(f, disp.width, disp.height, chans[i]));
      im.composite = await loadImg(jpeg(images.composite));
      im.rendering = await loadImg(jpeg(images.rendering));
    },
    draw(ctx, t, w, h) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0f1416';
      ctx.fillRect(0, 0, w, h);
      // 0-12: the strip, then the three frames lit one by one.
      if (t < 13) {
        const a = 1 - span(t, 11.5, 13);
        ctx.globalAlpha = a * span(t, 0, 1.2);
        const sh = h - 60, sw = im.strip.width * sh / im.strip.height;
        const sx = lerp(w / 2 - sw / 2, 90, span(t, 5, 7));
        ctx.drawImage(im.strip, sx, 30, sw, sh);
        // The place and size give way to the frame labels, which take the same column.
        ctx.globalAlpha = a * span(t, 0, 1.2) * (1 - span(t, 5, 6));
        label(ctx, 'г. Далматов, 1912', sx + sw + 24, 70, 26);
        label(ctx, 'стекло, 24 × 9 см', sx + sw + 24, 102, 18, MUTED);
        const frames = plate.facts.negative.frames;
        const H0 = plate.facts.negative.height;
        chans.forEach((c, i) => {
          const k = span(t, 6 + i * 1.6, 7 + i * 1.6);
          if (!k) return;
          const y0 = 30 + frames[i][0] / H0 * sh, y1 = 30 + frames[i][1] / H0 * sh;
          ctx.globalAlpha = a * k;
          ctx.strokeStyle = FILTER[c];
          ctx.lineWidth = 4;
          ctx.strokeRect(sx - 4, y0, sw + 8, y1 - y0);
          label(ctx, `кадр ${i + 1}, ${c === 'blue' ? 'синий' : c === 'green' ? 'зелёный' : 'красный'} фильтр`, sx + sw + 24, (y0 + y1) / 2 + 8, 20, FILTER[c]);
        });
        ctx.globalAlpha = 1;
      }
      // 12-24: three tinted layers, apart, then stacked off register, then aligned.
      if (t >= 12 && t < 25.5) {
        const fade = span(t, 12, 13) * (1 - span(t, 24, 25.5));
        const f = fit(disp.width, disp.height, w * 0.62, h - 40);
        const apart = 1 - span(t, 14.5, 16.5);
        const align = span(t, 19.5, 22.5);
        const bx = (w - f.w) / 2, by = 20;
        ctx.globalAlpha = fade;
        ctx.globalCompositeOperation = 'lighter';
        im.tint.forEach((layer, i) => {
          const spread = (i - 1) * (f.w * 0.55) * apart;
          const sc = apart ? lerp(1, 0.5, apart) : 1;
          const dx = shifts[i][1] * align * f.w / disp.width;
          const dy = shifts[i][0] * align * f.h / disp.height;
          const cw = f.w * sc, ch = f.h * sc;
          ctx.drawImage(layer, bx + (f.w - cw) / 2 + spread + dx, by + (f.h - ch) / 2 + dy, cw, ch);
        });
        ctx.globalCompositeOperation = 'source-over';
        if (t > 17 && t < 24) {
          const off = t < 19.5;
          const s = (i) => `${shifts[i][0]} и ${String(shifts[i][1]).replace('-', '−')}`;
          label(ctx, off ? 'кадры не совпадают' : `синий кадр сдвинут на ${s(0)}, красный на ${s(2)} пикселя (вниз и вбок)`, w / 2, h - 14, 18, off ? '#ffb4a8' : MUTED, 'center');
        }
        ctx.globalAlpha = 1;
      }
      // 24-34: the Library's composite, then Frankhauser's rendering.
      const show = (img, a, b, cap) => {
        const k = span(t, a, a + 1.2) * (1 - span(t, b - 1, b));
        if (!k) return;
        const f = fit(img.width, img.height, w - 80, h - 60);
        ctx.globalAlpha = k;
        ctx.drawImage(img, (w - f.w) / 2, 20, f.w, f.h);
        label(ctx, cap, w / 2, h - 12, 18, MUTED, 'center');
        ctx.globalAlpha = 1;
      };
      show(im.composite, 24, 30, 'машинная сборка (prokc-20805)');
      if (t < 35) show(im.rendering, 29, 35, 'версия Франкхаузера (ppem-02346)');
      // 34-40: the small copy in a browser card with the record.
      if (t >= 33.5) {
        const k = span(t, 33.5, 35);
        ctx.globalAlpha = k;
        const cw = lerp(w - 80, 330, k), chh = cw * im.rendering.height / im.rendering.width;
        const cx = lerp(40, 70, k), cy = lerp(20, 120, k);
        ctx.fillStyle = '#e9eeec';
        ctx.fillRect(50, 70, w - 100, h - 140);
        ctx.fillStyle = '#c6d0d0';
        ctx.fillRect(50, 70, w - 100, 30);
        ctx.drawImage(im.rendering, cx, cy, cw, chh);
        const lines = [['Title', 'g. Dalmatov. Vid na r. Isetʹ s kolokolʹni monastyri︠a︡'], ['Date', '1912'],
          ['Medium', '1 negative (3 frames): glass'], ['Call number', 'LC-P87- 4556']];
        const typed = Math.floor(span(t, 35, 39) * 200);
        let used = 0;
        lines.forEach(([kk, v], i) => {
          const y = 150 + i * 56;
          const show2 = v.slice(0, Math.max(0, typed - used));
          used += v.length;
          label(ctx, kk, 430, y, 15, '#56636a');
          label(ctx, show2, 430, y + 22, 17, '#182024');
        });
        ctx.globalAlpha = 1;
      }
    },
  });
}

export function lightToNumbers({ images, facts }) {
  const W = 960, H = 640;
  const im = {};
  const det = facts.detail.box_px;               // detail box in rendering pixels
  const pb = facts.patch.box_px;                 // patch box in rendering pixels
  const P = facts.patch;
  const R = facts.rendering;
  return clip({
    title: 'Ролик о том, какие числа хранит скан, 25 секунд',
    width: W, height: H, duration: 25, poster: 21,
    captions: [
      [0, 5, `Весь снимок занимает ${R.width} на ${R.height} пикселей. Приблизим верх башни слева.`],
      [5, 11, 'Вблизи видно, что на карнизе растёт трава. Посмотрим, что об этом записано в файле.'],
      [11, 16, `Ещё ближе видна сетка ${P.width} на ${P.height} квадратов. Каждый квадрат это пиксель, то есть одно измерение света.`],
      [16, 25.1, 'В каждом пикселе записаны три числа, сколько в нём красного, зелёного и синего. Ноль значит, что цвета нет, 255 значит, что его больше всего. Слова «трава» в файле нет, там хранятся только числа.'],
    ],
    async load() {
      im.rendering = await loadImg(jpeg(images.rendering));
      im.detail = await loadImg(jpeg(images.detail_3337));
    },
    draw(ctx, t, w, h) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0f1416';
      ctx.fillRect(0, 0, w, h);
      const k1 = span(t, 3, 8);                       // whole -> detail box
      const k2 = span(t, 8.5, 13);                     // detail -> patch
      const target = k2 === 0
        ? [lerp(0, det[0], k1), lerp(0, det[1], k1), lerp(R.width, det[2], k1), lerp(R.height, det[3], k1)]
        : [lerp(det[0], pb[0], k2), lerp(det[1], pb[1], k2), lerp(det[2], pb[2], k2), lerp(det[3], pb[3], k2)];
      const [x0, y0, x1, y1] = target;
      const f = fit(x1 - x0, y1 - y0, w - 40, h - 40);
      ctx.imageSmoothingEnabled = k2 < 0.6;
      if (k2 === 0 && k1 < 1) {
        const s = im.rendering.width / R.width;
        ctx.drawImage(im.rendering, x0 * s, y0 * s, (x1 - x0) * s, (y1 - y0) * s, (w - f.w) / 2, (h - f.h) / 2, f.w, f.h);
        if (t < 5) {
          const s2 = f.w / R.width;
          ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3;
          ctx.strokeRect((w - f.w) / 2 + det[0] * s2, (h - f.h) / 2 + det[1] * s2, (det[2] - det[0]) * s2, (det[3] - det[1]) * s2);
        }
      } else {
        ctx.drawImage(im.detail, x0 - det[0], y0 - det[1], x1 - x0, y1 - y0, (w - f.w) / 2, (h - f.h) / 2, f.w, f.h);
      }
      // the raw pixels, exact values, over the zoomed picture
      const kp = span(t, 12, 14);
      if (kp > 0) {
        const cell = Math.min((w - 40) / P.width, (h - 40) / P.height);
        const ox = (w - cell * P.width) / 2, oy = (h - cell * P.height) / 2;
        ctx.globalAlpha = kp;
        P.rgb.forEach(([r, g, b], i) => {
          const x = ox + (i % P.width) * cell, y = oy + Math.floor(i / P.width) * cell;
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x, y, cell, cell);
        });
        ctx.strokeStyle = 'rgba(15,20,22,0.55)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= P.width; i++) { ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + P.height * cell); ctx.stroke(); }
        for (let j = 0; j <= P.height; j++) { ctx.beginPath(); ctx.moveTo(ox, oy + j * cell); ctx.lineTo(ox + P.width * cell, oy + j * cell); ctx.stroke(); }
        const kn = span(t, 16, 19);
        if (kn > 0) {
          ctx.globalAlpha = kn;
          ctx.font = `${Math.floor(cell / 3.4)}px Bahnschrift, "Segoe UI", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          P.rgb.forEach(([r, g, b], i) => {
            const x = ox + (i % P.width + 0.5) * cell, y = oy + (Math.floor(i / P.width) + 0.5) * cell;
            const light = 0.299 * r + 0.587 * g + 0.114 * b > 140;
            ctx.fillStyle = light ? '#182024' : '#f3f6f5';
            ctx.fillText(String(r), x, y - cell * 0.28);
            ctx.fillText(String(g), x, y);
            ctx.fillText(String(b), x, y + cell * 0.28);
          });
        }
        ctx.globalAlpha = 1;
      }
      ctx.imageSmoothingEnabled = true;
    },
  });
}
