/**
 * Lecture 3: build every stage on a minimal DOM, show every state, press every control, and
 * check that nothing throws and no drawn text says undefined, NaN or [object Object].
 *
 *   node test/lecture-3-stages.mjs
 */
import { installDom } from './dom-shim.mjs';

installDom();
const SA = await import('../src/lecture3/stages-a.js');
const SB = await import('../src/lecture3/stages-b.js');
const SC = await import('../src/lecture3/stages-c.js');
const { sections } = await import('../src/lecture3/content.js');
const { RUNS3 } = await import('../src/lecture3/runs-data.js');
const { MCP } = await import('../src/lecture3/mcp-data.js');

let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };
const bad = /undefined|NaN|\[object |Infinity|<\|im_end\|>(?=[^<]{0,3}$)/;

const ctx = { runs: RUNS3, mcp: MCP };
const stages = { ...SA, ...SB, ...SC };
for (const s of sections) {
  const name = `stage${s.num.replace('.', '')}`;
  let st;
  try { st = stages[name](ctx); } catch (e) { ok(false, `${s.num}: builds (${e.message})`); continue; }
  const layers = st.node.querySelectorAll('.layer-s');
  const states = layers.flatMap((l) => l.getAttribute('data-on').split(',').map(Number)).sort();
  ok(states.join() === s.text.map((_, i) => i).join(), `${s.num}: one layer for every paragraph (${states} for ${s.text.length})`);
  const clean = (when) => { const t = st.node.textContent; ok(!bad.test(t), `${s.num}: no undefined/NaN ${when} (${t.match(new RegExp(`.{0,40}(?:${bad.source})`))?.[0]})`); };
  try { s.text.forEach((_, i) => { if (st.show) st.show(i); }); } catch (e) { ok(false, `${s.num}: shows (${e.message})`); }
  clean('at the start');
  const controls = st.node.all().filter((n) => n.listeners.click);
  let errs = 0;
  for (const c of controls) { try { c.click(); clean(`after <${c.textContent.slice(0, 20)}>`); } catch (e) { errs++; failed.push(`${s.num}: control <${c.textContent.slice(0, 20)}> (${e.message})`); } }
  for (const r of st.node.querySelectorAll('input')) for (const v of ['min', 'max']) { try { r.value = r.getAttribute(v); r.dispatch('input'); clean(`at ${v}`); } catch (e) { errs++; failed.push(`${s.num}: input (${e.message})`); } }
  ok(errs === 0, `${s.num}: ${controls.length} controls pressed without errors`);
  ok(st.node.querySelectorAll('svg').every((n) => n.children.length), `${s.num}: every drawing has marks`);
  ok(!st.node.all().flatMap((n) => Object.values(n.attrs)).some((v) => /undefined|NaN/.test(v)), `${s.num}: no undefined/NaN in attributes`);
  ok(st.node.querySelectorAll('button').every((b) => (b.textContent || b.getAttribute('aria-label') || '').trim()), `${s.num}: every button has a name`);
}

// 3.3: the student's six choices reach the judge, and starting again clears them
{
  const st = SA.stage33(ctx);
  for (let i = 0; i < 6; i++) st.node.querySelectorAll('.pick')[1].click();
  ok(st.node.textContent.includes('Все пары выбраны') && st.node.textContent.includes('на 6 ваших выборах'), '3.3: six clicks choose all pairs and train the judge');
  st.show(2);
  ok(st.node.textContent.includes('Ответ с самой высокой оценкой судьи'), '3.3: the third figure shows the answer the judge likes');
  st.node.querySelectorAll('.step-btn')[0].click();
  ok(st.node.textContent.includes('Осталось выбрать 6'), '3.3: choosing again clears the choices');
}
// 3.6: the count of connections
{
  const st = SB.stage36(ctx), [m, n] = st.node.querySelectorAll('input');
  m.value = '6'; m.dispatch('input'); n.value = '8'; n.dispatch('input');
  const count = () => st.node.querySelector('.bignum').textContent;
  ok(count().startsWith('48 подключений'), `3.6: 6 by 8 is 48 (${count()})`);
  st.node.querySelectorAll('button').find((b) => b.textContent === 'С MCP').click();
  ok(count().startsWith('14 подключений'), `3.6: with MCP 6 and 8 is 14 (${count()})`);
}

console.log(`${passed} passed, ${failed.length} failed`);
for (const f of failed) console.log('  FAIL', f);
process.exit(failed.length ? 1 : 0);
