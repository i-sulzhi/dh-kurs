/**
 * Figure 1.4 (a): the model (targets, judging, scoring R5, composing pixels), the Russian
 * strings (plural rule, every key used, writing rules) and the built page (no network,
 * no Polish letters).
 *
 *   node test/fig-1-4a.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { layersFrom, initialState, judge, check, compose, clamp, TOLERANCE, RANGE } from '../src/figures/align-model.js';
import { plural, px, ru, t } from '../src/i18n/ru.js';
import { facts } from '../src/figures/data/plate-00805.js';

let passed = 0;
const failed = [];
function ok(cond, name) {
  if (cond) passed++;
  else failed.push(name);
}

// --- facts and layers
const layers = layersFrom(facts);
ok(layers.length === 3, 'three layers');
ok(layers.filter((l) => l.reference).length === 1, 'one reference layer');
const ref = layers.find((l) => l.reference);
ok(ref.target.dx === 0 && ref.target.dy === 0, 'reference does not move');
ok(layers.map((l) => l.channel).join() === 'blue,green,red', 'plate order blue, green, red (measured by tools/prepare_plate.py)');
for (const l of layers) {
  ok(Math.abs(l.target.dx) < RANGE && Math.abs(l.target.dy) < RANGE, `target of ${l.channel} inside the slider range`);
}
ok(layers.some((l) => !l.reference && (Math.abs(l.target.dx) > TOLERANCE || Math.abs(l.target.dy) > TOLERANCE)),
  'the start position is not already aligned');

// --- judging
const target = (ch) => layers.find((l) => l.channel === ch).target;
const at = (b, r) => ({ blue: b, green: { dy: 0, dx: 0 }, red: r });
const shift = (p, dy, dx) => ({ dy: p.dy + dy, dx: p.dx + dx });
ok(judge(layers, at(target('blue'), target('red'))).ok, 'exact targets pass');
ok(judge(layers, at(shift(target('blue'), 1, -1), shift(target('red'), -1, 1))).ok, 'within 1 px passes');
ok(!judge(layers, at(shift(target('blue'), 2, 0), target('red'))).ok, '2 px off fails');
const v1 = judge(layers, at(shift(target('blue'), 0, 5), target('red')));
ok(v1.off.length === 1 && v1.off[0].channel === 'blue' && v1.off[0].axes.join() === 'h', 'diagnosis names the layer and the axis');
const v2 = judge(layers, at({ dy: 0, dx: 0 }, { dy: 0, dx: 0 }));
ok(v2.off.length === 2, 'start position: both layers off');

// --- scoring (R5)
const start = initialState(layers);
let r = check(layers, { ...start, offsets: at(target('blue'), target('red')) });
ok(r.state.done && r.state.points === 1 && r.state.tries === 1, 'first try right: 1 point');
r = check(layers, start);
ok(!r.state.done && r.state.tries === 1 && r.state.points === null, 'first try wrong: not done');
const second = check(layers, { ...r.state, offsets: at(target('blue'), target('red')) });
ok(second.state.done && second.state.points === 0.5, 'second try right: 0.5 point');
const shown = check(layers, r.state);
ok(shown.state.done && shown.state.shown && shown.state.points === 0, 'second try wrong: answer shown, 0 points');
ok(judge(layers, shown.state.offsets).ok, 'shown answer is aligned');
ok(Object.values(shown.state.visible).every(Boolean), 'shown answer shows all layers');
const again = check(layers, second.state);
ok(again.verdict === null && again.state === second.state, 'a finished task does not change');
ok(clamp(99) === RANGE && clamp(-99) === -RANGE && clamp(2.6) === 3, 'clamp');

// --- composing pixels
{
  const w = 4;
  const h = 3;
  const g = (v) => Uint8Array.from({ length: w * h }, (_, i) => v + i);
  const grey = { red: g(100), green: g(50), blue: g(0) };
  const offs = { red: { dy: 0, dx: 0 }, green: { dy: 1, dx: 0 }, blue: { dy: 0, dx: -1 } };
  const px4 = compose(grey, w, h, offs, { red: true, green: true, blue: true });
  const P = (x, y, c) => px4[(y * w + x) * 4 + c];
  ok(P(0, 0, 0) === 100 && P(3, 2, 0) === 111, 'red unshifted');
  ok(P(0, 0, 1) === 0 && P(0, 1, 1) === 50, 'green moved down by 1, top row empty');
  ok(P(0, 0, 2) === 1 && P(3, 0, 2) === 0, 'blue moved left by 1, right column empty');
  ok(P(2, 1, 3) === 255, 'opaque');
  const off = compose(grey, w, h, offs, { red: false, green: true, blue: true });
  ok(off[0] === 0 && off[(2 * w + 3) * 4] === 0, 'a hidden layer gives 0');
}

// --- plural and strings
const forms = (n) => plural(n, 'one', 'few', 'many');
const expect = { 0: 'many', 1: 'one', 2: 'few', 4: 'few', 5: 'many', 11: 'many', 12: 'many', 14: 'many',
  21: 'one', 22: 'few', 25: 'many', 101: 'one', 111: 'many', 112: 'many', 122: 'few' };
for (const [n, f] of Object.entries(expect)) ok(forms(Number(n)) === f, `plural ${n} -> ${f}`);
ok(px(-3) === '\u22123 пикселя' && px(1) === '1 пиксель' && px(0) === '0 пикселей', 'px wording');

const srcFiles = [];
(function walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !p.includes(`${join('figures', 'data')}`)) srcFiles.push(p);
  }
})('src');
const code = srcFiles.filter((f) => !f.endsWith('ru.js')).map((f) => readFileSync(f, 'utf8')).join('\n');
const dynamic = { filter_: /t\(`filter_\$\{/, layer_: /t\(`layer_\$\{/, axis_: /t\(axes\[0\] === 'h' \? 'axis_h' : 'axis_v'\)/ };
for (const key of Object.keys(ru)) {
  const used = code.includes(`t('${key}'`) || code.includes(`'${key}'`)
    || Object.entries(dynamic).some(([prefix, re]) => key.startsWith(prefix) && re.test(code));
  ok(used, `string used: ${key}`);
}
for (const [key, s] of Object.entries(ru)) {
  ok(!s.includes('\u2014'), `no em dash: ${key}`);
  ok(!/\s:\s|^[^ ]+: /.test(s) || key === 'sourceLine', `no "Term: explanation": ${key}`);
  ok(!/[ąćęłńśźżĄĆĘŁŃŚŹŻ]/.test(s), `no Polish letters: ${key}`);
}
for (const k of ['offOne', 'points', 'frame']) {
  let threw = false;
  try { t(k); } catch { threw = true; }
  ok(threw, `missing parameter is an error: ${k}`);
}
ok(t('offOne', { layer: 'Синий слой', axis: 'по горизонтали' }).startsWith('Синий слой ещё не на месте по горизонтали.'), 'offOne reads');

// --- built page
const html = readFileSync('dist/fig-1-4a.html', 'utf8');
ok(!/<(script|link|img)[^>]+(src|href)=["']https?:/i.test(html), 'built page loads nothing from the network');
ok(!/fetch\(|XMLHttpRequest/.test(html), 'built page makes no requests');
ok(html.includes('lang="ru"'), 'built page is in Russian');
ok(html.length < 900 * 1024, `built page under 900 KB (${Math.round(html.length / 1024)} KB)`);

console.log(`fig-1-4a: ${passed} checks passed${failed.length ? `, ${failed.length} FAILED:\n  ${failed.join('\n  ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
