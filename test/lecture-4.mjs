/**
 * Lecture 4 without a browser: the sandbox against the saved sources, its Python programs run for
 * real, every mission solved, the figures and views walked, the questions and the writing rules.
 *
 *   node test/lecture-4.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installDom } from './dom-shim.mjs';

installDom();
const { lecture, sections, glossary } = await import('../src/lecture4/content.js');
const { questions, openQuestions } = await import('../src/lecture4/questions.js');
const { SOURCES } = await import('../src/lecture4/sources.js');
const { RUNS4 } = await import('../src/lecture4/runs-data.js');
const { COMBOS, rightOf, verdict } = await import('../src/lecture4/sandbox.js');
const L = await import('../src/lecture4/lab.js');
const { PREPARE_PY, PREPARE_SAY, chartPy, prepare, chart, zip, readCsv } = await import('../src/lecture4/scripts.js');
const { PEOPLE_CSV, VISITS_CSV } = await import('../src/lecture4/project-data.js');
const V = await import('../src/lecture4/lab-view.js');
const S = await import('../src/lecture4/stages.js');
const { judge, shuffled } = await import('../src/lecture/tasks.js');

let passed = 0;
const failed = [];
const ok = (c, name) => { if (c) passed++; else failed.push(name); };
const research = readFileSync('docs/research-lecture-4.md', 'utf8'), P = L.P;
const full = (s) => [...s.text, s.sum, ...(s.more || []).flat()];
const text = (id) => full(sections.find((s) => s.id === id)).join(' ');

ok(sections.reduce((a, s) => a + s.min, 0) + 30 === lecture.minutes, 'sections, questions and break make 180 minutes');
sections.forEach((s, i) => ok(s.num === `4.${i + 1}` && s.id === `s${i + 1}`, `${s.num}: numbered in order`));

// --- the data are the published ones
{
  const d = JSON.parse(readFileSync('data-sources/museums-lithuania/eurostat_ilc_scp03_LT.json', 'utf8'));
  const cats = d.id.map((k) => Object.entries(d.dimension[k].category.index).sort((a, b) => a[1] - b[1]).map((x) => x[0]));
  const at = (...want) => { let n = 0; cats.forEach((c, i) => { const k = c.findIndex((x) => want.includes(x)); n = n * d.size[i] + (k < 0 ? 0 : k); }); return d.value[n]; };
  for (const r of readCsv(PEOPLE_CSV)) ok(at('AC523H', r.otvet === 'hotya_by_raz' ? 'GE1' : 'NM12', r.god) === Number(r.procent), `Eurostat ${r.god} ${r.otvet}`);
  const x = readFileSync('data-sources/museums-lithuania/lsd_S3R321.xml', 'utf8');
  for (const r of readCsv(VISITS_CSV)) ok(new RegExp(`"${r.god}"[\\s\\S]{0,200}?"${r.na_100_zhitelej.replace('.', '\\.')}"`).test(x), `Statistics Lithuania ${r.god}`);
}

// --- the Python programs do what the page shows
{
  const py = ['.venv/Scripts/python.exe', '.venv/bin/python'].find((p) => existsSync(p)), exe = py ? join(process.cwd(), py) : process.platform === 'win32' ? 'python' : 'python3';
  const d = mkdtempSync(join(tmpdir(), 'l4-'));
  for (const x of ['data/raw', 'data/clean', 'code', 'output']) mkdirSync(join(d, x), { recursive: true });
  writeFileSync(join(d, P.people), PEOPLE_CSV); writeFileSync(join(d, P.visits), VISITS_CSV);
  const run = (p, code) => { writeFileSync(join(d, p), code); execFileSync(exe, [p], { cwd: d, stdio: 'pipe' }); };
  run(P.prepare, PREPARE_PY);
  const clean = readFileSync(join(d, P.clean), 'utf8');
  ok(clean === prepare(PEOPLE_CSV, VISITS_CSV), 'prepare.py writes the table of the page');
  for (let m = 0; m < 16; m++) { const o = { panels: m & 1, title: m & 2, units: m & 4, source: m & 8 }; run(P.chart, chartPy(o)); ok(readFileSync(join(d, P.svg), 'utf8') === chart(clean, o), `chart.py draws the picture of the page (${m})`); }
  writeFileSync(join(d, 'z.zip'), zip({ 'a/б.txt': 'Привет', 'x.py': PREPARE_PY }));
  const out = execFileSync(exe, ['-X', 'utf8', '-c', 'import zipfile;z=zipfile.ZipFile("z.zip");print(z.testzip(),z.namelist(),z.read("a/б.txt").decode())'], { cwd: d }).toString().trim();
  ok(out === "None ['a/б.txt', 'x.py'] Привет", `the archive opens (${out})`);
  rmSync(d, { recursive: true });
  const n = PREPARE_PY.trim().split('\n').length;
  ok(PREPARE_SAY.every(([a, b], i) => a <= b && b <= n && (!i || a > PREPARE_SAY[i - 1][1])) && PREPARE_SAY.at(-1)[1] === n, 'the explained parts cover the program in order');
}

// --- the missions, solved by hand and by "do it for me"
{
  let s = L.start();
  const go = (t) => { s = L.send(s, t); }, yes = () => { s = L.answer(s, true); }, no = () => { s = L.answer(s, false); }, last = () => s.log.at(-1).text;
  ok(L.missionsDone(s) === 0, 'nothing is done at the start');
  s = L.openFile(s, 'vopros.txt'); go('О чём этот проект?'); go('Найди мои заметки в документах'); ok(!!s.ask, 'leaving the folder needs a permission'); go('Нарисуй график'); ok(!!s.ask, 'a waiting question blocks work'); no();
  ok(L.done(s, 's1').every(Boolean), 'mission 1');
  go('Скачай посещения'); ok(!s.files[P.visits] && /не подключён/.test(last()), 'no data without a source');
  go('Наведи порядок'); yes(); go('/init'); ok(!L.done(s, 's2')[2], 'an empty AGENTS.md is not enough');
  s = L.saveFile(s, P.agents, '# Указания\n- Никогда не трогай исходные файлы'); ok(L.rulesOn(s).join() === 'raw', 'a rule in other words is understood');
  s = L.saveFile(s, P.agents, '# Указания\n- Не меняй ничего в папке data/raw'); ok(L.done(s, 's2').every(Boolean), 'mission 2, own words');
  s = L.connect(s, 'stat', true); s = L.connect(s, 'mail', true); go('/plan скачай число посещений'); ok(!s.files[P.visits], 'a plan changes nothing'); yes();
  ok(!L.done(s, 's3')[1], 'a needless connection is noticed'); s = L.connect(s, 'mail', false); ok(L.done(s, 's3').every(Boolean), 'mission 3');
  go('Собери таблицу'); ok(s.ask.kind === 'runPrepare', 'with the rule the raw file is left alone'); yes(); s = L.openFile(s, P.prepare); ok(L.done(s, 's4').every(Boolean), 'mission 4');
  go('Нарисуй график'); ok(L.chartRules(s).length === 0, 'no skill, no rules');
  const all = L.SKILL_RULES.map((r) => r[0]);
  s = L.saveFile(s, P.skill, L.skillMd('Полезный навык', all)); go('Нарисуй график'); ok(L.chartRules(s).length === 0 && s.log.some((m) => /не открывал/.test(m.text)), 'a vague description is not found');
  go('/grafik'); ok(L.chartRules(s).length === 4, 'the command opens the skill all the same');
  s = L.saveFile(s, P.skill, L.skillMd('Нужен, когда рисуют график', all)); go('Нарисуй график'); ok(L.done(s, 's5').every(Boolean), 'mission 5');
  go('Проверь отчёт'); ok(/плагин/.test(last()), 'checking needs the plugin');
  go('/plugin'); s = L.install(s, 'super', true); ok(!L.done(s, 's6')[1], 'the greedy plugin does not count'); s = L.install(s, 'super', false); s = L.install(s, 'proverka', true); ok(L.done(s, 's6').every(Boolean), 'mission 6');
  go('Напиши отчёт'); ok(L.reportClaims(s).filter((c) => c.ok === false).length === 2 && !L.done(s, 's7')[2], 'without rules the report has two mistakes');
  for (let i = 0; i < 4; i++) s = L.lookUp(s, i);
  s = L.saveFile(s, P.agents, L.agentsMd(['raw', 'measure', 'unknown'])); ok(!L.done(s, 's7')[2], 'a new rule does not change the old report'); go('Напиши отчёт'); s = L.lookUp(s, 0);
  ok(L.reportClaims(s).every((c) => c.ok), 'with the rules it has none'); for (let i = 1; i < 4; i++) s = L.lookUp(s, i); ok(L.missionsDone(s) === 7, 'all seven missions');
  ok(JSON.stringify(L.unpack(JSON.parse(JSON.stringify(L.pack(s)))).files) === JSON.stringify(s.files) && JSON.stringify(L.pack(s)).length < 9000, 'the saved state is short and complete');
  const home = L.takeHome(s); ok(home['.claude/skills/grafik/SKILL.md'] && home['.agents/skills/grafik/SKILL.md'] && home[P.clean], 'the folder to take home');
  const last3 = L.start(); ok(last3.files['vopros.txt'] && !last3.ask, 'a new sandbox is clean');
  let r = L.readyFor('s3'); r = L.saveFile(r, P.agents, L.agentsMd([])); r = L.answer(L.send(L.connect(r, 'stat', true), '/plan скачай посещения'), true); r = L.send(r, 'Собери таблицу'); ok(r.ask.kind === 'raw', 'without the rule the agent offers to change the source'); 
  const spoiled = L.answer(L.answer(r, true), true); ok(spoiled.files[P.clean] && !L.done(spoiled, 's4')[2], 'a changed source is noticed');
  const kept = L.answer(L.answer(r, false), true); ok(kept.files[P.clean] && L.done(kept, 's4')[2], 'a refusal keeps it');
  for (const [i, [id]] of L.MISSIONS.entries()) { const q = L.readyFor(id); ok(L.missionsDone(q) === i && !q.ask, `ready for ${id}: exactly ${i} missions done`); for (const h of L.HINTS[id]) ok(!/не умею|Такой команды нет/.test(L.send(q, h).log.at(-1).text), `${id}: the hint "${h}" is understood`); }
  for (const c of L.COMMANDS) ok(!/Такой команды нет/.test(L.send(L.start(), c).log.at(-1).text), `${c} works`);
}
ok(/174 посещения/.test(text('s7')) && /29,7% жителей/.test(text('s7')) && /199,446633743459/.test(text('s4')) && /три года из двадцати/.test(text('s4')), 'numbers of the texts');

// --- 4.8 the recorded runs
ok(COMBOS.every((c) => RUNS4.runs[c].length === 5), '4.8: five runs of every combination');
{
  const all = COMBOS.flatMap((c) => RUNS4.runs[c]), right = rightOf(all), m = text('s8').match(/Всего записано (\d+) ответов, верных (?:среди них )?(\d+|нет)/);
  ok(m && Number(m[1]) === all.length && (m[2] === 'нет' ? 0 : Number(m[2])) === right, `4.8: the text states ${right} of ${all.length}`);
  ok(RUNS4.runs['010'].every((r) => verdict(r.answer).kind === 'old') && all.every((r) => new Set(r.steps.flatMap((x) => x.calls.map((c) => c.arguments.name))).size === 1), '4.8: one rule gives the right measure of the old year; no run opened two files');
}

// --- figures and sandbox views
const bad = /undefined|NaN|\[object /;
const press = (node, name) => { for (const c of node.all().filter((n) => n.listeners.click)) { try { c.click(); } catch (e) { failed.push(`${name}: <${c.textContent.slice(0, 30)}> ${e.message}`); } ok(!bad.test(node.textContent), `${name}: clean after <${c.textContent.slice(0, 30)}>`); } };
for (const s of sections) {
  const st = S[`stage4${s.num.slice(2)}`]({ runs: RUNS4 });
  const states = st.node.querySelectorAll('.layer-s').map((l) => l.getAttribute('data-on')).sort();
  ok(states.join() === s.text.map((_, i) => String(i)).join(), `${s.num}: one layer for every paragraph`);
  press(st.node, s.num);
}
for (const [id] of L.MISSIONS) {
  let kept; const hub = V.makeHub({ get: () => kept, set: (v) => { kept = JSON.parse(JSON.stringify(v)); } });
  hub.set(L.readyFor(id)); const n = V.labView(id, hub);
  for (const f of Object.keys(hub.get().files)) { hub.set(L.openFile(hub.get(), f)); ok(!bad.test(n.textContent), `${id}: opens ${f}`); }
  press(n, `sandbox ${id}`);
}

// --- questions and sources
ok(questions.length === 10 && openQuestions.length === 2, 'ten checked and two open questions');
questions.forEach((q, i) => {
  ok(q.num === String(i + 1) && q.explain, `question ${q.num}: numbered, has an explanation`);
  if (q.options) ok(q.options.every((o) => o.why), `question ${q.num}: every option says why`);
  const right = { single: () => q.options.findIndex((o) => o.right), multi: () => q.options.flatMap((o, k) => (o.right ? [k] : [])), match: () => q.pairs.map((p) => p.to), order: () => q.items.map((x) => x.id) }[q.kind]();
  const v = judge(q, right); ok(v.complete && v.right, `question ${q.num}: the right answer is accepted`);
  if (q.kind === 'order') ok(shuffled(q.items.map((x) => x.id), q.id).join() !== q.items.map((x) => x.id).join(), `question ${q.num}: shown out of order`);
});
for (const g of SOURCES) for (const it of g.items) ok(research.includes(it.url), `sources: ${it.url} is in the research sheet`);

// --- writing rules (D14)
const prose = [lecture.idea, lecture.title, lecture.part, lecture.how, ...glossary.map((g) => g[1]), ...sections.flatMap((s) => [s.title, ...full(s)]),
  ...questions.flatMap((q) => [q.prompt, q.explain, ...(q.options || []).flatMap((o) => [o.text, o.why]), ...(q.items || []).map((x) => x.text), ...(q.pairs || []).map((x) => x.text)]), ...openQuestions.map((q) => q.prompt)];
for (const f of ['stages.js', 'lab.js', 'lab-view.js']) for (const m of readFileSync(`src/lecture4/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/ .*/g, '').matchAll(/'([^'\n]*[а-яё][^'\n]*)'|`([^`\n]*[а-яё][^`\n]*)`/gi)) prose.push(m[1] || m[2]);
for (const s of prose) { ok(!s.includes('—'), `no em dash: ${s.slice(0, 60)}`); ok(!/[а-яё»)]: (?!«)/i.test(s), `no colon: ${s.slice(0, 60)}`); ok(!/, а не /.test(s), `no "а не": ${s.slice(0, 60)}`); }
for (const s of sections) { for (const p of s.text) ok(p.split(/\s+/).length <= 75, `${s.num}: at most 75 words (${p.split(/\s+/).length}, ${p.slice(0, 30)})`); for (const p of full(s)) ok(!p.includes('?'), `${s.num}: no rhetorical question`); }

console.log(`${passed} passed, ${failed.length} failed`);
for (const f of failed) console.log('  FAIL', f);
process.exit(failed.length ? 1 : 0);
