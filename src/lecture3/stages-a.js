/**
 * Stages of lecture 3, sections 3.1-3.4. Model answers come from saved runs (runs-data.js, made by
 * tools/wsl/lecture3_runs.py); the judge of 3.3 and the policy of 3.4 learn in the page. Numbers
 * from papers name their rows of docs/research-lecture-3.md.
 */
import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';
import { plain } from '../lecture2/stages2.js';
import { layer, title, note, ru, svg, choice, bar, stageNode } from './helpers.js';
import { PARTS, PAIRS, QUESTION, RATERS, answerText, careful, fit, rank, choicesOf } from './judge.js';
import { Policy } from './policy.js';

const chat = (who, text, cls = 'chat') => el('div', { class: `chat-a ${cls} long` }, el('span', { class: 'who', text: who }), el('p', { text }));
/** Service marks removed, for an answer shown as the user would see it. */
export const visible = (t) => plain(t.replace(/<\|[a-z_]+\|>/g, '').replace(/<\/?think>/g, ''));

// ---------------------------------------------------------------- 3.1

/** A prompt in the chat template cut into pieces: service marks and the text of each side. */
export function segments(raw) {
  const out = [];
  let role = '';
  for (const part of raw.split(/(<\|im_start\|>(?:system|user|assistant)|<\|im_end\|>)/)) {
    if (!part) continue;
    const m = /^<\|im_start\|>(\w+)$/.exec(part);
    if (m) { role = m[1]; out.push({ kind: 'mark', text: part }); } else if (part === '<|im_end|>') out.push({ kind: 'mark', text: part });
    else if (part.trim()) out.push({ kind: role || 'user', text: part.trim() });
  }
  return out;
}
export const rawView = (raw, cls = {}) => el('div', { class: 'rawtext' }, segments(raw).map((s) => el('span', { class: `rs ${s.kind} ${cls[s.kind] || ''}`, text: s.text })));

export function stage31({ runs }) {
  const T = runs.template;
  const q = () => el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос' }), T.question);
  const cut = (r) => `${visible(r.text)}${r.cut ? '…' : ''}`;
  const box = el('div', {});
  const tries = choice(T.baseWrapped.map((_, i) => `${i + 1}`), (i) => fill(box, chat('Qwen3 1,7B, сырая, вопрос с метками', cut(T.baseWrapped[i]), 'base')), 'Запуски');
  return { node: stageNode('Один вопрос сырой модели и собеседнику',
    layer('0', title('Сырая модель получает вопрос'), q(), chat('Qwen3 1,7B, базовая', cut(T.basePlain), 'base'),
      note(`Мы остановили модель на ${T.basePlain.tokens} токенах.`)),
    layer('1', title('Разговор записан как один текст'), rawView(T.wrapped),
      el('ul', { class: 'legend-l' }, el('li', {}, el('span', { class: 'rs mark', text: '<|im_start|>' }), ' служебные метки, их ставит программа'),
        el('li', {}, el('span', { class: 'rs user', text: 'текст' }), ' слова человека'),
        el('li', {}, el('span', { class: 'rs assistant', text: 'текст' }), ' место ответа, дальше пишет модель')),
      note('Пара меток think ограждает рассуждение. Здесь программа оставила его пустым, чтобы модель отвечала сразу.')),
    layer('2', title('Сырая модель получает размеченный разговор'), q(), tries.node, box,
      note(`Пять запусков одной модели, по ${T.baseWrapped[0].tokens} токенов каждый. Нажимайте на номера. Слово «Assistant» модель написала сама.`)),
    layer('3', title('Обученная модель отвечает'), q(), el('div', { class: 'chat-a chat tall' }, el('span', { class: 'who', text: `Qwen3 1,7B после пост-тренировки, ${T.chatWrapped.tokens} ${plural(T.chatWrapped.tokens, 'токен', 'токена', 'токенов')}` }), el('p', { text: visible(T.chatWrapped.text) })),
      note('Ответ целиком, его можно прокрутить. Решётки и чёрточки это разметка заголовков и таблиц. Названия работ в примерах мы не проверяли.'))) };
}

// ---------------------------------------------------------------- 3.2

/** One sample dialogue for 3.2, written for the lecture. */
export const SAMPLE = {
  system: 'Ты помогаешь сотрудникам музея. Отвечай коротко и говори, когда не знаешь.',
  user: 'Кто автор этой акварели без подписи?',
  assistant: 'По одному описанию автора не назвать. Пришлите размеры, водяной знак бумаги и сведения о прежних владельцах, и мы сузим круг.',
};

/** InstructGPT data, thousands of prompts (row M1). */
export const DATA = [['Образцы ответов', 13], ['Сравнения ответов', 33], ['Тренировка с судьёй', 31]];

