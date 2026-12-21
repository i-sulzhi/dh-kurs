/**
 * Stages of lecture 3, sections 3.5-3.7. Runs of the model: runs-data.js; the MCP exchange:
 * mcp-data.js (tools/mcp/record.mjs). Numbers from papers name rows of docs/research-lecture-3.md.
 */
import { el, fill } from '../lecture/ui.js';
import { plural } from '../i18n/ru.js';
import { layer, title, note, ru, svg, choice, bar, stageNode, cards, said } from './helpers.js';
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

export function stage35({ runs }) {
  const talk = toolTalk(runs.calls);
  const s0 = layer('0', title('Кто что делает'), cards([['Модель', 'решает, какой инструмент нужен, и пишет текст вызова'], ['Программа', 'выполняет вызов и дописывает результат в разговор'], ['Человек', 'решает, какие инструменты дать и что разрешить']]),
    note('Программу вокруг модели по-английски называют harness, упряжь.'));
  let k = 0;
  const body = el('div', { class: 'talk' }), pos = el('span', { class: 'note', 'aria-live': 'polite' });
  const prev = el('button', { type: 'button', class: 'step-btn', text: '‹', 'aria-label': 'Назад', onclick: () => { k = Math.max(0, k - 1); draw(); } });
  const next = el('button', { type: 'button', class: 'step-btn', text: '›', 'aria-label': 'Дальше', onclick: () => { k = Math.min(talk.length - 1, k + 1); draw(); } });
  function draw() {
    const [who, cls, text] = talk[k];
    fill(body, said(who, text, `${cls}${k === 1 || k === 4 ? '' : ' code'}`));
    pos.textContent = `Запись ${k + 1} из ${talk.length}`;
    prev.disabled = k === 0; next.disabled = k === talk.length - 1;
  }
  draw();
  const s1 = layer('1', title('Настоящий вызов, запись Qwen3 1,7B'), el('div', { class: 'stepper' }, prev, pos, next), body);

  const acts = [['Прочитать запись каталога', 'read_record("1742")', 'Чтение ничего не меняет. Такое обычно разрешают заранее.'],
    ['Исправить дату в каталоге', 'update_record("1742", date="1549")', 'Это изменение видят все. Программа должна остановиться и спросить человека.'],
    ['Отправить письмо в другой архив', 'send_mail("archive@example.org", …)', 'Письмо нельзя вернуть. Человек читает его перед отправкой.']];
  const ask = el('div', {});
  const pick = choice(acts.map((a) => a[0]), (i) => fill(ask, el('p', { class: 'call' }, el('code', { text: acts[i][1] })), el('p', { class: `verdict-l ${i ? 'off' : 'ok'}`, text: i ? 'Нужен ответ человека' : 'Можно выполнять сразу' }), note(acts[i][2])), 'Действие агента');
  const s2 = layer('2', title('Что программа делает с вызовом'), pick.node, ask);
  const s3 = layer('3', title('Чем пользуются модели в 2026 году'), cards([['Поиск', 'находит страницы и отдаёт модели их текст'], ['Файлы', 'читает и меняет документы в папке'], ['Код', 'модель пишет программу, и та считает точно'], ['Компьютер', 'модель смотрит на снимок экрана, двигает мышь и печатает'], ['Каталоги и базы', 'подключаются через MCP, о нём следующий раздел']]));
  return { node: stageNode('Как модель вызывает инструменты', s0, s1, s2, s3), show(i) { if (i === 1) { k = 0; draw(); } } };
}

// ---------------------------------------------------------------- 3.6

