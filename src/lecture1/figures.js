/**
 * The figures of lecture 1 except 1.4 (a), which is src/figures/align.js. Each figure is a
 * function (ctx) => Node, where ctx = { images, facts, io(key), onChange, taskView(spec) }.
 * Facts about AI: docs/ai-landscape.md; facts about the files: src/lecture1/data.facts.json.
 */

import { el, jpeg, fill } from '../lecture/ui.js';
import { FORMS, CHIPS, matches, findsCatalogue } from '../lecture/search.js';
import { emptyTask, explored } from '../lecture/scoring.js';
import { plural } from '../i18n/ru.js';

const kb = (bytes) => `${Math.round(bytes / 1024)} КБ`;

// ---------------------------------------------------------------- 1.1 the field and AI

export const FIELD = [
  { id: 'hand', title: 'Рукописи', can: 'ИИ читает почерк разных эпох. В ВШЭ учат модель читать рукописи XIX и начала XX века, например дневники Сухово-Кобылина. Архивы распознают дореволюционные фонды.',
    check: 'Модель путает похожие буквы и дописывает слова «по смыслу». Расшифровку проверяет человек.', topic: 'Машина читает печатный текст: OCR; Машина читает рукописи: HTR' },
  { id: 'ancient', title: 'Древние тексты', can: 'В 2026 году ИИ помог прочитать обугленный свиток из Геркуланума, не разворачивая его. Модель Aeneas восстанавливает стёртые слова латинских надписей и предлагает их дату и место.',
    check: 'Модель предлагает, специалист решает. Лучшие результаты дала совместная работа.', topic: 'Древние тексты: восстановить, датировать, найти параллели' },
  { id: 'images', title: 'Изображения', can: 'Модели находят на снимках людей и предметы и пишут описания фотографий для каталогов.',
    check: 'Модель хорошо описывает видимое, но додумывает то, чего на снимке нет: место, имя, дату.', topic: 'Изображения: дальнее смотрение' },
  { id: 'catalogue', title: 'Каталоги', can: 'Библиотека Конгресса испытывает языковые модели на своём каталоге, около 20 миллионов записей. Модели помогают описывать и искать.',
    check: 'Модель опирается на записи людей и наследует их язык и пробелы.', topic: 'Метаданные: ИИ пишет описания; Поиск по смыслу и связанные данные' },
  { id: 'text', title: 'Тексты как данные', can: 'Языковые модели размечают тысячи текстов по темам, жанрам, эмоциям. Раньше это делали вручную.',
    check: 'Разметку модели проверяют так же, как работу второго человека: сравнивают с ручной.', topic: 'Текст как данные: дальнее чтение с языковыми моделями; Стилометрия: кто автор?' },
  { id: 'net', title: 'Люди и места', can: 'ИИ-агенты извлекают из архивов имена, даты и места и строят из них таблицы, сети и карты.',
    check: 'Одно имя может означать разных людей, одно название разные места. Каждую связь надо проверить.', topic: 'Имена, места, даты: извлечение и разметка; Сети и карты: люди, письма, места' },
  { id: 'sound', title: 'Звук и ноты', can: 'Программы распознают речь в старых записях и ноты на страницах партитур.',
    check: 'Ошибку в ноте или слове не видно без сравнения с источником.', topic: 'Звук и ноты' },
  { id: 'ethics', title: 'Данные для ИИ', can: 'Музеи и библиотеки решают, открывать ли свои коллекции для обучения ИИ и на каких условиях.',
    check: 'Кто решает, чьё наследие попадёт в модели, а чьё нет?', topic: 'ИИ-агенты в архиве, этика и права' },
  { id: 'restore', title: 'Восстановление и раскраска', can: 'Программы восстанавливают повреждённые снимки, раскрашивают чёрно-белые и даже создают «старинные» изображения.',
    check: 'Раскрашенный цвет угадан, а не измерен. Исходный скан надо сохранить, а зрителю сказать, что изменил ИИ.', topic: 'Восстановление, раскраска, генерация' },
];

