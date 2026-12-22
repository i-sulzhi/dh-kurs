/**
 * Lecture 2 without a browser: the saved runs of the real model and tokenizers, the numbers
 * the texts state against those runs and against docs/research-lecture-2.md, and the writing
 * rules of lecture 1 (D14).
 *
 *   node test/lecture-2.mjs
 */
import { readFileSync } from 'node:fs';
import { lecture, sections, glossary } from '../src/lecture2/content.js';
import { LM } from '../src/lecture2/lm-data.js';
import { TOKENS } from '../src/lecture2/tokens-data.js';
import { ending, showTok, LIBRARY, volumesFor, TRAIN_STEPS, CHECKPOINTS, RANKE, PREMIUM, WINDOW, COURTS, NATIONAL, SCALE, restOf10, firstWord } from '../src/lecture2/stages.js';
const st1 = readFileSync('src/lecture2/stages.js', 'utf8'), st2 = readFileSync('src/lecture2/stages2.js', 'utf8');
const court = (r) => COURTS.find((c) => c.row === r);
import { LANGS } from '../src/lecture2/languages-data.js';
import { TinyModel, ALPHABET } from '../src/lecture2/tiny.js';
import { LECTURE1_TEXT } from '../src/pages/lecture-2.js';
import { RUNS } from '../src/lecture2/runs-data.js';
import { AGENT } from '../src/lecture2/agent-data.js';
import { AGENT as AGENT_ONE } from '../src/lecture2/agent-one-data.js';
import { REFS_CHECKED, REFS_INTRO } from '../src/lecture2/refs-check.js';
import { questions, openQuestions } from '../src/lecture2/questions.js';
import { SOURCES } from '../src/lecture2/sources.js';
import { GROUPS, groupOf, neighbours, sameGroupShare, attentionOf, strongestLayer, firstSentences, plain, callText, resultText, HORIZON, SIMPLEQA, FABRICATED, MARKS, AGENT_FACTS, FOURS, score, breakEven, TOKENIZED } from '../src/lecture2/stages2.js';

let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };
const research = readFileSync('docs/research-lecture-2.md', 'utf8');
const row = (id) => research.split('\n').find((l) => l.startsWith(`| ${id} |`)) || '';
// D43: everything a section says: paragraphs, the summary, the optional blocks
const full = (s) => [...s.text, s.sum, ...(s.more || []).flat()];
const text = (id) => full(sections.find((s) => s.id === id)).join(' ');

// --- the saved model run
const P = LM.prompts.find((p) => p.id === 'arch');
ok(LM.model === 'Qwen/Qwen3-0.6B-Base' && /^[0-9a-f]{40}$/.test(LM.revision), 'model and revision recorded');
ok(Math.abs(LM.params / 1e9 - 0.6) < 0.1, 'about 0.6 billion parameters');
ok(P.next.length === 20 && P.next.every((x, i) => i === 0 || x.p <= P.next[i - 1].p), 'top 20 pieces, sorted');
ok(Math.abs(P.next.reduce((s, x) => s + x.p, 0) + P.restP - 1) < 1e-4, 'top pieces and the rest add up to 1');
const temps = Object.keys(P.samples);
ok(temps.length === 4 && temps.every((t) => P.samples[t].length === 40), 'four temperatures, 40 answers each');
ok(P.next.every((x) => temps.every((t) => x.pT[t] >= 0 && x.pT[t] <= 1)), 'probabilities saved for every temperature');
ok(temps.every((t) => P.next.reduce((s, x) => s + x.pT[t], 0) <= 1 + 1e-6), 'at each temperature the shown pieces add up to at most 1');
const t03 = P.next[0].pT['0.3'], t15 = P.next[0].pT['1.5'];
ok(t03 > P.next[0].p && P.next[0].p > t15, 'low temperature sharpens, high flattens the top piece');
ok(P.next.slice(0, 10).every((x) => typeof x.word === 'string' && x.word.startsWith(x.tok)), 'each of the first ten pieces has the word it grows into');
ok(P.chain.length === 6 && P.chain.every((c) => c.length === 4 && c[0].p >= c[1].p), 'chain of six steps with runners-up');
ok(ending('землю.') === 'землю.' && ending(' землю, где обна') === ' землю, где обна…', 'a cut answer ends in an ellipsis');
ok(showTok(' з') === '·з', 'a leading space is drawn as a dot');

