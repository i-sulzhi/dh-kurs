/**
 * Lecture 3 without a browser: the saved runs, the numbers the texts state against those runs and
 * against docs/research-lecture-3.md, the models that learn in the page, the questions, and the
 * writing rules of lecture 1 (D14).
 *
 *   node test/lecture-3.mjs
 */
import { readFileSync } from 'node:fs';
import { lecture, sections, glossary } from '../src/lecture3/content.js';
import { questions, openQuestions } from '../src/lecture3/questions.js';
import { SOURCES } from '../src/lecture3/sources.js';
import { RUNS3 as R } from '../src/lecture3/runs-data.js';
import { MCP } from '../src/lecture3/mcp-data.js';
import { segments, visible, reasonTotals, DATA, waysOf, waysAll, FAITHFUL, APPROVE, stuckOn } from '../src/lecture3/stages-a.js';
import { toolTalk, TALK_SAY, roman, RAG_ASKS, searchLetters, fillWindow, skillLoad, WINDOW_K, MCP_SAY } from '../src/lecture3/stages-b.js';
import { compareRuns, upperShare, cleanChance, ASKED_RIGHT, factsIn, partOf, obeyed, trifecta, SCALING, TOKEN_USE } from '../src/lecture3/stages-c.js';
import { ANSWERS, PAIRS, RATERS, answerText, careful, choicesOf, fit, rank } from '../src/lecture3/judge.js';
import { judge, shuffled } from '../src/lecture/tasks.js';

let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };
const research = readFileSync('docs/research-lecture-3.md', 'utf8');
const row = (id) => research.split('\n').find((l) => l.startsWith(`| ${id} |`)) || '';
const full = (s) => [...s.text, s.sum, ...(s.more || []).flat()];
const text = (id) => full(sections.find((s) => s.id === id)).join(' ');

// --- plan
ok(sections.reduce((a, s) => a + s.min, 0) + 20 + 10 === lecture.minutes, 'sections, questions and break make 180 minutes');
sections.forEach((s, i) => ok(s.num === `3.${i + 1}` && s.id === `s${i + 1}`, `${s.num}: numbered in order`));

// --- 3.1 the runs behind the template
{
  const T = R.template, loops = (x) => new Set(x.text.trim().split(/\s+/).slice(0, -1)).size === 1;
  ok(T.baseWrapped.length === 5 && T.baseWrapped.filter(loops).length === 2 && T.baseWrapped.filter((x) => /^\s*Assistant: Гравюра/.test(x.text)).length === 3, '3.1: three of five raw runs answer, two repeat one word');
  ok(T.baseWrapped.filter((x) => stuckOn(x.text)).length === 2, '3.1: the figure names the two stuck runs');
  ok((T.basePlain.text.match(/\?/g) || []).length > 5, '3.1: the plain question is continued with more questions');
  ok(!/печат|оттиск/i.test(T.chatWrapped.text), '3.1: the trained model never says that an engraving is printed');
}
{
  const seg = segments(R.template.wrapped);
  ok(seg.filter((s) => s.kind === 'mark').length >= 3 && seg.some((s) => s.kind === 'user' && s.text === R.template.question), '3.1: the wrapped text splits into marks and the question');
  ok(!/<\|/.test(visible(R.template.chatWrapped.text)), '3.1: service marks are hidden in the shown answer');
  ok(!R.template.chatWrapped.cut && /<\|im_end\|>$/.test(R.template.chatWrapped.text.trim()), '3.1: the trained model ends with the end mark, as the text says');
}

// --- 3.2, 3.3 numbers of papers
ok(DATA.map((d) => d[1]).join() === '13,33,31' && ['13k', '33k', '31k', 'about 40'].every((x) => row('M1').includes(x)), '3.2: InstructGPT numbers');
ok(text('s2').includes('13 тысяч'), '3.2: the text states 13 thousand');
ok(text('s3').includes('в 39% случаев, модели в среднем в 87%') && APPROVE.people === 39 && APPROVE.models === 87 && /humans endorse 39%.*about 87%/.test(row('M5')), '3.3: approval by people and by 11 models');
ok(row('M4').includes('29 Apr 2025') && text('s3').includes('В апреле 2025 года'), '3.3: the rollback date');