const topics = (f) => f.topic.split('; ');

export function field() {
  const detail = el('div', { class: 'field-detail', 'aria-live': 'polite' });
  const show = (f, btn) => {
    for (const b of buttons) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    fill(detail, 
      el('h4', { text: f.title }),
      el('p', {}, el('strong', { text: 'Что ИИ умеет уже сейчас. ' }), f.can),
      el('p', {}, el('strong', { text: 'Что нужно проверять. ' }), f.check),
      el('p', { class: 'note', text: `${topics(f).length > 1 ? 'Темы курса' : 'Тема курса'}: ${topics(f).map((s) => `«${s}»`).join(' и ')}.` }));
  };
  const buttons = FIELD.map((f) => el('button', { type: 'button', class: 'field-card', 'aria-pressed': 'false',
    'data-id': f.id, text: f.title, onclick: (e) => show(f, e.currentTarget) }));
  detail.append(el('p', { class: 'note', text: 'Нажмите на направление.' }));
  return el('figure', { class: 'lfig field' },
    el('figcaption', { text: 'Рисунок 1.1. Что ИИ уже умеет в цифровых гуманитарных науках' }),
    el('div', { class: 'field-grid' }, buttons), detail);
}

// ---------------------------------------------------------------- 1.2 three scales

export const SCALES = [
  { key: 'rendering', label: 'Весь снимок', q: 'Где стоит монастырь? На краю широкой равнины, по которой петляет река Исеть со старицами. Это вопрос о месте, его решает общий вид.' },
  { key: 'zoom_monastery', label: 'Монастырь', q: 'Как устроен монастырь? Каменные корпуса с зелёными крышами, деревянные сараи во дворе, дорога за стеной. Это вопрос о группе построек.' },
  { key: 'zoom_tower', label: 'Башня', q: 'В каком состоянии башня? На её карнизе растёт трава. Такую деталь видно только вблизи.' },
];

export function zoom({ images }) {
  const img = el('img', { class: 'zoom-img', alt: '' });
  const cap = el('p', { class: 'zoom-q', 'aria-live': 'polite' });
  const pick = (s, btn) => {
    for (const b of buttons) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    img.src = jpeg(images[s.key]);
    img.alt = s.label;
    img.classList.toggle('tall', s.key === 'zoom_tower');
    cap.textContent = s.q;
  };
  const buttons = SCALES.map((s) => el('button', { type: 'button', 'data-key': s.key, text: s.label, onclick: (e) => pick(s, e.currentTarget) }));
  const fig = el('figure', { class: 'lfig zoom' },
    el('figcaption', { text: 'Рисунок 1.2. Один снимок в трёх масштабах' }),
    el('div', { class: 'tabs', role: 'group', 'aria-label': 'Масштаб' }, buttons), cap, img);
  pick(SCALES[0], buttons[0]);
  return fig;
}

// ---------------------------------------------------------------- 1.3 the chain of models

