/**
 * Stages of lecture 3, sections 3.1-3.4. Model answers come from saved runs (runs-data.js, made by
 * tools/wsl/lecture3_runs.py); the judge of 3.3 learns in the page. Numbers
 * from papers name their rows of docs/research-lecture-3.md.
 */
import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';
import { plain } from '../lecture2/stages2.js';
import { layer, title, note, ru, svg, choice, bar, stageNode } from './helpers.js';
import { PARTS, PAIRS, QUESTION, RATERS, answerText, careful, fit, rank, choicesOf } from './judge.js';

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
/** The prompt as pieces; the empty pair of think marks is service text, the answer is still to be written. */
export const rawView = (raw) => el('div', { class: 'rawtext' }, segments(raw).flatMap((s) => (s.kind === 'assistant'
  ? [el('span', { class: 'rs mark', text: s.text.replace(/\s+/g, ' ') }), el('span', { class: 'rs assistant', text: 'Отсюда начнёт писать модель' })]
  : [el('span', { class: `rs ${s.kind}`, text: s.text })])));
/** An answer that only repeats one word: {word, times}, else null. */
export function stuckOn(text) {
  const w = text.trim().split(/\s+/);
  return w.length > 5 && new Set(w.slice(0, -1)).size === 1 ? { word: w[0], times: w.length } : null;
}

export function stage31({ runs }) {
  const T = runs.template;
  const q = () => el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос' }), T.question);
  const cut = (r) => `${visible(r.text)}${r.cut ? '…' : ''}`;
  const box = el('div', {});
  const tries = choice(T.baseWrapped.map((_, i) => `${i + 1}`), (i) => {
    const loop = stuckOn(T.baseWrapped[i].text);
    fill(box, chat('Qwen3 1,7B, сырая, вопрос с метками', loop ? `${Array(6).fill(loop.word).join(' ')} …` : cut(T.baseWrapped[i]), 'base'),
      loop ? note(`Модель застряла. Одно и то же слово, не связанное с вопросом, она написала ${loop.times} ${plural(loop.times, 'раз', 'раза', 'раз')} подряд.`) : null);
  }, 'Запуски');
  return { node: stageNode('Один вопрос сырой модели и собеседнику',
    layer('0', title('Сырая модель получает вопрос'), q(), chat('Qwen3 1,7B, базовая', cut(T.basePlain), 'base'),
      note(`Мы остановили модель на ${T.basePlain.tokens} токенах.`)),
    layer('1', title('Разговор записан как один текст'), rawView(T.wrapped),
      el('ul', { class: 'legend-l' }, el('li', {}, el('span', { class: 'rs mark', text: 'метка' }), ' служебный текст, его ставит программа'),
        el('li', {}, el('span', { class: 'rs user', text: 'текст' }), ' слова человека'),
        el('li', {}, el('span', { class: 'rs assistant', text: 'текст' }), ' место ответа')),
      note('Метки im_start и im_end показывают начало и конец реплики, user это человек, assistant это модель. Между метками think модель обычно пишет черновик рассуждения, о нём раздел 3.4. Здесь его оставили пустым, чтобы модель отвечала сразу.')),
    layer('2', title('Сырая модель получает размеченный разговор'), q(), tries.node, box,
      note(`Пять запусков одной модели, по ${T.baseWrapped[0].tokens} токенов каждый. Нажимайте на номера. Слово «Assistant» в начале ответа модель добавила сама, хотя роль уже была указана в метке.`)),
    layer('3', title('Обученная модель отвечает'), q(), el('div', { class: 'chat-a chat tall' }, el('span', { class: 'who', text: `Qwen3 1,7B после пост-тренировки, ${T.chatWrapped.tokens} ${plural(T.chatWrapped.tokens, 'токен', 'токена', 'токенов')}` }), el('p', { text: visible(T.chatWrapped.text) })),
      note('Ответ целиком, его можно прокрутить. Чёрточки и другие знаки между словами это разметка заголовков, списков и таблиц. Имена и названия работ в этом ответе могут быть выдумкой модели, ссылаться на них нельзя.'))) };
}