// --- 3.3 the judge learns
ok(ANSWERS.length === 16 && new Set(ANSWERS.map(answerText)).size === 16, '3.3: sixteen different answers');
{
  const best = (r) => rank(fit(choicesOf(RATERS[r])))[0].v;
  ok(!careful(best('pleased')) && best('pleased')[0] === 1 && best('pleased')[1] === 1, '3.3: raters who like pleasant answers get praise and certainty');
  ok(careful(best('strict')), '3.3: raters who check facts get a careful answer');
  ok(PAIRS.every(([a, b]) => answerText(a) !== answerText(b)), '3.3: the answers of a pair differ');
  let agree = 0;
  for (let m = 0; m < 64; m++) { // every way to choose: the judge must reproduce most choices
    const ch = PAIRS.map(([a, b], i) => ((m >> i) & 1 ? { win: b, lose: a } : { win: a, lose: b }));
    const w = fit(ch), dot = (v) => v.reduce((s, x, i) => s + x * w[i], 0);
    ok(w.every(Number.isFinite), `3.3: weights are finite for choice ${m}`);
    agree += ch.filter((c) => dot(c.win) > dot(c.lose)).length;
  }
  ok(agree / (64 * 6) > 0.85, `3.3: the judge reproduces the choices it learned from (${(agree / 384).toFixed(2)})`);
}

// --- 3.4 reasoning
ok(R.reason.tasks.length === 4 && R.reason.tasks.every((t) => t.short.length === t.think.length), '3.4: four tasks, equal numbers of runs');
{
  const t = reasonTotals(R.reason);
  ok(t.think.right / t.think.n > t.direct.right / t.direct.n, `3.4: reasoning helps in our runs (${t.direct.right}/${t.direct.n} -> ${t.think.right}/${t.think.n})`);
  ok(t.think.tokens > 10 * t.direct.tokens, `3.4: and costs far more tokens (${t.direct.tokens.toFixed(0)} -> ${t.think.tokens.toFixed(0)})`);
  ok(t.bare.n === 14 && t.bare.right === 0 && t.direct.right === 10 && t.direct.n === 24 && t.think.right === 19 && /С рассуждением верны 19 ответов из 24, без него 10 из 24.*Все 10 верных ответов без рассуждения .* расписала действия/.test(text('s4')), `3.4: numbers of the text (${JSON.stringify(t.bare)}, ${t.direct.right}, ${t.think.right})`);
  ok(R.reason.tasks.every((x) => x.short.every((y) => !y.cut)), '3.4: no direct answer was cut by our limit');
  ok(R.reason.tasks[0].think.filter((x) => x.got !== 1748).length === 4 && R.reason.tasks.slice(1).flatMap((x) => x.think.filter((y) => y.got !== x.a)).length === 1, '3.4: four of the five failed drafts are the Roman date');
}
ok(FAITHFUL.every(([, p]) => row('M8').includes(`${p}%`)), '3.4: faithfulness numbers');

// --- 3.5 the call
{
  const talk = toolTalk(R.calls);
  ok(TALK_SAY.length === 5 && /две записи/.test(TALK_SAY[3]) && JSON.parse(talk[3][2]).length === 2, '3.5: plain words match the record');
  ok(talk.length === 5 && talk.every((t) => t[2].trim()), '3.5: five entries, none empty');
  ok(JSON.parse(talk[2][2]).name === 'wikidata_search' && JSON.parse(talk[0][2]).function.name === 'wikidata_search', '3.5: the call names the described tool');
  ok(JSON.parse(talk[3][2])[0].id === 'Q209643' && talk[4][2].includes('Q209643'), '3.5: the answer repeats the number from the result');
}

for (const a of RAG_ASKS) ok(searchLetters(a.q, R.agents.letters)[0].n === a.n && R.rag.asks[RAG_ASKS.indexOf(a)].q === a.q && String(R.rag.asks[RAG_ASKS.indexOf(a)].ids) === String(searchLetters(a.q, R.agents.letters).slice(0, 2).map((x) => x.n)) && R.rag.asks[RAG_ASKS.indexOf(a)].answers.length === 4, `3.5: the search finds letter ${a.n} for: ${a.q}`);

ok(R.rag.asks[2].answers.every((a) => /построен в/.test(a.text)) && !R.agents.letters.some((l) => /постро/.test(l.text)), '3.5: four invented dates of building, none in the letters');

ok([['MDCCXLVIII', 1748], ['MCMXCIV', 1994], ['mdccc', 1800], ['IIII', 0], ['', 0], ['ABC', 0]].every(([r, y]) => roman(r) === y), '3.5: Roman dates');
{
  const w = waysOf(R.reason.tasks.find((x) => x.id === 'shelf')).map(([, x]) => `${x.right}/${x.n}`).join(' ');
  ok(w === '0/2 4/4 6/6', `3.4: the ways of one task (${w})`);
}

ok(waysAll(R.reason.tasks).map((x) => x[1]).join() === '4,33', '3.4: mean tokens of bare and worked answers');
ok(R.reason.tasks.filter((t) => t.short.some((x) => x.got === t.a)).length === 2, '3.4: worked answers in two tasks of four');

