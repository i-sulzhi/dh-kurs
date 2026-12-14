/**
 * A tiny language model that the page trains in front of the student (lecture 2, section 2.4).
 * It reads letters: from the four letters before a position it predicts the next one. Inside
 * are an embedding of each letter, one hidden layer and a softmax over the alphabet, trained by
 * plain stochastic gradient descent on the text of lecture 1. Everything is seeded, so a run is
 * the same every time; nothing is precomputed.
 *
 * Plain arrays and loops on purpose: the code is short enough to read, and fast enough in a
 * browser (a few seconds for the whole run).
 */

export const ALPHABET = ' абвгдежзийклмнопрстуфхцчшщъыьэюя.,';
export const CONTEXT = 4;
const EMB = 10;
const HID = 64;

/** Lower case, ё as е, only the letters of the alphabet; other characters become spaces. */
export function clean(text) {
  return text.toLowerCase().replace(/ё/g, 'е').replace(new RegExp(`[^${ALPHABET.replace(/[.,]/g, '\\$&')}]`, 'g'), ' ').replace(/ {2,}/g, ' ').trim();
}

/** Seeded random numbers (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TinyModel {
  constructor(text, seed = 1912) {
    this.V = ALPHABET.length;
    this.data = Array.from(clean(text), (c) => ALPHABET.indexOf(c));
    this.rand = rng(seed);
    const g = (n, s) => Float64Array.from({ length: n }, () => (this.rand() * 2 - 1) * s);
    this.E = g(this.V * EMB, 1);                   // letter embeddings
    this.W1 = g(CONTEXT * EMB * HID, 1 / Math.sqrt(CONTEXT * EMB));
    this.b1 = new Float64Array(HID);
    this.W2 = g(HID * this.V, 1 / Math.sqrt(HID));
    this.b2 = new Float64Array(this.V);
    this.steps = 0;
    this.origin = [text, seed];
  }

  /** Back to the untrained model of the same seed (the page's "train again"). */
  reset() { Object.assign(this, new TinyModel(...this.origin)); }

  get alphabet() { return ALPHABET; }

  /** An independent copy (for showing one step without touching the model). */
  copy() {
    const c = Object.create(TinyModel.prototype);
    Object.assign(c, this, { rand: rng(1), E: this.E.slice(), W1: this.W1.slice(), b1: this.b1.slice(), W2: this.W2.slice(), b2: this.b2.slice() });
    return c;
  }

  get params() { return this.E.length + this.W1.length + this.b1.length + this.W2.length + this.b2.length; }

  /** Forward pass for one context (array of letter indices); returns what backprop needs. */
  forward(ctx) {
    const x = new Float64Array(CONTEXT * EMB);
    ctx.forEach((c, j) => { for (let k = 0; k < EMB; k++) x[j * EMB + k] = this.E[c * EMB + k]; });
    const h = new Float64Array(HID);
    for (let i = 0; i < HID; i++) {
      let s = this.b1[i];
      for (let j = 0; j < x.length; j++) s += x[j] * this.W1[j * HID + i];
      h[i] = Math.tanh(s);
    }
    const z = new Float64Array(this.V);
    let m = -Infinity;
    for (let o = 0; o < this.V; o++) {
      let s = this.b2[o];
      for (let i = 0; i < HID; i++) s += h[i] * this.W2[i * this.V + o];
      z[o] = s;
      if (s > m) m = s;
    }
    let sum = 0;
    for (let o = 0; o < this.V; o++) { z[o] = Math.exp(z[o] - m); sum += z[o]; }
    for (let o = 0; o < this.V; o++) z[o] /= sum;
    return { x, h, p: z };
  }

  /** Probabilities of the next letter after a piece of text. */
  probs(text) {
    return this.forward(this.context(text)).p;
  }

  /** The last four letters of a text as indices (a text already cleaned keeps its spaces). */
  context(text) {
    return Array.from(text.toLowerCase().replace(/ё/g, 'е').padStart(CONTEXT, ' ').slice(-CONTEXT), (c) => Math.max(0, ALPHABET.indexOf(c)));
  }

  /** One step of gradient descent on a list of (context, answer) pairs; returns the mean loss. */
  update(batch, lr) {
    const gE = new Float64Array(this.E.length), gW1 = new Float64Array(this.W1.length), gb1 = new Float64Array(HID);
    const gW2 = new Float64Array(this.W2.length), gb2 = new Float64Array(this.V);
    let loss = 0;
    for (const [ctx, y] of batch) {
      const { x, h, p } = this.forward(ctx);
      loss -= Math.log(p[y] + 1e-12);
      const dz = Float64Array.from(p);
      dz[y] -= 1;
      const dh = new Float64Array(HID);
      for (let i = 0; i < HID; i++) {
        for (let o = 0; o < this.V; o++) { gW2[i * this.V + o] += h[i] * dz[o]; dh[i] += this.W2[i * this.V + o] * dz[o]; }
        dh[i] *= 1 - h[i] * h[i];
        gb1[i] += dh[i];
      }
      for (let o = 0; o < this.V; o++) gb2[o] += dz[o];
      for (let j = 0; j < x.length; j++) {
        let dx = 0;
        for (let i = 0; i < HID; i++) { gW1[j * HID + i] += x[j] * dh[i]; dx += this.W1[j * HID + i] * dh[i]; }
        gE[ctx[Math.floor(j / EMB)] * EMB + (j % EMB)] += dx;
      }
    }
    const k = lr / batch.length;
    const step = (w, g) => { for (let i = 0; i < w.length; i++) w[i] -= k * g[i]; };
    step(this.E, gE); step(this.W1, gW1); step(this.b1, gb1); step(this.W2, gW2); step(this.b2, gb2);
    return loss / batch.length;
  }

  /** A random training example from the text. */
  example() {
    const i = CONTEXT + Math.floor(this.rand() * (this.data.length - CONTEXT));
    return [this.data.slice(i - CONTEXT, i), this.data[i]];
  }

  /** Train for n steps of 32 examples; the learning rate falls slowly. */
  train(n) {
    let last = 0;
    for (let s = 0; s < n; s++) {
      const lr = 0.5 / (1 + this.steps / 1500);
      last = this.update(Array.from({ length: 32 }, () => this.example()), lr);
      this.steps++;
    }
    return last;
  }

  /** Mean loss over a fixed sample of positions, and "how many letters it chooses between". */
  evaluate() {
    let loss = 0, n = 0;
    for (let i = CONTEXT; i < this.data.length; i += 7) {
      const p = this.forward(this.data.slice(i - CONTEXT, i)).p;
      loss -= Math.log(p[this.data[i]] + 1e-12);
      n++;
    }
    return { loss: loss / n, choose: Math.exp(loss / n) };
  }

  /** Continue a text letter by letter, drawing each letter by its probability (seeded). */
  sample(start, n, seed = 7) {
    const r = rng(seed);
    let s = clean(start);
    for (let k = 0; k < n; k++) {
      const p = this.probs(s);
      let u = r(), o = 0;
      while (o < p.length - 1 && u > p[o]) { u -= p[o]; o++; }
      s += ALPHABET[o];
    }
    return s;
  }
}
