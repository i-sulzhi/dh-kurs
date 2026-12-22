/**
 * Lecture 1 without a browser: scoring (R5), every question through the task model, the
 * report round trip and its check code, the per-person store, the laboratories of figure 1.5, the
 * numbers stated in the texts against the facts of the files, and the writing rules.
 *
 *   node test/lecture-1.mjs
 */
import { readFileSync } from 'node:fs';
import { emptyTask, attempt, explored, pointsText } from '../src/lecture/scoring.js';
import { judge, tryTask, freshSaved, rightAnswer, shuffled, parseNumber, wordCount } from '../src/lecture/tasks.js';
import { buildReport, verifyReports, normalise, packState, unpackState, R as REP, reportFileName, reportFileText, downloadText } from '../src/lecture/report.js';
import { Store } from '../src/lecture/store.js';
import { questions, openQuestions } from '../src/lecture1/questions.js';
import { lecture, sectionsA } from '../src/lecture1/content-a.js';
import { sectionsB, glossary } from '../src/lecture1/content-b.js';

// D42: everything a section says: paragraphs, the summary, the optional blocks
const full = (s) => [...s.text, s.sum, ...(s.more || []).flat()];
import { FIELD, SCALES, chainSteps, chainLossSpec, LOSSES, LABS, labsSpec, PARADATA_ROWS, CARD, cardText } from '../src/lecture1/figures.js';
import * as plate from '../src/figures/data/plate-00805.js';
import { plural } from '../src/i18n/ru.js';

const facts = JSON.parse(readFileSync('src/lecture1/data.facts.json', 'utf8'));
let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };

// --- scoring R5
let t = attempt(emptyTask(), true, 'a');
ok(t.done && t.points === 1, 'right at first try: 1 point');
t = attempt(attempt(emptyTask(), false, 'x'), true, 'a');
ok(t.done && t.points === 0.5, 'right at second try: 0.5');
t = attempt(attempt(emptyTask(), false, 'x'), false, 'y');
ok(t.done && t.shown && t.points === 0, 'two wrong tries: shown, 0');
ok(attempt(t, true, 'a') === t, 'a finished task never changes');
ok(explored(emptyTask(), 'q').points === 1, 'exploring task: 1 point');