// --- texts against the run
ok(text('s1').includes('Qwen3'), '2.1 names the model it shows');
ok(text('s1').includes('гробница, крепость или стоянка') && P.next.slice(0, 10).some((x) => x.word.trim() === 'крепость'), 'the student\'s guess (fortress) is among the model\'s top ten');

// --- tokens
const S = Object.fromEntries(TOKENS.samples.map((s) => [s.id, s]));
ok(TOKENS.samples.every((s) => Object.values(s.pieces).every((p) => p.groups.map((g) => g[0]).join('') === s.text
  && p.groups.reduce((n, g) => n + g[1], 0) === p.count)), 'every sentence is exactly its tokens, counts match');
const n = (id, e) => S[id].pieces[e].count;
const t2 = text('s2');
ok(n('en', 'o200k_base') === 10 && n('ru', 'o200k_base') === 15 && t2.includes('занимает 10 токенов по-английски и 15 по-русски'), '2.2: 10 and 15 tokens in GPT-4o');
ok(n('be', 'cl100k_base') === 29, '2.2: Belarusian 29 tokens in GPT-4 (on the figure)');
ok(['be', 'lt', 'pl'].every((id) => n(id, 'o200k_base') > n('ru', 'o200k_base')) && t2.includes('В новом словаре GPT-4o белорусская, литовская и польская подписи занимают больше токенов, чем русская'), '2.2: be, lt, pl need more tokens than ru in GPT-4o');
ok(S.be.pieces.cl100k_base.groups.some((g) => g[0].includes('ў') && g[1] === 2) && st1.includes('Буква в красной рамке занимает два токена') && S.lt.pieces.cl100k_base.groups.some((g) => g[0].includes('Š') && g[1] === 2) && ['o200k_base'].every((e) => TOKENS.samples.every((x) => x.pieces[e].groups.every((g) => g[1] === 1))), '2.2: ў split in two in GPT-4');
ok(n('ru', 'cl100k_base') === 23 && t2.includes('с 23 до 15 токенов'), '2.2: Russian 23 to 15');
const L12 = row('L12');
ok(L12.includes('Belarusian 3.55') && L12.includes('Lithuanian 2.21') && L12.includes('Polish 1.91')
  && t2.includes('в 3,6 раза') && PREMIUM.every((p) => p.x === 1 || L12.includes(`${p.x.toFixed(2)}`)) && PREMIUM.length === 6, '2.2: Petrov et al. ratios as in L12, text and figure');
ok(row('L15').includes('slower output') && t2.includes('медленнее пишется'), '2.2: slower output sourced (L15)');
ok(row('L34').includes('1M-token context window') && row('L35').includes('1.05M') && t2.includes('окно около миллиона токенов') && WINDOW === 1e6, '2.2: context windows about a million tokens (L34, L35)');

// --- 2.3: the library
const t3 = text('s3');
const csv = readFileSync('data-sources/common-crawl/languages.csv', 'utf8').split('\n').filter((l) => l.startsWith(`${LANGS.crawl},`));
ok(LANGS.crawl === 'CC-MAIN-2026-47' && LANGS.langs.every((l) => csv.some((c) => c.split(',')[1] === l.id && Number(c.split(',')[4]) === l.pct)), '2.3: language shares are the CSV values');
const pctOf = (id) => LANGS.langs.find((l) => l.id === id).pct;
ok(pctOf('eng').toFixed(1) === '42.7' && pctOf('rus').toFixed(1) === '5.9' && pctOf('pol').toFixed(1) === '1.9'
  && pctOf('lit').toFixed(2) === '0.18' && pctOf('bel').toFixed(3) === '0.014', '2.3: shares in the text');
