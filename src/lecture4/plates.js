/** The played figures of lecture 4. Colour always means who: you, harness, model (agent), files. */
import { el, fill } from '../lecture/ui.js';
import { choice, svg, rng } from '../lecture3/helpers.js';
import { plate, player, box, blk } from './show.js';
import { PREPARE_PY, PREPARE_SAY, prepare } from './scripts.js';
import { PEOPLE_CSV, VISITS_CSV } from './project-data.js';

const CLEAN = prepare(PEOPLE_CSV, VISITS_CSV).trim().split('\n');
const COLOUR = { you: 'var(--c-you)', har: 'var(--c-har)', mod: 'var(--c-mod)', fil: 'var(--c-fil)' };
const fresh = (on) => (on ? 'fresh' : '');
const pre = (text, cls = '') => el('pre', { class: `code4 ${cls}`, text });
/** A choice above a player: picking restarts the steps. */
function versions(labels, name, make) {
  let k = 0, p = null;
  const pick = choice(labels, (i) => { k = i; if (p) p.go(0); }, name);
  p = make(() => k);
  return [pick.node, p];
}

// ---------------------------------------------------------------- 4.1 one request

const LANES = [['you', 'Вы'], ['har', 'Harness'], ['mod', 'Модель'], ['fil', 'Файлы']];
/** [from, to, words, caption, new blocks the model sees, code] */
const ASKED = [
  [0, 1, 'Открой файл vopros.txt и скажи, о чём проект', 'Вы пишете просьбу. Её получает harness, модель о ней ещё не знает.'],
  [1, 2, 'Правила, инструменты и ваша просьба', 'Harness собирает всё, что нужно модели, и отправляет ей один длинный текст.', [['har', 'Правила из AGENTS.md'], ['har', 'Список инструментов'], ['you', 'Ваша просьба']]],
  [2, 1, 'read_file("vopros.txt")', 'Модель не открыла файл, она этого не умеет. Она написала текст с просьбой. Теперь harness это вы. Решите, что ответить модели.', [['mod', 'Просьба модели открыть файл']], true],
];
const ALLOWED = [
  [1, 3, 'Открывает файл', 'Harness открывает файл на диске. Только он и трогает ваши файлы.'],
  [3, 1, 'Текст файла', 'Содержание файла возвращается к harness. Модель его ещё не видела.'],
  [1, 2, 'Вот что в файле', 'Harness дописывает текст файла к тому, что видит модель. Наша модель работает на чужом сервере, поэтому файл сейчас ушёл туда.', [['fil', 'Текст файла vopros.txt']]],
  [2, 1, 'Готовый ответ', 'Теперь модели хватает сведений. Она пишет ответ, и он тоже идёт через harness.', [['mod', 'Ответ модели']]],
  [1, 0, 'Проект о посещении музеев в Литве', 'Вы видите одну фразу, а за ней стоит восемь шагов. Вернитесь на третий шаг и попробуйте отказать.'],
];
const REFUSED = [
  [1, 2, 'Отказано', 'Файл остался закрытым. Модель получила только слово «отказано».', [['har', 'Отказ']]],
  [2, 1, 'Ответ без файла', 'Модель пишет ответ по тому, что у неё есть. Содержания файла там нет.', [['mod', 'Ответ модели']]],
  [1, 0, 'Я не смог открыть файл. Расскажите о проекте сами', 'Хороший ответ признаёт, что файла модель не видела. Плохой придумал бы содержание. Заметить это можно по шагам, обращения к файлу среди них нет.'],
];
export function requestPlate() {
  let yes = null, p = null;
  const steps = () => (yes === null ? ASKED : ASKED.concat(yes ? ALLOWED : REFUSED));
  const lanes = el('div', { class: 'lanes4' }), seen = el('div', { class: 'seen4' });
  const draw = (n, on) => {
    if (n < 3) yes = null;
    const s = steps().slice(0, n + 1);
    fill(lanes, s.map(([a, b, text, , , code], i) => {
      const lo = Math.min(a, b), hi = Math.max(a, b), pad = 50 / (hi - lo + 1);
      return el('div', { class: 'row4' }, el('div', { class: `msg4 ${b > a ? 'r' : 'l'} ${code ? 'code' : ''} ${fresh(on && i === n)}`, style: `grid-column:${lo + 1}/${hi + 2};--c:${COLOUR[LANES[a][0]]};--pad:${pad}%` }, el('span', { text }), el('i', { 'aria-hidden': 'true' })));
    }));
    fill(seen, s.flatMap((x, i) => (x[4] || []).map(([who, t]) => blk(who, t, fresh(on && i === n)))));
    return s[n][3];
  };
  const gate = (n) => (n === 2 ? [['Выполнить', () => { yes = true; p.play(3); }], ['Отказать', () => { yes = false; p.play(3); }]] : null);
  p = player({ count: () => steps().length, total: () => (yes === false ? 6 : 8), draw, gate });
  return plate('Одна просьба от начала до конца', el('div', { class: 'two4' },
    el('div', {}, el('div', { class: 'heads4' }, LANES.map(([who, t]) => el('b', { class: who, text: t }))), lanes),
    el('div', {}, el('h4', { class: 'mod', text: 'Что видит модель' }), el('p', { class: 'note', text: 'Каждый раз она читает всё это заново.' }), seen)), p.node);
}

