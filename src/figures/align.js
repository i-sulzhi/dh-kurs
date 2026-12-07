/**
 * Figure 1.4 (a) on the page: the plate, the assembly with sliders, the check, and after it
 * the comparison with the Library of Congress's two colour versions.
 */

import { layersFrom, initialState, check, clamp, compose, RANGE } from './align-model.js';
import { t, px } from '../i18n/ru.js';

const STORE_KEY = 'dh-kurs.fig-1-4a';

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c) node.append(c);
  return node;
}

function loadImage(b64) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/jpeg;base64,${b64}`;
  });
}

/** Saved state of the stand-alone page; the lecture page passes its own (per person). */
const pageIO = {
  get() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; } },
  set(state) { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ } },
};

export class AlignFigure {
  /**
   * @param {Object} [opts]
   * @param {{get: Function, set: Function}} [opts.io]  saved state
   * @param {boolean} [opts.embedded]  inside the lecture: no title and lead, the section has them
   * @param {Function} [opts.onChange] called after a check
   */
  constructor(root, { facts, images }, { io = pageIO, embedded = false, onChange = () => {} } = {}) {
    this.root = root;
    this.io = io;
    this.embedded = embedded;
    this.onChange = onChange;
    this.facts = facts;
    this.images = images;
    this.layers = layersFrom(facts);
    const saved = this.io.get();
    this.state = saved && saved.offsets ? { ...initialState(this.layers), ...saved } : initialState(this.layers);
    this.width = facts.display.width;
    this.height = facts.display.height;
    this.controls = {};
    this.render();
    this.ready = this.load();
  }

  render() {
    this.plateButtons = this.layers.map((l) => {
      const thumb = el('img', { alt: '', src: `data:image/jpeg;base64,${this.images[`frame${l.frame}`]}` });
      const label = el('span', { class: 'frame-label' },
        el('strong', { text: t('frame', { n: l.frame }) }), ' ', t(`filter_${l.channel}`));
      const state = el('span', { class: 'frame-state' });
      const btn = el('button', {
        type: 'button', class: `frame frame-${l.channel}`, 'data-channel': l.channel,
        onclick: () => this.toggle(l.channel),
      }, thumb, label, state);
      btn.stateEl = state;
      return btn;
    });

    this.canvas = el('canvas', { width: this.width, height: this.height, class: 'stage-canvas', role: 'img' });
    const movable = this.layers.filter((l) => !l.reference);
    const fieldsets = movable.map((l) => this.layerControls(l.channel));
    this.feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
    this.checkBtn = el('button', { type: 'button', class: 'primary', text: t('check'), onclick: () => this.onCheck() });
    this.resetBtn = el('button', { type: 'button', text: t('reset'), onclick: () => this.onReset() });

    this.yoursImg = el('img', { alt: t('yours'), class: 'compare-img' });
    this.compare = el('section', { class: 'compare', hidden: true },
      el('h3', { text: t('compareTitle') }),
      el('p', { text: t('compareLead') }),
      el('div', { class: 'compare-grid' },
        el('figure', {}, this.yoursImg, el('figcaption', {}, el('strong', { text: t('yours') }), el('br'), t('yoursNote'))),
        el('figure', {}, el('img', { class: 'compare-img', alt: t('composite'), src: `data:image/jpeg;base64,${this.images.composite}` }),
          el('figcaption', {}, el('strong', { text: t('composite') }), el('br'), t('compositeNote'))),
        el('figure', {}, el('img', { class: 'compare-img', alt: t('rendering'), src: `data:image/jpeg;base64,${this.images.rendering}` }),
          el('figcaption', {}, el('strong', { text: t('rendering') }), el('br'), t('renderingNote')))),
      el('p', { class: 'compare-end', text: t('compareEnd') }));

    this.root.replaceChildren(el('article', { class: 'fig' },
      this.embedded ? el('h3', { class: 'fig-title', text: t('title') }) : el('h2', { text: t('title') }),
      this.embedded ? null : el('p', { text: t('lead1') }),
      el('p', { text: t('lead2') }),
      el('div', { class: 'fig-grid' },
        el('div', { class: 'plate' },
          el('h3', { text: t('plateTitle') }),
          el('p', { class: 'note', text: t('plateNote') }),
          el('div', { class: 'plate-frames' }, this.plateButtons)),
        el('div', { class: 'stage' },
          el('h3', { text: t('stageTitle') }),
          el('p', { class: 'note', text: t('stageNote') }),
          el('div', { class: 'canvas-wrap' }, this.canvas,
            this.loadingEl = el('p', { class: 'loading', text: t('loading') })),
          el('div', { class: 'controls' }, fieldsets),
          el('div', { class: 'actions' }, this.checkBtn, this.resetBtn),
          this.feedback)),
      this.compare,
      el('p', { class: 'source', text: t('sourceLine') })));
    this.canvas.setAttribute('aria-label', t('stageTitle'));
  }

  layerControls(channel) {
    const axis = (key, label, minus, plus) => {
      const value = el('output', { class: 'value' });
      const range = el('input', {
        type: 'range', min: -RANGE, max: RANGE, step: 1, 'aria-label': `${t(`layer_${channel}`)}, ${label}`,
        oninput: (e) => this.move(channel, key, Number(e.target.value)),
      });
      const dec = el('button', { type: 'button', class: 'step', 'aria-label': minus.label, text: minus.glyph,
        onclick: () => this.move(channel, key, this.state.offsets[channel][key] - 1) });
      const inc = el('button', { type: 'button', class: 'step', 'aria-label': plus.label, text: plus.glyph,
        onclick: () => this.move(channel, key, this.state.offsets[channel][key] + 1) });
      this.controls[`${channel}.${key}`] = { range, value, dec, inc };
      return el('div', { class: 'axis' }, el('span', { class: 'axis-label', text: label }), dec, range, inc, value);
    };
    return el('fieldset', { class: `layer layer-${channel}` },
      el('legend', { text: t(`layer_${channel}`) }),
      axis('dx', t('horizontal'), { label: t('left'), glyph: '←' }, { label: t('right'), glyph: '→' }),
      axis('dy', t('vertical'), { label: t('up'), glyph: '↑' }, { label: t('down'), glyph: '↓' }));
  }

  async load() {
    const imgs = await Promise.all(this.layers.map((l) => loadImage(this.images[`frame${l.frame}`])));
    const scratch = document.createElement('canvas');
    scratch.width = this.width;
    scratch.height = this.height;
    const ctx = scratch.getContext('2d', { willReadFrequently: true });
    this.grey = {};
    this.layers.forEach((l, i) => {
      ctx.drawImage(imgs[i], 0, 0, this.width, this.height);
      const data = ctx.getImageData(0, 0, this.width, this.height).data;
      const g = new Uint8Array(this.width * this.height);
      for (let p = 0, o = 0; p < g.length; p++, o += 4) g[p] = data[o];
      this.grey[l.channel] = g;
    });
    this.ctx = this.canvas.getContext('2d');
    this.pixels = this.ctx.createImageData(this.width, this.height);
    this.loadingEl.remove();
    this.update();
  }

  move(channel, key, v) {
    if (this.state.done) return;
    this.state = { ...this.state, offsets: { ...this.state.offsets, [channel]: { ...this.state.offsets[channel], [key]: clamp(v) } } };
    this.update();
  }

  toggle(channel) {
    this.state = { ...this.state, visible: { ...this.state.visible, [channel]: !this.state.visible[channel] } };
    this.update();
  }

  onCheck() {
    const { state, verdict } = check(this.layers, this.state);
    this.state = state;
    if (verdict) this.lastVerdict = verdict;
    this.update();
    this.onChange();
  }

  onReset() {
    if (this.state.done) {
      // A finished task keeps its points (R5); "Начать заново" only moves the layers back.
      this.state = { ...this.state, visible: initialState(this.layers).visible };
    } else {
      this.state = { ...initialState(this.layers), tries: this.state.tries };
    }
    this.lastVerdict = null;
    this.update();
  }

  messageFor(verdict) {
    const s = this.state;
    if (s.done && s.shown) return t('shown');
    if (s.done) return s.points === 1 ? t('ok') : t('okSecond');
    if (!verdict || verdict.ok) return '';
    if (verdict.off.length === 2) return t('offBoth');
    const { channel, axes } = verdict.off[0];
    const axis = axes.length === 2 ? t('axis_hv') : t(axes[0] === 'h' ? 'axis_h' : 'axis_v');
    const layer = t(`layer_${channel}`);
    return t('offOne', { layer, axis });
  }

  update() {
    const s = this.state;
    for (const [id, c] of Object.entries(this.controls)) {
      const [channel, key] = id.split('.');
      const v = s.offsets[channel][key];
      c.range.value = String(v);
      c.value.textContent = px(v);
      for (const n of [c.range, c.dec, c.inc]) n.disabled = s.done;
    }
    for (const b of this.plateButtons) {
      const on = s.visible[b.dataset.channel];
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.stateEl.textContent = on ? t('layerOn') : t('layerOff');
    }
    this.checkBtn.disabled = s.done;
    let msg = this.messageFor(this.lastVerdict);
    if (s.done) msg += ` ${t('points', { points: String(s.points).replace('.', ',') })}`;
    this.feedback.textContent = msg;
    this.feedback.className = `feedback ${s.done ? (s.shown ? 'shown' : 'ok') : (msg ? 'off' : '')}`;
    if (this.grey) {
      compose(this.grey, this.width, this.height, s.offsets, s.visible, this.pixels.data);
      this.ctx.putImageData(this.pixels, 0, 0);
      if (s.done) {
        const all = { red: true, green: true, blue: true };
        const full = this.ctx.createImageData(this.width, this.height);
        compose(this.grey, this.width, this.height, s.offsets, all, full.data);
        const c = document.createElement('canvas');
        c.width = this.width; c.height = this.height;
        c.getContext('2d').putImageData(full, 0, 0);
        this.yoursImg.src = c.toDataURL('image/jpeg', 0.85);
      }
    }
    this.compare.hidden = !s.done;
    this.io.set({ offsets: s.offsets, tries: s.tries, done: s.done, shown: s.shown, points: s.points });
  }

  /** What the lecture's report will need (R3, R5). */
  result() {
    const s = this.state;
    return { id: 'fig-1-4a', done: s.done, tries: s.tries, points: s.points, shown: s.shown };
  }
}