const r = pctOf('eng') / pctOf('bel');
ok(r > 2500 && r < 3500 && t3.includes('в три тысячи раз'), '2.3: three thousand times');
ok(st1.includes('Common Crawl, ноябрь 2026'), '2.3: crawl 2026-47 is November 2026');
const perVol = LIBRARY.tokens / LIBRARY.volumes;
ok(row('L58').includes('983,004') && row('L58').includes('242 billion') && LIBRARY.volumes === 983004 && LIBRARY.tokens === 242e9, '2.3: Harvard collection as in L58');
ok(Math.abs(perVol - 250e3) < 10e3, '2.3: about 250 thousand tokens a volume');
ok(Math.abs(volumesFor(15e12) / 1e6 - 60) < 3 && t3.includes('около 60 и больше 120 миллионов томов') && Math.abs(volumesFor(30e12) / 1e6 - 122) < 3, '2.3: 15 trillion tokens are about 60 million volumes');
ok(row('L1').includes('15T') && row('L4').includes('30 trillion') && t3.includes('примерно 15 триллионов токенов, Llama 4 больше 30 триллионов') && LIBRARY.llama3 === 15e12 && LIBRARY.llama4 === 30e12, '2.3: Llama 3 and 4 sizes as in L1, L4');
ok(row('L5').includes('96 Common Crawl snapshots') && st1.includes('из 96 обходов'), '2.3: FineWeb from 96 crawls (L5)');
ok(row('L53').includes('lawfully acquired books is fair use') && row('L54').includes('US$1.5 billion') && row('L54').includes('US$3,000')
  && court('L54').text.includes('1,5 миллиарда долларов, около 3000 долларов за книгу') && court('L53').text.includes('купленных книгах законно') && court('L54').label === 'июль 2026', '2.3: the settlement as in L53, L54');
ok(row('L59').includes('NOK 45 million') && court('L59').text.includes('45 миллионов крон в год'), '2.3: Norway as in L59');
ok(row('L57').includes('uncopyrighted or under open licenses') && st1.includes('например Common Corpus'), '2.3: Common Corpus (L57)');
ok(['1913', '1929', '1933', '1939', '1946'].every((y) => row('L61').includes(y)) && t3.includes('пять моделей Ranke') && RANKE.join() === '1913,1929,1933,1939,1946' && true, '2.3: Ranke cutoffs as in L61, all five on the figure');
ok(row('L55').includes('fair use on that record') && court('L55').text.includes('законным такое обучение это не делает') && court('L55').kind === 'mixed', '2.3: Kadrey v. Meta (L55)');
ok(row('L56').includes('Munich') && row('L56').includes('song lyrics') && court('L56').who.includes('Суд в Мюнхене') && court('L56').label === 'ноябрь 2025', '2.3: Munich (L56)');
ok(row('L68').includes('Lithuanian models') && row('L68').includes('2024') && NATIONAL.some((m) => m.row === 'L68' && m.year === 2024 && m.name.includes('Neurotechnology')) && t3.includes('литовские'), '2.3: Lithuanian models (L68)');
ok(row('L70').includes('24 official EU languages') && row('L70').includes('Dec 2025') && NATIONAL.some((m) => m.row === 'L70' && m.year === 2025 && m.name.includes('24 официальных языка')), '2.3: EuroLLM (L70)');
ok(row('L63').includes('1800-1918') && row('L63').includes('surprising') && row('L63').includes('antisemitism') && st1.includes('1800–1918') && t3.includes('Wieszcz-XIX'), '2.3: Wieszcz-XIX as in L63');

// --- 2.4: the tiny model, trained here exactly as in the page
const t4 = text('s4');
const tm = new TinyModel(LECTURE1_TEXT);
ok(Math.abs(tm.data.length / 1000 - 18) < 1 && t4.includes('примерно на 18 тысячах букв'), '2.4: about 18 thousand letters');
ok(ALPHABET.length === 35 && t4.includes('всех 35 знаков'), '2.4: 35 signs');
const tr = new TinyModel(LECTURE1_TEXT); const s0r = tr.sample('цифровая копия', 50); tr.train(300); tr.reset();
ok(tr.steps === 0 && tr.sample('цифровая копия', 50) === s0r, '2.4: train again starts from the same untrained model');
const e0 = tm.evaluate();
ok(Math.abs(e0.choose - 35) < 3, `2.4: before training it chooses among about 35 (${e0.choose.toFixed(1)})`);
const one = tm.copy(), right = ALPHABET.indexOf('т');
const pb = one.probs('плас')[right];
one.update([[one.context('плас'), right]], 0.5 / 32);
ok(one.probs('плас')[right] > pb && tm.probs('плас')[right] === pb, '2.4: one step raises the right letter, on a copy only');
const s0 = tm.sample('цифровая копия', 50);
tm.train(TRAIN_STEPS);
const e1 = tm.evaluate();
ok(e1.choose > 5 && e1.choose < 7 && t4.includes('примерно из шести'), `2.4: after training about six (${e1.choose.toFixed(2)})`);
ok(CHECKPOINTS.at(-1) === TRAIN_STEPS && s0 !== tm.sample('цифровая копия', 50), '2.4: checkpoints end at the last step, samples change');
const t2b = new TinyModel(LECTURE1_TEXT);
ok(t2b.sample('цифровая копия', 50) === s0, '2.4: the run is seeded, the same every time');