/** What each recorded MCP message is for. */
export const MCP_SAY = {
  'server/discover': 'Программа спрашивает, что сервер умеет.',
  'tools/list': 'Программа просит список инструментов. Эти описания потом прочитает модель.',
  'resources/read': 'Программа берёт документ, правила описания.',
  'tools/call': 'Программа передаёт серверу вызов инструмента.',
};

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
    el('div', { class: 'host' }, el('strong', { text: 'Программа с моделью' }), el('span', { text: 'например чат или редактор' }), el('div', { class: 'cl' }, ['Клиент 1', 'Клиент 2'].map((t) => el('i', { text: t })))),
    el('div', { class: 'wire' }, el('span', { text: '⇄' }), el('span', { text: '⇄' })),
    el('div', { class: 'servers' }, el('div', {}, el('strong', { text: 'Сервер музея' }), el('span', { text: 'каталог' })), el('div', {}, el('strong', { text: 'Сервер архива' }), el('span', { text: 'описи и сканы' })))),
  note('Программа держит для каждого сервера отдельного клиента. Серверы не видят ни друг друга, ни всего разговора.'));

  const M = mcp.log;
  const view = el('div', {});
  const clean = (o) => { const { _meta, ...rest } = o; return rest; };
  const showMsg = (i) => {
    const { request: q, response: r } = M[i];
    const res = r.result.content ? r.result.content[0].text : JSON.stringify(clean(r.result), null, 1);
    fill(view, el('p', { class: 'q', text: MCP_SAY[q.method] }), said('Программа серверу', `${q.method}\n${JSON.stringify(clean(q.params))}`, 'base code'), said('Сервер программе', res, 'sys code'));
  };
  const msgs = choice(M.map((_, i) => `${i + 1}`), showMsg, 'Сообщения');
  const s2 = layer('2', title('Пять сообщений нашего сервера'), msgs.node, view, note('Мы написали маленький учебный сервер к Викиданным по стандарту от 28 июля 2026 года. Вызовы для записи составили мы сами, модель в ней не участвовала. Служебные поля с версией стандарта здесь скрыты.'));
  const s3 = layer('3', title('Что может предложить сервер музея'), cards([['Инструменты', 'действия, которые выбирает модель, например поиск по каталогу'], ['Ресурсы', 'документы, которые подключает программа, например правила описания'], ['Заготовки запросов', 'готовые задания, которые выбирает человек, например «описать памятник»']]));
  const s4 = layer('4', title('Что спросить о чужом сервере'), cards([['Кто его написал', 'название сервер сообщает о себе сам, стандарт его не проверяет'], ['Что он может менять', 'для поиска хватает права читать'], ['Куда уходят данные', 'запросы видит владелец сервера'], ['Какие записи он отдаёт', 'лицензию и номер записи показывает не каждый сервер']]));
  return { node: stageNode('Стандарт MCP', s0, s1, s2, s3, s4) };
}

// ---------------------------------------------------------------- 3.7

/** The work of the example in 3.7, thousands of tokens each step adds to the window (invented round numbers). */
export const DAY = [['Указания и задача', 5], ['Опись фонда', 25], ['Письма 1–20', 40], ['Письма 21–40', 40], ['Каталог музея', 30], ['Письма 41–60', 40], ['Письма 61–80', 40], ['Черновик таблицы', 15]];
export const WINDOW_K = 200;
/** The window after every step; with compaction the talk is folded to 10 when the next step would pass the limit. */
export function fillWindow(limit, compact, day = DAY) {
  let used = 0;
  return day.map(([name, k]) => {
    const folded = compact && used + k > limit;
    if (folded) used = 10;
    used += k;
    return { name, k, used, folded, over: used > limit };
  });
}
/** Skills: tokens in the window when all texts are loaded, and when only the descriptions are. */
export const SKILL = { short: 100, full: 4000 };
export const skillLoad = (n, used) => ({ all: n * SKILL.full, lazy: n * SKILL.short + used * SKILL.full });