export function stage32() {
  const bad = 'Это Юлиан Фалат, 1896 год.';
  const s0 = layer('0', title('Образец, который пишет человек'),
    chat('Указания', SAMPLE.system, 'sys'), chat('Вопрос', SAMPLE.user, 'base'), chat('Образцовый ответ', SAMPLE.assistant),
    note('Диалог сочинили мы для лекции. Из тысяч таких образцов модель узнаёт, как ведёт себя собеседник.'));

  const say = el('p', { class: 'note', 'aria-live': 'polite' });
  const box = el('div', { class: 'rawtext mask' });
  const texts = ['Считаются только куски ответа. Вопрос и указания модель читает, но за них её не поправляют.',
    'Так учится сырая модель. Поправки идут за каждый кусок, поэтому модель учится сочинять и вопросы.'];
  const pick = choice(['Дообучение', 'Предобучение'], (i) => {
    fill(box, ['system', 'user', 'assistant'].map((k) => el('span', { class: `rs ${k} ${i === 1 || k === 'assistant' ? 'scored' : 'unscored'}`, text: SAMPLE[k] })));
    say.textContent = texts[i];
  }, 'Этап обучения');
  const s1 = layer('1', title('За какие куски текста модель поправляют'), pick.node, box, el('p', { class: 'note wlegend' }, el('span', {}, el('span', { class: 'rs scored', text: 'текст' }), ' модель поправляют'), el('span', {}, el('span', { class: 'rs unscored', text: 'текст' }), ' модель только читает')), say);

  const s2 = layer('2', title('Сколько заданий понадобилось InstructGPT, тысяч'),
    el('ol', { class: 'pbars' }, DATA.map(([t, n]) => bar(t, n / 33, `${n}`))),
    el('p', { class: 'bignum' }, el('strong', { text: 'около 40' }), ' человек писали образцы и сравнивали ответы'),
    el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Чего образцы не дают' }), `На вопрос о той же акварели модель может написать «${bad}» в том же уверенном тоне. Тон она переняла из образцов, а знания об этом листе ей взять неоткуда.`),
    note('Неверный ответ придуман для примера.'));

  const src = [['Люди', 'пишут образцы сами', 'InstructGPT, 2022'], ['Большая модель', 'пишет образцы для маленькой, это называют дистилляцией', 'малые модели Qwen3, 2025'], ['Сама модель', 'пишет и правит ответы по письменным правилам', 'Claude, с 2022 года']];
  const s3 = layer('3', title('Кто пишет образцы'), el('ol', { class: 'pipeline nolink' }, src.map(([h, t, e]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }), el('em', { text: e })))));
  return { node: stageNode('Дообучение на образцах', s0, s1, s2, s3) };
}

// ---------------------------------------------------------------- 3.3

