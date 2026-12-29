/**
 * Lecture 4 without a browser: the worksheet and the lab kit (MCP server, plugin), the sandbox
 * against the saved sources, its Python programs run for real, every mission solved, the figures and views walked, the questions and the writing rules.
 *
 *   node test/lecture-4.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installDom } from './dom-shim.mjs';

installDom();
const { lecture, sections, glossary, practice } = await import('../src/lecture4/content.js');
const { questions, openQuestions } = await import('../src/lecture4/questions.js');
const { SOURCES } = await import('../src/lecture4/sources.js');
const { HERMES_RUNS } = await import('../src/lecture4/hermes-runs.js');
const W = await import('../src/lecture4/requests.js');
const { makeSheet, sheetView } = await import('../src/lecture4/worksheet.js');
const { text: requestsJson } = await import('../tools/lecture4_requests.mjs');
const L = await import('../src/lecture4/lab.js');
const { PREPARE_PY, PREPARE_SAY, chartPy, prepare, chart, zip, readCsv } = await import('../src/lecture4/scripts.js');
const { PEOPLE_CSV, VISITS_CSV } = await import('../src/lecture4/project-data.js');
const V = await import('../src/lecture4/lab-view.js');
const S = await import('../src/lecture4/stages.js');
const { opens, dealt } = await import('../src/lecture4/plates.js');
const { flow } = await import('../src/lecture4/show.js');
const { buildReport, verifyReports } = await import('../src/lecture/report.js');
const { judge, shuffled, TaskView } = await import('../src/lecture/tasks.js');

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
ok(/174 посещения/.test(text('s8')) && /29,7% жителей/.test(text('s8')) && /199,446633743459/.test(text('s4')) && /три года из двадцати/.test(text('s4')), 'numbers of the texts');

// --- the worksheet and the lab kit
{
  const ids = W.ALL_STEPS.map((x) => x.id);
  ok(new Set(ids).size === ids.length && sections.every((x) => W.STEPS[x.id]?.length), 'every section has a worksheet, ids are unique');
  ok(W.ALL_STEPS.every((x) => !x.ask !== !x.act && x.look), 'a step is a message or an action, with what to look at');
  ok(W.NEW_TALK.every((x) => W.ALL_STEPS.find((y) => y.id === x)?.ask), 'new conversations start with a message');
  for (const x of W.ALL_STEPS.filter((y) => y.num)) {
    ok(W.judgeNumber(x.num, String(x.num.right).replace('.', ',')).ok && W.judgeNumber(x.num, `${x.num.right} %`).ok === !!x.num.percent, `${x.id}: the right number is accepted, a per cent sign only where per cent are counted`);
    for (const [v, why] of x.num.wrong) { const j = W.judgeNumber(x.num, String(v)); ok(!j.ok && j.text === why, `${x.id}: ${v} gets its own answer`); }
    ok(W.judgeNumber(x.num, '') === null && !W.judgeNumber(x.num, 'много').ok, `${x.id}: empty and words`);
  }
  const clean = readCsv(prepare(PEOPLE_CSV, VISITS_CSV)), y22 = clean.find((x) => x.god === '2022'), num = (id) => W.ALL_STEPS.find((x) => x.id === id).num.right;
  ok(num('raw') === readCsv(VISITS_CSV).length && num('row') === Number(y22.lyudi_procent) && num('claims') === Number(y22.poseshcheniya_na_100), 'the numbers of the worksheet are in the tables');
  for (const x of W.ALL_STEPS.filter((y) => y.own)) ok(x.ask.includes(x.own.example) && W.message(x, x.own.example) === x.ask && W.message(x, 'Проверяй год.').includes('Проверяй год') && W.message(x, '').includes('…'), `${x.id}: the pair's words take the place of the example`);
  ok(W.vague('Работай качественно') && !W.vague('Называй год'), 'a rule that cannot be checked is noticed');
  let kept = null; const sheet = makeSheet({ get: () => kept, set: (v) => { kept = JSON.parse(JSON.stringify(v)); } });
  const n = sheetView('s4', sheet, () => {}, { prepare: { date: '2026-12-28', seconds: 9, tools: ['write_file'], answer: 'Готово' } });
  const box = n.querySelectorAll('input').find((i) => i.getAttribute('type') === 'checkbox'); box.checked = true; box.listeners.change.forEach((f) => f({ target: box }));
  ok(sheet.count() === 1 && /Сделано 1 из 4/.test(n.textContent) && /Как ответил наш Hermes/.test(n.textContent), 'a tick is kept, a recording is shown');
  for (const [id, x] of Object.entries(HERMES_RUNS)) ok(ids.includes(id) && x.answer && x.seconds > 0, `recording ${id}`);

  const file = (p) => readFileSync(`lab/${p}`, 'utf8');
  ok(file('requests.json') === requestsJson(), 'lab/requests.json is made from the worksheet (node tools/lecture4_requests.mjs)');
  ok(file('mcp/evrostat_muzei.csv') === PEOPLE_CSV && file('mcp/posetiteli.csv') === VISITS_CSV, 'the lab serves the tables of the page');
  ok(!/sk-[a-z0-9]{8}/i.test(['config.yaml', 'serve.sh', 'record.sh', 'record.py', 'start.sh', 'Dockerfile'].map(file).join()), 'no key in the kit');
  const py = ['.venv/Scripts/python.exe', '.venv/bin/python'].find((p) => existsSync(p)) || (process.platform === 'win32' ? 'python' : 'python3');
  const call = (id, method, params) => JSON.stringify({ jsonrpc: '2.0', id, method, params });
  const lines = [call(1, 'initialize', { protocolVersion: '2025-06-18' }), JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }), call(2, 'tools/list'), call(3, 'tools/call', { name: 'get_table', arguments: { id: 'posetiteli' } }), call(4, 'tools/call', { name: 'get_definition', arguments: { id: 'evrostat_muzei' } }), call(5, 'tools/call', { name: 'get_table', arguments: { id: '../../etc/passwd' } }), call(6, 'nothing')];
  const got = execFileSync(py, ['lab/mcp/muzei.py'], { input: `${lines.join('\n')}\n` }).toString().trim().split('\n').map((l) => JSON.parse(l));
  ok(got.length === 6 && got[0].result.serverInfo.name === 'muzei', 'MCP: the handshake');
  ok(got[1].result.tools.map((t) => t.name).join() === S.MCP_TOOLS.map((t) => t[0]).join(), 'MCP: the three actions of figure 4.3');
  ok(got[2].result.content[0].text === VISITS_CSV && /ilc_scp03/.test(got[3].result.content[0].text) && got[4].result.isError && got[5].error, 'MCP: tables, definitions, refusals');
  const code = `import sys,json,pathlib,tempfile
sys.path.insert(0,'lab/plugin')
import proverka
d=pathlib.Path(tempfile.mkdtemp());(d/'data').mkdir();(d/'data'/'a.csv').write_text('god;x\\n2022;174\\n2022;29.7\\n2023;199.446\\n')
(d/'r.html').write_text('<style>p{width:77px}</style><p>В 2022 году были 29,7% жителей. В 2023 году 199 посещений. Музеев стало 55. Люди пришли из-за новых выставок.</p>',encoding='utf-8')
print(json.dumps([proverka.check('r.html',d),proverka.check('../r.html',d)]))`;
  const [a, b] = JSON.parse(execFileSync(py, ['-B', '-X', 'utf8', '-c', code]).toString());
  ok(a['числа_без_опоры'].length === 1 && a['числа_без_опоры'][0]['чисел_нет_в_таблицах'].join() === '55' && a['предложения_с_причиной'].length === 1 && b.error, `plugin: finds the number and the reason (${JSON.stringify(a)})`);
}

// --- figures and sandbox views
const bad = /undefined|NaN|\[object /;
const press = (node, name) => { for (const c of node.all().filter((n) => n.listeners.click)) { try { c.click(); } catch (e) { failed.push(`${name}: <${c.textContent.slice(0, 30)}> ${e.message}`); } ok(!bad.test(node.textContent), `${name}: clean after <${c.textContent.slice(0, 30)}>`); } };
for (const s of sections) {
  const st = S[`stage4${s.num.slice(2)}`]();
  ok(st.length === s.text.length && st.every((f) => f.node && ['plate', 'side', 'wide'].includes(f.kind)), `${s.num}: one figure for every paragraph`);
  ok(st.some((f) => f.kind === 'plate'), `${s.num}: has a figure to play`);
  const page = flow(s.text, st);
  press(page, s.num);
  // every played figure goes to its last step and back, in every version
  for (const f of st) for (const b of f.node.querySelectorAll('button').filter((x) => x.textContent === 'Дальше')) for (let i = 0; i < 12; i++) { b.click(); ok(!bad.test(f.node.textContent), `${s.num}: step ${i} is clean`); }
}
ok(opens('Правила для графиков. Нужен, когда рисуют или правят график').join() === 'true,true,false' && opens('Полезные правила').join() === 'false,false,false' && opens('Нужен всегда, для любой работы').join() === 'true,true,true', 'the skill is found by its description');
for (const g of [0, 40, 140]) for (let d = 0; d < 40; d++) { const h = dealt(g, d); ok(h.length === 30 && h.every((x) => x >= 1 && x <= 22) && h.reduce((a, b) => a + b) === 174 - g, `tickets: ${g} for guests, deal ${d}`); }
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
// options are mixed on the screen and saved under their own numbers
{
  const firsts = new Set();
  for (const who of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']) for (const q of questions.filter((x) => x.kind === 'single')) {
    let kept = null; const v = new TaskView({ ...q, mix: who }, { get: () => kept, set: (x) => { kept = x; } });
    const shown = v.root.querySelectorAll('label').map((l) => l.textContent), right = q.options.findIndex((o) => o.right), at = shown.indexOf(q.options[right].text);
    ok([...shown].sort().join() === q.options.map((o) => o.text).sort().join(), `question ${q.num}: all options are shown`);
    v.root.querySelectorAll('input')[at].dispatch('change'); ok(kept.answer === right, `question ${q.num}: saved under the original number`);
    firsts.add(at);
  }
  ok(firsts.size === 4, 'the right option stands in every place');
}
{
  const t = buildReport({ course: 'к', lecture: '4. л', name: 'А Б', items: [], open: [{ label: 'о1', text: '' }, { label: 'о2', text: 'есть' }, { label: 'Лист', text: 'шаги', info: true }] });
  ok(/Открытые ответы: 1 из 2/.test(t) && verifyReports(t)[0].ok && verifyReports(t)[0].open.length === 3, 'notes are printed for the teacher and not counted as answers');
}
for (const g of SOURCES) for (const it of g.items) ok(research.includes(it.url), `sources: ${it.url} is in the research sheet`);

// --- every student works alone, the plan has no minutes, names of files are in Latin letters (D48)
{
  const plates = readFileSync('src/lecture4/plates.js', 'utf8'), page = readFileSync('src/pages/lecture-4.js', 'utf8');
  const words = [lecture.how, ...sections.flatMap(full), ...W.ALL_STEPS.flatMap((x) => [x.ask || x.act, x.look]), readFileSync('src/lecture4/stages.js', 'utf8'), plates].join(' ');
  ok(!/(^|[^а-яё])(пар(а|ой|у|е|ы|ам)?|вдво[её]м|напарник[а-я]*)(?![а-яё])/i.test(words), 'nothing is said about pairs');
  ok(!/\d+ мин\b|lecture\.minutes/.test(page) && !/s\.min\b/.test(page), 'the plan has no minutes');
  ok(!/[а-яё]\w*\.(csv|py|png|txt|html)/i.test(words), 'names of files are in Latin letters');
}

// --- writing rules (D14)
const prose = [lecture.idea, lecture.title, lecture.part, lecture.how, practice.title, practice.text, ...W.ALL_STEPS.flatMap((x) => [x.ask || x.act, x.look, x.note || '', ...(x.num ? [x.num.label, ...x.num.wrong.map((w) => w[1])] : [])]), ...glossary.map((g) => g[1]), ...sections.flatMap((s) => [s.title, ...full(s)]),
  ...questions.flatMap((q) => [q.prompt, q.explain, ...(q.options || []).flatMap((o) => [o.text, o.why]), ...(q.items || []).map((x) => x.text), ...(q.pairs || []).map((x) => x.text)]), ...openQuestions.map((q) => q.prompt)];
for (const f of ['stages.js', 'plates.js', 'worksheet.js', 'lab.js', 'lab-view.js']) for (const m of readFileSync(`src/lecture4/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/ .*/g, '').matchAll(/'([^'\n]*[а-яё][^'\n]*)'|`([^`\n]*[а-яё][^`\n]*)`/gi)) prose.push(m[1] || m[2]);
for (const s of prose) { ok(!s.includes('—'), `no em dash: ${s.slice(0, 60)}`); ok(!/[а-яё»)]: (?!«)/i.test(s), `no colon: ${s.slice(0, 60)}`); ok(!/, а не /.test(s), `no "а не": ${s.slice(0, 60)}`); }
for (const s of sections) { for (const p of s.text) ok(p.split(/\s+/).length <= 75, `${s.num}: at most 75 words (${p.split(/\s+/).length}, ${p.slice(0, 30)})`); for (const p of full(s)) ok(!p.includes('?'), `${s.num}: no rhetorical question`); }

console.log(`${passed} passed, ${failed.length} failed`);
for (const f of failed) console.log('  FAIL', f);
process.exit(failed.length ? 1 : 0);
