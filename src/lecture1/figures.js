/**
 * The figures of lecture 1 except 1.4 (a), which is src/figures/align.js. Each figure is a
 * function (ctx) => Node, where ctx = { images, facts, io(key), onChange, taskView(spec) }.
 * Facts about AI: docs/ai-landscape.md; facts about the files: src/lecture1/data.facts.json.
 */

import { el, jpeg, fill } from '../lecture/ui.js';
import { FORMS, CHIPS, matches, findsCatalogue } from '../lecture/search.js';
import { emptyTask, explored } from '../lecture/scoring.js';
import { platePath } from './clips.js';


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

// ---------------------------------------------------------------- 1.2 three scales

export const SCALES = [
  { key: 'rendering', label: 'Весь снимок', q: 'Где стоит монастырь? На краю широкой равнины, по которой петляет река Исеть со старицами. Это вопрос о месте, его решает общий вид.' },
  { key: 'zoom_monastery', label: 'Монастырь', q: 'Как устроен монастырь? Каменные корпуса с зелёными крышами, деревянные сараи во дворе, дорога за стеной. Это вопрос о группе построек.' },
  { key: 'zoom_tower', label: 'Башня', q: 'В каком состоянии башня? На её карнизе растёт трава. Такую деталь видно только вблизи.' },
];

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

export const LOSSES = {
  plate: 'Цвета нет, есть только три чёрно-белых кадра.',
  scan: 'Вес, толщина и обратная сторона стекла.',
  composite: 'Аккуратность: по краям цветные полосы.',
  rendering: 'Края кадра и следы царапин.',
  screen: 'Мелкие детали и тонкие переходы.',
  record: 'Русское написание названия.',
};

export function chainLossSpec(facts) {
  const steps = chainSteps(facts);
  const order = ['record', 'composite', 'scan', 'screen', 'plate', 'rendering'];
  return {
    id: 'chain', kind: 'match',
    prompt: 'Что потерялось или появилось на каждом шаге? Выберите шаг для каждой потери.',
    to: steps.map((s) => s.title),
    pairs: order.map((id) => ({ text: LOSSES[id], to: steps.findIndex((s) => s.id === id) })),
    explain: 'Каждый шаг опирается на предыдущий. Цветные версии сделаны из скана, а не из самой пластины. Значит, всё, что потерял скан, потеряли и они.',
  };
}

export function chain({ images, facts, plate, taskView }) {
  const view = taskView(chainLossSpec(facts));
  const film = platePath({ images, plate, facts });
  const side = el('details', { class: 'side' },
    el('summary', { text: 'Боковая ветка: плёночная копия' }),
    el('img', { src: jpeg(images.filmcopy), alt: 'Чёрно-белая копия на плёнке', class: 'side-img' }),
    el('p', { text: 'Когда-то с пластины напечатали фотографию, а с фотографии сделали чёрно-белый негатив на плёнке. Его отсканировали в 1999 году. Это ещё одна модель того же снимка, сделанная другим путём. Цвета в ней нет совсем.' }));
  return el('div', { class: 'after-stage' }, film,
    el('figure', { class: 'lfig chain' }, el('figcaption', { text: 'Рисунок 1.3. Что потерялось на каждом шаге' }), view.root, side));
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