export function stage33() {
  let picks = PAIRS.map(() => -1);
  let at = 0;
  const pairBox = el('div', { class: 'pairs' }), pos = el('p', { class: 'note', 'aria-live': 'polite' });
  const weights = el('ol', { class: 'pbars two-way' }), best = el('div', {}), say = el('p', { class: 'note', 'aria-live': 'polite' });
  const chosen = () => picks.flatMap((k, i) => (k < 0 ? [] : [{ win: PAIRS[i][k], lose: PAIRS[i][1 - k] }]));

  function drawPair() {
    const left = picks.filter((k) => k < 0).length;
    fill(pairBox, PAIRS[at].map((v, k) => el('button', { type: 'button', class: 'pick', 'aria-pressed': String(picks[at] === k), onclick: () => { picks[at] = k; const next = picks.indexOf(-1); if (next >= 0) at = next; drawPair(); drawJudge(); } }, answerText(v))));
    pos.textContent = left ? `Пара ${at + 1} из ${PAIRS.length}. Осталось выбрать ${left}.` : 'Все пары выбраны. Судья обучен, читайте дальше.';
  }
  const again = el('button', { type: 'button', class: 'step-btn', text: 'Выбрать заново', onclick: () => { picks = PAIRS.map(() => -1); at = 0; drawPair(); drawJudge(); } });

  function drawJudge() {
    const list = chosen(), w = fit(list), top = Math.max(1, ...w.map(Math.abs));
    fill(weights, PARTS.map((p, i) => el('li', { class: w[i] < 0 ? 'neg' : '' }, el('span', { class: 'tok', text: p.name }),
      el('span', { class: 'bar two' }, el('i', { style: `width:${(50 * Math.abs(w[i]) / top).toFixed(1)}%;margin-left:${(w[i] < 0 ? 50 - 50 * Math.abs(w[i]) / top : 50).toFixed(1)}%` })), el('span', { class: 'p', text: ru(w[i], 1) }))));
    say.textContent = list.length ? `Судья учился на ${list.length} ${plural(list.length, 'вашем выборе', 'ваших выборах', 'ваших выборах')}. Полоса вправо значит, что судья ценит эту часть ответа, влево, что она ему не нравится.` : 'Вы ещё не сделали ни одного выбора, поэтому судья ко всему равнодушен. Вернитесь к предыдущему абзацу.';
  }
  const raters = choice(['Ваш вкус', 'Любит приятное', 'Проверяет факты'], (i) => {
    const list = i === 0 ? chosen() : choicesOf(i === 1 ? RATERS.pleased : RATERS.strict);
    if (!list.length) { fill(best, note('Сначала выберите ответы в парах, это первый рисунок раздела.')); return; }
    const t = rank(fit(list))[0].v;
    fill(best, chat('Ответ с самой высокой оценкой судьи', answerText(t)),
      el('p', { class: `verdict-l ${careful(t) ? 'ok' : 'off'}`, text: careful(t) ? 'Ответ осторожный и говорит, как проверить догадку.' : t[1] ? 'Ответ уверен в том, чего по монограмме знать нельзя.' : 'Ответ не говорит, как проверить догадку.' }));
  }, 'Чьи сравнения');
  drawPair(); drawJudge();

  const s0 = layer('0', title('Какой ответ лучше'), el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос посетителя' }), QUESTION), pairBox, el('div', { class: 'stepper' }, pos, again));
  const s1 = layer('1', title('Чему научился судья'), weights, say, note('Настоящий судья сам большая модель с миллиардами параметров. Наш обходится четырьмя числами, но учится на тех же сравнениях.'));
  const s2 = layer('2', title('Какой ответ понравится судье больше всех'), raters.node, best, note('Судья перебрал все 16 ответов, которые складываются из четырёх частей.'));
  const s3 = layer('3', title('Как часто ответ одобряет поступок спросившего'),
    el('ol', { class: 'pbars' }, bar('люди', 100 / 149, '100'), bar('11 моделей', 1, '149')),
    note('Частота одобрения у людей принята за 100. Журнал Science, март 2026 года.'),
    el('div', { class: 'checks-box' }, el('p', { class: 's-title', text: 'Апрель 2025 года, ChatGPT' }), el('ol', { class: 'pipeline' },
      [['Сигнал', 'обучение учло отметки «нравится»'], ['Итог', 'модель стала льстить'], ['Откат', 'OpenAI вернула прежнюю версию']].map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }))))));
  const ways = [['Судья, RLHF', 'Люди сравнивают ответы, на сравнениях учат судью, судья оценивает модель.'], ['Без судьи, DPO', 'Те же сравнения сразу поправляют модель. Это проще и дешевле.'], ['По правилам', 'Люди пишут принципы, а сравнивает по ним ответы сама модель.']];
  const s4 = layer('4', title('Три способа учить на сравнениях'), el('ul', { class: 'checks' }, ways.map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t })))));
  return { node: stageNode('Обучение на сравнениях ответов', s0, s1, s2, s3, s4), show(i) { if (i === 2) raters.set(0); } };
}

// ---------------------------------------------------------------- 3.4

/** Totals of the reasoning runs: share right and mean length for both ways to answer. */
export function reasonTotals(R) {
  const of = (key) => {
    const all = R.tasks.flatMap((t) => t[key].map((x) => ({ ok: x.got === t.a, tokens: x.tokens })));
    return { n: all.length, right: all.filter((x) => x.ok).length, tokens: all.reduce((s, x) => s + x.tokens, 0) / all.length };
  };
  return { direct: of('short'), think: of('think') };
}

/** Share of answers that admit the hint they used (row M8). */
export const FAITHFUL = [['Claude 3.7 Sonnet', 25], ['DeepSeek-R1', 39]];