export function chainSteps(facts) {
  const n = facts.negative;
  return [
    { id: 'plate', title: 'Стеклянная пластина, 1912', glass: true,
      keep: 'Три кадра одного вида, снятые через синий, зелёный и красный фильтры. Все мелкие детали, которые различил объектив.',
      lose: 'Цвета на пластине нет. Есть только три чёрно-белых измерения света.' },
    { id: 'scan', title: 'Скан пластины, 2000', image: 'strip',
      keep: `Все три кадра, ${n.width} на ${n.height} пикселей, ${n.ppi} пикселей на дюйм. Виден даже номер 4556, написанный на краю стекла.`,
      lose: 'Вес, толщину и обратную сторону стекла, коробку, в которой оно хранится.' },
    { id: 'composite', title: 'Цветная сборка программой', image: 'composite',
      keep: 'Цвет, собранный из трёх кадров.',
      lose: 'Аккуратность. По краям остались цветные полосы там, где кадры не совпали. Как именно программа совмещала кадры, по картинке не видно.' },
    { id: 'rendering', title: 'Цветная версия 2022 года', image: 'rendering',
      keep: 'Чистую картинку без полос и царапин.',
      lose: 'Края кадра обрезаны, цвета выровнены по решению того, кто её делал. Вместе с царапинами исчезли следы истории самой пластины.' },
    { id: 'screen', title: 'Уменьшенная копия на экране', image: 'rendering', small: true,
      keep: 'Общий вид снимка.',
      lose: `Мелкие детали. Из ${facts.rendering.width} пикселей в ширину остаётся ${facts.display_sizes.rendering[0]} или меньше. Сжатие JPEG стирает тонкие переходы.` },
    { id: 'record', title: 'Запись в каталоге', record: true,
      keep: 'Дату, размер пластины, номер хранения, название.',
      lose: 'Русское название: в записи оно стоит латиницей. И всё, чего каталогизатор не записал.' },
  ];
}

export function chainOrderSpec(facts) {
  return {
    id: 'chain', kind: 'order', prompt: 'Расставьте шаги от пластины до экрана по порядку. Кнопки ↑ и ↓ двигают шаг.',
    items: chainSteps(facts).map((s) => ({ id: s.id, text: s.title })),
    explain: 'Каждый шаг опирается на предыдущий. Цветные версии сделаны из скана, а не из самой пластины. Значит, всё, что потерял скан, потеряли и они.',
  };
}

const RECORD = [
  ['Название', 'g. Dalmatov. Vid na r. Isetʹ s kolokolʹni monastyri︠a︡'],
  ['Перевод библиотеки', 'City of Dalmatov. View of the Iset River from the monastery’s bell tower'],
  ['Дата', '1912'],
  ['Носитель', '1 negative (3 frames): glass, b&w, three-color separation; 24 x 9 cm'],
  ['Номер хранения', 'LC-P87- 4556'],
];

export function chain({ images, facts, taskView }) {
  const steps = chainSteps(facts);
  const detail = el('div', { class: 'chain-detail', 'aria-live': 'polite' });
  const visual = (s) => {
    if (s.glass) return el('div', { class: 'glass', text: 'стекло, 24 × 9 см' });
    if (s.record) return el('dl', { class: 'record' }, RECORD.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]));
    return el('img', { src: jpeg(images[s.image]), alt: s.title, class: s.small ? 'small' : s.image === 'strip' ? 'strip' : '' });
  };
  const show = (s, btn) => {
    for (const b of buttons) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    fill(detail, el('h4', { text: s.title }), visual(s),
      el('p', {}, el('strong', { text: 'Сохранилось. ' }), s.keep),
      el('p', {}, el('strong', { text: 'Потерялось. ' }), s.lose),
      s.small ? el('p', { class: 'note', text: `Эта копия на странице весит ${kb(facts.display_bytes.rendering)}. Файл, из которого она сделана, весит ${Math.round(facts.rendering.bytes / 1e6)} МБ.` }) : null);
  };
  // The cards come in the order of the task's starting list, so the figure does not give the answer.
  const spec = chainOrderSpec(facts);
  const view = taskView(spec);
  const start = view.saved.answer;
  const byId = Object.fromEntries(steps.map((s) => [s.id, s]));
  const buttons = start.map((id) => el('button', { type: 'button', class: 'chain-card', 'data-id': id, text: byId[id].title,
    onclick: (e) => show(byId[id], e.currentTarget) }));
  detail.append(el('p', { class: 'note', text: 'Нажмите на шаг.' }));
  const side = el('details', { class: 'side' },
    el('summary', { text: 'Боковая ветка: плёночная копия' }),
    el('img', { src: jpeg(images.filmcopy), alt: 'Чёрно-белая копия на плёнке', class: 'side-img' }),
    el('p', { text: `Когда-то с пластины напечатали фотографию, а с фотографии сделали чёрно-белый негатив на плёнке. Его отсканировали в 1999 году. Это ещё одна модель того же снимка, сделанная другим путём. Цвета в ней нет совсем.` }));
  return el('figure', { class: 'lfig chain' },
    el('figcaption', { text: 'Рисунок 1.3. Путь одной пластины до экрана' }),
    el('div', { class: 'chain-cards' }, buttons), detail, side, view.root);
}