export function stage37({ runs }) {
  const parts = [['Модель', 'Пишет ответы и вызовы. Её можно заменить, остальное сохранится.'], ['Указания', 'Файл с правилами проекта. Агент читает его в начале каждой сессии. Такой файл часто называют AGENTS.md или CLAUDE.md.'], ['Инструменты', 'Поиск, файлы, код, серверы MCP.'], ['Навыки', 'Папки с описанием, как делать одну работу, например как описывать открытку.'], ['Память', 'Заметки, которые агент пишет себе и читает в другой день.'], ['Разрешения', 'Что можно делать сразу, о чём спросить, что запрещено. За этим следит программа.'], ['Журнал', 'Запись всех шагов. По ней работу можно проверить.']];
  const det = el('p', { class: 'chat-q detail', 'aria-live': 'polite' });
  const pick = choice(parts.map((p) => p[0]), (i) => { det.textContent = parts[i][1]; }, 'Части агента');
  const s0 = layer('0', title('Из чего собран агент'), pick.node, det, note('Нажмите на часть, чтобы прочитать о ней.'));

  const st = runs.agents.one.steps, max = Math.max(...st.map((s) => s.tokensIn)), sum = st.reduce((x, s) => x + s.tokensIn, 0);
  const what = (s) => (s.calls.length ? `${s.calls.length} ${plural(s.calls.length, 'вызов', 'вызова', 'вызовов')} инструмента` : 'письма прочитаны, ответ');
  const s1 = layer('1', title('Сколько токенов модель читает на каждом шаге'),
    el('ol', { class: 'pbars' }, st.map((s, i) => bar(`${i + 1}. ${what(s)}`, s.tokensIn / max, ru(s.tokensIn)))),
    note(`Запись агента на Qwen3 1,7B. Он читал папку из шести учебных писем, подробнее о нём в разделе 3.8. Всего за ${st.length} ${plural(st.length, 'шаг', 'шага', 'шагов')} модель прочитала ${ru(sum)} ${plural(sum, 'токен', 'токена', 'токенов')}, потому что каждый раз начинала с начала.`));

  const win = el('div', {});
  const fold = choice(['Без сжатия', 'Со сжатием'], (i) => {
    const rows = fillWindow(WINDOW_K, i === 1), over = rows.some((r) => r.over), top = Math.max(WINDOW_K, ...rows.map((r) => r.used));
    fill(win, el('ol', { class: 'pbars win' }, rows.map((r) => bar(r.folded ? `сжато, затем ${r.name.toLowerCase()}` : r.name, r.used / top, `${r.used}`, r.over ? 'wrong' : r.folded ? 'right' : ''))),
      el('p', { class: `verdict-l ${over ? 'off' : 'ok'}`, text: over ? 'Окно закончилось раньше, чем работа.' : 'Работа продолжается, но подробности первых писем остались только в пересказе.' }));
  }, 'Окно контекста');
  const s2 = layer('2', title('Окно на 200 тысяч токенов, занято тысяч'), fold.node, win, note('Числа придуманы для примера. Пересказ занимает 10 тысяч токенов.'));

  const n = el('input', { type: 'range', min: '5', max: '60', step: '5', value: '30', 'aria-label': 'Сколько навыков установлено' });
  const sk = el('div', { 'aria-live': 'polite' });
  const drawSk = () => {
    const c = Number(n.value), l = skillLoad(c, 1), top = 60 * SKILL.full;
    fill(sk, el('p', { class: 'q', text: `${plural(c, 'Установлен', 'Установлено', 'Установлено')} ${c} ${plural(c, 'навык', 'навыка', 'навыков')}, для задачи нужен один` }), el('ol', { class: 'pbars' }, bar('все тексты сразу', l.all / top, ru(l.all)), bar('описания и один текст', l.lazy / top, ru(l.lazy))));
  };
  n.addEventListener('input', drawSk); drawSk();
  const s3 = layer('3', title('Сколько токенов занимают навыки'), el('pre', { class: 'result', text: 'opisanie-otkrytki/\n  SKILL.md      как описывать открытку\n  primery.md    три готовых описания\n  slovar.csv    названия техник печати' }), el('label', { class: 'att-ctl' }, 'Навыки', n), sk, note('Для расчёта взяты 100 токенов на описание и 4000 на полный текст навыка.'));
  const s4 = layer('4', title('Что остаётся на завтра'), cards([['Окно контекста', 'исчезает вместе с разговором'], ['Файлы работы', 'остаются, их видит и человек'], ['Заметки агента', 'остаются, их стоит перечитывать и исправлять'], ['Указания проекта', 'остаются, их пишет человек']]));
  return { node: stageNode('Устройство агента', s0, s1, s2, s3, s4) };
}