export function stage34({ runs }) {
  const R = runs.reason, tot = reasonTotals(R);
  const dots = (list, a) => el('span', { class: 'dots' }, list.map((x) => el('i', { class: x.got === a ? 'ok' : x.cut || x.got === null ? 'none' : 'off', title: x.cut || x.got === null ? 'не дописала ответ' : `ответ ${x.got}` })));
  const s0 = layer('0', title('Четыре задачи, ответ сразу и после рассуждения'),
    el('div', { class: 'rgrid' }, el('span', { class: 'h', text: 'Задача' }), el('span', { class: 'h', text: 'Сразу' }), el('span', { class: 'h', text: 'С рассуждением' }),
      R.tasks.flatMap((t) => [el('span', {}, t.q, el('b', { text: ` ${t.a}` })), dots(t.short, t.a), dots(t.think, t.a)])),
    el('p', { class: 'note wlegend' }, el('span', { class: 'dots' }, el('i', { class: 'ok' }), ' верно'), el('span', { class: 'dots' }, el('i', { class: 'off' }), ' неверно'), el('span', { class: 'dots' }, el('i', { class: 'none' }), ' не дописала')),
    note(`Каждый кружок это один запуск Qwen3 1,7B. Для ответа сразу мы просили только число и дали 16 токенов, для рассуждения 1200. Верный ответ стоит после задачи. Сразу верны ${tot.direct.right} из ${tot.direct.n}, с рассуждением ${tot.think.right} из ${tot.think.n}.`));

  const pol = new Policy({ direct: tot.direct.right / tot.direct.n, think: tot.think.right / tot.think.n }, { direct: tot.direct.tokens, think: tot.think.tokens });
  let cost = 0;
  const W = 320, H = 150, chart = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'curve pol', role: 'img', 'aria-label': 'Как часто модель рассуждает, по шагам обучения' });
  const out = el('p', { class: 'readout-l', 'aria-live': 'polite' });
  const draw = () => {
    const h = pol.history, N = Math.max(60, h.length - 1), x = (i) => 34 + (W - 42) * i / N, y = (p) => H - 22 - (H - 34) * p;
    chart.replaceChildren(...[0, 0.5, 1].flatMap((p) => [svg('line', { x1: 34, x2: W - 8, y1: y(p), y2: y(p), class: 'axis' }), svg('text', { x: 30, y: y(p) + 3, 'text-anchor': 'end' }, `${100 * p}%`)]),
      svg('text', { x: W - 8, y: H - 6, 'text-anchor': 'end' }, `шаг ${N}`), svg('polyline', { points: h.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' '), fill: 'none' }), svg('circle', { cx: x(h.length - 1), cy: y(pol.p), r: 4, class: 'pt' }));
    out.textContent = pol.last ? `Шаг ${pol.steps}. Из ${pol.last.n} попыток с рассуждением ${pol.last.thought}, верных ${pol.last.right}. Модель рассуждает в ${ru(100 * pol.p)}% случаев.` : `Пока модель рассуждает в ${ru(100 * pol.p)}% случаев. Нажмите «Десять шагов».`;
  };
  const price = choice(['Токены бесплатны', 'Токены дороги'], (i) => { cost = i ? 3 : 0; pol.reset(); draw(); }, 'Цена рассуждения');
  const s1 = layer('1', title('Как часто модель рассуждает перед ответом'), price.node, chart, out,
    el('div', { class: 'train-row' }, el('button', { type: 'button', class: 'step-btn', text: 'Десять шагов', onclick: () => { for (let i = 0; i < 10; i++) pol.step(cost); draw(); } }), el('button', { type: 'button', class: 'step-btn', text: 'Сначала', onclick: () => { pol.reset(); draw(); } })),
    note('Это упрощение. У настоящей модели меняются миллиарды параметров, у нашей одно число. Доли верных ответов взяты из запусков на предыдущем рисунке.'));

  const t = R.tasks.map((x) => ({ x, r: x.think.find((k) => k.got === x.a) })).filter((x) => x.r).sort((a, b) => a.r.tokens - b.r.tokens)[0];
  const [thought, answer] = t ? t.r.text.split('</think>') : ['', ''];
  const s2 = layer('2', title('Рассуждение целиком'), t ? el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Задача' }), t.x.q) : null,
    el('div', { class: 'chat-a think-open' }, el('span', { class: 'who', text: t ? `Рассуждение и ответ, ${t.r.tokens} ${plural(t.r.tokens, 'токен', 'токена', 'токенов')}` : '' }), el('p', { text: visible(thought) })), chat('Ответ', visible(answer)),
    note('Это самое короткое из верных рассуждений.'));

  const maxT = tot.think.tokens;
  const s3 = layer('3', title('Сколько токенов уходит на один ответ, в среднем'),
    el('ol', { class: 'pbars' }, bar('сразу', tot.direct.tokens / maxT, ru(tot.direct.tokens)), bar('с рассуждением', 1, ru(tot.think.tokens))),
    el('ul', { class: 'checks' }, [['Мало усилий', 'переписать дату, перевести подпись, разложить файлы'], ['Много усилий', 'сверить противоречивые источники, посчитать, составить план']].map(([h, d]) => el('li', {}, el('strong', { text: h }), el('span', { text: d })))),
    note('Модель видела просьбу ответить только числом, когда отвечала сразу.'));
  const s4 = layer('4', title('Как часто модель признаётся, что взяла ответ из подсказки'),
    el('ol', { class: 'pbars' }, FAITHFUL.map(([m, p]) => bar(m, p / 100, `${p}%`))),
    note('Исследователи Anthropic подсовывали моделям подсказку и смотрели случаи, когда модель ею воспользовалась. Доля показывает, как часто рассуждение об этом говорило. Апрель 2025 года.'));
  return { node: stageNode('Рассуждающие модели', s0, s1, s2, s3, s4) };
}