// --- 2.5: points and attention (runs-data.js)
const t5 = text('s5');
const PT = RUNS.points, AT = RUNS.attention;
ok(RUNS.base.model === 'Qwen/Qwen3-1.7B-Base' && /^[0-9a-f]{40}$/.test(RUNS.base.revision), '2.5: base model and revision recorded');
ok(PT.words.length === 20 && GROUPS.flat().length === 20 && PT.words.every((w) => groupOf(w) >= 0), '2.5: twenty words, each in one of our groups');
ok(PT.sim.every((r, i) => r.length === 20 && Math.abs(r[i] - 1) < 1e-3 && r.every((v, j) => Math.abs(v - PT.sim[j][i]) < 1e-3 && Number.isFinite(v))), '2.5: similarities square, symmetric, 1 on the diagonal');
ok(PT.sim.flat().filter((v) => v > 0.99).length === 20, '2.5: no two different words have similarity 1 (the degenerate run is gone)');
ok(PT.dims === 2048 && t5.includes('2048 чисел') && t5.includes('2048 осями'), '2.5: 2048 dimensions');
const sg = sameGroupShare(PT);
ok(sg.hits === 9 && sg.of === 20 && t5.includes('У 9 слов из 20') && t5.includes('около трёх') && Math.round(20 * 3 / 19) === 3, `2.5: 9 of 20 nearest neighbours in the same group (${sg.hits})`);
const top = PT.words.flatMap((w, i) => PT.words.map((v, j) => ({ w, v, s: PT.sim[i][j] })).filter((x) => x.w < x.v)).sort((a, b) => b.s - a.s)[0];
ok([top.w, top.v].sort().join() === 'археолог,архив' && t5.includes('ближе всех друг к другу архив и археолог'), '2.5: the closest pair is archive and archaeologist');
for (const [a, b] of [['рукопись', 'летопись'], ['икона', 'фреска'], ['галерея', 'выставка'], ['фотография', 'снимок']]) {
  ok(neighbours(PT, a, 1)[0].w === b, `2.5: ${a} is nearest to ${b} (on the map and heatmap)`);
}
ok(AT.layers.length === 28 && AT.heads === 16 && t5.includes('их у неё 28') && t5.includes('среднее по всем головам внимания'), '2.5: 28 layers, 16 heads');
const city = AT.words.indexOf('Город'), kor = AT.words.indexOf('Коринфе.'), fam = AT.words.indexOf('славился');
const bestL = strongestLayer(AT, fam, kor);
ok(bestL === 8 && t5.includes('В 9-м слое') && PT.layer === 14 && t5.includes('в 14-м слое модели') && st2.includes("bare(w) === 'славился'"), '2.5: «славился» looks most at «Коринфе» in layer 9');
ok(attentionOf(AT, bestL, fam)[0].w === 'Коринфе.' && Math.round(100 * AT.layers[bestL][fam][kor]) === 40 && t5.includes('40% внимания'), '2.5: 40% of the attention');
{
  const cityWins = AT.layers.filter((L) => L[fam][city] > L[fam][kor]).length;
  ok(fam === city + 1 && cityWins >= 11 && cityWins <= 17 && t5.includes('примерно в половине слоёв больше внимания получает «Город»'), `2.5: «Город» wins in about half the layers (${cityWins} of 28)`);
}
ok(t5.includes('если не считать первого куска текста') && st2.includes('пересчитали до 100%') && readFileSync('tools/wsl/lecture2_runs.py', 'utf8').includes('m[:, 0] = 0'), '2.5: the renormalisation is stated');
ok(!st2.includes('без сокращений') && !/Чем темнее/.test(st1 + st2), '2.5, 2.8: captions true in both themes and about cuts');
ok(questions.find((x) => x.id === 'q5').options[0].why.includes('40%'), 'q5: the same 40%');
ok(AT.layers.every((L) => L.every((r, i) => i === 0 || Math.abs(r.reduce((a, b) => a + b, 0) - 1) < 0.02)), '2.5: attention of each word sums to 1');
ok(row('L50').includes('quarter of the prompts') && t5.includes('примерно в четверти'), '2.5: a quarter of the prompts (L50)');