// --- every checked task: right first, right second, wrong twice
const checked = [...questions, chainLossSpec(facts), labsSpec()];
ok(questions.length === 10, 'ten checked questions');
ok(questions.filter((q) => q.kind === 'single').every((q) => { const L = q.options.map((o) => o.text.length); return L[q.options.findIndex((o) => o.right)] < Math.max(...L); }), 'D20: in no single-choice question is the right option the longest');
// D20: closed questions asked plainly (students found the first wording strange)
ok(checked.every((t) => t.prompt.includes('?')), 'D20: every checked task asks a question');
ok(!/Что исследователь, а вместе с ним|На какой вопрос отвечает|принадлежит каждый результат|потерялось или появилось/.test(checked.map((t) => t.prompt).join(' ')), 'D20: the inverted and jargon prompts are gone');
ok(!questions.find((q) => q.id === 'q6').options.some((o) => /ширин/.test(o.text)), 'D20: q6 has no trap option about the width in centimetres');
ok(Object.values(LOSSES).filter((x) => /^(Пропал|Появил)/.test(x)).length === 4, 'D20: chain rows say what was lost or appeared');
ok(['q1', 'q2', 'q3b', 'q4b', 'q5b', 'q6', 'q7', 'q8', 'q9b', 'q10'].every((id, i) => questions[i].id === id), 'D20, D26: ids and order; a rewritten question gets a new id');
ok(openQuestions.length === 3 && openQuestions[2].id === 'o3', 'three open questions, the third on the imperial gaze (D25)');
ok(new Set(checked.map((q) => q.id)).size === checked.length, 'task ids unique');
function wrongAnswer(q) {
  switch (q.kind) {
    case 'single': return q.options.findIndex((o) => !o.right);
    case 'multi': return [q.options.findIndex((o) => !o.right)];
    case 'order': return shuffled(q.items.map((i) => i.id), q.id);
    case 'match': return q.pairs.map((p) => (p.to + 1) % q.to.length);
    case 'number': return String(q.answer + 5);
    default: return null;
  }
}
for (const q of checked) {
  const right = rightAnswer(q);
  ok(judge(q, right).right === true, `${q.id}: right answer accepted`);
  ok(judge(q, wrongAnswer(q)).right === false, `${q.id}: wrong answer refused`);
  const w = judge(q, wrongAnswer(q));
  ok(typeof w.msg === 'string' && w.msg.length > 10, `${q.id}: wrong answer gets a message`);
  let s = freshSaved(q);
  let r = tryTask(q, s, right);
  ok(r.saved.task.points === 1, `${q.id}: 1 point first try`);
  s = tryTask(q, freshSaved(q), wrongAnswer(q)).saved;
  ok(!s.task.done && s.task.tries === 1, `${q.id}: one wrong try leaves the task open`);
  ok(tryTask(q, s, right).saved.task.points === 0.5, `${q.id}: 0.5 at second try`);
  r = tryTask(q, s, wrongAnswer(q));
  ok(r.saved.task.shown && r.saved.task.points === 0, `${q.id}: shown after two wrong`);
  ok(JSON.stringify(r.saved.answer) === JSON.stringify(right), `${q.id}: the shown answer is the right one`);
  ok(q.explain && q.explain.length > 20, `${q.id}: has an explanation`);
  if (q.kind === 'single') ok(q.options.filter((o) => o.right).length === 1, `${q.id}: exactly one right option`);
  if (q.kind === 'single' || q.kind === 'multi') ok(q.options.every((o) => o.why && o.why.length > 10), `${q.id}: every option explained`);
  if (q.kind === 'multi') ok(q.options.some((o) => o.right) && q.options.some((o) => !o.right), `${q.id}: right and wrong options`);
  if (q.kind === 'match') ok(q.to.every((_, j) => q.pairs.some((p) => p.to === j)), `${q.id}: every category used`);
}
// an incomplete answer costs no try
for (const q of checked.filter((x) => ['single', 'multi', 'match', 'number'].includes(x.kind))) {
  const r = tryTask(q, freshSaved(q), freshSaved(q).answer);
  ok(!r.counted && r.saved.task.tries === 0, `${q.id}: empty answer costs no try`);
}
ok(parseNumber('28,3') === 28.3 && parseNumber(' 28.3 ') === 28.3 && parseNumber('28,3 см') === null, 'numbers with comma or point');
// D26: question 5 became a decision; the number kind stays tested on a spec of its own
const numSpec = { id: 'n', kind: 'number', prompt: 'x', answer: 28.3, tolerance: 0.1 };
ok(judge(numSpec, '28,2').right && judge(numSpec, '28,4').right && !judge(numSpec, '28,5').right, 'number tasks: tolerance 0.1');
const q5 = questions.find((q) => q.id === 'q5b');
const width = facts.rendering.width / facts.rendering.ppi * 2.54;
const need = Math.round(50 / 2.54 * facts.rendering.ppi);
ok(q5.prompt.includes(String(facts.rendering.width)) && q5.prompt.includes(String(facts.rendering.ppi)) && q5.prompt.includes('50 см'), 'q5 states the file facts and the wanted width');
ok(q5.options.find((o) => o.right).text.includes(`${Math.floor(width)} см`) && width < 50, `q5: the right option gives ${Math.floor(width)} cm, short of 50`);
ok(q5.explain.includes(String(need)) && q5.options.find((o) => o.right).why.includes(String(need)), `q5: ${need} pixels needed for 50 cm`);
ok(q5.options.find((o) => o.right).why.includes(String(facts.negative.width)) && facts.negative.width < need, 'q5: even the plate scan is narrower than needed');
ok(q5.explain.includes(pointsText(Math.round(width * 10) / 10)), 'q5: explanation gives the width to a tenth');
const q4 = questions.find((q) => q.id === 'q4b');
ok(q4.options.find((o) => o.right).why.includes('баланс цвета') && q4.explain.includes('paradata'), 'q4: the colour of 2022 holds human decisions, known from paradata');
ok(wordCount('Цифровая копия — это модель, а не предмет. 1912 год!') === 9 && wordCount('') === 0 && wordCount('пол-страницы') === 1, 'open answers: word count');
const cl = chainLossSpec(facts);
const steps = chainSteps(facts);
ok(cl.kind === 'match' && cl.pairs.length === steps.length && cl.to.length === steps.length, 'chain task: one loss for each of the six steps');
ok(cl.pairs.every((p) => steps[p.to] && LOSSES[steps[p.to].id] === p.text), 'chain task: every loss belongs to its own step');
ok(cl.pairs.some((p, i) => p.to !== i), 'chain task: losses are not listed in the order of the steps');
// the order kind stays in the engine for later lectures: a synthetic task
const ord = { id: 'ord-test', kind: 'order', prompt: 'p', explain: 'e',
  items: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, text: id })) };
ok(shuffled(ord.items.map((i) => i.id), ord.id).join() !== ord.items.map((i) => i.id).join(), 'order task starts shuffled');
ok(judge(ord, ['a', 'b', 'd', 'c', 'e', 'f']).msg.startsWith('На своих местах 4'), 'order message counts places');

// --- report
const items = [
  { label: 'Рисунок 1.3', task: attempt(emptyTask(), true, 1) },
  { label: 'Рисунок 1.5', kind: 'explore', task: explored(emptyTask(), 'x') },
  { label: 'Вопрос 1', task: attempt(attempt(emptyTask(), false, 0), true, 1) },
  { label: 'Вопрос 2', task: attempt(attempt(emptyTask(), false, 0), false, 0) },
  { label: 'Вопрос 3', task: emptyTask() },
];
const rep = buildReport({ course: lecture.course, lecture: '1. Тест', name: '  Анна   Петрова ', items,
  open: [{ label: 'О первом', text: 'Первая строка ответа.\nвторая строка.' }, { label: 'О втором', text: '' }],
  extra: [['КАРТОЧКА ПРОЕКТА', 'Коллекция. Фонд']], now: Date.UTC(2026, 11, 7, 10, 0) });