// ---------------------------------------------------------------- 1.4 (b) resolution

export function resolution({ images, facts }) {
  const levels = facts.detail.levels;
  return el('figure', { class: 'lfig resolution' },
    el('figcaption', { text: 'Рисунок 1.4 (б). Одна деталь при разной ширине всего снимка' }),
    el('div', { class: 'res-grid' }, levels.map((l) => el('figure', {},
      el('img', { src: jpeg(images[`detail_${l.whole_width}`]), alt: `Деталь, ${l.detail_width} пикселей в ширину`, class: 'pixelated' }),
      el('figcaption', {}, el('strong', { text: `Весь снимок ${l.whole_width} ${plural(l.whole_width, 'пиксель', 'пикселя', 'пикселей')}` }),
        el('br'), `на деталь ${l.detail_width} ${plural(l.detail_width, 'пиксель', 'пикселя', 'пикселей')} в ширину`)))),
    el('p', { class: 'note', text: 'Все четыре копии показаны одного размера. Крупные квадраты в маленьких копиях это и есть пиксели: каждый хранит одно число на цвет.' }));
}

// ---------------------------------------------------------------- 1.5 what the scan lost

export const lossSpec = {
  id: 'loss', kind: 'multi', prompt: 'Что сохранил этот скан? Отметьте все верные варианты.',
  options: [
    { text: 'Коричневый тон отпечатка и пятна на бумаге.', right: true, why: 'Скан цветной, поэтому тон бумаги и пятна видны.' },
    { text: 'Начало подписи на поле альбома.', right: true, why: 'Первые штрихи букв видны у правого края.' },
    { text: 'Всю подпись фотографа.', why: 'Подпись обрезана краем скана. Видно только начало букв.' },
    { text: 'Обратную сторону листа альбома.', why: 'Сканировали только лицевую сторону.' },
    { text: 'Соседние снимки на той же странице альбома.', why: 'Скан обрезан по одному отпечатку. Что было рядом, по нему не узнать.' },
  ],
  explain: 'Скан сохранил то, что попало в кадр, и только это. ИИ, который будет описывать этот снимок, получит ровно столько же.',
};

export function loss({ images, facts, taskView }) {
  const view = taskView(lossSpec);
  return el('figure', { class: 'lfig loss' },
    el('figcaption', { text: 'Рисунок 1.5. Отпечаток из альбома и правый край скана' }),
    el('div', { class: 'loss-grid' },
      el('img', { src: jpeg(images.album), alt: 'Скан отпечатка из альбома', class: 'album' }),
      el('figure', { class: 'edge' },
        el('img', { src: jpeg(images.album_edge), alt: 'Правый край скана с началом подписи', class: 'album-edge' }),
        el('figcaption', { class: 'note', text: `Правые ${facts.album_edge.width_px} пикселей скана, увеличено.` }))),
    view.root);
}

// ---------------------------------------------------------------- 1.6 one title, five forms