// --- 2.6: three kinds of model (runs-data.js)
const t6 = text('s6');
ok(RUNS.chat.model === 'Qwen/Qwen3-1.7B' && t6.includes(`«${RUNS.question.replace('?', '')}»`), '2.6: chat model and the question');
ok(/^\s*Какие/.test(RUNS.answers.base.text) && (RUNS.answers.base.text.split('?').length > 3), '2.6: the base model first writes more questions');
ok(/документ/.test(RUNS.answers.chat.text) && /музыкальн/.test(RUNS.answers.chat.text) && MARKS.chat.every(([re]) => re.test(plain(RUNS.answers.chat.text))) && MARKS.think.every(([re]) => re.test(plain(RUNS.answers.think.text))) && t6.includes('провенанс снова назван документом'), '2.6: the assistant calls provenance a document and writes «музыкальн»');
const thinkWords = RUNS.answers.think.thinking.split(/\s+/).filter(Boolean).length;
ok(thinkWords === 228 && t6.includes('228 слов'), `2.6: 228 words of thinking (${thinkWords})`);
ok(!t6.includes('1920') && t6.includes('показывает один запуск'), '2.6: no claim about the 1920 example; one run per figure');
ok(row('L16').includes('InstructGPT') && row('L17').includes('principles') && row('L20').includes('12 Sept 2024') && row('L21').includes('22 Jan 2025'), '2.6: InstructGPT, principles, o1 2024, R1 2025 (L16, L17, L20, L21)');
ok(row('L49').includes('36+59') && t6.includes('на сложение'), '2.6: the addition example (L49)');
ok(firstSentences('А. Б. В.', 2) === 'А. Б. …' && plain('**x**\n### y') === 'x\ny', '2.6: answer helpers');

// --- 2.7: the agent runs (agent-data.js from the Mac, agent-one-data.js from the PC)
const t7 = text('s7');
ok(AGENT.model === 'Qwen/Qwen3-1.7B' && AGENT_ONE.model === AGENT.model && AGENT.task === AGENT_ONE.task, '2.7: both runs use the same model and task');
const callsA = AGENT.steps.flatMap((s) => s.calls);
ok(AGENT.steps[0].calls.length === 3 && callsA[0].result[0].id === 'Q1775811' && /Литве/.test(callsA[0].result[0].description), '2.7: run 1 writes three calls at once and finds Pažaislis, Q1775811');
ok(!AGENT.thinking && !AGENT_ONE.thinking && AGENT.device === AGENT_ONE.device && !AGENT.system, '2.7: the runs differ only in the system prompt (same machine, no thinking)');
ok(callsA[1].arguments.id !== 'Q1775811' && /404/.test(callsA[1].result.error) && t7.includes('придумала его'), '2.7: run 1 makes up the id and gets an error');
const callsB = AGENT_ONE.steps.flatMap((s) => s.calls);
ok(AGENT_ONE.system && AGENT_ONE.finished && AGENT_ONE.steps[0].calls.length === 3 && t7.includes('всё равно написала те же три вызова'), '2.7: run 2 still writes three calls in its first step, then finishes');
const item = callsB.find((c) => c.name === 'wikidata_item' && !c.result.error).result, file = callsB.find((c) => c.name === 'commons_file' && !c.result.error).result;
ok(item.id === 'Q1775811' && item['дата основания'] === '1667' && item['административная единица'] === 'Каунас' && /Didzgalvis/.test(item['изображение'])
  && file.date.startsWith('2023') && /Didžgalvis/.test(file.author) && file.license === 'CC BY-SA 4.0', '2.7: the tools return 1667, Kaunas, the photo, its author, date and licence');