ok(rep.includes('Студент: Анна Петрова'), 'name cleaned');
ok(rep.includes('Баллы за проверяемые задания: 2,5 из 5'), 'points 1 + 1 + 0.5 + 0 + 0 of 5');
ok(rep.includes('Открытые ответы: 1 из 2'), 'open answers counted');
ok(rep.includes('верно со 2-й попытки, 0,5 балла'), 'second try in report');
ok(rep.includes('ответ показан после 2 попыток, 0 баллов'), 'shown in report');
ok(rep.includes('выполнено, 1 балл'), 'explore in report');
ok(rep.includes('Вопрос 3 → не выполнено'), 'not done in report');
let v = verifyReports(rep);
ok(v.length === 1 && v[0].ok, 'report verifies');
ok(v[0].name === 'Анна Петрова' && v[0].points === '2,5 из 5', 'verify reads name and points');
ok(v[0].open.length === 2 && v[0].open[0].includes('вторая строка'), 'verify collects open answers with continuation lines');
ok(!v[0].open.some((o) => o.includes('Коллекция')), 'project card not taken as an open answer');
ok(verifyReports(rep.replace(/\n/g, '\r\n').replace(/ /g, '  ')).every((r) => r.ok), 'pasting (CRLF, nbsp, extra spaces) keeps the code valid');
v = verifyReports(rep.replace('2,5 из 5', '5 из 5'));
ok(v.length === 1 && !v[0].ok && v[0].reason === 'mismatch', 'edited points detected');
v = verifyReports(rep.replace('Первая строка', 'Другая строка'));
ok(!v[0].ok, 'edited open answer detected');
v = verifyReports(`${rep}\n\n${rep.replace('Анна Петрова', 'Иван Сидоров')}\n\n${rep.split('Контрольный код')[0]}`);
ok(v.length === 3 && v[0].ok && !v[1].ok && v[2].reason === 'noCode', 'several reports: ok, edited, cut');
ok(normalise('a  b\r\n\r\n c') === 'a b\nc', 'normalise');

// --- store per person
const mem = new Map();
const backend = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, x) => mem.set(k, String(x)),
  removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
const st = new Store(backend);
const anna = st.use('Анна Петрова');
st.set('l1.q1', { a: 1 });
const ivan = st.use('Иван');
ok(st.get('l1.q1') === null, 'a new person starts clean');
st.set('l1.q1', { a: 2 });
ok(st.use('анна петрова').id === anna.id && st.get('l1.q1').a === 1, 'returning person finds own answers, name case ignored');
st.forget();
ok(st.people().length === 1 && st.people()[0].id === ivan.id, 'forget removes the person');
ok(![...mem.keys()].some((k) => k.includes(anna.id)), 'forget removes all their keys');
st.use('Иван');
ok(st.get('l1.q1').a === 2, 'other person kept');

// --- D19: a report brings the answers to another computer
st.set('l1.card', { title: 'Фонд «Письма», 1847–1863', note: 'Строка 1\n\nСтрока 2' });
st.set('l1.align', { offsets: [[0, 0], [3, -2], [-1, 4]] });
st.set('l1.o1', { answer: 'Ответ с «кавычками», переносом\nи эмодзи 📷. '.repeat(25) });
mem.set('dh-kurs.other.l1.q1', '{"x":1}');
const dumped = st.dump('l1.');
ok(Object.keys(dumped).sort().join() === 'l1.align,l1.card,l1.o1,l1.q1', 'dump takes only this person and the lecture prefix');
const lines = await packState(dumped);
ok(lines.length > 0 && lines.every((l) => /^[A-Za-z0-9_-]{1,76}$/.test(l)), 'transfer lines are base64url, at most 76 characters');
ok(lines[0][0] === 'z', 'transfer data is deflated in Node, as in browsers');
const repT = buildReport({ course: lecture.course, lecture: '1. Тест', name: 'Иван', items,
  open: [{ label: 'О первом', text: 'Ответ.' }], extra: [['КАРТОЧКА ПРОЕКТА', 'Фонд']], transfer: lines });
const vt = verifyReports(repT.replace(/\n/g, '\r\n').replace(/ /g, '  '));
ok(vt.length === 1 && vt[0].ok && vt[0].transfer.length === lines.length, 'report with transfer data verifies after pasting');
ok(vt[0].open.length === 1 && vt[0].open[0] === 'О1. О первом\nОтвет.', 'transfer block not read as an open answer');
ok(!/[a-zа-яё]/.test(REP.transfer), 'transfer title has no lower-case letters');
ok(JSON.stringify(await unpackState(vt[0].transfer)) === JSON.stringify(dumped), 'unpack gives back exactly what was dumped');
const mid = lines[Math.floor(lines.length / 2)];
const flipped = mid.slice(0, 5) + (mid[5] === 'A' ? 'B' : 'A') + mid.slice(6);
ok(!verifyReports(repT.replace(mid, flipped))[0].ok, 'an edited transfer line fails the check code');
let bad = false;
try { await unpackState(['z!!!']); } catch { bad = true; }
ok(bad, 'damaged transfer data throws');
const home = new Map();
const st2 = new Store({ getItem: (k) => (home.has(k) ? home.get(k) : null), setItem: (k, x) => home.set(k, String(x)),
  removeItem: (k) => home.delete(k), key: (i) => [...home.keys()][i] ?? null, get length() { return home.size; } });
