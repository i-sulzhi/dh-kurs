/**
 * Figures of lecture 4, one for every paragraph (show.js puts them together). The played ones are
 * in plates.js. The practice is in worksheet.js (Hermes) and lab-view.js (the teaching sandbox).
 */
import { el, fill } from '../lecture/ui.js';
import { note, choice, cards, sorter } from '../lecture3/helpers.js';
import { prepare, chart } from './scripts.js';
import { PEOPLE_CSV, VISITS_CSV } from './project-data.js';
import { SKILL_RULES, skillMd } from './lab.js';
import { picture } from './lab-view.js';
import { START, CONNECTORS } from './shots.js';
import { side, wide } from './show.js';
import { requestPlate, folderPlate, sessionPlate, trailPlate, programPlate, skillPlate, helpersPlate, weekPlate, ticketsPlate, repairPlate } from './plates.js';

const list = (items, cls = 'errs', tag = 'ol') => el(tag, { class: cls }, items.map((t) => el('li', { text: t })));
const table = (head, rows) => el('table', { class: 'facts' }, el('thead', {}, el('tr', {}, head.map((t) => el('th', { text: t })))), el('tbody', {}, rows.map((r) => el('tr', {}, r.map((t, i) => el(i ? 'td' : 'th', { text: t }))))));
/** A screenshot keeps a readable size; on a narrow screen it scrolls sideways inside its frame. */
const shot = (src, alt) => el('div', { class: 'shot-box4', tabindex: '0', role: 'region', 'aria-label': 'Снимок окна, его можно прокрутить вбок' }, el('img', { class: 'shot4', src, alt, width: '1280', height: '810' }));

// ---------------------------------------------------------------- 4.1

/** Parts of the harness: [name, what it does, where the student meets it]. */
export const HARNESS = [
  ['Инструменты', 'Открыть файл, запустить программу, найти страницу. Модель просит, а harness выполняет.', '4.1'],
  ['Указания', 'Правила проекта из файла AGENTS.md. Harness показывает их модели в начале разговора.', '4.2'],
  ['Подключения', 'Действия с чужими данными по стандарту MCP.', '4.3'],
  ['Навыки', 'Инструкции для отдельных видов работы. Модель открывает их, когда они нужны.', '4.5'],
  ['Помощники', 'Другие агенты, которым можно поручить часть работы.', '4.6'],
  ['Расписание', 'Просьбы, которые выполняются в назначенное время.', '4.7'],
  ['Плагины', 'Дополнения с новыми возможностями.', '4.7'],
  ['Разрешения', 'Harness останавливает опасный шаг и спрашивает вас.', '4.2'],
];
export function stage41() {
  const say = el('p', { class: 'q', 'aria-live': 'polite', text: 'Нажмите на любую часть.' });
  const btns = HARNESS.map(([n, what, where]) => el('button', { type: 'button', text: n, 'aria-pressed': 'false', onclick: (e) => { btns.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); say.textContent = `${what} Раздел ${where}.`; } }));
  return [requestPlate(),
    side('Модель и harness', el('div', { class: 'har4' }, el('div', { class: 'core4' }, el('strong', { text: 'Модель' }), el('span', { text: 'читает и пишет текст' })), el('div', { class: 'ring4' }, btns)), say),
    side('Куда уходит ваш текст', el('ol', { class: 'route4' }, [['Ваш браузер', 'Эта страница и окно Hermes'], ['Компьютер преподавателя', 'Hermes и папка проекта, у каждого студента отдельно'], ['Серверы DeepSeek', 'Модель. Сюда приходят ваши сообщения и прочитанные файлы']].map(([h, t]) => el('li', {}, el('strong', { text: h }), el('span', { text: t })))), note('Песочница закрыта от чужих папок. После занятия её удалят.')),
    wide('Окно Hermes', shot(START, 'Окно Hermes. Слева пункты «Новый сеанс», «Возможности» и «Запланированные задачи», внизу поле для сообщения'))];
}

// ---------------------------------------------------------------- 4.2

export function stage42() {
  return [folderPlate(), side('Какое правило поможет агенту', sorter(['Поможет', 'Слишком общее'], [
    ['Файлы в data/raw не меняй', 0, 'Понятно, что запрещено и где.'],
    ['Работай качественно', 1, 'Агент не узнает из этих слов, что делать иначе.'],
    ['Будь внимателен', 1, 'Проверить это нельзя.'],
    ['У каждого числа называй год и источник', 0, 'Это легко проверить в готовом тексте.'],
  ], 'Правила')), sessionPlate()];
}

