/**
 * Lecture 2 without a browser: the saved runs of the real model and tokenizers, the numbers
 * the texts state against those runs and against docs/research-lecture-2.md, and the writing
 * rules of lecture 1 (D14).
 *
 *   node test/lecture-2.mjs
 */
import { readFileSync } from 'node:fs';
import { lecture, sections } from '../src/lecture2/content.js';
import { LM } from '../src/lecture2/lm-data.js';
import { TOKENS } from '../src/lecture2/tokens-data.js';
import { ending, showTok, LIBRARY, volumesFor, TRAIN_STEPS, CHECKPOINTS } from '../src/lecture2/stages.js';
import { LANGS } from '../src/lecture2/languages-data.js';
import { TinyModel, ALPHABET } from '../src/lecture2/tiny.js';
import { LECTURE1_TEXT } from '../src/pages/lecture-2.js';

let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };
const research = readFileSync('docs/research-lecture-2.md', 'utf8');
const row = (id) => research.split('\n').find((l) => l.startsWith(`| ${id} |`)) || '';
const text = (id) => sections.find((s) => s.id === id).text.join(' ');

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
ok(n('en', 'o200k_base') === 10 && n('ru', 'o200k_base') === 15 && t2.includes('английская фраза занимает 10 токенов, русская 15'), '2.2: 10 and 15 tokens in GPT-4o');
ok(n('be', 'cl100k_base') === 29 && t2.includes('белорусская фраза занимала 29 токенов'), '2.2: Belarusian 29 tokens in GPT-4');
ok(S.be.pieces.cl100k_base.groups.some((g) => g[0].includes('ў') && g[1] === 2) && t2.includes('буква «ў»'), '2.2: ў split in two in GPT-4');
ok(n('ru', 'cl100k_base') === 23 && t2.includes('15 токенов вместо 23'), '2.2: Russian 23 to 15');
ok(n('be', 'cl100k_base') / n('en', 'cl100k_base') < 3 && t2.includes('почти втрое'), '2.2: "almost three times" holds');
const L12 = row('L12');
ok(L12.includes('Belarusian 3.55') && L12.includes('Lithuanian 2.21') && L12.includes('Polish 1.91')
  && t2.includes('в 3,6 раза') && t2.includes('литовскому в 2,2 раза') && t2.includes('польскому в 1,9 раза'), '2.2: Petrov et al. ratios as in L12');
ok(row('L15').includes('slower output') && t2.includes('пишется медленнее'), '2.2: slower output sourced (L15)');

// --- 2.3: the library
const t3 = text('s3');
const csv = readFileSync('data-sources/common-crawl/languages.csv', 'utf8').split('\n').filter((l) => l.startsWith(`${LANGS.crawl},`));
ok(LANGS.crawl === 'CC-MAIN-2026-47' && LANGS.langs.every((l) => csv.some((c) => c.split(',')[1] === l.id && Number(c.split(',')[4]) === l.pct)), '2.3: language shares are the CSV values');
const pctOf = (id) => LANGS.langs.find((l) => l.id === id).pct;
ok(t3.includes('42,7% страниц были на английском, 5,9% на русском, 1,9% на польском, 0,18% на литовском и 0,014% на белорусском')
  && pctOf('eng').toFixed(1) === '42.7' && pctOf('rus').toFixed(1) === '5.9' && pctOf('pol').toFixed(1) === '1.9'
  && pctOf('lit').toFixed(2) === '0.18' && pctOf('bel').toFixed(3) === '0.014', '2.3: shares in the text');