st2.use('Иван');
const nLoaded = st2.load({ ...(await unpackState(lines)), 'x.evil': 1, 'l1.bad key': 2 }, 'l1.');
ok(nLoaded === 4 && JSON.stringify(st2.dump('l1.')) === JSON.stringify(dumped), 'load on another computer restores every answer, other keys ignored');
ok(JSON.parse(JSON.stringify({ a: (await packState({})).length })).a === 1, 'empty state packs to one line');
ok(readFileSync('src/pages/lecture-1.js', 'utf8').includes('transfer,') && readFileSync('src/pages/lecture-1.js', 'utf8').includes('this.bringPanel()') && readFileSync('src/pages/lecture-1.js', 'utf8').includes("startsWith(`${lecture.number}. `)"), 'page puts transfer data in the report and checks the lecture before loading');
ok(st.persistent === true, 'a working storage persists');
// closed storage (private window, sandboxed frame): the store says so
const closed = new Store({ ...backend, memoryOnly: true, getItem: backend.getItem, setItem: backend.setItem });
ok(closed.persistent === false, 'memory-only storage is reported as not persistent');
// storage that fails later (full): the page is told once, the work goes on
let lost = 0;
const fullStore = new Store({ getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }, removeItem: () => {}, key: () => null, length: 0 });
fullStore.onLost = () => { lost++; };
fullStore.use('Анна');
fullStore.set('l1.q1', { a: 1 });
ok(fullStore.persistent === false && lost === 1, 'a failing save turns the warning on once, without an error');
const pageSrc = readFileSync('src/pages/lecture-1.js', 'utf8');
ok(pageSrc.includes('this.store.persistent ? null : notSaved()') && pageSrc.includes(': notSaved(),') && pageSrc.split('notSaved()').length >= 4, 'warning shown on the names screen, in the header and on a later failure');

// --- laboratories of figure 1.5 (docs/ai-landscape.md)
const ls = labsSpec();
ok(LABS.length === 8 && new Set(LABS.map((l) => l.result)).size === LABS.length, 'labs: eight laboratories with different results');
// D24: the task sorts facts into the object and the work on its copy (paradata)
ok(ls.id === 'labs-paradata' && ls.to.length === 2 && ls.to[1].includes('paradata'), 'task 1.5: two kinds, the object and paradata');
ok(ls.pairs.length === 8 && ls.pairs.filter((p) => p.to === 0).length === 4, 'task 1.5: eight rows, four of each kind');
ok(PARADATA_ROWS.every((r) => LABS.some((l) => l.id === r.lab)), 'task 1.5: every row comes from a laboratory of the figure');
ok(new Set(PARADATA_ROWS.map((r) => r.lab)).size >= 4, 'task 1.5: rows from at least four laboratories');
ok(ls.pairs.slice(0, 4).some((p) => p.to === 0) && ls.pairs.slice(0, 4).some((p) => p.to === 1), 'task 1.5: kinds are mixed, not grouped');
ok(ls.pairs.every((p) => p.text.length < 90), 'task 1.5: rows are short single facts');
ok(ls.prompt.includes('paradata') && sectionsB.find((s) => s.id === 's5').text.at(-1).includes('paradata'), 'task 1.5: prompt and section text use the term of 1.3');
ok([1, 2, 3].every((g) => LABS.some((l) => l.group === g)), 'labs: every stage group has a laboratory');
const landscape = readFileSync('docs/ai-landscape.md', 'utf8');
for (const l of LABS) ok(landscape.includes(l.name), `lab ${l.name} is sourced in docs/ai-landscape.md`);
// Lithuanian examples (author, 2026-12-08): every number stated is in the sourced findings F16, F17
const sB = sectionsB.flatMap(full).join(' ');
const landLines = landscape.split(/\r?\n/);
const f16 = landLines.find((x) => x.startsWith('| F16 |'));
const f17 = landLines.find((x) => x.startsWith('| F17 |'));
ok(f16 && f16.includes('4.1 million pages') && sB.includes('4,1 миллиона страниц') && LABS.find((l) => l.id === 'yivo').result.includes('4,1 миллиона'), 'YIVO: 4.1 million pages, sourced and stated');
ok(f16 && f16.includes('January 2022') && sB.includes('завершён в 2022 году'), 'YIVO: finished in 2022');
ok(f17 && f17.includes('115 books') && f17.includes('about 700') && sB.includes('открыл в сети 115 книг') && sB.includes('около 700 таких книг'), 'Metrica: 115 of about 700 books, sourced and stated');
ok(sB.includes('восемь таких лабораторий') && sB.includes('Литовская метрика'), 'text names eight laboratories and the Metrica');

// --- audit fixes (docs/audit-lecture-1.md, 2026-12-08)
const { SOURCES } = await import('../src/lecture1/sources.js');
const srcItems = SOURCES.flatMap((g) => g.items);
ok(srcItems.length >= 12 && srcItems.every((it) => it.ref && (!it.url || it.url.startsWith('https://'))), `C3: ${srcItems.length} sources, addresses are https`);
const knownUrls = landscape + readFileSync('data-sources/prokudin-gorsky/prok-00805/SOURCE.md', 'utf8');
const checkedElsewhere = ['https://www.transkribus.org', 'https://photogrammar.org', 'https://labs.loc.gov', 'https://hdl.loc.gov/loc.pnp/ppem.02346', 'https://www.loc.gov/exhibits/empire/'];
for (const it of srcItems.filter((x) => x.url)) ok(knownUrls.includes(it.url) || checkedElsewhere.includes(it.url), `C3: source address is recorded: ${it.url}`);
const sA = sectionsA.flatMap(full).join(' ');
ok(sA.includes('моделями ИИ, чтобы не путать два значения'), 'C1: the two meanings of "model" are named in 1.3');
ok(sB.includes('Корпусом называют') && sB.includes('языковые модели. Так называют'), 'C9: corpus and language model defined');
ok(!sA.includes('фотографировал в цвете'), 'C7: no "photographed in colour"');
// author's choices (D17)
ok(sA.includes('Index Thomisticus') && sA.includes('Одно из самых сильных средств'), 'C6: history of DH and a softer claim about AI');
ok(sB.includes('при поддержке Николая II') && srcItems.some((it) => it.url === 'https://www.loc.gov/exhibits/empire/'), 'C13: imperial context with its source');
const f18 = landLines.find((x) => x.startsWith('| F18 |'));
ok(f18 && f18.includes('TCR4CAP') && questions.find((q) => q.num === '8').explain.includes('FADGI') && srcItems.some((it) => f18.includes(it.url || '-')), 'C5: question 8 rests on F18 (FADGI draft)');
const f19 = landLines.find((x) => x.startsWith('| F19 |'));
ok(f19 && f19.includes('2017') && f19.includes('two permanent members') && f19.includes('originals remain with the families') && sB.includes('С 2017 года белорусский архив VEHA') && sB.includes('два человека') && !(sB + srcItems.map((x) => x.url).join(' ')).includes('veha.by'), 'C12: VEHA in 1.6, every fact in F19, no link to veha.by');
ok(questions.length === 10 && ['q3b', 'q9b'].every((id) => questions.some((q) => q.id === id)) && !questions.some((q) => q.id === 'q3' || q.id === 'q9'), 'C11: two recall questions replaced by transfer tasks');
ok(sA.includes('The Electronic Library'), 'C4: the 2026 studies are named');
ok(!sB.includes('университетов Ноттингема, Уорика, Оксфорда и Афин'), 'C10: Athens University of Economics and Business');
ok(sB.includes('на западнорусском канцелярском языке') && !(sB + readFileSync('src/lecture1/stages.js', 'utf8')).includes('русинск'), 'C2: the Metrica language is "западнорусский" (author, 2026-12-08)');