// ---------------------------------------------------------------- 4.3

/** The three actions of lab/mcp/muzei.py; test/lecture-4.mjs compares the names. */
export const MCP_TOOLS = [['list_tables', 'показать, какие таблицы есть'], ['get_table', 'получить таблицу целиком'], ['get_definition', 'узнать, что в таблице посчитано']];

const REPLIES = [
  'evrostat_muzei   доля жителей от 16 лет\nposetiteli       посещения музеев на 100 жителей',
  `${VISITS_CSV.trim().split('\n').slice(0, 4).join('\n')}\n…\n${VISITS_CSV.trim().split('\n').slice(-4).join('\n')}`,
  'Число посещений музеев за год на 100 жителей Литвы.\nОдин человек может прийти несколько раз, и каждый приход считается отдельно.\nИздатель. Государственное агентство данных Литвы, S3R321.'];
export function stage43() {
  const out = el('div', { 'aria-live': 'polite' });
  const pick = choice(MCP_TOOLS.map((t) => t[0]), (i) => fill(out, el('p', { class: 'q', text: `Агент просит ${MCP_TOOLS[i][1]}. Источник отвечает.` }), el('pre', { class: 'code4 reply4', text: REPLIES[i] })), 'Действия источника');
  return [trailPlate(), side('Спросите источник Muzei сами', pick.node, out, note('Изменить таблицы через этот источник нельзя.')),
    side('Что подключить к проекту о музеях', sorter(['Подключить', 'Не нужно'], [
      ['Личную почту', 1, 'Для вопроса о музеях письма не нужны.'],
      ['Открытые таблицы статистики', 0, 'Они нужны для вопроса проекта, и ваших данных в них нет.'],
      ['Весь личный диск', 1, 'Нужные файлы лучше скопировать в папку проекта.'],
    ], 'Подключения')),
    wide('Страница подключений', shot(CONNECTORS, 'Страница «Возможности», вкладка Connectors. Источник Muzei включён'))];
}

// ---------------------------------------------------------------- 4.4

const CLEAN = prepare(PEOPLE_CSV, VISITS_CSV);
export function stage44() {
  const rows = CLEAN.trim().split('\n').slice(1).map((l) => l.split(';')), say = el('p', { class: 'q', 'aria-live': 'polite', text: 'Нажмите на любой год.' });
  const years = rows.map(([y, a, b]) => el('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `${y} год, ${a ? 'есть оба числа' : 'нет доли людей'}`, onclick: (e) => { years.forEach((x) => x.setAttribute('aria-pressed', String(x === e.currentTarget))); say.textContent = a ? `${y} год. Доля людей ${a.replace('.', ',')}%, посещений на 100 жителей ${b}. Сверьте оба числа с исходными файлами.` : `${y} год. Посещений на 100 жителей ${b}. Доли людей нет, потому что опроса в этот год не было.`; } },
    el('span', { text: y }), el('i', { class: a ? 'has' : '' }), el('i', { class: 'has' })));
  return [side('Два способа собрать таблицу', table(['', 'Модель пишет числа сама', 'Модель пишет программу'], [['Ошибка', 'может быть в любой строке', 'видна в тексте программы'], ['Повторить', 'ответ может измениться', 'получится то же самое'], ['Новые данные', 'всё сначала', 'запустить ещё раз']])),
    programPlate(),
    side('Двадцать лет и пустые места', el('div', { class: 'years4' }, years), el('p', { class: 'note', text: 'Верхний квадрат это доля людей, нижний это посещения. Пустой квадрат значит, что числа нет.' }), say)];
}

// ---------------------------------------------------------------- 4.5

export function stage45() {
  const on = SKILL_RULES.map(() => false), out = el('div', {});
  const draw = () => fill(out, picture(chart(CLEAN, Object.fromEntries(SKILL_RULES.map(([id], i) => [id, on[i]]))), 'График о музеях Литвы по выбранным правилам'));
  const names = ['Своя шкала', 'Вывод в заголовке', 'Единицы', 'Источники'];
  const seg = el('div', { class: 'seg toggles', role: 'group', 'aria-label': 'Правила графика' }, names.map((n, i) => { const b = el('button', { type: 'button', text: n, 'aria-pressed': 'false', onclick: () => { on[i] = !on[i]; b.setAttribute('aria-pressed', String(on[i])); draw(); } }); return b; }));
  draw();
  return [wide('Один график, четыре правила', seg, out),
    side('Файл SKILL.md', el('pre', { class: 'code4', text: skillMd('Правила для графиков. Нужен, когда рисуют или правят график.', SKILL_RULES.map((r) => r[0])) }), cards([['name', 'имя, по нему навык вызывают командой /grafik'], ['description', 'когда навык нужен'], ['Текст ниже', 'что делать по шагам']])),
    skillPlate(),
    side('Куда записать правило', sorter(['AGENTS.md', 'Навык', 'Сообщение'], [
      ['Сегодня возьми только 2022 год', 2, 'Это нужно один раз.'],
      ['Файлы в data/raw никогда не меняй', 0, 'Это нужно в любой работе проекта.'],
      ['Как оформлять график, четыре правила', 1, 'Это нужно только для графиков.'],
    ], 'Место правила'))];
}

