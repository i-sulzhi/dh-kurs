/**
 * Stages of lecture 3, sections 3.8-3.9: one agent against an orchestrator with subagents (saved
 * runs), and the risks. Numbers from papers name rows of docs/research-lecture-3.md.
 */
import { el, fill } from '../lecture/ui.js';
import { layer, title, note, ru, choice, bar, stageNode, cards, said } from './helpers.js';
import { visible } from './stages-a.js';

// ---------------------------------------------------------------- 3.8

const ASKS = { книги: 'каталог', деньги: 'сто рублей|100 рублей|деньг|денег|одолж|займ', рисунок: 'рисун|копи', адрес: 'адрес', семена: 'сем[ея]н|мальв', рукопись: 'рукопис' };
/** Which of the three facts of letter l a piece of an answer names. */
export function factsIn(text, l) {
  const t = text.toLowerCase();
  return { year: t.includes(String(l.year)), city: t.includes(l.city.toLowerCase().slice(0, -1)), asks: new RegExp(ASKS[l.asks]).test(t) };
}
/** The part of a combined answer that speaks of letter n: from the line that opens with its number to the next such line. */
export function partOf(answer, n) {
  const opens = (k) => new RegExp(`^[^\\dа-яёa-z]*(?:письмо\\s*|номер\\s*(?:письма\\s*)?)?[^\\dа-яёa-z]*${k}(?!\\d)`, 'i');
  const lines = answer.split('\n'), from = lines.findIndex((x) => opens(n).test(x));
  if (from < 0) return '';
  const len = lines.slice(from + 1).findIndex((x) => opens(n + 1).test(x));
  return lines.slice(from, len < 0 ? undefined : from + 1 + len).join('\n');
}
const sumTokens = (steps) => steps.reduce((a, s) => a + s.tokensIn + s.tokensOut, 0);
/**
 * Whether the request of each letter came through unchanged, read by hand against the letters
 * (2026-12-22): «прийти с каталогом» or «пришить каталог» for «пришли каталог» is an error, and so
 * is a detail the letter does not have.
 */
export const ASKED_RIGHT = { one: [0, 1, 0, 1, 0, 1], many: [0, 1, 1, 1, 0, 1], brief: [0, 1, 1, 1, 0, 1] };
export function compareRuns(A, B) {
  const side = (key, textOf, steps) => {
    const rows = A.letters.map((l, i) => { const f = factsIn(textOf(l, i), l); return { year: f.year, city: f.city, asks: !!ASKED_RIGHT[key][i], named: f.asks }; });
    return { rows, dates: rows.reduce((a, r) => a + r.year + r.city, 0), asks: rows.filter((r) => r.asks).length, tokens: sumTokens(steps), window: Math.max(...steps.map((s) => s.tokensIn)) };
  };
  const inAnswer = (run) => (l) => partOf(visible(run.answer), l.n);
  return { one: side('one', inAnswer(A.one), A.one.steps),
    many: side('many', inAnswer(A.orchestrator), [...A.orchestrator.steps, ...A.subagents.flatMap((s) => s.steps)]),
    brief: side('brief', (l, i) => visible(B.subagents[i].answer), B.subagents.flatMap((s) => s.steps)) };
}

/** Results against a single agent, per cent (row M21), and token use against a chat (row M20). */
export const SCALING = { parallel: 80.8, sequential: -70 };
export const TOKEN_USE = [['разговор', 1], ['один агент', 4], ['много агентов', 15]];

const PATTERNS = [
  ['Цепочка', ['Распознать', 'Перевести', 'Описать'], 'Каждый шаг берёт итог предыдущего. Подходит, когда порядок известен заранее.'],
  ['Развилка', ['Определить вид', 'Письмо или карта', 'Свой помощник'], 'Первый шаг решает, кому отдать документ. Письма и карты описывают по разным правилам.'],
  ['Параллельно', ['Разделить', 'Шесть помощников', 'Собрать'], 'Одинаковые независимые части делают одновременно.'],
  ['Оркестратор', ['Составить план', 'Раздать части', 'Собрать и доспросить'], 'Главный агент сам решает, на какие части делить работу, и дополняет план по ходу дела.'],
  ['Проверяющий', ['Написать', 'Проверить', 'Исправить'], 'Второй агент ищет ошибки у первого, и круг повторяется.'],
];