ok(t7.includes('1667 назван годом основания') && row('L84').includes('1667') && row('L84').includes('1662') && t7.includes('хотя это год начала строительства'), '2.7: 1667 is the start of building (L84)');
ok(AGENT_ONE.steps.filter((s) => s.calls.some((c) => c.name === 'wikidata_search')).length >= 3 && t7.includes('прошла те же три шага ещё раз'), '2.7: run 2 repeats its steps');
const answerB = AGENT_ONE.steps.at(-1).text;
ok(/Кайнас/.test(answerB) && !/Каунас/.test(answerB) && t7.includes('«Кайнас»'), '2.7: the final answer garbles Kaunas');
ok(!/взят|Викидан|Викисклад/.test(answerB) && t7.includes('источник каждого факта'), '2.7: the answer does not say where each fact comes from');
ok(callText({ name: 'f', arguments: { id: 'Q1' } }) === 'f("Q1")' && !resultText({ a: 1 }).includes('{'), '2.7: call and result helpers');
ok(row('L26').includes('25 Nov 2024') && t7.includes('С 2024 года') && t7.includes('MCP'), '2.7: MCP 2024 (L26)');
ok(row('L83').includes('software') && t7.includes('почти все задачи METR из программирования'), '2.7: METR tasks are mostly software (L83)');
ok(row('L30').includes('about 50 minutes') && t7.includes('около 50 минут'), '2.7: 50 minutes (L30)');
ok(row('L32').includes('40 h') && row('L32').includes('3.6 months') && row('L32').includes('16 h') && t7.includes('около 40 часов')
  && t7.includes('три с половиной месяца') && t7.includes('выше 16 часов'), '2.7: 40 h, 3.6 months, 16 h (L32)');
ok(row('L32').includes('12-1253') && row('L32').includes('13-2645')
  && HORIZON.find((h) => h.model === 'Claude Opus 5.5').lo === 12 && HORIZON.find((h) => h.model === 'GPT-6 Astra').hi === 2645, '2.7: the intervals (L32)');
ok(row('L31').includes('170-729') && HORIZON[1].h * 60 === 320, '2.7: Opus 4.5 at 320 min (L31)');

// --- 2.8: errors (runs-data.js refs, refs-check.js, L40-L45)
const t8 = text('s8');
ok(REFS_CHECKED.length === 3 && REFS_CHECKED.every((r) => !r.found), '2.8: three references, none found');
const titleOf = (t) => t.match(/«(.+)»/)[1];
ok(REFS_CHECKED.every((r) => RUNS.refs.text.includes(titleOf(r.text)) && r.text.match(/\d{4}/g).every((y) => RUNS.refs.text.includes(y))
  && RUNS.refs.text.includes(r.text.split('». ')[1].replace(/, \d{4}\.$/, ''))), '2.8: titles, journals and years exactly as the model wrote them');
ok(RUNS.refs.text.startsWith(REFS_INTRO.text) && /Фурс/.test(RUNS.refs.prompt), '2.8: the model\'s first sentence quoted exactly, the question names Fours');
ok(row('L85').includes('1963-2009') && row('L85').includes('Topos') && t8.includes('Фурс умер в 2009-м') && REFS_CHECKED[2].text.includes('2012'), '2.8: an article dated 2012, after the death in 2009 (L85)');
ok(t8.includes('«Владимира Фурсова, российского философа»') && /Фурсов — российский философ/.test(RUNS.refs.text), '2.8: the model renames him and makes him Russian');
ok(row('L41').includes('abstains 52%, accurate 22%, wrong 26%') && row('L41').includes('abstains 1%, accurate 24%, wrong 75%')
  && SIMPLEQA[0].right === 24 && SIMPLEQA[0].wrong === 75 && SIMPLEQA[1].right === 22 && SIMPLEQA[1].wrong === 26 && SIMPLEQA[1].abstain === 52
  && Math.abs(breakEven(SIMPLEQA[0], SIMPLEQA[1]) - 2 / 49) < 1e-9 && score(SIMPLEQA[0], 0) > score(SIMPLEQA[1], 0) && score(SIMPLEQA[0], 0.1) < score(SIMPLEQA[1], 0.1), '2.8: SimpleQA numbers (L41) and the break-even penalty 2/49');