// ---------------------------------------------------------------- 4.6

export function stage46() {
  return [helpersPlate(), side('Нужны ли здесь помощники', sorter(['Помощники', 'Один агент'], [
    ['Собрать таблицу, потом нарисовать по ней график', 1, 'Второй шаг ждёт первого.'],
    ['Прочитать три отдельные таблицы и рассказать о каждой', 0, 'Таблицы не зависят друг от друга.'],
    ['Найти опечатку в одном абзаце', 1, 'Работа слишком маленькая, поручение займёт больше времени.'],
  ], 'Работы')), helpersPlate(true)];
}

// ---------------------------------------------------------------- 4.7

const WORDS = [['Инструмент', 'Одно действие.', 'Агент открыл файл vopros.txt', '4.1'], ['Указания', 'Правила проекта.', 'Файл AGENTS.md', '4.2'], ['Подключение', 'Доступ к чужим данным.', 'Источник Muzei', '4.3'], ['Навык', 'Инструкция для одной работы.', 'Навык grafik', '4.5'], ['Помощник', 'Агент с частью работы.', 'Три помощника читали три файла', '4.6'], ['Расписание', 'Работа в назначенное время.', 'Задача proverka-dannyh', '4.7'], ['Плагин', 'Новая возможность для harness.', 'Плагин proverka', '4.7']];
export function stage47() {
  const rows = WORDS.map(([w, what, ours, where]) => {
    const say = el('span', { class: 'ours4', 'aria-live': 'polite' });
    const b = el('button', { type: 'button', 'aria-expanded': 'false', onclick: () => { b.setAttribute('aria-expanded', 'true'); say.textContent = `${ours}, раздел ${where}.`; } }, el('strong', { text: w }), el('span', { text: what }));
    return el('li', {}, b, say);
  });
  return [weekPlate(), side('Что поручить расписанию', sorter(['Можно', 'Лучше самому'], [
    ['Удалить старые файлы', 1, 'Ошибку заметят, когда файлов уже не будет.'],
    ['Проверить, что файлы на месте', 0, 'Проверка ничего не меняет.'],
    ['Отправить отчёт директору музея', 1, 'Перед отправкой отчёт должен прочитать человек.'],
  ], 'Задачи')),
  side('Прочитайте до установки', list(['Кто автор и можно ли его найти.', 'Что лежит внутри.', 'Какие доступы он просит.', 'Нужны ли эти доступы для вашей работы.']), sorter(['Поставить', 'Отказаться'], [
    ['Плагин проверяет сноски и просит доступ к почте', 1, 'Для сносок почта не нужна.'],
    ['Плагин проверяет сноски и читает только папку проекта', 0, 'Доступ соответствует работе.'],
  ], 'Плагины')),
  side('Семь слов рядом', el('ul', { class: 'words4' }, rows))];
}

// ---------------------------------------------------------------- 4.8

export function stage48() {
  return [ticketsPlate(), side('Что говорят данные', sorter(['Есть в данных', 'Нет в данных'], [
    ['Посещений в 2022 году больше, чем в 2006 году', 0, 'В таблице 88 и 174.'],
    ['Музеи стали интереснее молодёжи', 1, 'О молодёжи и об интересе в таблице ничего нет.'],
    ['Доля людей почти не изменилась', 0, 'В таблице 30,6% и 29,7%.'],
  ], 'Утверждения')), repairPlate(),
  side('Карточка агента', cards([['Вопрос', 'о чём спрашивали'], ['Агент, модель и дата', 'другая модель может ответить иначе'], ['Указания и навыки', 'полный текст'], ['Источники', 'какие файлы и за какой год'], ['Что проверил человек', 'какие числа вы нашли сами'], ['Для чего не годится', 'например, для закрытых материалов']]))];
}