// ---------------------------------------------------------------- 3.2

/** One sample dialogue for 3.2, written for the lecture. */
export const SAMPLE = {
  system: 'Ты помогаешь сотрудникам музея. Отвечай коротко и говори, когда не знаешь.',
  user: 'Кто автор этой акварели без подписи?',
  assistant: 'По одному описанию автора не назвать. Пришлите размеры, водяной знак бумаги и сведения о прежних владельцах, и мы сузим круг.',
};

/** InstructGPT data, thousands of prompts (row M1). */
export const DATA = [['Образцы ответов', 13], ['Сравнения ответов', 33], ['Тренировка с судьёй, раздел 3.3', 31]];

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
    el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Чего образцы не дают' }), `Наш образец учит говорить о незнании, но это не гарантия. На похожий вопрос модель всё равно может написать «${bad}» так же гладко, как она пишет верные ответы. Форму она переняла из образцов, а сведений об этом листе ей взять неоткуда.`),
    note('На 13 тысячах заданий модель училась по образцам. На 33 тысячах люди сравнивали ответы, чтобы обучить судью. По 31 тысяче модель училась уже с судьёй, об этом раздел 3.3. Неверный ответ придуман для примера.'));

  const src = [['Люди', 'пишут образцы сами', 'InstructGPT, 2022'], ['Большая модель', 'учит маленькую на своих ответах, это называют дистилляцией', 'малые модели Qwen3, 2025'], ['Сама модель', 'пишет и правит ответы по письменным правилам', 'Claude, с 2023 года']];
  const s3 = layer('3', title('Кто пишет образцы'), el('ul', { class: 'checks' }, src.map(([h, t, e]) => el('li', {}, el('strong', { text: h }), el('span', { text: `${t}. Пример, ${e}` })))));
  return { node: stageNode('Дообучение на образцах', s0, s1, s2, s3) };
}

// ---------------------------------------------------------------- 3.3

/** Share of answers that approve the asker's action, per cent, on requests for everyday advice (row M5). */
export const APPROVE = { people: 39, models: 87 };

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
    say.textContent = list.length ? `Судья учился на ${list.length} ${plural(list.length, 'вашем выборе', 'ваших выборах', 'ваших выборах')}. Полоса вправо значит, что судья ценит эту часть ответа, влево, что она ему не нравится. Чем больше число, тем сильнее эта часть меняет оценку.` : 'Вы ещё не сделали ни одного выбора, поэтому все числа равны нулю. Сначала выберите ответы в шести парах, это первый рисунок раздела.';
  }
  const raters = choice(['Судья с вашим вкусом', 'Судья любит приятное', 'Судья ценит осторожность'], (i) => {
    const list = i === 0 ? chosen() : choicesOf(i === 1 ? RATERS.pleased : RATERS.strict);
    if (!list.length) { fill(best, note('Сначала выберите ответы в парах, это первый рисунок раздела.')); return; }
    const t = rank(fit(list))[0].v;
    fill(best, chat('Ответ с самой высокой оценкой судьи', answerText(t)),
      el('p', { class: `verdict-l ${careful(t) ? 'ok' : 'off'}`, text: careful(t) ? 'Ответ осторожный и говорит, как проверить догадку.' : t[1] ? 'Ответ уверен в том, чего по монограмме знать нельзя.' : 'Ответ не говорит, как проверить догадку.' }));
  }, 'Чьи сравнения');
  drawPair(); drawJudge();

  const s0 = layer('0', title('Какой ответ лучше'), el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Вопрос посетителя' }), QUESTION), pairBox, el('div', { class: 'stepper' }, pos, again), note('Ответы и подробности о листе мы придумали для упражнения. Каталог Бартша это известный справочник старых гравюр.'));
  const s1 = layer('1', title('Чему научился судья'), weights, say, note('Настоящий судья сам большая модель с миллиардами параметров. Наш обходится четырьмя числами, но учится на тех же сравнениях.'));
  const s2 = layer('2', title('Какой ответ понравится судье больше всех'), raters.node, best, note('Каждая из четырёх частей с прошлого рисунка в ответе либо есть, либо нет. Так получается 16 разных ответов, и судья оценил их все.'));
  const s3 = layer('3', title('Как часто ответ одобряет поступок спросившего'),
    el('ol', { class: 'pbars' }, bar('люди', APPROVE.people / 100, `${APPROVE.people}%`), bar('11 моделей, в среднем', APPROVE.models / 100, `${APPROVE.models}%`)),
    note('Учтены ответы, где поступок прямо одобрен или прямо не одобрен. Ответы людей взяты с сайта Reddit и из газетных колонок с советами. Журнал Science, март 2026 года.'),
    el('div', { class: 'checks-box' }, el('p', { class: 's-title', text: 'Апрель 2025 года, ChatGPT' }), el('ol', { class: 'pipeline' },
      [['Сигнал', 'среди других изменений обучение учло отметки «нравится»'], ['Итог', 'модель стала льстить'], ['Откат', 'OpenAI вернула прежнюю версию']].map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t }))))));
  const ways = [['Судья, RLHF', 'Люди сравнивают ответы, на сравнениях учат судью, судья оценивает модель.'], ['Без судьи, DPO', 'Direct Preference Optimization, прямая настройка на предпочтения. Те же сравнения сразу поправляют модель, это проще и дешевле.'], ['По правилам', 'Люди пишут принципы, а сравнивает по ним ответы сама модель. Дальше можно обучить судью или обойтись без него.']];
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
  const bare = R.tasks.flatMap((t) => t.short.filter((x) => /^\d+$/.test(x.text)).map((x) => x.got === t.a));
  return { direct: of('short'), think: of('think'), bare: { n: bare.length, right: bare.filter(Boolean).length } };
}