// ---------------------------------------------------------------- 4.2 files find their folders, a new session

const PILE = [['скачанное.csv', 1], ['итог_новый.csv', 2], ['скрипт.py', 3], ['график.png', 4], ['правила.txt', 0], ['скачанное2.csv', 1], ['скрипт2.py', 3], ['отчёт.html', 4]];
const HOMES = [['AGENTS.md', 'правила проекта'], ['data/raw', 'исходные данные, менять нельзя'], ['data/clean', 'обработанные данные, их можно собрать заново'], ['code', 'программы'], ['output', 'графики и отчёт']];
export function folderPlate() {
  let sorted = false;
  const chips = PILE.map(([t]) => el('span', { class: 'chip4', text: t }));
  const pile = el('div', { class: 'pile4' }), slots = HOMES.map(() => el('div', { class: 'slot4' }));
  const say = el('p', { class: 'cap-say', 'aria-live': 'polite' });
  const go = el('button', { type: 'button', class: 'main', onclick: () => { sorted = !sorted; move(); } });
  function move() {
    const before = chips.map((c) => c.getBoundingClientRect?.());
    fill(pile, sorted ? null : chips);
    slots.forEach((s, k) => fill(s, sorted ? chips.filter((_, i) => PILE[i][1] === k) : null));
    go.textContent = sorted ? 'Смешать снова' : 'Разложить по папкам';
    say.textContent = sorted ? 'Файлы те же, но теперь место говорит, что это за файл и можно ли его менять. В проекте у файлов будут и понятные имена.' : 'Какой файл скачан, а какой посчитан, по названиям не понять. Угадайте, куда попадёт каждый, и нажмите кнопку.';
    chips.forEach((c, i) => {
      const a = before[i], b = c.getBoundingClientRect?.();
      if (a && b && a.width && c.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 700, delay: i * 50, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    });
  }
  move();
  return plate('Куча файлов и проект', pile, el('div', { class: 'homes4' }, HOMES.map(([n, t], k) => el('div', { class: 'home4' }, el('b', { text: n }), el('span', { text: t }), slots[k]))), say, el('div', { class: 'bar4' }, go));
}

const RULE = 'Файлы в data/raw не меняй';
export function sessionPlate() {
  const wins = el('div', { class: 'wins4 two' });
  const [pick, p] = versions(['Правило в сообщении', 'Правило в файле'], 'Где записано правило', (k) => player({ count: () => 5, draw: (n, on) => {
    const file = k() === 1, f = (i) => fresh(on && n === i);
    const old = [blk('you', file ? `Запиши в AGENTS.md правило. ${RULE}` : RULE, f(0)), n > 0 ? blk('mod', file ? 'Записал' : 'Хорошо, не буду', f(1)) : null];
    const now = [n === 2 ? el('p', { class: 'note', text: 'Здесь пока пусто.' }) : null, file && n > 2 ? blk('har', `AGENTS.md. ${RULE}`, f(3)) : null, n > 2 ? blk('you', 'Какие правила действуют в проекте', f(3)) : null,
      n > 3 ? blk('mod', file ? 'Файлы в data/raw менять нельзя' : 'Правил этого проекта я не вижу', f(4)) : null];
    fill(wins, box('mod', n < 2 ? 'Разговор' : 'Новый сеанс', n < 2 ? old : now, n === 2 && on ? 'wipe' : ''),
      box('fil', 'Папка проекта', [blk('fil', 'vopros.txt'), blk('fil', 'data/raw/posetiteli.csv'), file && n > 0 ? blk('fil', `AGENTS.md. ${RULE}`, f(1)) : null]));
    return [file ? 'Вы просите записать правило в файл.' : 'Вы пишете правило прямо в разговоре.', file ? 'Агент создал файл. Правило теперь лежит в папке.' : 'Пока идёт этот разговор, агент видит правило.',
      'Вы нажали «Новый сеанс». Разговор начинается с пустого места, а папка осталась прежней.', file ? 'В начале разговора harness сам показал агенту файл AGENTS.md. Потом вы задали вопрос.' : 'Вы спрашиваете о правилах. В папке их нет, и показать агенту нечего.',
      file ? 'Агент знает правило, хотя в этом разговоре вы его не писали.' : 'Правило пропало вместе с прошлым разговором. Выберите «Правило в файле» и сравните.'][n];
  } }));
  return plate('Что переживёт новый сеанс', pick, wins, p.node);
}

// ---------------------------------------------------------------- 4.3 the trail of a number

export function trailPlate() {
  const row = el('div', { class: 'trail4' });
  const cell = (who, name, text, extra, cls) => el('div', { class: `box4 ${who} ${cls}` }, el('h4', { text: name }), el('p', { class: 'big4', text }), extra);
  const lines = VISITS_CSV.trim().split('\n').slice(16, 19);
  const [pick, p] = versions(['Число из таблицы', 'Число по памяти'], 'Откуда число', (k) => player({ count: () => (k() ? 3 : 4), draw: (n, on) => {
    const f = (i) => fresh(on && n === i);
    const steps = k() ? [cell('mod', 'Ответ агента', 'около 150', null, f(0)), cell('mod', 'Модель', 'похоже на правду', el('p', { class: 'note', text: 'Она продолжила текст так, как подсказывает обучение.' }), f(1)), cell('off', 'Дальше', 'следа нет', el('p', { class: 'note', text: 'Ни файла, ни года, ни издателя.' }), f(2))]
      : [cell('mod', 'Ответ агента', '174', el('p', { class: 'note', text: 'посещения на 100 жителей, 2022 год' }), f(0)),
        cell('fil', 'data/raw/posetiteli.csv', '2022;174', el('div', {}, lines.map((l) => pre(l, l.startsWith('2022') ? 'lit' : 'dim'))), f(1)),
        cell('har', 'Источник Muzei', 'get_table', el('p', { class: 'note', text: 'Обращение к источнику видно в разговоре.' }), f(2)),
        cell('you', 'Издатель', 'S3R321', el('p', { class: 'note', text: 'Государственное агентство данных Литвы. Таблицу составили люди, у неё есть дата и определения.' }), f(3))];
    fill(row, steps.slice(0, n + 1));
    return (k() ? ['Агент назвал число сразу, без инструментов. Число здесь учебное, ваш агент мог назвать другое.', 'Делаем шаг назад. Число написала сама модель.', 'Ещё шаг назад сделать нельзя. Даже если число случайно окажется верным, проверить его нечем.']
      : ['Агент назвал число. Пойдём от него назад и спросим, откуда оно.', 'Число стоит в файле, в строке за 2022 год. Файл лежит в вашей папке, его можно открыть.', 'Файл агент получил от источника Muzei и сохранил без изменений.', 'В начале следа стоит издатель. Весь путь может повторить любой человек.'])[n];
  } }));
  return plate('Откуда взялось это число', pick, row, p.node);
}

// ---------------------------------------------------------------- 4.4 the program, line by line

const CODE = PREPARE_PY.trim().split('\n');
const YEARS = ['2020', '2021', '2022', '2023'];
export function programPlate() {
  const people = PEOPLE_CSV.trim().split('\n'), visits = VISITS_CSV.trim().split('\n');
  const first = [0, 1, 2, 3, 4], tables = el('div', { class: 'tabs4' });
  const code = el('div', { class: 'prog4' });
  const parts = PREPARE_SAY.map(([a, b], i) => el('button', { type: 'button', class: 'code4', text: CODE.slice(a - 1, b).join('\n'), 'aria-pressed': 'false', onclick: () => p.go(first[i]) }));
  fill(code, parts);
  const draw = (n, on) => {
    const part = Math.min(n, 4), year = n >= 4 && n < 8 ? YEARS[n - 4] : null;
    parts.forEach((b, i) => b.setAttribute('aria-pressed', String(i === part)));
    const line = (l, cls) => pre(l, cls);
    const used = (l) => l.includes('hotya_by_raz');
    const out = n < 3 ? [] : [CLEAN[0], ...(n === 8 ? CLEAN.slice(1) : CLEAN.filter((l) => YEARS.slice(0, Math.max(0, n - 3)).some((y) => l.startsWith(y))))];
    fill(tables,
      box('fil', 'evrostat_muzei.csv', n < 1 ? el('p', { class: 'note', text: 'Файл ещё не открыт.' }) : people.map((l, i) => line(l, i === 0 ? 'dim' : !used(l) ? 'cut' : year && l.startsWith(year) ? 'lit' : ''))),
      box('fil', 'posetiteli.csv', n < 2 ? el('p', { class: 'note', text: 'Файл ещё не открыт.' }) : [visits[0], ...visits.slice(15, 19)].map((l, i) => line(l, i === 0 ? 'dim' : year && l.startsWith(year) ? 'lit' : ''))),
      box('har', 'Новый файл muzei.csv', n < 3 ? el('p', { class: 'note', text: 'Файла ещё нет.' }) : out.map((l, i) => line(l, i === 0 ? 'dim' : `${year && l.startsWith(year) ? 'lit' : ''} ${fresh(on && i === out.length - 1)}`)), n === 8 ? 'long' : ''));
    return [...PREPARE_SAY.slice(0, 4).map((x) => x[2]),
      'Начинается повтор. За 2020 год есть посещения, а опроса о людях не было. Программа оставляет место между точками с запятой пустым.', '2021 год. Опроса снова не было, место снова пустое.', '2022 год. Опрос был, и программа ставит рядом 29,7 и 174.', '2023 год. В исходном файле стоит 199.446633743459, в новый файл программа пишет 199. Исходный файл остался прежним.', 'Так программа проходит все двадцать лет, с 2006 по 2025. Доля людей заполнена только в трёх строках.'][n];
  };
  const p = player({ count: () => 9, draw, every: 4600 });
  return plate('Что делает программа', el('div', { class: 'two4 even' }, code, tables), p.node);
}

// ---------------------------------------------------------------- 4.5 a skill is found by its description

const TASKS = [['Исправь график проекта', true], ['Нарисуй, как менялись посещения', true], ['Проверь числа в отчёте', false]];
/** The page's rough copy of the choice a model makes: by words, where the model goes by meaning. */
export function opens(description) {
  const d = String(description).toLowerCase(), graph = /график|рису|диаграмм|чарт/.test(d), all = /любо|всегда|кажд|все |всё|всех/.test(d);
  return TASKS.map(([t, own]) => (own ? graph || all : all || (graph && /отч[её]т|провер/.test(d)) || (!graph && /отч[её]т|провер|числ/.test(d))));
}
export function skillPlate() {
  const out = el('div', { class: 'found4', 'aria-live': 'polite' }), say = el('p', { class: 'cap-say', 'aria-live': 'polite' });
  const input = el('input', { type: 'text', id: 'skill-words', maxlength: '160', autocomplete: 'off', oninput: () => draw() });
  const draw = () => {
    const got = opens(input.value), right = got.filter((g, i) => g === TASKS[i][1]).length;
    fill(out, TASKS.map(([t, own], i) => el('div', { class: `ask-row ${got[i] === own ? 'ok' : 'off'}` }, blk('you', t), el('span', { class: 'go4', 'aria-hidden': 'true' }), blk(got[i] ? 'har' : 'none', got[i] ? 'Открыл grafik' : 'Навык не открыт'), el('span', { class: 'why4', text: got[i] === own ? (own ? 'Верно, это работа с графиком.' : 'Верно, здесь правила графика не нужны.') : own ? 'Правила для графика остались непрочитанными.' : 'Открыл зря, просьба о другом.' }))));
    say.textContent = right === 3 ? 'Описание работает. Навык открывается для графиков и молчит в остальных случаях.' : 'Перепишите описание. Скажите, о чём навык и когда он нужен.';
  };
  const put = (v) => el('button', { type: 'button', text: v, onclick: () => { input.value = v; draw(); } });
  input.value = 'Полезные правила'; draw();
  return plate('Найдёт ли агент ваш навык', el('label', { class: 'lab-in4', for: 'skill-words', text: 'Описание навыка grafik. Допишите его или замените своим' }), input,
    el('div', { class: 'bar4 try4' }, ['Полезные правила', 'Нужен всегда, для любой работы', 'Правила для графиков. Нужен, когда рисуют или правят график'].map(put)), out, say,
    el('p', { class: 'note', text: 'Страница ищет в описании отдельные слова. Настоящая модель сравнивает смысл, поэтому может решить иначе.' }));
}

// ---------------------------------------------------------------- 4.6 four contexts

const HELP = [
  ['Прочитай evrostat_muzei.csv. Скажи, как менялась доля людей', 'Таблица, 6 строк', 'Доля людей почти не изменилась, 30,6% и 29,7%'],
  ['Прочитай posetiteli.csv. Скажи, как менялось число посещений', 'Таблица, 20 строк', 'Посещений на 100 жителей было 88, стало 174'],
  ['Прочитай opredeleniya.md. Скажи, что посчитано', 'Определения двух таблиц', 'В одной таблице люди, в другой посещения'],
];
const WRONG = 'В 2022 году в музеях побывали 174% жителей';
export function helpersPlate(bad = false) {
  const wins = el('div', { class: 'wins4 four' });
  const draw = (n, on) => {
    const f = (i) => fresh(on && n === i), said = (i) => (bad && i === 1 ? WRONG : HELP[i][2]), red = (i) => (bad && i === 1 ? 'red' : '');
    fill(wins, box('mod', 'Главный агент', [blk('har', 'Правила из AGENTS.md'), blk('you', 'Ваш разговор о музеях, людях и посещениях'), n > 0 ? blk('mod', 'Три поручения', f(1)) : null,
      n > 2 ? HELP.map((_, i) => blk('har', said(i), `${red(i)} ${f(3)}`)) : null, n > 3 ? blk('mod', bad ? `Сводка. Доля людей почти не изменилась. ${WRONG}.` : 'Сводка. Посещений стало почти вдвое больше, а доля людей почти прежняя.', `${bad ? 'red' : ''} ${f(4)}`) : null, n > 4 ? blk('fil', 'posetiteli.csv, 2022 год, 174 посещения на 100 жителей', f(5)) : null]),
    HELP.map(([ask, read], i) => box('har', `Помощник ${i + 1}`, n < 1 ? el('p', { class: 'note', text: 'Ещё не начал.' }) : [blk('har', 'Правила из AGENTS.md', f(1)), blk('mod', ask, f(1)), n > 1 ? blk('fil', read, `tall ${f(2)}`) : null, n > 2 ? blk('mod', said(i), `${red(i)} ${f(3)}`) : null], n < 1 ? 'idle' : '')));
    return (bad ? ['Те же четыре окна. Смотрите на второго помощника.', 'Поручения написаны как в прошлый раз.', 'Каждый помощник читает свой файл.', 'Второй помощник принял посещения за людей. Главному агенту он вернул одну уверенную фразу.', 'Главный агент таблицу не открывал. Он переписал ошибку в сводку, и теперь её читаете вы.', 'Вы открыли таблицу сами. Столбец называется «посещения на 100 жителей», людей в нём нет. Никто, кроме вас, этого не проверил.']
      : ['Пока работает один агент. В его окне правила проекта и весь ваш разговор.', 'Он пишет три поручения. У каждого помощника своё окно, и вашего разговора в нём нет.', 'Помощники читают файлы одновременно. Длинные тексты остаются в их окнах.', 'Каждый возвращает короткий итог. В окно главного агента попадает только он.', 'Главный агент собирает сводку. Самих таблиц он не видел.'])[n];
  };
  const p = player({ count: () => (bad ? 6 : 5), draw, every: 4600 });
  return plate(bad ? 'Как ошибка попадает в сводку' : 'Кто что видит', wins, p.node);
}

// ---------------------------------------------------------------- 4.7 a week without you

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс', 'Пн'];
export function weekPlate() {
  const strip = el('div', { class: 'week4' }), wins = el('div', { class: 'wins4 two' });
  const [pick, p] = versions(['Полная задача', 'Неполная задача'], 'Что записано в задаче', (k) => player({ count: () => 6, draw: (n, on) => {
    const full = k() === 0, day = [-1, 0, 0, 2, 7, 7][n], f = (i) => fresh(on && n === i);
    fill(strip, DAYS.map((d, i) => el('div', { class: `day4 ${i === day ? 'now' : ''} ${i === 0 || i === 7 ? 'due' : ''}` }, el('b', { text: d }), el('span', { text: i === 0 || i === 7 ? '9.00' : '' }))));
    const task = full ? 'Проверь, что оба файла csv лежат в data/raw. Допиши одну строку с датой в output/zhurnal.txt. Ничего другого не меняй' : 'Проверь данные, как мы договорились';
    const awake = n === 1 || n === 2 || n > 3, second = n > 3;
    fill(wins, box('mod', awake ? 'Новый сеанс, понедельник' : 'Сеансов нет', !awake ? el('p', { class: 'note', text: n ? 'Задача спит.' : 'Hermes ждёт понедельника.' }) : [blk('har', task, f(second ? 4 : 1)), n === 2 || n === 5 ? blk('mod', full ? (second ? 'Файла posetiteli.csv нет. Записываю это в журнал' : 'Оба файла на месте. Записываю в журнал') : 'Я не знаю, о чём мы договорились', f(second ? 5 : 2)) : null]),
      box('fil', 'output/zhurnal.txt', full && n > 1 ? [blk('fil', '04.01 оба файла на месте', f(2)), n > 4 ? blk('fil', '11.01 нет файла posetiteli.csv', `red ${f(5)}`) : null] : el('p', { class: 'note', text: 'Записей нет.' })));
    return (full ? ['Вы создали задачу и закрыли Hermes. Дальше он работает без вас.', 'Понедельник, 9 утра. Открывается новый сеанс, и в нём есть только текст задачи.', 'Задача сделала то, что в ней написано, и добавила одну строку в журнал.', 'Всю неделю ничего не происходит. В среду кто-то случайно удалил файл с посещениями, и об этом пока никто не знает.', 'Снова понедельник. Новый сеанс не помнит прошлого.', 'Задача заметила пропажу и записала её. Чинить она ничего не стала, это решите вы.']
      : ['Вы написали задачу коротко, ведь с агентом вы всё уже обсудили.', 'Понедельник, 9 утра. Открывается новый сеанс, и в нём есть только текст задачи.', 'О чём вы договорились, новый сеанс не знает. Журнал остался пустым.', 'В среду пропал файл с посещениями. Вы думаете, что задача за этим следит.', 'Снова понедельник, и снова пустой разговор.', 'Второй понедельник прошёл зря. Сообщить об этом некому, потому что рядом никого нет.'])[n];
  }, every: 4600 }));
  return plate('Неделя без вас', pick, strip, wins, p.node);
}

// ---------------------------------------------------------------- 4.8 tickets, and where a mistake is fixed

const times = (n) => `${n} ${n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'раза' : 'раз'}`;
/** Tickets in the hands of 30 people when guests took g of 174; deal 0 gives everyone the same. */
export function dealt(g, deal) {
  const own = 174 - g, hands = Array(30).fill(1), rand = rng(deal * 7919), weights = hands.map(() => (deal ? rand() ** 1.8 + 0.04 : 1)), sum = weights.reduce((a, b) => a + b);
  for (let i = 0; i < 30; i++) hands[i] = Math.min(21, 1 + Math.floor(((own - 30) * weights[i]) / sum));
  let rest = own - hands.reduce((a, b) => a + b);
  for (let i = 0; rest > 0; i = (i + 7) % 30) if (hands[i] < 22) { hands[i]++; rest--; }
  return hands;
}
export function ticketsPlate() {
  let deal = 0, narrow = null, tickets = [];
  const pic = svg('svg', { class: 'tickets4', role: 'img', 'aria-label': 'Тридцать посетителей со стопками билетов, семьдесят человек без билетов и отдельная стопка билетов гостей' });
  const own = el('b', {}), other = el('b', {}), say = el('p', { class: 'cap-say', 'aria-live': 'polite' });
  const slide = el('input', { type: 'range', id: 'guests4', min: '0', max: '140', step: '2', value: '0', oninput: () => place() });
  function build(isNarrow) {
    narrow = isNarrow;
    pic.setAttribute('viewBox', narrow ? '0 165 380 335' : '0 125 1200 300');
    const people = Array.from({ length: 100 }, (_, i) => { const lit = i < 30, j = i - 30; return svg('circle', { cx: narrow ? (lit ? 8 + i * 12.4 : 12 + (j % 14) * 13) : lit ? 12 + i * 23 : 752 + (j % 10) * 20, cy: narrow ? (lit ? 330 : 400 + Math.floor(j / 14) * 22) : lit ? 384 : 268 + Math.floor(j / 10) * 20, r: narrow ? 4.4 : 7, class: lit ? 'lit' : 'rest' }); });
    const words = (narrow ? [[8, 360, 'you', '30 были хотя бы раз'], [8, 388, 'rest', '70 не были'], [222, 388, 'fil', 'билеты гостей']] : [[4, 415, 'you', '30 были хотя бы раз'], [745, 415, 'rest', '70 не были'], [990, 415, 'fil', 'билеты гостей']]).map(([x, y, c, t]) => svg('text', { x, y, class: c, 'font-size': narrow ? 14 : 19 }, t));
    tickets = Array.from({ length: 174 }, () => svg('rect', { width: narrow ? 9 : 18, height: narrow ? 5 : 8, rx: 1.5 }));
    fill(pic, people, words, tickets);
    place();
  }
  function place() {
    const g = Number(slide.value), hands = dealt(g, deal), step = narrow ? 6.4 : 10;
    let k = 0;
    const put = (x, y, cls) => { tickets[k].setAttribute('class', cls); tickets[k].setAttribute('style', `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`); k++; };
    hands.forEach((c, i) => { for (let j = 0; j < c; j++) put(narrow ? 3.5 + i * 12.4 : 3 + i * 23, (narrow ? 318 : 362) - j * step, 'mine'); });
    for (let j = 0; j < g; j++) put(narrow ? 222 + (j % 14) * 10.8 : 990 + (j % 10) * 21, narrow ? 400 + Math.floor(j / 14) * 8 : 384 - Math.floor(j / 10) * 12, 'guest');
    own.textContent = String(174 - g); other.textContent = String(g);
    const mean = ((174 - g) / 30).toFixed(1).replace('.', ',').replace(',0', ''), top = Math.max(...hands), low = Math.min(...hands);
    say.textContent = deal ? `Теперь один человек приходил ${times(top)}, а другой ${low === 1 ? 'только однажды' : times(low)}. Числа в таблицах остались прежними, 174 и 30. Как билеты распределились на самом деле, таблицы не говорят.`
      : g ? `Если гости взяли билетов ${g}, на каждого из 30 приходится в среднем ${mean}. Среднее меняется вместе с ползунком, а в таблицах всё те же 174 и 30.` : 'Если все билеты взяли эти 30 человек, выходит примерно по 6 на каждого. Но в музеи ходят и туристы, и дети. Подвиньте ползунок.';
  }
  build(false);
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { const w = pic.clientWidth; if (w && narrow !== w < 640) build(w < 640); }).observe(pic);
  return plate('174 посещения и 30 посетителей', pic, el('div', { class: 'nums4' }, el('div', {}, el('b', { text: '30' }), 'человек из 100 были хотя бы раз, точно 29,7%'), el('div', {}, own, 'столько билетов у этих людей'), el('div', { class: 'fil' }, other, 'столько у туристов и детей, их не опрашивали')),
    el('label', { class: 'lab-in4', for: 'guests4', text: 'Сколько билетов взяли гости' }), slide,
    el('div', { class: 'bar4' }, el('button', { type: 'button', class: 'main', text: 'Раздать билеты иначе', onclick: () => { deal++; place(); } })), say,
    el('p', { class: 'note', text: 'Рисунок условный. Доля гостей в таблице не названа, поэтому верного положения у ползунка нет.' }));
}