ok(SIMPLEQA.every((p) => p.right + p.wrong + p.abstain === 100) && Math.round(75 / 26) === 3 && t8.includes('втрое чаще'), '2.8: three times as many errors');
ok(row('L45').includes('1 in 2,828') && row('L45').includes('1 in 277') && FABRICATED[0].n === 2828 && FABRICATED[2].n === 277
  && t8.includes('Выдуманные ссылки уже попадают в науку'), '2.8: fabricated references (L45)');
ok(row('L45').includes('1 in 458') && FABRICATED[1].n === 458, '2.8: 2025 (L45)');
ok(row('L42').includes('over 60%') && t8.includes('больше чем в 60% запросов'), '2.8: AI search 60% (L42)');

// --- D34 figures
ok(Math.abs(restOf10(P) - (1 - P.next.slice(0, 10).reduce((a, x) => a + x.p, 0))) < 1e-12 && restOf10(P) > P.restP, '2.1: the rest of the vocabulary is counted from the ten shown pieces');
const uniq = temps.map((v) => new Set(P.samples[v].map(firstWord)).size);
ok(temps.every((v) => P.samples[v].length === 40) && uniq.every((u, i) => i === 0 || u >= uniq[i - 1]), `2.1: forty answers per temperature, more distinct first words when hotter (${uniq})`);
ok(COURTS.every((c) => row(c.row).length > 0) && COURTS.length === 5 && COURTS.every((c, i) => i === 0 || c.date >= COURTS[i - 1].date), '2.3: every court card has its research row, in time order');
ok(row('L54').includes('20 July 2026') || row('L54').includes('July 2026'), '2.3: final approval of the settlement July 2026 (L54)');
const sc = SCALE(new TinyModel(LECTURE1_TEXT), LM);
ok(sc.tokens.every((r) => !r.row || row(r.row).length > 0) && sc.params.every((r) => !r.row || row(r.row).length > 0)
  && row('L63').includes('6.75B tokens') && row('L61').includes('80B tokens') && row('L61').includes('4B-parameter') && row('L16').includes('1.3B') && row('L16').includes('175B'), '2.4: the scale ladder numbers are in their rows');
ok(AGENT_FACTS.find((f) => f.what === 'Где').said.includes('Кайнас') && /Кайнас/.test(answerB) && /2023/.test(answerB) && /CC BY-SA 4\.0/.test(answerB) && /Didžgalvis/.test(answerB)
  && AGENT_FACTS.find((f) => f.what === 'Основан').truth.includes('1662'), '2.7: the fact table matches the answer and L84');
ok(row('L85').includes('1963-2009') && FOURS.born === 1963 && FOURS.died === 2009, '2.8: Fours life line (L85)');

ok(Object.entries(TOKENIZED).every(([w, ps]) => row('L88').includes(ps.map((x) => `'${x}'`).join(','))) && row('L86').includes('28 layers') && row('L86').includes('strong-to-weak') && row('L87').includes('Belarusian 0.014%'), '2.5, 2.6, 2.3: rows L86-L88 back the figures');

// --- questions and sources
ok(questions.length === 10 && openQuestions.length === 2 && new Set(questions.map((q) => q.id)).size === 10, 'ten checked questions, two open, unique ids');
for (const q of questions) {
  if (q.kind === 'single') ok(q.options.filter((o) => o.right).length === 1 && q.options.every((o) => o.why), `question ${q.num}: one right option, every option explained`);
  if (q.kind === 'multi') ok(q.options.some((o) => o.right) && q.options.every((o) => o.why), `question ${q.num}: options explained`);
  if (q.kind === 'match') ok(q.pairs.every((p) => p.to >= 0 && p.to < q.to.length), `question ${q.num}: pairs point to columns`);
  if (q.kind === 'order') ok(q.items.length >= 3, `question ${q.num}: order has items`);
  ok(q.explain && q.prompt, `question ${q.num}: prompt and explanation`);
}
ok(questions[1].options[1].why.includes('29 токенов против 10') && TOKENS.samples.find((x) => x.id === 'be').pieces.cl100k_base.count === 29
  && TOKENS.samples.find((x) => x.id === 'en').pieces.cl100k_base.count === 10, 'question 2: 29 against 10 tokens');