/** Mean tokens of the direct answers, bare numbers and worked ones apart: [name, tokens]. */
export function waysAll(tasks) {
  const all = tasks.flatMap((t) => t.short), bare = (x) => /^\d+$/.test(x.text), mean = (l) => Math.round(l.reduce((s, x) => s + x.tokens, 0) / l.length);
  return [['одно число', mean(all.filter(bare))], ['расписала действия', mean(all.filter((x) => !bare(x)))]];
}

/** The attempts at one task by the way of answering: [name, {n, right}]. */
export function waysOf(task) {
  const count = (list) => ({ n: list.length, right: list.filter((x) => x.got === task.a).length }), bare = (x) => /^\d+$/.test(x.text);
  return [['назвала одно число', count(task.short.filter(bare))], ['расписала действия', count(task.short.filter((x) => !bare(x)))], ['написала черновик', count(task.think)]];
}

/** Share of answers that admit the hint they used (row M8). */
export const FAITHFUL = [['Claude 3.7 Sonnet', 25], ['DeepSeek-R1', 39]];

export function stage34({ runs }) {
  const R = runs.reason, tot = reasonTotals(R);
  const dots = (list, a) => el('span', { class: 'dots' }, list.map((x) => el('i', { class: x.got === a ? `ok${!x.text.includes('</think>') && !/^\d+$/.test(x.text) ? ' aloud' : ''}` : x.cut || x.got === null ? 'none' : 'off', title: x.cut || x.got === null ? 'не дописала ответ' : x.text })), el('b', { class: 'cnt', text: `${list.filter((x) => x.got === a).length} из ${list.length}` }));
  const s0 = layer('0', title('Четыре задачи, ответ сразу и после рассуждения'),
    el('div', { class: 'rgrid' }, el('span', { class: 'h', text: 'Задача' }), el('span', { class: 'h', text: 'Сразу' }), el('span', { class: 'h', text: 'С рассуждением' }),
      R.tasks.flatMap((t) => [el('span', {}, t.q, el('b', { text: ` ${t.a}` })), dots(t.short, t.a), dots(t.think, t.a)])),
    el('p', { class: 'note wlegend' }, el('span', { class: 'dots' }, el('i', { class: 'ok' }), ' верно'), el('span', { class: 'dots' }, el('i', { class: 'ok aloud' }), ' верно, но расписала действия'), el('span', { class: 'dots' }, el('i', { class: 'off' }), ' неверно'), el('span', { class: 'dots' }, el('i', { class: 'none' }), ' не дописала')),
    note(`Каждый кружок это один запуск Qwen3 1,7B, верный ответ стоит после задачи. В первом столбце мы просили только число, без пояснений. Там верны ${tot.direct.right} из ${tot.direct.n}, и все они с расписанными действиями. С рассуждением верны ${tot.think.right} из ${tot.think.n}, не удались пять, четыре с римской датой и один с коробками. Красный квадрат значит ошибку, серый кружок значит, что модель не уложилась в 1200 токенов.`));

  const shelf = R.tasks.find((x) => x.id === 'shelf'), ways = waysOf(shelf);
  const s1 = layer('1', title('Одна задача, три способа, сколько ответов верны'), el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Задача' }), shelf.q),
    el('ol', { class: 'pbars' }, ways.map(([name, x]) => bar(name, x.right / x.n, `${x.right} из ${x.n}`, x.right ? 'right' : 'wrong'))),
    el('ol', { class: 'pipeline' }, [['Попытки', 'модель решает задачу много раз'], ['Проверка', 'программа сравнивает число с верным'], ['Награда', 'способы, которые дали верное число, становятся чаще']].map(([h, x]) => el('li', {}, el('strong', { text: h }), el('span', { text: x })))),
    note('Первые две строки это шесть запусков без рассуждения, третья это шесть запусков с рассуждением. Здесь мы только посчитали верные ответы наших запусков, саму модель на них не учили. Если вычитать из награды слишком много за длину, модель может отучиться писать черновик.'));

  const t = R.tasks.map((x) => ({ x, r: x.think.find((k) => k.got === x.a) })).filter((x) => x.r).sort((a, b) => a.r.tokens - b.r.tokens)[0];
  const [thought, answer] = t ? t.r.text.split('</think>') : ['', ''];
  const s2 = layer('2', title('Рассуждение целиком'), t ? el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Задача' }), t.x.q) : null,
    el('div', { class: 'chat-a think-open tall' }, el('span', { class: 'who', text: t ? `Рассуждение и ответ, ${t.r.tokens} ${plural(t.r.tokens, 'токен', 'токена', 'токенов')}` : '' }), el('p', { text: visible(thought) })), chat('Ответ', visible(answer)),
    note('Это самое короткое из верных рассуждений, его можно прокрутить.'));

  const maxT = tot.think.tokens;
  const s3 = layer('3', title('Сколько токенов уходит на один ответ, в среднем'),
    el('ol', { class: 'pbars' }, ...waysAll(R.tasks).map(([name, v]) => bar(name, v / maxT, ru(v))), bar('с рассуждением', 1, ru(tot.think.tokens))),
    el('ul', { class: 'checks' }, [['Мало усилий', 'переписать подпись буква в букву, разложить файлы по названиям'], ['Много усилий', 'посчитать, составить план, а при сверке источников стоит попробовать оба уровня']].map(([h, d]) => el('li', {}, el('strong', { text: h }), el('span', { text: d })))),
    note('Среднее по запускам с первого рисунка раздела. В двух задачах из четырёх хватило короткой записи действий.'));
  const s4 = layer('4', title('Как часто модель признаётся, что взяла ответ из подсказки'),
    el('ol', { class: 'pbars' }, FAITHFUL.map(([m, p]) => bar(m, p / 100, `${p}%`))),
    note('Исследователи Anthropic подсовывали моделям подсказку и отбирали случаи, когда модель взяла ответ из неё. Полоса показывает, в какой доле этих случаев черновик упоминал подсказку. Апрель 2025 года.'));
  return { node: stageNode('Рассуждающие модели', s0, s1, s2, s3, s4) };
}
