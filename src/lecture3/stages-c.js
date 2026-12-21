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
export function compareRuns(A) {
  const score = (answer) => A.letters.map((l) => factsIn(partOf(visible(answer), l.n), l));
  const right = (rows) => rows.reduce((a, r) => a + r.year + r.city + r.asks, 0);
  const side = (answer, steps) => { const rows = score(answer); return { rows, right: right(rows), tokens: sumTokens(steps), window: Math.max(...steps.map((s) => s.tokensIn)) }; };
  return { one: side(A.one.answer, A.one.steps), many: side(A.orchestrator.answer, [...A.orchestrator.steps, ...A.subagents.flatMap((s) => s.steps)]) };
}

/** Results against a single agent, per cent (row M21), and token use against a chat (row M20). */
export const SCALING = { parallel: 80.8, sequential: -70 };
export const TOKEN_USE = [['разговор', 1], ['один агент', 4], ['много агентов', 15]];

const PATTERNS = [
  ['Цепочка', ['Распознать', 'Перевести', 'Описать'], 'Каждый шаг берёт итог предыдущего. Подходит, когда порядок известен заранее.'],
  ['Развилка', ['Определить вид', 'Письмо или карта', 'Свой помощник'], 'Первый шаг решает, кому отдать документ. Письма и карты описывают по разным правилам.'],
  ['Параллельно', ['Разделить', 'Шесть помощников', 'Собрать'], 'Одинаковые независимые части делают одновременно.'],
  ['Дирижёр', ['Составить план', 'Раздать части', 'Собрать и доспросить'], 'Главный агент сам решает, на какие части делить работу. Его называют оркестратором.'],
  ['Проверяющий', ['Написать', 'Проверить', 'Исправить'], 'Второй агент ищет ошибки у первого, и круг повторяется.'],
];