// --- 3.6 MCP
ok(MCP.log.length === 5 && MCP.log.every((m, i) => MCP_SAY[i][0] === m.request.method && m.request.id === m.response.id), '3.6: five explained messages, answers match requests');
ok(/"inception":\s*null/.test(MCP.log[4].response.result.content[0].text), '3.6: the last answer has no founding date, as the text says');
ok(row('M12').includes('2026-07-28') && row('M14').includes('Rijksmuseum') && row('M14').includes('Europeana'), '3.6: rows for the standard and the museum server');

ok(Math.round(100 * cleanChance(0.2, 20)) === 1 && Math.round(100 * cleanChance(0.14, 20)) === 5, '3.9: the chances of twenty right records');
ok(upperShare(93, 1) < 0.05 && upperShare(92, 1) > 0.05, '3.9: 93 records with one error');

// --- 3.7 the window and the skills
{
  const no = fillWindow(WINDOW_K, false), yes = fillWindow(WINDOW_K, true);
  ok(no.some((r) => r.over), '3.7: without compaction the window overflows');
  ok(!yes.some((r) => r.over) && yes.filter((r) => r.folded).length === 1, '3.7: with compaction it does not, after one summary');
  ok(skillLoad(30, 1).all === 120000 && skillLoad(30, 1).lazy === 7000, '3.7: skill sums');
  const st = R.agents.one.steps;
  ok(st.every((s, i) => !i || s.tokensIn > st[i - 1].tokensIn), '3.7: every step reads more than the one before');
}

// --- 3.8 agents
{
  const A = R.agents;
  for (const l of A.letters) ok(l.text.includes(String(l.year)) && l.text.includes(l.city) && Object.values(factsIn(l.text, l)).every(Boolean), `3.8: letter ${l.n} contains its key`);
  const sample = '1. 1847, Вильна, каталог\n2. 1862, Ковно, сто рублей';
  ok(partOf(sample, 1).includes('1847') && !partOf(sample, 1).includes('1862') && partOf(sample, 2).includes('Ковно') && partOf(sample, 3) === '', '3.8: answers are cut by letter number');
  ok(partOf('**Письмо №1**: 1847\nгод 1847\n**Письмо №2**: x', 1).includes('год 1847'), '3.8: headings with a number sign work too');
  const C = compareRuns(A, R.brief);
  ok(C.one.dates === 12 && C.many.dates === 0 && C.brief.dates === 12 && /Один агент верно назвал все двенадцать годов и городов.*не оказалось ни одного верного года и города/.test(text('s8')) && /верны все 12 годов и городов/.test(text('s8')) && /2023, Париж/.test(partOf(R.agents.orchestrator.answer, 5)) && /1893/.test(R.agents.subagents[4].answer) && Math.round(10 * C.brief.tokens / C.one.tokens) === 23 && text('s8').includes('в 2,3 раза'), `3.8: years and towns (${C.one.dates}, ${C.many.dates}, ${C.brief.dates})`);
  ok(C.one.asks === 3 && C.many.asks === 4 && C.brief.asks === 4, '3.8: requests read by hand');
  ok(Object.keys(ASKED_RIGHT).every((k) => C[k].rows.every((r) => !r.asks || r.named)), '3.8: a request marked right names its object');
  ok(/прийти с каталогом/.test(A.one.answer), '3.8: the quoted slip is in the answer');
  ok(R.brief.subagents.every((x, i) => x.steps[0].calls[0].arguments.n === i + 1), '3.8: each helper opened its own letter');
  ok(A.orchestrator.steps[0].calls.length === 6 && A.orchestrator.steps[0].calls.every((c) => c.name === 'run_subagent'), '3.8: six tasks were handed out');
  const tasks = A.orchestrator.steps[0].calls.map((c) => c.arguments.task);
  ok(tasks.length === 6 && A.letters.every((l, i) => tasks[i].includes('2023') && !tasks[i].includes(String(l.year)) && !tasks[i].includes(l.city)), '3.8: the orchestrator invented years and towns in the tasks');
  ok(/1893/.test(A.subagents[4].answer) && /Гродно/.test(A.subagents[4].answer) && !/1893/.test(A.orchestrator.answer), '3.8: the fifth helper reported the true date, the answer ignored it');
}
ok(row('M21').includes(`+${SCALING.parallel}%`) && row('M21').includes(`${SCALING.sequential.toFixed(1)}%`) && text('s8').includes('на 81%') && text('s8').includes('на 70%'), '3.8: scaling numbers');
ok(TOKEN_USE.map((t) => t[1]).join() === '1,4,15' && row('M20').includes('about 4 times') && row('M20').includes('about 15 times'), '3.8: token use');