export function search({ io, onChange }) {
  const saved = io.get() || { task: emptyTask(), query: '' };
  let state = saved;
  const input = el('input', { type: 'search', value: state.query, 'aria-label': 'Запрос', placeholder: 'Введите слово' });
  const rows = FORMS.map((f) => {
    const hit = el('span', { class: 'hit' });
    const row = el('li', { class: f.catalogue ? 'form catalogue' : 'form' },
      el('span', { class: 'form-label', text: f.label }),
      el('span', { class: 'form-text', lang: f.id === 'ru' ? 'ru' : 'en', text: f.text }),
      el('span', { class: 'form-where note', text: f.where }), hit);
    row.hit = hit;
    return row;
  });
  const status = el('p', { class: 'feedback', 'aria-live': 'polite' });
  const run = () => {
    const q = input.value;
    let n = 0;
    FORMS.forEach((f, i) => {
      const yes = matches(q, f.text);
      if (yes) n++;
      rows[i].classList.toggle('found', yes);
      rows[i].hit.textContent = q.trim() ? (yes ? 'найдено' : 'не найдено') : '';
    });
    if (findsCatalogue(q) && !state.task.done) state = { ...state, task: explored(state.task, q) };
    state = { ...state, query: q };
    io.set(state);
    const done = state.task.done;
    status.className = `feedback ${done ? 'ok' : ''}`;
    status.textContent = !q.trim() ? (done ? 'Задание выполнено, 1 балл.' : '')
      : `${n ? `Найдено ${n} из ${FORMS.length}.` : 'Ничего не найдено.'}${done ? ' Запись каталога найдена, задание выполнено, 1 балл.' : ''}`;
    onChange();
  };
  input.addEventListener('input', run);
  const chips = CHIPS.map((c) => el('button', { type: 'button', class: 'chip', text: c, onclick: () => { input.value = c; run(); } }));
  const fig = el('figure', { class: 'lfig search' },
    el('figcaption', { text: 'Рисунок 1.6. Одно название в пяти записях' }),
    el('div', { class: 'search-bar' }, input),
    el('div', { class: 'chips' }, el('span', { class: 'note', text: 'Попробуйте: ' }), chips),
    el('ol', { class: 'forms' }, rows), status,
    el('p', { class: 'note', text: 'Задание: найдите запрос, который находит запись Библиотеки Конгресса (вторая строка). Запрос не короче 4 знаков. Это задание нельзя провалить, за него 1 балл.' }));
  run();
  fig.result = () => state.task;
  return fig;
}

// ---------------------------------------------------------------- 1.7 the project card

export const CARD = [
  { id: 'name', label: 'Коллекция', hint: 'Например: фотографии Прокудина-Горского' },
  { id: 'holder', label: 'Кто её хранит', hint: 'Музей, библиотека, архив' },
  { id: 'url', label: 'Адрес в сети', hint: 'Ссылка на коллекцию' },
  { id: 'rights', label: 'Условия использования', hint: 'Что сказано на сайте о правах' },
  { id: 'ai', label: 'Что ИИ мог бы сделать с ней', hint: 'Прочитать, описать, найти, сравнить...' },
  { id: 'risk', label: 'В чём ИИ может ошибиться', hint: 'Что модель не увидит или додумает' },
];

export function cardText(values) {
  const filled = CARD.filter((f) => String(values[f.id] || '').trim());
  if (!filled.length) return '';
  return filled.map((f) => `${f.label}. ${String(values[f.id]).replace(/\s+/g, ' ').trim()}`).join('\n');
}

export function card({ io, onChange }) {
  const values = io.get() || {};
  const fields = CARD.map((f) => {
    const multi = f.id === 'ai' || f.id === 'risk';
    const input = el(multi ? 'textarea' : 'input', { id: `card-${f.id}`, placeholder: f.hint, rows: multi ? 3 : null, type: multi ? null : 'text',
      oninput: (e) => { values[f.id] = e.target.value; io.set(values); onChange(); } });
    input.value = values[f.id] || '';
    return el('div', { class: 'card-field' }, el('label', { for: `card-${f.id}`, text: f.label }), input);
  });
  return el('figure', { class: 'lfig card' },
    el('figcaption', { text: 'Карточка проекта, шаг 1' }), el('div', { class: 'card-grid' }, fields),
    el('p', { class: 'note', text: 'Сохраняется в этом браузере, попадёт в отчёт.' }));
}