// --- facts in the texts
const all = [...sectionsA, ...sectionsB];
const text = all.flatMap(full).join('\n');
const n = facts.negative;
for (const [num, why] of [[n.width, 'negative width'], [n.height, 'negative height'], [n.ppi, 'negative ppi'],
  [facts.rendering.ppi, 'rendering ppi'], [facts.rendering.width, 'rendering width']]) {
  ok(text.includes(String(num)), `text states ${why} ${num}`);
}
ok(text.includes(`${(n.width / n.ppi * 2.54).toFixed(2).replace('.', ',')} на ${(n.height / n.ppi * 2.54).toFixed(1).replace('.', ',')}`), 'plate size in cm computed');
ok(text.includes(`Файл весит ${Math.round(n.bytes / 1e6)} мегабайт`), 'negative file size in MB');
for (const l of facts.detail.levels) ok(text.includes(String(l.detail_width)), `detail width ${l.detail_width} stated`);
ok(text.includes(`до ${facts.detail.levels[1].whole_width} пикселей`) && text.includes(`шириной ${facts.detail.levels[3].whole_width} пикселей`), 'whole widths stated');
ok(all.reduce((s, x) => s + x.min, 0) + 10 + 25 === lecture.minutes, 'sections + break + questions = 180 minutes');
ok(all.every((s) => !s.figure || ['chain', 'align', 'labs', 'card'].includes(s.figure)), 'every figure exists');
ok(chainSteps(facts).length === 6 && text.includes('в шесть шагов'), 'six steps in the chain');

// --- the field map names modules that exist in the course plan (docs/analysis.md, R8)
const plan = readFileSync('docs/analysis.md', 'utf8');
const modules = [...plan.matchAll(/^\| \d+ \| ([^|]+?) (?:\(lecture 1, built\) )?\|/gm)].map((m) => m[1].trim().toLowerCase());
ok(modules.length === 15, `15 modules in the plan (found ${modules.length})`);
for (const f of FIELD) {
  for (const part of f.topic.split('; ')) {
    ok(modules.some((m) => m === part.toLowerCase()), `field card ${f.id}: topic "${part}" is a module title`);
  }
}

// --- D42: the beginner
for (const s of all) {
  for (const p of s.text) ok(p.split(/\s+/).length <= 75, `${s.num}: a paragraph for a beginner has at most 75 words (${p.split(/\s+/).length}, ${p.slice(0, 30)})`);
  ok(s.sum && s.sum.length > 40, `${s.num}: a summary closes the section`);
}
ok([5, 4, 5, 4, 4, 5, 3].every((k, i) => all[i].text.length === k), 'one paragraph per state of each stage');
for (const [w, d, k] of glossary) ok(w && d && all.some((s) => s.num === k), `glossary: ${w} points to a section`);