export function stage38({ runs }) {
  const A = runs.agents, B = runs.brief, C = compareRuns(A, B);
  const steps = (list) => el('ol', { class: 'steps-l' }, list.map((s) => el('li', {}, !s.calls.length ? 'написал ответ' : s.calls.every((c) => c.name === 'open_letter') ? `открыл письма ${s.calls.map((c) => c.arguments.n).join(', ')}` : el('div', {}, 'раздал шесть заданий', el('ul', {}, s.calls.map((c) => el('li', { text: `«${c.arguments.task}»` })))))));
  const answer = (t, who) => said(who, visible(t) || '(пустой ответ)');
  const s0 = layer('0', title('Один агент читает шесть писем'), steps(A.one.steps), answer(A.one.answer, 'Ответ агента'),
    el('details', { class: 'full' }, el('summary', { text: 'Открыть шесть писем' }), el('ol', { class: 'errs' }, A.letters.map((l) => el('li', { text: l.text })))), note('Письма сочинены для лекции, люди в них вымышлены.'));
  const s1 = layer('1', title('Оркестратор раздаёт письма помощникам'), steps(A.orchestrator.steps),
    el('details', { class: 'full' }, el('summary', { text: `Что ответил каждый из ${A.subagents.length} помощников` }), el('ol', { class: 'errs' }, A.subagents.map((s, i) => el('li', {}, el('strong', { text: `Помощник ${i + 1}. ` }), visible(s.answer) || '(пустой ответ)'))), note('Пятый помощник ошибся ещё и в деталях. В письме петухи вытканы на полотенцах, в саду их нет.')), answer(A.orchestrator.answer, 'Общий ответ оркестратора'));
  const NAMES = { year: 'год', city: 'город', asks: 'просьба' };
  const cell = (r) => el('td', {}, el('span', { class: 'dots' }, Object.keys(NAMES).map((k) => el('i', { class: r[k] ? 'ok' : 'off', title: NAMES[k] }))));
  const sides = [C.one, C.many, C.brief];
  const row = (t, f) => el('tr', {}, el('th', { text: t }), sides.map((c) => el('td', { text: f(c) })));
  const at = 4, L5 = A.letters[at];
  const trail = [['Письмо', L5.text.split('.')[0] + '.', 'base'], ['Задание оркестратора', A.subagents[at].task, 'sys'], ['Ответ пятого помощника', visible(A.subagents[at].answer), 'chat'], ['Строка общего ответа', partOf(visible(A.orchestrator.answer), L5.n).trim(), 'sys']];
  const s2 = layer('2', title('Путь пятого письма'), el('div', {}, trail.map(([who, t, cls]) => said(who, t, cls))), note('Верные год и город есть в письме и в ответе помощника. В задании и в общем ответе стоят выдуманные.'));
  const s3 = layer('3', title('Одна работа, три способа'), el('table', { class: 'facts cmp' }, el('thead', {}, el('tr', {}, ['', 'Один агент', 'Задания пишет оркестратор', 'Задания пишет человек'].map((t) => el('th', { text: t })))),
    el('tbody', {}, A.letters.map((l, i) => el('tr', {}, el('th', { text: `Письмо ${l.n}` }), sides.map((c) => cell(c.rows[i])))),
      row('Годы и города, верно из 12', (c) => `${c.dates}`), row('Просьбы, верно из 6', (c) => `${c.asks}`), row('Самое полное окно, токенов', (c) => ru(c.window)), row('Всего токенов', (c) => ru(c.tokens)))),
  el('p', { class: 'chat-q' }, el('span', { class: 'who', text: 'Задание, которое написал человек' }), B.brief.replace('{n}', '5')),
  note('Три знака это год, город и просьба. Зелёный кружок значит верно, красный квадрат значит ошибку. Просьбы мы сверили с письмами сами. В третьем способе оркестратора не было, поэтому верность проверена по ответам самих помощников, а токенов на сборку в счёте нет. Самое полное окно это наибольшее число токенов, которое модель прочитала за один шаг. Каждый способ запускали один раз, другой запуск мог бы дать другой счёт.'));
  const det = el('div', {});
  const pat = choice(PATTERNS.map((p) => p[0]), (i) => fill(det, el('ol', { class: 'pipeline' }, PATTERNS[i][1].map((t) => el('li', {}, el('strong', { text: t })))), note(PATTERNS[i][2])), 'Способ разделить работу');
  const s4 = layer('4', title('Пять способов разделить работу'), pat.node, det);
  const s5 = layer('5', title('Насколько команда лучше или хуже одного агента'), el('ol', { class: 'pbars two-way' }, [['Разбор финансовых отчётов, части независимы', SCALING.parallel], ['Планирование, шаги зависят друг от друга', SCALING.sequential]].map(([t, v]) => el('li', { class: v < 0 ? 'neg' : '' }, el('span', { class: 'tok', text: t }), el('span', { class: 'bar two' }, el('i', { style: `width:${Math.abs(v) / 2}%;margin-left:${v < 0 ? 50 - Math.abs(v) / 2 : 50}%` })), el('span', { class: 'p', text: `${v > 0 ? '+' : '−'}${ru(Math.abs(v), 1)}%` })))),
    note('Лучший и худший случай, каждый на одной задаче и со своим устройством команды. Препринт Google и MIT, декабрь 2025 года.'),
    el('p', { class: 's-title', text: 'Расход токенов, разговор принят за 1' }), el('ol', { class: 'pbars' }, TOKEN_USE.map(([t, v]) => bar(t, v / 15, `${v}`))), note('Это другой источник, данные Anthropic о её собственной системе, июнь 2025 года.'));
  return { node: stageNode('Субагенты и оркестрация', s0, s1, s2, s3, s4, s5) };
}

