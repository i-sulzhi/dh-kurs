/**
 * Stages of lecture 3, sections 3.5-3.7. Runs of the model: runs-data.js; the MCP exchange:
 * mcp-data.js (tools/mcp/record.mjs). Numbers from papers name rows of docs/research-lecture-3.md.
 */
import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';
import { layer, title, note, ru, svg, choice, bar, stageNode, cards, said, sorter } from './helpers.js';
import { segments, visible } from './stages-a.js';

// ---------------------------------------------------------------- 3.5

/** The conversation with a tool as [who, class, text]: the description, the call, the result, the answer. */
export function toolTalk(C) {
  const users = segments(C.prompt2).filter((s) => s.kind === 'user');
  const call = /<tool_call>\s*([\s\S]*?)\s*<\/tool_call>/.exec(C.out1.text);
  const defs = /<tools>\s*(\{[\s\S]*?)\s*<\/tools>/.exec(C.prompt1);
  return [
    ['Программа описывает инструмент', 'sys', defs ? defs[1] : ''],
    ['Человек спрашивает', 'base', users[0].text],
    ['Модель пишет вызов', 'chat', call ? call[1] : visible(C.out1.text)],
    ['Программа дописывает результат', 'sys', JSON.stringify(C.results[0])],
    ['Модель отвечает', 'chat', visible(C.out2.text)],
  ];
}

/** What each entry of the conversation says, in plain words. */
export const TALK_SAY = [
  'У модели есть инструмент wikidata_search. Он ищет объекты Викиданных по названию и возвращает номер, название и описание.',
  'Человек просит найти замок и назвать номер его записи.',
  'Модель пишет название инструмента и слова для поиска, «Мирский замок». Больше она ничего не делает.',
  'Программа выполнила поиск. Нашлись две записи с одним названием, замок и памятная монета.',
  'Модель прочитала обе записи, выбрала замок и назвала его номер.',
];

/** Three questions to the folder of letters: the letter that should come first, whether the letters hold the answer, and our verdict on the saved answers (read by hand, 2026-12-22). */
export const RAG_ASKS = [
  { q: 'Кто просит прислать рукопись литовских песен?', n: 6, known: true, say: 'Ответ верный, и номер письма назван. Полного имени в письме нет, только подпись.' },
  { q: 'Какой рисунок клейма нужен автору из Кракова?', n: 3, known: true, say: 'Ответ верный. Рисунок похожего клейма из Торуни автор и просит.' },
  { q: 'Кто построил костёл, где сняли алтарную доску?', n: 3, known: false, say: 'В письмах нет ни строителя, ни года постройки. Модель ответила не на тот вопрос и выдумала время, а источником назвала настоящее письмо. К 1480 году в письме относят алтарную доску.' },
];
const stems = (t) => t.toLowerCase().match(/[а-яё]{5,}/g) || [];
/** Letters ordered by how many words of the question they share; words are compared by their first five letters, so chance matches happen. pairs = [word of the question, word of the letter]. */
export function searchLetters(q, letters) {
  const words = [...new Set(stems(q))].filter((w) => !['какой', 'нужен', 'автору', 'просит'].includes(w));
  return letters.map((l) => ({ n: l.n, pairs: words.map((w) => [w, stems(l.text).find((x) => x.slice(0, 5) === w.slice(0, 5))]).filter((p) => p[1]) })).sort((a, b) => b.pairs.length - a.pairs.length).filter((x) => x.pairs.length);
}

/** A Roman number as a year, or 0 when it is not written correctly. */
export function roman(s) {
  const t = s.trim().toUpperCase(), V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  if (!t || !/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(t)) return 0;
  return [...t].reduce((sum, c, i) => sum + (V[c] < (V[t[i + 1]] || 0) ? -V[c] : V[c]), 0);
}

export function stage35({ runs }) {
  const talk = toolTalk(runs.calls);
  const s0 = layer('0', title('Кто что делает'), sorter(['Модель', 'Программа', 'Человек'], [
    ['Решить, что для ответа нужен поиск, и написать вызов.', 0, 'Модель пишет текст вызова.'],
    ['Выполнить поиск в каталоге.', 1, 'Модель сама ничего не запускает.'],
    ['Дописать найденное в разговор.', 1, 'После этого модель прочитает результат.'],
    ['Разрешить агенту отправлять письма.', 2, 'Права даёт человек, а следит за ними программа.']], 'Кто это делает'));
  let k = 0;
  const body = el('div', { class: 'talk' }), pos = el('span', { class: 'note', 'aria-live': 'polite' });
  const prev = el('button', { type: 'button', class: 'step-btn', text: '‹', 'aria-label': 'Назад', onclick: () => { k = Math.max(0, k - 1); draw(); } });
  const next = el('button', { type: 'button', class: 'step-btn', text: '›', 'aria-label': 'Дальше', onclick: () => { k = Math.min(talk.length - 1, k + 1); draw(); } });
  function draw() {
    const [who, cls, text] = talk[k];
    const plain = k === 1 || k === 4;
    fill(body, el('p', { class: 'q', text: TALK_SAY[k] }), plain ? said(who, text, cls) : el('details', { class: 'full' }, el('summary', { text: 'Показать запись как есть' }), said(who, text, `${cls} code`)));
    pos.textContent = `Шаг ${k + 1} из ${talk.length}`;
    prev.disabled = k === 0; next.disabled = k === talk.length - 1;
  }
  draw();
  const s1 = layer('1', title('Настоящий разговор с инструментом, Qwen3 1,7B'), el('div', { class: 'stepper' }, prev, pos, next), body, note('Кнопка «Показать запись как есть» открывает то, что видит программа. Читать это не обязательно.'));

  const acts = [['Прочитать запись каталога', 'read_record("1742")', 'Чтение ничего не меняет в каталоге, поэтому его обычно разрешают заранее. Для закрытых данных и чужих текстов правила строже, о них раздел 3.9.'],
    ['Исправить дату в каталоге', 'update_record("1742", date="1568")', 'Это изменение видят все. Программа должна остановиться и спросить человека.'],
    ['Отправить письмо в другой архив', 'send_mail("archive@example.org", …)', 'Письмо нельзя вернуть. Человек читает его перед отправкой.']];
  const ask = el('div', {});
  const pick = choice(acts.map((a) => a[0]), (i) => fill(ask, el('p', { class: 'call' }, el('code', { text: acts[i][1] })), el('p', { class: `verdict-l ${i ? 'off' : 'ok'}`, text: i ? 'Нужен ответ человека' : 'Можно выполнять сразу' }), note(acts[i][2])), 'Действие агента');
  const s2 = layer('2', title('Что программа делает с вызовом'), pick.node, ask);
  const L = runs.agents.letters, found = el('div', { 'aria-live': 'polite' });
  const asks = choice(RAG_ASKS.map((x) => x.q), (i) => {
    const hits = searchLetters(RAG_ASKS[i].q, L).slice(0, 2);
    fill(found, el('p', { class: 's-title', text: 'Что программа нашла и передала модели' }),
      el('ol', { class: 'errs' }, hits.map((h) => el('li', {}, el('strong', { text: `Письмо ${h.n}. ` }), `Похожие слова, в вопросе и в письме, ${h.pairs.map(([a, b]) => `«${a}» и «${b}»`).join(', ')}.`))),
      el('div', { class: 'chat-a chat long' }, el('span', { class: 'who', text: 'Четыре ответа Qwen3 1,7B' }), runs.rag.asks[i].answers.map((a) => el('p', { text: a.text }))),
      el('p', { class: `verdict-l ${RAG_ASKS[i].known ? 'ok' : 'off'}`, text: RAG_ASKS[i].say }));
  }, 'Вопрос к папке писем');
  const s3 = layer('3', title('Поиск по папке из шести писем'), asks.node, found, note('Письма сочинены для лекции, их можно открыть в разделе 3.8. Поиск здесь простой, он ищет похожие слова и иногда находит лишнее.'));
  const val = el('p', { class: 'bignum', 'aria-live': 'polite' }), inp = el('input', { type: 'text', value: 'MDCCXLVIII', maxlength: '15', 'aria-label': 'Римская дата' });
  const conv = () => { const y = roman(inp.value); fill(val, y ? el('strong', { text: `${y}` }) : 'Это не похоже на римское число.'); };
  inp.addEventListener('input', conv); conv();
  const s4 = layer('4', title('Римскую дату переводит код'), el('label', { class: 'att-ctl' }, 'Дата', inp), val, note('Впишите другую дату с титульного листа. Код складывает значения букв и на одну и ту же дату всегда отвечает одинаково.'));
  return { node: stageNode('Как модель вызывает инструменты', s0, s1, s2, s3, s4), show(i) { if (i === 1) { k = 0; draw(); } } };
}

// ---------------------------------------------------------------- 3.6

/** The five recorded MCP messages in plain words, [method, what the program asks, what the server answers]. */
export const MCP_SAY = [
  ['server/discover', 'Что ты умеешь?', 'Я сервер памятников. У меня есть инструменты, документы и заготовки запросов.'],
  ['tools/list', 'Какие у тебя инструменты?', 'Их два. Один ищет памятник по названию, другой открывает запись по номеру. Эти описания потом прочитает модель.'],
  ['resources/read', 'Дай документ с правилами описания.', 'У каждого факта указывают номер записи, а год основания и год начала строительства пишут отдельно.'],
  ['tools/call', 'Найди «Мирский замок».', 'Нашлись две записи. Q209643 это замок на западе Беларуси, Q178128 это памятная монета.'],
  ['tools/call', 'Открой запись Q209643.', 'Мирский замок, страна Беларусь. Поле «год основания» пустое.'],
];

export function stage36({ mcp }) {
  const net = el('div', {}), count = el('p', { class: 'bignum', 'aria-live': 'polite' });
  const sl = (label, v) => el('input', { type: 'range', min: '1', max: '8', step: '1', value: String(v), 'aria-label': label });
  const a = sl('Число программ', 4), b = sl('Число каталогов', 5);
  let std = false;
  const drawNet = () => {
    const m = Number(a.value), n = Number(b.value), W = 320, H = 170, y = (i, k) => H * (i + 0.5) / k;
    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'mxn', role: 'img', 'aria-label': `Программы, ${m}, и каталоги, ${n}` });
    for (let i = 0; i < m; i++) {
      if (std) g.append(svg('line', { x1: 40, y1: y(i, m), x2: 148, y2: H / 2 }));
      else for (let j = 0; j < n; j++) g.append(svg('line', { x1: 40, y1: y(i, m), x2: 280, y2: y(j, n) }));
    }
    if (std) {
      for (let j = 0; j < n; j++) g.append(svg('line', { x1: 172, y1: H / 2, x2: 280, y2: y(j, n) }));
      g.append(svg('rect', { x: 138, y: H / 2 - 16, width: 44, height: 32, class: 'hub' }), svg('text', { x: 160, y: H / 2 + 4, 'text-anchor': 'middle', class: 'hub-t' }, 'MCP'));
    }
    for (let i = 0; i < m; i++) g.append(svg('circle', { cx: 40, cy: y(i, m), r: 6, class: 'pr' }));
    for (let j = 0; j < n; j++) g.append(svg('rect', { x: 274, y: y(j, n) - 6, width: 12, height: 12, class: 'ct' }));
    fill(net, g);
    const c = std ? m + n : m * n, word = plural(c, 'подключение', 'подключения', 'подключений');
    fill(count, el('strong', { text: `${c}` }), std ? ` ${word}, по одному на программу и на каталог` : ` ${word}, своё для каждой пары`);
  };
  a.addEventListener('input', drawNet); b.addEventListener('input', drawNet);
  const mode = choice(['Без стандарта', 'С MCP'], (i) => { std = i === 1; drawNet(); }, 'Способ подключения');
  const s0 = layer('0', title('Сколько подключений нужно написать'), mode.node, net, count, el('label', { class: 'att-ctl' }, 'Программы', a), el('label', { class: 'att-ctl' }, 'Каталоги', b), note('Кружки слева это программы с моделью, квадраты справа каталоги.'));

  const s1 = layer('1', title('Кто участвует в разговоре по MCP'), el('div', { class: 'mcp-map' },
    el('div', { class: 'host' }, el('strong', { text: 'Программа с моделью' }), el('span', { text: 'в ней работаете вы' }), el('div', { class: 'cl' }, ['Разъём 1', 'Разъём 2'].map((t) => el('i', { text: t })))),
    el('div', { class: 'wire' }, el('span', { text: '⇄' }), el('span', { text: '⇄' })),
    el('div', { class: 'servers' }, el('div', {}, el('strong', { text: 'Сервер музея' }), el('span', { text: 'каталог' })), el('div', {}, el('strong', { text: 'Сервер архива' }), el('span', { text: 'описи и сканы' })))),
  note('Каждый каталог подключён через свой разъём. Серверы не видят ни друг друга, ни всего вашего разговора.'));

  const M = mcp.log;
  const view = el('div', {});
  const clean = (o) => { const { _meta, ...rest } = o; return rest; };
  const showMsg = (i) => {
    const { request: q, response: r } = M[i];
    const res = r.result.content ? r.result.content[0].text : JSON.stringify(clean(r.result), null, 1);
    fill(view, said('Программа серверу', MCP_SAY[i][1], 'base'), said('Сервер программе', MCP_SAY[i][2], 'sys'),
      el('details', { class: 'full' }, el('summary', { text: 'Показать запись как есть' }), said('Программа серверу', `${q.method}\n${JSON.stringify(clean(q.params))}`, 'base code'), said('Сервер программе', res, 'sys code')));
  };
  const msgs = choice(M.map((_, i) => `${i + 1}`), showMsg, 'Сообщения');
  const s2 = layer('2', title('Пять запросов к нашему серверу и его ответы'), msgs.node, view, note('Ответы пересказаны простыми словами. Под кнопкой лежит настоящая запись, читать её не обязательно.'));
  const s3 = layer('3', title('Что может предложить сервер музея'), sorter(['Инструмент', 'Документ', 'Готовая просьба'], [
    ['Поиск по каталогу. Модель вызывает его, когда он нужен для ответа.', 0, 'Инструментами распоряжается модель.'],
    ['Правила описания. Программа добавляет этот документ в разговор.', 1, 'Документы добавляет программа.'],
    ['Кнопка «Описать памятник» с готовым заданием.', 2, 'Готовую просьбу выбирает человек.'],
    ['Запись новой строки в черновую таблицу.', 0, 'Это действие, поэтому его тоже вызывает модель, а разрешает человек.']], 'Чем это будет для сервера'));
  const s4 = layer('4', title('Что спросить о чужом сервере'), cards([['Кто его написал', 'имя сервера никто не проверяет, посмотрите на автора и его сайт'], ['Что он может менять', 'для поиска хватает права читать'], ['Где он работает', 'чужой компьютер получает ваши запросы, а программа на вашем может читать ваши файлы'], ['Какие записи он отдаёт', 'лицензию и номер записи показывает не каждый сервер']]));
  return { node: stageNode('Стандарт MCP', s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 3.7

/** The work of the example in 3.7, thousands of tokens each step adds to the window (invented round numbers). */
export const DAY = [['Указания и задача', 5], ['Опись фонда', 25], ['Письма 1–20', 40], ['Письма 21–40', 40], ['Каталог музея', 30], ['Письма 41–60', 40], ['Письма 61–80', 40], ['Черновик таблицы', 15]];
export const WINDOW_K = 200, SUMMARY_K = 10;
/** The window after every step; with compaction the talk is folded to a summary of 10 and the instructions are read again when the next step would pass the limit. */
export function fillWindow(limit, compact, day = DAY) {
  let used = 0;
  return day.map(([name, k]) => {
    const folded = compact && used + k > limit;
    if (folded) used = SUMMARY_K + day[0][1];
    used += k;
    return { name, k, used, folded, over: used > limit };
  });
}
/** Skills: tokens in the window when all texts are loaded, and when only the descriptions are. */
export const SKILL = { short: 100, full: 4000 };
export const skillLoad = (n, used) => ({ all: n * SKILL.full, lazy: n * SKILL.short + used * SKILL.full });

/** The parts of an agent, [name, what it is, how it looks in an agent that describes postcards]; the instructions come first. */
export const PARTS_OF_AGENT = [
  ['Указания', 'Обычный текстовый файл, который агент читает в начале каждой сессии. Его часто называют AGENTS.md или CLAUDE.md.', [
    'Опиши открытки из папки «сканы» и заполни черновую таблицу.',
    'Поля таблицы. Надпись буква в букву, место по современному названию, год, техника печати, издатель, номер скана.',
    'Пиши только то, что видно на скане или есть в каталоге. Если сведения нет, пиши «не установлено».',
    'Основной каталог не меняй, писем не отправляй.',
    'Спроси меня, если в каталоге нашлись два похожих предмета или дата читается неуверенно.']],
  ['Модель', 'Пишет ответы и вызовы. Её можно заменить, остальное сохранится.', ['Модель, которая умеет читать изображения. Уровень усилий средний, о нём раздел 3.4.']],
  ['Инструменты', 'Всё, что программа делает по просьбе модели.', ['Открыть скан. Найти предмет в каталоге музея. Записать строку в черновую таблицу.']],
  ['Навыки', 'Папки с описанием, как делать одну работу.', ['Как определить технику печати. Как записывать названия мест, которые менялись.']],
  ['Память', 'Заметки, которые агент пишет себе и читает в другой день.', ['«Издателя на обороте серии 12 подтвердил хранитель, больше не спрашивать».']],
  ['Разрешения', 'Что можно делать сразу, о чём спросить, что запрещено. За этим следит программа, поэтому уговорить её словами нельзя.', ['Читать сканы и каталог можно сразу. Писать только в черновую таблицу. Почта отключена.']],
  ['Журнал', 'Запись всех шагов. По ней работу можно проверить.', ['Скан 014 открыт, в каталоге найдено 2 предмета, задан вопрос человеку.']],
];

export function stage37({ runs }) {
  const det = el('div', { class: 'detail', 'aria-live': 'polite' });
  const pick = choice(PARTS_OF_AGENT.map((p) => p[0]), (i) => {
    const [, what, sample] = PARTS_OF_AGENT[i];
    fill(det, el('p', { class: 'q', text: what }), el('div', { class: 'chat-a sys long' }, el('span', { class: 'who', text: 'У агента для открыток' }), sample.map((t) => el('p', { text: t }))));
  }, 'Части агента');
  const s0 = layer('0', title('Агент, который описывает открытки'), pick.node, det, note('Нажмите на часть, чтобы прочитать о ней. Агент придуман для примера.'));

  const st = runs.agents.one.steps, max = Math.max(...st.map((s) => s.tokensIn)), sum = st.reduce((x, s) => x + s.tokensIn, 0);
  const what = (s) => (s.calls.length ? `${s.calls.length} ${plural(s.calls.length, 'вызов', 'вызова', 'вызовов')} инструмента` : 'письма прочитаны, ответ');
  const s1 = layer('1', title('Сколько токенов модель читает на каждом шаге'),
    el('ol', { class: 'pbars' }, st.map((s, i) => bar(`${i + 1}. ${what(s)}`, s.tokensIn / max, ru(s.tokensIn)))),
    note(`Это агент, который читал папку из шести писем, подробнее о нём в разделе 3.8. На втором шаге он заново прочитал первые ${ru(st[0].tokensIn)} ${plural(st[0].tokensIn, 'токен', 'токена', 'токенов')} и ещё сами письма. Всего получилось ${ru(sum)}.`));

  const win = el('div', {});
  const fold = choice(['Без сжатия', 'Со сжатием'], (i) => {
    const rows = fillWindow(WINDOW_K, i === 1), over = rows.some((r) => r.over), top = Math.max(WINDOW_K, ...rows.map((r) => r.used));
    fill(win, el('ol', { class: 'pbars win' }, rows.map((r) => bar(r.folded ? `сжато, затем ${r.name.toLowerCase()}` : r.name, r.used / top, `${r.used}`, r.over ? 'wrong' : r.folded ? 'right' : ''))),
      el('p', { class: `verdict-l ${over ? 'off' : 'ok'}`, text: over ? 'Окно закончилось раньше, чем работа.' : 'Работа продолжается, но подробности первых писем остались только в пересказе.' }));
  }, 'Окно контекста');
  const s2 = layer('2', title('Сколько всего накопилось в окне после каждого шага, тысяч токенов'), fold.node, win, note('В это окно помещается 200 тысяч токенов. Красная полоса значит, что места не хватило. Опись это список документов архива. Числа придуманы для примера, у многих новых моделей окно больше.'));

  const n = el('input', { type: 'range', min: '5', max: '60', step: '5', value: '30', 'aria-label': 'Сколько навыков установлено' });
  const sk = el('div', { 'aria-live': 'polite' });
  const drawSk = () => {
    const c = Number(n.value), l = skillLoad(c, 1), top = 60 * SKILL.full;
    fill(sk, el('p', { class: 'q', text: `${plural(c, 'Установлен', 'Установлено', 'Установлено')} ${c} ${plural(c, 'навык', 'навыка', 'навыков')}, для задачи нужен один` }), el('ol', { class: 'pbars' }, bar('все тексты сразу', l.all / top, ru(l.all)), bar('описания и один текст', l.lazy / top, ru(l.lazy))));
  };
  n.addEventListener('input', drawSk); drawSk();
  const s3 = layer('3', title('Сколько токенов занимают навыки'), el('pre', { class: 'result', text: 'opisanie-otkrytki/\n  SKILL.md      как описывать открытку\n  primery.md    три готовых описания\n  slovar.csv    названия техник печати' }), el('label', { class: 'att-ctl' }, 'Навыки', n), sk, note('Числа взяты для примера. Чем меньше лишнего в окне, тем легче модели найти нужное.'));
  const s4 = layer('4', title('Что остаётся на завтра'), sorter(['Сохранится', 'Исчезнет'], [
    ['Черновая таблица с описаниями.', 0, 'Это файл, его видит и человек.'],
    ['Ваша просьба в чате писать годы через тире, которую никто не записал.', 1, 'Она была только в окне. Некоторые программы сохраняют такие просьбы сами, но надёжнее записать её в файл указаний.'],
    ['Заметка агента «серия 12 проверена».', 0, 'Заметки лежат в файле, их стоит перечитывать и исправлять.'],
    ['Содержание сканов, которые агент сегодня прочитал.', 1, 'Завтра их придётся открыть снова или взять сведения из таблицы.']], 'Что останется на завтра'));
  const s5 = layer('5', title('Первая проба за пять шагов'), el('ol', { class: 'errs' }, [
    ['Соберите папку.', 'Десять сканов со свободной лицензией и таблица с пустыми полями.'],
    ['Напишите указания.', 'Возьмите наш образец с первого рисунка раздела и уберите слова о каталоге, в пробной папке его нет. Сохраните файл в той же папке под именем AGENTS.md или CLAUDE.md.'],
    ['Откройте папку в программе.', 'Программу сначала установите по инструкции на сайте компании. Оставьте настройку, при которой она спрашивает перед каждым изменением, и соглашайтесь только на запись в таблицу.'],
    ['Попросите описать три скана.', 'Прочитайте журнал и посмотрите, что агент открывал.'],
    ['Сверьте три описания со сканами.', 'Исправьте указания и только потом поручайте остальные семь.']].map(([h, t]) => el('li', {}, el('strong', { text: `${h} ` }), t))));
  return { node: stageNode('Устройство агента', s0, s1, s2, s3, s4, s5) };
}