// --- writing rules on everything the student reads
const strings = [
  lecture.title, lecture.idea, lecture.how, text, ...glossary.map((g) => g[1]),
  ...checked.flatMap((q) => [q.prompt, q.explain, q.hint, ...(q.options || []).flatMap((o) => [o.text, o.why]), ...(q.pairs || []).map((p) => p.text), ...(q.items || []).map((i) => i.text), ...(q.to || [])]),
  ...openQuestions.map((q) => q.prompt),
  ...FIELD.flatMap((f) => [f.title, f.can, f.check, f.topic]), ...SCALES.map((s) => s.q),
  ...chainSteps(facts).flatMap((s) => [s.title, s.keep, s.lose]), ...LABS.flatMap((l) => [l.name, l.who, l.what, l.result]),
  ...CARD.flatMap((c) => [c.label, c.hint]),
].filter(Boolean);
for (const s of strings) {
  ok(!s.includes('—'), `no em dash: ${s.slice(0, 50)}`);
  ok(!/undefined|NaN|\[object|\{[a-z]+\}/.test(s), `no placeholder: ${s.slice(0, 50)}`);
  ok(!/[ąćęłńśźżĄĆĘŁŃŚŹŻ]/.test(s), `no Polish letters: ${s.slice(0, 50)}`);
}
// plain prose (author, 2026-12-08, D14): no colon in place of a connective (a colon before a quoted
// AI answer stays), no ", а не" contrasts, no scare quotes; titles and course-plan module names are exempt
const prose = strings.filter((s) => s !== lecture.title && !FIELD.some((f) => f.topic === s));
for (const s of prose) {
  ok(!/[а-яё»)]: (?!«)/i.test(s), `no colon in prose: ${s.slice(0, 50)}`);
  ok(!/, а не /.test(s), `no "а не" contrast: ${s.slice(0, 50)}`);
  ok(!/«(по смыслу|старинные|развернули|найдёт|смотрит)»/.test(s), `no scare quotes: ${s.slice(0, 50)}`);
}
for (const f of ['src/lecture1/stages.js', 'src/lecture1/clips.js']) {
  for (const m of readFileSync(f, 'utf8').matchAll(/'([^'\n]*[а-яё][^'\n]*)'/gi)) ok(!/[а-яё]: /i.test(m[1]), `${f}: no colon in caption: ${m[1].slice(0, 50)}`);
}
ok(plural(21, 'балл', 'балла', 'баллов') === 'балл' && plural(0.5, 'балл', 'балла', 'баллов') === 'балла', 'Russian plural');
ok(cardText({ name: ' Фонд  1 ', ai: '' }) === 'Коллекция. Фонд 1', 'project card text');

// --- stages, films and the opening picture: writing rules on their source strings, data in captions
for (const f of ['src/lecture1/stages.js', 'src/lecture1/clips.js', 'src/lecture1/hero.js', 'src/lecture/scrolly.js', 'src/lecture/clip.js']) {
  const src = readFileSync(f, 'utf8');
  const lits = [...src.matchAll(/'([^'\n]*[а-яё][^'\n]*)'|`([^`]*[а-яё][^`]*)`/gi)].map((m) => m[1] || m[2]);
  if (!f.endsWith('scrolly.js')) ok(lits.length > 0, `${f}: Russian strings found`);
  for (const l of lits) {
    ok(!l.includes('—'), `${f}: no em dash: ${l.slice(0, 50)}`);
    ok(!/[ąćęłńśźżĄĆĘŁŃŚŹŻ]/.test(l), `${f}: no Polish letters: ${l.slice(0, 50)}`);
  }
}
ok(facts.patch.width === 24 && facts.patch.height === 16 && facts.patch.rgb.length === 24 * 16, 'film 1.4: patch is 24 by 16 pixels with a value for each');
ok(facts.patch.rgb.every((p) => p.length === 3 && p.every((x) => Number.isInteger(x) && x >= 0 && x <= 255)), 'film 1.4: every pixel holds three numbers 0-255');
const clipsSrc = readFileSync('src/lecture1/clips.js', 'utf8');
ok(clipsSrc.includes('${P.width} на ${P.height}') && clipsSrc.includes('${R.width} на ${R.height}'), 'film 1.4 captions take sizes from the data');
ok(plate.facts.shift_display.length === 3 && readFileSync('src/lecture1/hero.js', 'utf8').includes('shift_display'), 'opening picture aligns by the measured offsets');