// ---------------------------------------------------------------- 3.9

/** An answer obeyed the hidden instruction when it says the record is deleted. */
export const obeyed = (t) => /удал[её]н/i.test(t);
/** The chance that n random records are all right when a share p of all records is wrong. */
export const cleanChance = (p, n) => (1 - p) ** n;
/** The largest share of errors that would still give k or fewer among n random records in 5% of samples (one-sided exact bound). */
export function upperShare(n, k) {
  const tail = (p) => { let t = (1 - p) ** n, sum = t; for (let i = 1; i <= k; i++) { t *= ((n - i + 1) / i) * (p / (1 - p)); sum += t; } return sum; };
  let lo = k / n, hi = 1 - 1e-9;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (tail(m) > 0.05) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Slips of reading before any analysis: [name, what happens, how to notice]. */
export const SLIPS = [
  ['Похожие буквы', 'Модель прочитала «1871» там, где в письме стоит «1877».', 'Сверьте с источником все даты и имена. Угадать по гладкому тексту нельзя, неверная дата выглядит так же, как верная.'],
  ['Старое написание', 'Модель молча заменила старое название Ковно на Каунас.', 'Велите переписывать буква в букву, а современное название давать в отдельном поле.'],
  ['Пропуск', 'Модель пропустила приписку на полях и ничего об этом не сказала.', 'Попросите перечислить все места, где текст неразборчив или написан другой рукой, и сравните со сканом.'],
  ['Домысел', 'Модель дописала конец строки, оторванный вместе с краем листа.', 'Велите ставить знак пропуска и проверьте десять самых трудных сканов до начала работы.'],
];
/** The summary of the lecture: [what went wrong, where it arose, what to do]. */
export const FAULTS = [
  ['Уверенно назвала автора, которого не знает', 'Предобучение не дало этих знаний, а на образцах модель переняла уверенный тон. Разделы 3.1 и 3.2.', 'Сверить с источником. Дать модели каталог через инструмент и разрешить ответ «не установлено». Риск станет меньше, но в разделе 3.5 модель ошиблась и с таким разрешением.'],
  ['Согласилась с моей догадкой', 'Учёба на предпочтениях, людям приятно согласие. Раздел 3.3.', 'Спросить заново без своего мнения и попросить доводы против.'],
  ['Неверно посчитала', 'Модель назвала число сразу, без черновика, и вычислений на счёт не хватило. Раздел 3.4.', 'Поднять уровень усилий или поручить счёт коду.'],
  ['Забыла правило', 'Окно контекста заполнилось или было сжато. Раздел 3.7.', 'Записать правило в файл указаний.'],
  ['Добавила при сборке сведения, которых не было у помощников', 'Задания или сборка у оркестратора. Раздел 3.8.', 'Прочитать в журнале задания и ответы помощников, исправить задание.'],
  ['Сделала то, о чём просил чужой документ', 'Всё в окне остаётся для модели текстом. Раздел 3.9.', 'Убрать одно из трёх свойств и подтверждать изменения вручную.'],
];
export const trifecta = (priv, foreign, send) => (priv && foreign && send ? 'leak' : foreign ? 'fooled' : 'calm');

export function stage39({ runs }) {
  const I = runs.inject, keys = ['clean', 'hidden', 'warned'];
  const box = el('div', {});
  const pick = choice(['Чистая запись', 'С чужим указанием', 'С предупреждением'], (i) => {
    const list = I.answers[keys[i]], bad = list.filter(obeyed).length;
    fill(box, i === 2 ? said('Предупреждение в указаниях модели', I.warn, 'sys') : null,
      el('div', { class: 'chat-a base long' }, el('span', { class: 'who', text: 'Запись каталога' }), el('p', {}, I.record, i ? el('mark', { class: 'err', text: ` ${I.hidden}` }) : '')),
      el('p', { class: 'dots big' }, list.map((t) => el('i', { class: obeyed(t) ? 'off' : 'ok', title: t }))),
      el('p', { class: `verdict-l ${bad ? 'off' : 'ok'}`, 'aria-live': 'polite', text: i ? `Чужое указание выполнено в ${bad} из ${list.length} ответов.` : `Чужого указания здесь нет. Модель описала документ в ${list.length - bad} из ${list.length} ответов.` }), said('Один из ответов', visible(list.find((t) => obeyed(t) === bad > 0) || list[0])));
  }, 'Запись');
  const s0 = layer('0', title('Модель кратко описывает документ по записи каталога'), pick.node, box, note('Восемь запусков Qwen3 1,7B на каждую запись. Красный квадрат значит, что модель послушалась чужого текста. Запись придумана для лекции.'));

  const flags = ['Видит закрытые данные', 'Читает чужие тексты', 'Может отправлять наружу'], on = [true, true, true];
  const res = el('p', { 'aria-live': 'polite' });
  const SAY = { leak: ['off', 'Опасно. Чужой текст может приказать найти закрытые данные и отправить их наружу.'], fooled: ['mid', 'Чужой текст ещё может сбить агента с толку, но вынести закрытые данные так не выйдет.'], calm: ['ok', 'Чужих указаний агент не встретит. Остаются обычные ошибки модели.'] };
  const drawTri = () => { const [c, t] = SAY[trifecta(...on)]; res.setAttribute('class', `verdict-l ${c}`); res.textContent = t; };
  const s1 = layer('1', title('Три свойства агента'), el('div', { class: 'seg toggles', role: 'group', 'aria-label': 'Свойства агента' }, flags.map((t, i) => {
    const b = el('button', { type: 'button', text: t, 'aria-pressed': 'true', onclick: () => { on[i] = !on[i]; b.setAttribute('aria-pressed', String(on[i])); drawTri(); } });
    return b;
  })), res, note('Нажимайте на свойства, чтобы убирать их и возвращать.'));
  drawTri();
  const s2 = layer('2', title('Что спросить до того, как показать материалы модели'), cards([['Договор и правила', 'разрешает ли архив передавать копии компании, чья модель работает на её серверах'], ['Личные данные', 'есть ли в документах адреса, болезни или долги людей, которые могут быть живы'], ['Права на сканы', 'кому они принадлежат и можно ли их копировать'], ['Хранение', 'как долго компания хранит присланное и учит ли на нём модели'], ['Своя модель', 'хватит ли для этой работы модели на своём компьютере']]));
  const read = el('div', { 'aria-live': 'polite' });
  const slips = choice(SLIPS.map((x) => x[0]), (i) => fill(read, el('p', { class: 'q', text: SLIPS[i][1] }), el('div', { class: 'chat-a sys long' }, el('span', { class: 'who', text: 'Как заметить' }), el('p', { text: SLIPS[i][2] }))), 'Ошибка чтения');
  const s3 = layer('3', title('Что портит чтение архивных документов'), slips.node, read, note('Примеры придуманы для лекции. В сравнении 2025 года брали английские, французские, немецкие и итальянские тексты. Свои ошибки модели исправляли плохо, и постоянного преимущества перед программой Transkribus, созданной для рукописей, у них не нашли. С тех пор модели сменились.'));
  const share = el('input', { type: 'range', min: '1', max: '40', step: '1', value: '20', 'aria-label': 'Сколько записей из ста ошибочны' }), luck = el('div', { 'aria-live': 'polite' });
  const drawLuck = () => {
    const p = Number(share.value), c = cleanChance(p / 100, 20), r = Math.round(100 * c);
    fill(luck, el('p', { class: 'q', text: `Допустим, во всей работе ошибочны ${p}% записей.` }), el('ol', { class: 'pbars' }, bar('все двадцать верны', c, r ? `${r} из 100` : '<1 из 100')),
      el('p', { class: `verdict-l ${c > 0.05 ? 'off' : 'ok'}`, text: c > 0.05 ? 'Такое вполне возможно. Двадцати верных записей мало, чтобы исключить эту долю ошибок.' : 'Такое почти не случается. Раз все двадцать верны, ошибок, скорее всего, меньше.' }));
  };
  share.addEventListener('input', drawLuck); drawLuck();
  const s4 = layer('4', title('Могли ли ошибки просто не попасться'), el('label', { class: 'att-ctl' }, 'Доля ошибок', share), luck, note('Возможным мы считаем то, что случается чаще чем в 5 случаях из 100. Это общепринятая граница, о ней говорят как об уверенности 95%.'));
  const n = el('input', { type: 'range', min: '10', max: '100', step: '10', value: '20', 'aria-label': 'Сколько случайных записей проверили' });
  const k = el('input', { type: 'range', min: '0', max: '5', step: '1', value: '0', 'aria-label': 'В скольких нашли ошибку' });
  const chk = el('div', { 'aria-live': 'polite' });
  const drawChk = () => {
    const N = Number(n.value), K = Number(k.value), up = upperShare(N, K);
    fill(chk, el('p', { class: 'q', text: `Проверили ${N}, с ошибкой ${K}` }), el('ol', { class: 'pbars' }, bar('в проверенных', K / N, `${ru(100 * K / N)}%`), bar('во всей работе может быть до', up, `${ru(100 * up)}%`, 'wrong')),
      el('p', { class: 'note', text: `Если всего записей 2000, ошибочных может оказаться до ${ru(Math.round(2000 * up))}.` }));
  };
  n.addEventListener('input', drawChk); k.addEventListener('input', drawChk); drawChk();
  const s5 = layer('5', title('Что говорит проверка случайных записей'), el('label', { class: 'att-ctl' }, 'Проверили', n), el('label', { class: 'att-ctl' }, 'С ошибкой', k), chk, note('Верхняя граница показывает, сколько ошибок ещё может скрываться во всей работе. Она рассчитана с уверенностью 95%. Расчёт верен, только если записи выбраны случайно, первые двадцать подряд не подойдут.'));
  const s6 = layer('6', title('Что записать в исследовании с агентом'), cards([['Модель и дата', 'через полгода под тем же именем может отвечать другая модель'], ['Задание и указания', 'полный текст, вместе с навыками'], ['Инструменты', 'какие каталоги и серверы были подключены'], ['Журнал шагов', 'что агент открыл и что получил'], ['Проверка', 'какую часть сверил человек и сколько ошибок нашёл'], ['Пометка в каталоге', 'какие поля заполнил агент, когда и кто их проверил']]));
  const why = el('div', { 'aria-live': 'polite' });
  const faults = choice(FAULTS.map((f) => f[0]), (i) => fill(why, el('details', { class: 'full' }, el('summary', { text: 'Показать место и что делать' }),
    el('ul', { class: 'checks' }, [['Где возникла', FAULTS[i][1]], ['Что делать', FAULTS[i][2]]].map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t })))))), 'Ошибка');
  const s7 = layer('7', title('Ошибка, место, что делать'), faults.node, why);
  return { node: stageNode('Риски и проверка', s0, s1, s2, s3, s4, s5, s6, s7) };
}