ok(questions[2].options[0].why.includes('0,014%') && questions[2].options[0].why.includes('42,7%'), 'question 3: language shares');
ok(questions[7].options[1].why.includes('от 13 часов до тысяч часов') && row('L83').includes('software'), 'question 8: the interval and the kind of tasks');
ok(SOURCES.flatMap((g) => g.items).every((it) => it.ref && (!it.url || /^https:\/\//.test(it.url))), 'sources: every item has a reference, links are https');

// --- writing rules (D14)
const prose = [lecture.idea, lecture.how, ...glossary.map((g) => g[1]), ...sections.flatMap(full),
  ...questions.flatMap((q) => [q.prompt, q.explain, ...(q.options || []).flatMap((o) => [o.text, o.why]), ...(q.pairs || []).map((p) => p.text), ...(q.items || []).map((i) => i.text)]),
  ...openQuestions.map((q) => q.prompt)];
for (const s of sections) {
  for (const p of s.text) ok(p.split(/\s+/).length <= 75, `${s.num}: a paragraph for a beginner has at most 75 words (${p.split(/\s+/).length}, ${p.slice(0, 30)})`);
  ok(s.sum && s.sum.length > 40, `${s.num}: a summary closes the section`);
}
ok([5, 4, 5, 4, 4, 4, 4, 4].every((k, i) => sections[i].text.length === k), 'one paragraph per state of each stage');
for (const [w, d, k] of glossary) ok(w && d && sections.some((s) => s.num === k), `glossary: ${w} points to a section`);
for (const s of prose) {
  ok(!s.includes('—'), `no em dash: ${s.slice(0, 50)}`);
  ok(!/[а-яё»)]: (?!«)/i.test(s), `no colon in prose: ${s.slice(0, 50)}`);
  ok(!/, а не /.test(s), `no "а не" contrast: ${s.slice(0, 50)}`);
}
for (const v of [REFS_INTRO, ...REFS_CHECKED].map((r) => r.verdict)) ok(!v.includes('—') && !/[а-яё]: /i.test(v), `verdict follows the rules: ${v}`);
for (const m of ['src/lecture2/stages.js', 'src/lecture2/stages2.js'].map((f) => readFileSync(f, 'utf8')).join('\n').matchAll(/'([^'\n]*[а-яё][^'\n]*)'|`([^`\n]*[а-яё][^`\n]*)`/gi)) {
  const c = m[1] || m[2];
  ok(!c.includes('—') && !/[а-яё]: /i.test(c) && !/, а не /.test(c), `stage caption follows the rules: ${c.slice(0, 50)}`);
}

ok(AGENT_FACTS.find((f) => f.what === 'Основан').mark === 'wrong' && t7.includes('хотя это год начала строительства'), '2.7: 1667 marked wrong as in the text');
ok(t6.includes('одна и та же Qwen3 1,7B') && readFileSync('tools/wsl/lecture2_runs.py', 'utf8').includes('chat=True, think=True') && t6.includes('на ответах больших моделей Qwen3') && row('L86').toLowerCase().includes('distill'), '2.6: distillation stated with the 228 words (L86)');

// --- second student walk-through (D35)
const q2x = questions.find((q) => q.id === 'q2').explain;
ok(q2x.includes(`${S.be.pieces.o200k_base.count} токенов вместо ${S.be.pieces.cl100k_base.count}`) && S.be.pieces.o200k_base.count / S.en.pieces.o200k_base.count > 1.8, 'q2: the Belarusian phrase in the new dictionary, from the tokenizer run');
const run1 = AGENT.steps;
ok(st2.includes('Первый инструмент уже нашёл запись Q1775811') && JSON.stringify(run1[0].calls[0].result).includes('Q1775811') && run1[0].calls.filter((c) => c.result && c.result.error).length === 2 && !run1[run1.length - 1].calls.length, '2.7: run 1 note matches the record (found the item, two errors, then gave up)');
ok(text('s1').includes('Qwen3 0,6B') && text('s1').includes('Qwen3 1,7B') && LM.model.includes('0.6B'), '2.1: both model sizes named');
ok(text('s5').indexOf('слоями') > -1 && text('s5').indexOf('слоями') < text('s5').indexOf('14-м слое') && text('s5').indexOf('головами') < text('s5').indexOf('головам внимания'), '2.5: layers and heads explained before use');

console.log(`lecture-2: ${passed} checks passed${failed.length ? `, ${failed.length} FAILED:` : ''}`);
for (const f of failed) console.log(`  ${f}`);
if (failed.length) process.exit(1);
