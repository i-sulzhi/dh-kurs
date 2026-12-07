/**
 * Figure 1.4 (a) without the page: which frame is which colour, where each must go, how the
 * three are put together, and how an attempt is judged and scored.
 *
 * Everything here is plain data and functions, so the tests run it without a browser.
 * The numbers come from src/figures/data/plate-00805.js, written by tools/prepare_plate.py.
 */

export const TOLERANCE = 1;      // px on the page; a fringe of 2 px is already visible
export const RANGE = 40;         // a slider goes from -RANGE to +RANGE
export const CHANNELS = ['red', 'green', 'blue'];

/** The three layers in the order of the plate, top to bottom, with their target shifts. */
export function layersFrom(facts) {
  return facts.channel_of_frame.map((channel, i) => ({
    frame: i + 1,
    channel,
    reference: i + 1 === facts.reference_frame,
    target: { dy: facts.shift_display[i][0], dx: facts.shift_display[i][1] },
  }));
}

export function initialState(layers) {
  const offsets = {};
  const visible = {};
  for (const l of layers) {
    offsets[l.channel] = { dy: 0, dx: 0 };
    visible[l.channel] = true;
  }
  return { offsets, visible, tries: 0, done: false, shown: false, points: null };
}

/** Which movable layers are off, and along which axis. */
export function judge(layers, offsets) {
  const off = [];
  for (const l of layers) {
    if (l.reference) continue;
    const o = offsets[l.channel];
    const axes = [];
    if (Math.abs(o.dx - l.target.dx) > TOLERANCE) axes.push('h');
    if (Math.abs(o.dy - l.target.dy) > TOLERANCE) axes.push('v');
    if (axes.length) off.push({ channel: l.channel, axes });
  }
  return { ok: off.length === 0, off };
}

/**
 * One press of "Проверить". Scoring (decision R5): right at the first try 1 point, at the
 * second 0.5; after the second wrong try the answer is shown and the task scores 0.
 * A finished task does not change any more.
 */
export function check(layers, state) {
  if (state.done) return { state, verdict: null };
  const verdict = judge(layers, state.offsets);
  const tries = state.tries + 1;
  if (verdict.ok) {
    return { state: { ...state, tries, done: true, points: tries === 1 ? 1 : 0.5 }, verdict };
  }
  if (tries >= 2) {
    const offsets = { ...state.offsets };
    for (const l of layers) if (!l.reference) offsets[l.channel] = { ...l.target };
    const visible = {};
    for (const l of layers) visible[l.channel] = true;
    return { state: { ...state, offsets, visible, tries, done: true, shown: true, points: 0 }, verdict };
  }
  return { state: { ...state, tries }, verdict };
}

export function clamp(v) {
  return Math.max(-RANGE, Math.min(RANGE, Math.round(v)));
}

/**
 * Put the three grey frames together into RGBA pixels. A layer shifted by (dy, dx) shows
 * frame pixel (y - dy, x - dx) at (y, x); outside its frame it gives 0, which is why the
 * edges get bands of pure colour, as on the Library's machine composite.
 *
 * @param {Object<string, Uint8Array|Uint8ClampedArray>} grey  one value per pixel, by channel
 */
export function compose(grey, width, height, offsets, visible, out) {
  const rgba = out || new Uint8ClampedArray(width * height * 4);
  for (let c = 0; c < 3; c++) {
    const ch = CHANNELS[c];
    const src = grey[ch];
    const on = visible[ch] !== false;
    const { dy, dx } = offsets[ch];
    for (let y = 0; y < height; y++) {
      const sy = y - dy;
      const rowOk = on && sy >= 0 && sy < height;
      let o = y * width * 4 + c;
      for (let x = 0; x < width; x++, o += 4) {
        const sx = x - dx;
        rgba[o] = rowOk && sx >= 0 && sx < width ? src[sy * width + sx] : 0;
      }
    }
  }
  for (let o = 3; o < rgba.length; o += 4) rgba[o] = 255;
  return rgba;
}