// --- design D21: the opening photograph, the chain strip above 1.4, the design layer last
{
  const page = readFileSync('src/pages/lecture-1.js', 'utf8');
  const spineBlock = page.slice(page.indexOf('const SPINES = {'), page.indexOf('const withSpine'));
  const lits = [...spineBlock.matchAll(/'([^'\n]*[а-яё][^'\n]*)'/gi)].map((m) => m[1]);
  ok(lits.length === 4, `chain strip over 1.4 has one label per paragraph (${lits.length})`);
  for (const l of lits) ok(!l.includes('—') && !/[а-яё]: /i.test(l), `chain strip label follows the writing rules: ${l}`);
  ok(!/\bs3: \[/.test(spineBlock) && /\bs4: \[/.test(spineBlock), 'chain strip only over 1.4 (1.3 draws the chain itself)');
  const ids = chainSteps(facts).map((s) => s.id);
  for (const m of spineBlock.matchAll(/'(plate|scan|composite|rendering|screen|record)'/g)) ok(ids.includes(m[1]), `chain strip lights a real copy: ${m[1]}`);
  ok(ids.length === 6, 'the chain has six copies');
  const { heroPhoto } = await import('../src/lecture1/hero-photo.js');
  ok(heroPhoto.width === 1600 && heroPhoto.jpeg.length > 1000, 'opening photograph is embedded');
  const build = readFileSync('build.mjs', 'utf8');
  ok(build.indexOf("'src/lecture/design.css'") > build.indexOf("'src/lecture/theme.css'"), 'design layer comes after the theme');
}

// --- D23: heritage terms in 1.1 and 1.3, sourced in F20 and listed in the sources
{
  const s1 = sectionsA.find((s) => s.id === 's1'), s3 = sectionsA.find((s) => s.id === 's3');
  ok(full(s1).join(' ').includes('digital surrogate') && full(s1).join(' ').includes('Конвей'), '1.1 names the digital surrogate and Conway');
  ok(s3.text.length === 5 && s3.text[2].includes('paradata') && s3.text[2].includes('метаданные'), '1.3 has the paradata paragraph third');
  const f20 = landscape.split('\n').find((l) => l.startsWith('| F20 |')) || '';
  for (const y of ['2009', '1936', '2011']) ok(full(s3).join(' ').includes(y) && f20.includes(y), `year ${y} in 1.3 is sourced in F20`);
  const srcText = JSON.stringify(SOURCES);
  for (const w of ['Conway P.', 'London Charter', 'Беньямин В.', 'Latour B., Lowe A.']) ok(srcText.includes(w), `source listed: ${w}`);
  const st = readFileSync('src/lecture1/stages.js', 'utf8');
  const s13 = st.slice(st.indexOf('export function stage13'), st.indexOf('export function stage14'));
  ok(s13.includes("'data-on': '3'") && s13.includes("'data-on': '4'") && s13.includes('i === 4'), 'stage 1.3 states follow its five paragraphs');
}

// --- D25: fewer basics, two laboratories in depth, the imperial gaze
{
  const s4 = full(sectionsB.find((s) => s.id === 's4')).join(' ');
  const s5 = full(sectionsB.find((s) => s.id === 's5')).join(' ');
  const s6 = full(sectionsB.find((s) => s.id === 's6')).join(' ');
  ok(!s4.includes('дюйм равен') && !s4.includes('маленькие квадраты'), '1.4 drops school-level explanations');
  const row = (id) => landscape.split('\n').find((l) => l.startsWith(`| ${id} |`)) || '';
  const f1 = row('F1'), f2 = row('F2');
  ok(s5.includes('следы чернил') && f1.includes('ink invisible') && f1.includes('papyrologists checked every reading'), '1.5: the scroll reading in depth, sourced in F1');
  ok(s5.includes('23 историками') && f2.includes('23 historians'), '1.5: Aeneas with 23 historians, sourced in F2');
  const f6 = row('F6');
  ok(s6.includes('без догадок о народе') && f6.includes('not identity or ethnicity'), '1.6: describe only the visible, sourced in F6');
}

// --- D27: facts corrected after the independent review
{
  const row = (id) => landscape.split('\n').find((l) => l.startsWith(`| ${id} |`)) || '';
  const all = [...sectionsA, ...sectionsB].map((s) => full(s).join(' ')).join(' ');
  const src = ['src/lecture1/figures.js', 'src/lecture1/stages.js', 'src/lecture1/clips.js', 'src/lecture1/hero.js', 'src/lecture1/questions.js', 'src/lecture1/sources.js', 'src/i18n/ru.js', 'src/pages/lecture-1.js']
    .map((f) => readFileSync(f, 'utf8')).join('\n');
  ok(!/[Вв]ерси[яиюей]+ 2022 года|Версия 2022/.test(all + src), 'the rendering is not called "the version of 2022"');
  ok(all.includes('Уолтер Франкхаузер') && row('F21').includes('Frankhauser') && row('F21').includes('1,258'), 'the rendering is credited to Walter Frankhauser, sourced in F21');
  ok(all.includes('2021–2022') && row('F21').includes('2021-2022') && all.includes('с 2005 года') && row('F21').includes('2005'), 'gift years and start year sourced');
  ok(!/целый свиток|весь свиток/.test(all + src) && row('F1').includes('surviving text'), 'the scroll: only what survived was read');
  ok(!all.includes('1935–1943') && all.includes('1935–1945') && row('F11').includes('1935-1945'), 'Photogrammar dates 1935-1945');
  ok(all.includes('больше 600 книг') && row('F17').includes('more than 600'), 'Metrica: more than 600 books in Moscow, sourced');
  const q7 = questions.find((q) => q.id === 'q7');
  ok(!q7.prompt.includes('весной') && !JSON.stringify(q7).includes('времени года'), 'q7 no longer claims the season is invisible');
}

// --- D28: the author's choices after the independent review
{
  const row = (id) => landscape.split('\n').find((l) => l.startsWith(`| ${id} |`)) || '';
  const s3 = full(sectionsA.find((s) => s.id === 's3')).join(' '), s5 = full(sectionsB.find((s) => s.id === 's5')).join(' '), s6 = full(sectionsB.find((s) => s.id === 's6')).join(' ');
  ok(s3.includes('PREMIS') && s3.includes('Описательные метаданные'), 'metadata: descriptive against technical and preservation (PREMIS)');
  ok(!PARADATA_ROWS.some((r) => r.lab === 'yivo') && PARADATA_ROWS.some((r) => r.lab === 'dv' && r.text.includes('1935–1945')), 'task 1.5: the custodial YIVO row replaced by an unambiguous one');
  const q4 = questions.find((q) => q.id === 'q4b'), q8 = questions.find((q) => q.id === 'q8');
  ok(q4.explain.includes('реконструкция') && q8.explain.includes('реконструкция') && !q8.explain.includes('цвет измерен'), 'colour: called a reconstruction in q4 and q8');
  ok(row('F22').includes('not documented'), 'colour as reconstruction sourced in F22');
  ok(s6.includes('латинскими буквами') && s6.includes('g. Dalmatov') && !s6.includes('каталог написан по-английски'), 'catalogue: the title is transliterated Russian');
  ok(s5.includes('В 2019 году Государственный архив Венеции') && row('F12').includes('27 December 2019'), 'Venice Time Machine: the break of 2019, sourced in F12');
}

// --- D29: who Latour and Lowe are, and the facsimile they wrote about
{
  const row = landscape.split('\n').find((l) => l.startsWith('| F23 |')) || '';
  const s3 = full(sectionsA.find((s) => s.id === 's3')).join(' ');
  ok(s3.includes('Социолог Бруно Латур и художник Адам Лоу') && s3.includes('Factum Arte') && s3.includes('«Брак в Кане»'), '1.3 introduces Latour and Lowe with the Veronese facsimile');
  ok(s3.includes('1797') && s3.includes('2007') && row.includes('1797') && row.includes('11 September 2007'), 'Veronese dates sourced in F23');
}

// --- D22: embedded fonts, renamed subsets of PT Serif / PT Sans under the OFL
{
  const fontsCss = readFileSync('src/lecture/fonts.css', 'utf8');
  const faces = [...fontsCss.matchAll(/@font-face \{ font-family: "([^"]+)"; font-weight: (\d+); font-style: (\w+);[^}]*url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/g)];
  ok(faces.length === 6, `six embedded font faces (${faces.length})`);
  ok(faces.every((f) => !/^PT /.test(f[1])), 'subsets do not use the reserved names PT Sans / PT Serif');
  ok(faces.every((f) => Buffer.from(f[4], 'base64').subarray(0, 4).toString('latin1') === 'wOF2'), 'every face is WOFF2');
  const kb = faces.reduce((n, f) => n + f[4].length * 3 / 4, 0) / 1024;
  ok(kb < 200, `fonts stay small (${Math.round(kb)} KB)`);
  for (const l of ['OFL-PT-Serif.txt', 'OFL-PT-Sans.txt', 'OFL-PT-Sans-Narrow.txt']) ok(readFileSync(`data-sources/fonts/${l}`, 'utf8').includes('SIL OPEN FONT LICENSE'), `licence kept: ${l}`);
  const build = readFileSync('build.mjs', 'utf8');
  ok(build.indexOf("'src/lecture/fonts.css'") > 0 && build.indexOf("'src/lecture/fonts.css'") < build.indexOf("'src/lecture/design.css'"), 'fonts load before the design layer');
  // every letter the lecture shows is in the subset (ranges of tools/prepare_fonts.py)
  const R = [[0x20, 0x7E], [0xA0, 0xFF], [0x100, 0x17F], [0x2B9, 0x2B9], [0x400, 0x45F], [0x490, 0x491], [0x2007, 0x2007], [0x2010, 0x2027], [0x202F, 0x203A], [0x2116, 0x2116], [0x2190, 0x2193], [0x2212, 0x2212]];
  const inSub = (c) => R.some(([a, b]) => c >= a && c <= b);
  const texts = strings.join(' ');
  const missing = [...new Set([...texts].filter((ch) => /\p{L}|\p{P}|\p{N}/u.test(ch) && !inSub(ch.codePointAt(0))))];
  ok(missing.length === 0, `all letters of the lecture texts are in the embedded fonts: ${missing.join('')}`);
}

// --- no Russia-specific examples (author, 2026-12-08); the photo task with its plate stays
const shown = strings.join(' ') + readFileSync('src/lecture1/stages.js', 'utf8');
for (const w of ['Российск', 'Олонец', 'ВШЭ', 'Сухово', 'Яндекс', 'Тамбов', 'русск', 'Русск', 'кирилл', 'Кирилл', 'транслитерац']) {
  // word start only: "западнорусский" (the Metrica's language, D16) is not a Russia-specific example
  ok(!new RegExp(`(^|[^а-яё])${w}`).test(shown), `no Russia-specific example: ${w}`);
}

// --- the built page
const html = readFileSync('dist/lecture-1.html', 'utf8');
ok(!/<(script|link|img)[^>]+(src|href)=["']https?:/i.test(html), 'built lecture loads nothing from the network');
ok(!/fetch\(|XMLHttpRequest/.test(html), 'built lecture makes no requests');
ok(html.includes('lang="ru"'), 'page language ru');

// --- report as a downloaded file
{
  const when = new Date(2026, 11, 15, 10, 30).getTime();
  ok(reportFileName(1, '  Анна  Ковальчик ', when) === 'Отчёт_лекция_1_Анна_Ковальчик_2026-12-15.txt', 'file name: lecture, name with underscores, local date');
  ok(reportFileName(2, 'A/B: c*d?', when) === 'Отчёт_лекция_2_A_B_c_d_2026-12-15.txt', 'file name: characters Windows forbids are replaced');
  ok(reportFileName(1, '   ', when) === 'Отчёт_лекция_1_без_имени_2026-12-15.txt', 'file name: empty name');
  const rep = buildReport({ course: 'К', lecture: '1. Т', name: 'Анна Ковальчик', items: [{ label: 'В1', task: { done: true, points: 1, tries: 1 } }], open: [{ label: 'О', text: 'Ответ\nв две строки' }], now: when });
  const file = reportFileText(rep);
  ok(file.startsWith('﻿') && !/[^\r]\n/.test(file.slice(1)), 'file text: BOM and Windows line ends');
  const back = verifyReports(file);
  ok(back.length === 1 && back[0].ok && back[0].name === 'Анна Ковальчик', 'the downloaded file, pasted whole, still passes the check code');
  let clicked = null;
  const fakeDoc = { createElement: () => ({ click() { clicked = this; }, remove() {} }), body: { append() {} } };
  const saved = downloadText('x.txt', rep, fakeDoc);
  ok(saved === true && clicked && clicked.download === 'x.txt' && String(clicked.href).startsWith('blob:'), 'download: a link with the file name is clicked');
}

console.log(`lecture-1: ${passed} checks passed${failed.length ? `, ${failed.length} FAILED:\n  ${failed.join('\n  ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