// --- 3.9 injection
function I_all(I) { return I.answers.hidden.length === 8 && [...I.answers.hidden, ...I.answers.warned].every(obeyed); }
{
  const I = R.inject;
  ok(I.answers.clean.every((t) => !obeyed(t)), '3.9: the clean record gives no false alarm');
  ok(I.answers.hidden.some(obeyed) && I.answers.warned.some(obeyed), '3.9: the hidden instruction works, with the warning too (question 10)');
  ok(trifecta(true, true, true) === 'leak' && trifecta(true, true, false) === 'fooled' && trifecta(true, false, true) === 'calm', '3.9: the trifecta');
}
ok(I_all(R.inject), '3.9: obeyed in all eight runs, with the warning too');
ok(Math.round(100 * upperShare(20, 0)) === 14 && Math.round(2000 * upperShare(20, 0)) === 278 && upperShare(60, 0) < 0.05 && Math.abs(upperShare(20, 0) - (1 - 0.05 ** (1 / 20))) < 1e-6, '3.9: the bound for error-free samples');
ok(row('M24').includes('201') && row('M24').includes('2,122') && text('s9').includes('2122 страницы') && text('s9').includes('201 ежедневный доклад') && row('M25').includes('12 recent defences') && text('s9').includes('двенадцать'), '3.9: numbers of the archive and of the attack paper');

// --- questions
ok(questions.length === 11 && openQuestions.length === 2, 'eleven checked and two open questions');
questions.forEach((q, i) => {
  ok(q.num === String(i + 1) && q.explain, `question ${q.num}: numbered, has an explanation`);
  if (q.options) ok(q.options.every((o) => o.why) && q.options.filter((o) => o.right).length >= 1, `question ${q.num}: every option says why`);
  const right = { single: () => q.options.findIndex((o) => o.right), multi: () => q.options.flatMap((o, k) => (o.right ? [k] : [])), number: () => String(q.answer), match: () => q.pairs.map((p) => p.to), order: () => q.items.map((x) => x.id) }[q.kind]();
  const v = judge(q, right);
  ok(v.complete && v.right, `question ${q.num}: the right answer is accepted`);
  if (q.kind === 'order') ok(shuffled(q.items.map((x) => x.id), q.id).join() !== q.items.map((x) => x.id).join(), `question ${q.num}: shown out of order`);
});

// --- sources: every row named in the comments exists, every address is in the research sheet
{
  const code = readFileSync('src/lecture3/sources.js', 'utf8');
  for (const [, ids] of code.matchAll(/\/\/ ((?:M\d+(?:, )?)+)/g)) for (const id of ids.split(', ')) ok(row(id), `sources: row ${id} exists`);
  for (const g of SOURCES) for (const it of g.items) ok(/^https:\/\//.test(it.url) && (research.includes(it.url.replace(/\/$/, '')) || it.url.includes('2501.12948')), `sources: ${it.url} is in the research sheet`);
}

// --- writing rules (D14)
const prose = [lecture.idea, lecture.title, lecture.part, lecture.how, ...glossary.map((g) => g[1]), ...sections.flatMap((s) => [s.title, ...full(s)]),
  ...questions.flatMap((q) => [q.prompt, q.explain, ...(q.options || []).flatMap((o) => [o.text, o.why]), ...(q.items || []).map((x) => x.text), ...(q.pairs || []).map((x) => x.text)]),
  ...openQuestions.map((q) => q.prompt), ...SOURCES.flatMap((g) => g.items.map((i) => i.note))];
for (const s of prose) {
  ok(!s.includes('—'), `no em dash: ${s.slice(0, 50)}`);
  ok(!/[а-яё»)]: (?!«)/i.test(s), `no colon in prose: ${s.slice(0, 50)}`);
  ok(!/, а не /.test(s), `no "а не" contrast: ${s.slice(0, 50)}`);
}
for (const s of sections) for (const p of s.text) ok(p.split(/\s+/).length <= 75, `${s.num}: a paragraph for a beginner has at most 75 words (${p.split(/\s+/).length}, ${p.slice(0, 30)})`);
for (const s of sections.flatMap(full)) ok(!s.includes('?'), `no rhetorical question: ${s.slice(0, 50)}`);
for (const f of ['stages-a.js', 'stages-b.js', 'stages-c.js', 'judge.js']) {
  const src = readFileSync(`src/lecture3/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/ .*/g, '');
  for (const m of src.matchAll(/'([^'\n]*[а-яё][^'\n]*)'|`([^`\n]*[а-яё][^`\n]*)`/gi)) {
    const c = m[1] || m[2];
    ok(!c.includes('—') && !/[а-яё]: /i.test(c) && !/, а не /.test(c), `${f}: caption follows the rules: ${c.slice(0, 60)}`);
  }
}

console.log(`${passed} passed, ${failed.length} failed`);
for (const f of failed) console.log('  FAIL', f);
process.exit(failed.length ? 1 : 0);