export function repairPlate() {
  const wins = el('div', { class: 'wins4 three' }), BAD = 'В музеях побывали 174% жителей', GOOD = 'На 100 жителей пришлось 174 посещения';
  const [pick, p] = versions(['Поправить текст', 'Дописать правило'], 'Что исправить', (k) => player({ count: () => 3, draw: (n, on) => {
    const rule = k() === 1, f = (i) => fresh(on && n === i);
    fill(wins, box('mod', 'Первый отчёт', blk('mod', !rule && n > 0 ? GOOD : BAD, !rule && n > 0 ? f(1) : 'red')),
      box('fil', 'AGENTS.md', [blk('fil', RULE), rule && n > 0 ? blk('you', 'У числа посещений пиши «посещения на 100 жителей», людьми их не называй', f(1)) : null]),
      box('mod', 'Следующий отчёт', n < 2 ? el('p', { class: 'note', text: 'Его ещё нет.' }) : blk('mod', rule ? GOOD : BAD, `${rule ? '' : 'red'} ${f(2)}`), n < 2 ? 'idle' : ''));
    return ['Вы нашли в отчёте ошибку. Посещения названы людьми.', rule ? 'Вы дописали правило, которого не хватило.' : 'Вы исправили фразу в готовом тексте. Папка с правилами не изменилась.', rule ? 'Новый отчёт агент пишет уже с этим правилом. Ошибки в нём нет, но отчёт всё равно проверяют целиком. Правило помогает, а гарантии не даёт.' : 'Агент пишет следующий отчёт. О вашей правке он не знает, и ошибка может вернуться. Выберите «Дописать правило» и сравните.'][n];
  } }));
  return plate('Что исправить, текст или правило', pick, wins, p.node);
}