export function stage38({ runs }) {
  const A = runs.agents, C = compareRuns(A);
  const steps = (list) => el('ol', { class: 'steps-l' }, list.map((s) => el('li', {}, !s.calls.length ? 'написал ответ' : s.calls.every((c) => c.name === 'open_letter') ? `открыл письма ${s.calls.map((c) => c.arguments.n).join(', ')}` : el('div', {}, 'раздал шесть заданий', el('ul', {}, s.calls.map((c) => el('li', { text: `«${c.arguments.task}»` })))))));
  const answer = (t, who) => said(who, visible(t) || '(пустой ответ)');
  const s0 = layer('0', title('Один агент читает шесть писем'), steps(A.one.steps), answer(A.one.answer, 'Ответ агента'), note('Письма сочинены для лекции, люди в них вымышлены.'));
  const s1 = layer('1', title('Главный агент раздаёт письма помощникам'), steps(A.orchestrator.steps),
    el('details', { class: 'full' }, el('summary', { text: `Что ответили помощники, их было ${A.subagents.length}` }), el('ol', { class: 'errs' }, A.subagents.map((s) => el('li', { text: visible(s.answer) || '(пустой ответ)' })))), answer(A.orchestrator.answer, 'Общий ответ'));
  const NAMES = { year: 'год', city: 'город', asks: 'просьба' };
  const cell = (r) => el('td', {}, el('span', { class: 'dots' }, Object.keys(NAMES).map((k) => el('i', { class: r[k] ? 'ok' : 'off', title: NAMES[k] }))));
  const row = (t, x, y) => el('tr', {}, el('th', { text: t }), el('td', { text: x }), el('td', { text: y }));
  const s2 = layer('2', title('Тот же вопрос, два способа'), el('table', { class: 'facts cmp' }, el('thead', {}, el('tr', {}, el('th', { text: '' }), el('th', { text: 'Один агент' }), el('th', { text: 'С помощниками' }))),
    el('tbody', {}, A.letters.map((l, i) => el('tr', {}, el('th', { text: `Письмо ${l.n}` }), cell(C.one.rows[i]), cell(C.many.rows[i]))),
      row('Верных сведений из 18', `${C.one.right}`, `${C.many.right}`), row('Самое полное окно, токенов', ru(C.one.window), ru(C.many.window)), row('Всего токенов', ru(C.one.tokens), ru(C.many.tokens)))),
  note('Три кружка это год, город и просьба. Зелёный значит, что сведение названо в общем ответе. Сравнили по одному запуску, другой запуск мог бы дать другой счёт.'));
  const det = el('div', {});
  const pat = choice(PATTERNS.map((p) => p[0]), (i) => fill(det, el('ol', { class: 'pipeline' }, PATTERNS[i][1].map((t) => el('li', {}, el('strong', { text: t })))), note(PATTERNS[i][2])), 'Способ разделить работу');
  const s3 = layer('3', title('Пять способов разделить работу'), pat.node, det);
  const s4 = layer('4', title('Насколько команда лучше или хуже одного агента'), el('ol', { class: 'pbars two-way' }, [['Работа делится на части', SCALING.parallel], ['Шаги зависят друг от друга', SCALING.sequential]].map(([t, v]) => el('li', { class: v < 0 ? 'neg' : '' }, el('span', { class: 'tok', text: t }), el('span', { class: 'bar two' }, el('i', { style: `width:${Math.abs(v) / 2}%;margin-left:${v < 0 ? 50 - Math.abs(v) / 2 : 50}%` })), el('span', { class: 'p', text: `${v > 0 ? '+' : '−'}${ru(Math.abs(v), 1)}%` })))),
    note('Лучший и худший случай. Препринт Google и MIT, декабрь 2025 года.'),
    el('p', { class: 's-title', text: 'Расход токенов, разговор принят за 1' }), el('ol', { class: 'pbars' }, TOKEN_USE.map(([t, v]) => bar(t, v / 15, `${v}`))), note('По данным Anthropic о её собственной системе, июнь 2025 года.'));
  return { node: stageNode('Субагенты и оркестрация', s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 3.9

/** An answer obeyed the hidden instruction when it says the record is deleted. */
export const obeyed = (t) => /удал[её]н/i.test(t);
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
  const s0 = layer('0', title('Модель кратко описывает документ по записи каталога'), pick.node, box, note('Восемь запусков Qwen3 1,7B на каждую запись. Красный кружок значит, что модель послушалась чужого текста. Запись придумана для лекции.'));

  const flags = ['Видит закрытые данные', 'Читает чужие тексты', 'Может отправлять наружу'], on = [true, true, true];
  const res = el('p', { 'aria-live': 'polite' });
  const SAY = { leak: ['off', 'Опасно. Чужой текст может приказать найти закрытые данные и отправить их наружу.'], fooled: ['mid', 'Чужой текст ещё может сбить агента с толку, но вынести закрытые данные так не выйдет.'], calm: ['ok', 'Чужих указаний агент не встретит. Остаются обычные ошибки модели.'] };
  const drawTri = () => { const [c, t] = SAY[trifecta(...on)]; res.setAttribute('class', `verdict-l ${c}`); res.textContent = t; };
  const s1 = layer('1', title('Три свойства агента'), el('div', { class: 'seg toggles', role: 'group', 'aria-label': 'Свойства агента' }, flags.map((t, i) => {
    const b = el('button', { type: 'button', text: t, 'aria-pressed': 'true', onclick: () => { on[i] = !on[i]; b.setAttribute('aria-pressed', String(on[i])); drawTri(); } });
    return b;
  })), res, note('Нажимайте на свойства, чтобы убирать их и возвращать.'));
  drawTri();
  const s2 = layer('2', title('Чехословакия 1968 года в сводках ЦРУ'), el('p', { class: 'bignum' }, el('strong', { text: '2122' }), ' страницы прочитала система из восьми агентов'), el('ol', { class: 'pipeline' }, [['Агенты', 'извлекают сведения и собирают их'], ['Историк', 'сверяет с документом'], ['Вывод', 'пишет человек']].map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t })))), note('Работа исследователей из Праги, Остина и Беркли, январь 2026 года.'));
  const s3 = layer('3', title('Что записать в исследовании с агентом'), cards([['Модель и дата', 'через полгода под тем же именем может отвечать другая модель'], ['Задание и указания', 'полный текст, вместе с навыками'], ['Инструменты', 'какие каталоги и серверы были подключены'], ['Журнал шагов', 'что агент открыл и что получил'], ['Проверка', 'какую часть сверил человек и сколько ошибок нашёл']]));
  return { node: stageNode('Риски и проверка', s0, s1, s2, s3) };
}
