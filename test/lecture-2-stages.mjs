/**
 * Lecture 2: build every stage on a minimal DOM, show every state, press every control, and
 * check that nothing throws and no drawn text says undefined, NaN or [object Object].
 *
 *   node test/lecture-2-stages.mjs
 */
import { installDom } from './dom-shim.mjs';

installDom();
const S1 = await import('../src/lecture2/stages.js');
const S2 = await import('../src/lecture2/stages2.js');
const { sections } = await import('../src/lecture2/content.js');
const { LM } = await import('../src/lecture2/lm-data.js');
const { TOKENS } = await import('../src/lecture2/tokens-data.js');
const { LANGS } = await import('../src/lecture2/languages-data.js');
const { RUNS } = await import('../src/lecture2/runs-data.js');
const { AGENT } = await import('../src/lecture2/agent-data.js');
const { AGENT: AGENT_ONE } = await import('../src/lecture2/agent-one-data.js');
const { REFS_CHECKED, REFS_INTRO } = await import('../src/lecture2/refs-check.js');
const { TinyModel } = await import('../src/lecture2/tiny.js');
const { LECTURE1_TEXT, modelName } = await import('../src/pages/lecture-2.js');

let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };
const bad = /undefined|NaN|\[object |Infinity/;

const ctx = {
  lm: { ...LM, name: modelName(LM) }, tokens: TOKENS, langs: LANGS, runs: RUNS,
  agent: AGENT, agentOne: AGENT_ONE, refsChecked: REFS_CHECKED, refsIntro: REFS_INTRO,
  makeModel: () => new TinyModel(LECTURE1_TEXT),
};
const stages = { ...S1, ...S2 };
for (const s of sections) {
  const name = `stage${s.num.replace('.', '')}`;
  let st;
  try { st = stages[name](ctx); } catch (e) { ok(false, `${s.num}: builds (${e.message})`); continue; }
  ok(true, `${s.num}: builds`);
  const layers = st.node.querySelectorAll('.layer-s');
  const states = new Set(layers.flatMap((l) => l.getAttribute('data-on').split(',').map(Number)));
  ok(s.text.every((_, i) => states.has(i)), `${s.num}: every paragraph has a layer`);
  try {
    s.text.forEach((_, i) => { if (st.show) st.show(i); });
    ok(true, `${s.num}: every state shows`);
  } catch (e) { ok(false, `${s.num}: shows (${e.message})`); }
  // press every control that has a click handler, except the training button (a timed loop)
  const controls = st.node.all().filter((n) => n.listeners.click && !n.classList.contains('primary'));
  let errs = 0;
  for (const c of controls) { try { c.click(); c.dispatch('keydown'); } catch (e) { errs++; if (errs === 1) failed.push(`${s.num}: control <${c.tagName}> ${c.textContent.slice(0, 20)} (${e.message})`); } }
  for (const r of st.node.querySelectorAll('input')) { try { r.value = r.getAttribute('max') || '1'; r.dispatch('input'); } catch (e) { errs++; failed.push(`${s.num}: input (${e.message})`); } }
  ok(errs === 0, `${s.num}: ${controls.length} controls pressed without errors`);
  const text = st.node.textContent;
  ok(!bad.test(text), `${s.num}: no undefined/NaN in the drawn text${bad.test(text) ? ` (${text.match(new RegExp(`.{0,40}${bad.source}.{0,20}`))?.[0]})` : ''}`);
  const emptySvg = st.node.querySelectorAll('svg').filter((n) => n.children.length === 0);
  ok(emptySvg.length === 0, `${s.num}: every drawing has marks (${emptySvg.length} empty)`);
  const emptyText = st.node.querySelectorAll('text').filter((n) => n.textContent.trim() === '');
  ok(emptyText.length === 0, `${s.num}: no empty SVG labels (${emptyText.length})`);
  const attrs = st.node.all().flatMap((n) => Object.values(n.attrs));
  ok(!attrs.some((v) => bad.test(v)), `${s.num}: no undefined/NaN in attributes`);
}
// keyboard: the 2.1 grid and the 2.5 table are one tab stop each, arrows pick an item
{
  const g = S1.stage21(ctx).node.querySelector('svg.divgrid');
  const at = () => { const c = g.querySelector('.dv.cur'); return g.querySelectorAll('rect').indexOf(c); };
  g.dispatch('keydown', { key: 'ArrowDown' });
  ok(at() === 0, `2.1: the first arrow picks the first answer of the first row (${at()})`);
  g.dispatch('keydown', { key: 'ArrowRight' });
  ok(at() === 1 && g.querySelectorAll('.dv.cur').length === 1, '2.1: arrows move by one answer');
  g.dispatch('keydown', { key: 'ArrowDown' });
  ok(at() === 21, `2.1: Down goes to the second line of the same temperature (${at()})`);
  g.dispatch('keydown', { key: 'ArrowDown' });
  ok(at() === 41, `2.1: then to the next temperature (${at()})`);
  const st = S2.stage25(ctx), h = st.node.querySelector('svg.simheat');
  const before = h.querySelector('.cell.sel').dataset.ab;
  h.dispatch('keydown', { key: 'ArrowRight' });
  const after = h.querySelector('.cell.sel').dataset.ab;
  const low = h.querySelector('[data-ab="5,2"]'); low.click();
  ok(h.querySelector('.cell.sel').dataset.ab === '2,5', '2.5: a click below the diagonal selects the upper cell');
  ok(h.getAttribute('tabindex') === '0' && before !== after && h.querySelectorAll('.cell.sel').length === 1, `2.5: arrows move the pair (${before} -> ${after})`);
}
// the training button in 2.4 runs to the end and offers to train again
{
  const st = S1.stage24(ctx);
  const btn = st.node.querySelector('button.primary');
  btn.click();
  await new Promise((r) => { const t = setInterval(() => { if (st.model.steps >= S1.TRAIN_STEPS) { clearInterval(t); r(); } }, 50); });
  await new Promise((r) => setTimeout(r, 50));
  ok(btn.textContent === 'Учить заново', `2.4: training ends with "Учить заново" (${btn.textContent})`);
  btn.click(); btn.click();
  ok(st.model.steps <= 200, '2.4: training again starts from the start');
}

console.log(`lecture-2 stages: ${passed} checks passed${failed.length ? `, ${failed.length} FAILED:` : ''}`);
for (const f of failed) console.log(`  ${f}`);
process.exit(failed.length ? 1 : 0);