const r = pctOf('eng') / pctOf('bel');
ok(r > 2500 && r < 3500 && t3.includes('в три тысячи раз'), '2.3: three thousand times');
ok(t3.includes('ноябрьском обходе Common Crawl 2026 года'), '2.3: crawl 2026-47 is November 2026');
const perVol = LIBRARY.tokens / LIBRARY.volumes;
ok(row('L58').includes('983,004') && row('L58').includes('242 billion') && LIBRARY.volumes === 983004 && LIBRARY.tokens === 242e9, '2.3: Harvard collection as in L58');
ok(Math.abs(perVol - 250e3) < 10e3 && t3.includes('983 тысячи') && t3.includes('по 250 тысяч токенов'), '2.3: about 250 thousand tokens a volume');
ok(Math.abs(volumesFor(15e12) / 1e6 - 60) < 3 && t3.includes('около 60 миллионов книг'), '2.3: 15 trillion tokens are about 60 million volumes');
ok(row('L1').includes('15T') && row('L4').includes('30 trillion') && t3.includes('примерно на 15 триллионах') && t3.includes('больше чем на 30 триллионах'), '2.3: Llama 3 and 4 sizes as in L1, L4');
ok(row('L5').includes('96 Common Crawl snapshots') && t3.includes('из 96 обходов'), '2.3: FineWeb from 96 crawls (L5)');
ok(row('L53').includes('lawfully acquired books is fair use') && row('L54').includes('US$1.5 billion') && row('L54').includes('US$3,000')
  && t3.includes('1,5 миллиарда долларов, около 3000 долларов за книгу'), '2.3: the settlement as in L53, L54');
ok(row('L59').includes('NOK 45 million') && t3.includes('45 миллионов крон в год'), '2.3: Norway as in L59');
ok(row('L57').includes('uncopyrighted or under open licenses') && t3.includes('Common Corpus'), '2.3: Common Corpus (L57)');
ok(['1913', '1929', '1933', '1939', '1946'].every((y) => row('L61').includes(y) && t3.includes(y)), '2.3: Ranke cutoffs as in L61');
ok(row('L63').includes('1800-1918') && row('L63').includes('surprising') && row('L63').includes('antisemitism') && t3.includes('1800–1918'), '2.3: Wieszcz-XIX as in L63');

// --- 2.4: the tiny model, trained here exactly as in the page
const t4 = text('s4');
const tm = new TinyModel(LECTURE1_TEXT);
ok(Math.abs(tm.data.length / 1000 - 16) < 1 && t4.includes('примерно на 16 тысячах букв'), '2.4: about 16 thousand letters');
ok(ALPHABET.length === 35 && t4.includes('все 35 знаков'), '2.4: 35 signs');
const e0 = tm.evaluate();
ok(Math.abs(e0.choose - 35) < 3, `2.4: before training it chooses among about 35 (${e0.choose.toFixed(1)})`);
const one = tm.copy(), right = ALPHABET.indexOf('т');
const pb = one.probs('плас')[right];
one.update([[one.context('плас'), right]], 0.5 / 32);
ok(one.probs('плас')[right] > pb && tm.probs('плас')[right] === pb, '2.4: one step raises the right letter, on a copy only');
const s0 = tm.sample('цифровая копия', 50);
tm.train(TRAIN_STEPS);
const e1 = tm.evaluate();
ok(e1.choose > 5 && e1.choose < 7 && t4.includes('около шести'), `2.4: after training about six (${e1.choose.toFixed(2)})`);
ok(CHECKPOINTS.at(-1) === TRAIN_STEPS && s0 !== tm.sample('цифровая копия', 50), '2.4: checkpoints end at the last step, samples change');
const t2b = new TinyModel(LECTURE1_TEXT);
ok(t2b.sample('цифровая копия', 50) === s0, '2.4: the run is seeded, the same every time');

// --- writing rules (D14)
const prose = [lecture.idea, ...sections.flatMap((s) => s.text)];
for (const s of prose) {
  ok(!s.includes('—'), `no em dash: ${s.slice(0, 50)}`);
  ok(!/[а-яё»)]: (?!«)/i.test(s), `no colon in prose: ${s.slice(0, 50)}`);
  ok(!/, а не /.test(s), `no "а не" contrast: ${s.slice(0, 50)}`);
}
for (const m of readFileSync('src/lecture2/stages.js', 'utf8').matchAll(/'([^'\n]*[а-яё][^'\n]*)'|`([^`\n]*[а-яё][^`\n]*)`/gi)) {
  const c = m[1] || m[2];
  ok(!c.includes('—') && !/[а-яё]: /i.test(c), `stage caption follows the rules: ${c.slice(0, 50)}`);
}

console.log(`lecture-2: ${passed} checks passed${failed.length ? `, ${failed.length} FAILED:` : ''}`);
for (const f of failed) console.log(`  ${f}`);
if (failed.length) process.exit(1);
