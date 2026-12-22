/**
 * Lecture 1 as one page: who is working, the sections with their figures, the questions, the
 * report, and the teacher's check of reports (decisions R2-R7, R8; D7 store per person).
 */

import { el } from '../lecture/ui.js';
import { Store, cleanName } from '../lecture/store.js';
import { toCourse } from '../lecture/nav.js';
import { TaskView } from '../lecture/tasks.js';
import { buildReport, verifyReports, packState, unpackState, reportFileName, downloadText } from '../lecture/report.js';
import { pointsText } from '../lecture/scoring.js';
import { plural } from '../i18n/ru.js';
import { AlignFigure } from '../figures/align.js';
import * as plate from '../figures/data/plate-00805.js';
import { facts, images } from '../lecture1/data.js';
import { lecture, sectionsA } from '../lecture1/content-a.js';
import { sectionsB, glossary } from '../lecture1/content-b.js';
import { questions, openQuestions } from '../lecture1/questions.js';
import { SOURCES } from '../lecture1/sources.js';
import * as F from '../lecture1/figures.js';
import * as S from '../lecture1/stages.js';
import { lightToNumbers } from '../lecture1/clips.js';
import { hero } from '../lecture1/hero.js';
import { heroPhoto } from '../lecture1/hero-photo.js';
import { scrolly, regHeading } from '../lecture/scrolly.js';

const SECTIONS = [...sectionsA, ...sectionsB];
const CURRENT = 'dh-kurs.current';
const PREFIX = 'l1.';
const NOT_SAVED = 'Этот браузер не даёт сохранять ответы. Так бывает в режиме инкогнито или при строгих настройках сайта. Ответы пропадут, если закрыть или обновить страницу. Пройдите лекцию за один раз и соберите отчёт до того, как закроете вкладку.';
const notSaved = () => el('p', { class: 'not-saved', role: 'alert', text: NOT_SAVED });

/** A link back to the plan at the end of a section (audit U2). */
function toPlan() {
  return el('p', { class: 'to-plan' }, el('a', { href: '#plan', text: 'К плану лекции' }));
}

export class App {
  constructor(root, { store = new Store() } = {}) {
    this.root = root;
    this.store = store;
    this.store.onLost = () => {
      const head = this.root.querySelector('.lhead-text');
      if (head && !head.querySelector('.not-saved')) head.append(notSaved());
    };
    let id = null;
    try { id = sessionStorage.getItem(CURRENT); } catch { /* no session storage */ }
    const p = id && this.store.people().find((x) => x.id === id);
    if (p) { this.store.use(p.name); this.showLecture(); } else this.showWho();
  }

  // ------------------------------------------------------------ who is working

  showWho() {
    const people = this.store.people();
    const input = el('input', { type: 'text', id: 'who-name', autocomplete: 'off', maxlength: '60', placeholder: 'Имя и фамилия' });
    const msg = el('p', { class: 'feedback off', 'aria-live': 'polite' });
    const start = (name) => {
      if (!cleanName(name)) { msg.textContent = 'Введите имя.'; return; }
      const p = this.store.use(name);
      try { sessionStorage.setItem(CURRENT, p.id); } catch { /* ignore */ }
      this.showLecture();
      window.scrollTo(0, 0);
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') start(input.value); });
    this.root.replaceChildren(el('main', { class: 'who' },
      toCourse(),
      el('p', { class: 'kicker', text: lecture.course }),
      el('h1', { text: `Лекция ${lecture.number}. ${lecture.title}` }),
      el('h2', { text: 'Кто работает?' }),
      people.length ? el('div', {}, el('p', { text: 'Если вы уже начинали на этом компьютере, нажмите на своё имя.' }),
        el('div', { class: 'people' }, people.map((p) => el('button', { type: 'button', text: p.name, onclick: () => start(p.name) })))) : null,
      el('p', {}, el('label', { for: 'who-name', text: people.length ? 'Или введите новое имя.' : 'Введите имя и фамилию. Они попадут в отчёт для преподавателя.' })),
      el('div', { class: 'who-row' }, input, el('button', { type: 'button', class: 'primary', text: 'Начать', onclick: () => start(input.value) })),
      msg,
      this.store.persistent
        ? el('p', { class: 'note', text: 'Ответы хранятся только в этом браузере. Преподаватель увидит их, только когда вы отправите отчёт. Ваше имя видят те, кто работает на этом компьютере после вас. Чтобы убрать его, нажмите «Удалить мои данные» в начале лекции.' })
        : notSaved(),
      this.bringPanel()));
    input.focus();
  }

  io(key) {
    return { get: () => this.store.get(PREFIX + key), set: (v) => this.store.set(PREFIX + key, v) };
  }

  // ------------------------------------------------------------ the lecture

  showLecture() {
    this.tasks = {};
    const onChange = () => this.updateStatus();
    const ctx = {
      images, facts, plate,
      io: (k) => this.io(k),
      onChange,
      taskView: (spec) => (this.tasks[spec.id] = new TaskView(spec, this.io(spec.id), onChange)),
    };
    const figure = (key, s) => {
      if (!key) return null;
      if (key === 'align') {
        const box = el('div', { class: 'lfig align' });
        this.align = new AlignFigure(box, plate, { io: this.io('align'), embedded: true, onChange });
        return el('div', { class: 'after-stage' }, lightToNumbers({ images, facts }), box);
      }
      if (key === 'card') return F.card({ io: this.io('card'), onChange });
      const fn = F[key];
      if (!fn) throw new Error(`no figure ${key} in section ${s.id}`);
      return fn(ctx);
    };

    const toc = el('ol', { class: 'toc' },
      SECTIONS.flatMap((s, i) => [
        el('li', { value: String(i + 1) }, el('a', { href: `#${s.id}`, text: `${s.num}. ${s.title}` }), el('span', { class: 'min', text: ` ${s.min} мин` })),
        s.id === 's3' ? el('li', { class: 'pause', text: 'Перерыв, 10 мин' }) : null]),
      el('li', { value: String(SECTIONS.length + 1) }, el('a', { href: '#glossary', text: 'Словарик' })),
      el('li', { value: String(SECTIONS.length + 2) }, el('a', { href: '#sources', text: 'Источники' })),
      el('li', { value: String(SECTIONS.length + 3) }, el('a', { href: '#questions', text: 'Вопросы по лекции' }), el('span', { class: 'min', text: ' 25 мин' })),
      el('li', { value: String(SECTIONS.length + 4) }, el('a', { href: '#report', text: 'Отчёт' })));

    // In 1.4 the stage shows one copy at a time; the strip above it says which copy of the chain
    // drawn in 1.3 that is. In 1.3 the stage is the chain itself, so it needs no strip.
    const SPINES = {
      s4: [[['scan'], ['scan', 'rendering'], ['scan', 'rendering', 'screen'], ['plate', 'composite']],
        ['Скан измеряет пластину', 'Скан и версия Франкхаузера, разное разрешение',
          'Одна деталь в копиях разного размера', 'Пластина и сборка программой']],
    };
    const withSpine = (s, stage) => {
      const spec = SPINES[s.id];
      if (!spec) return { stage, sp: null };
      const sp = S.spine(ctx, ...spec);
      const own = stage.show;
      return { sp, stage: { node: stage.node, show(i) { sp.show(i); if (own) own.call(stage, i); } } };
    };
    const sections = SECTIONS.flatMap((s) => {
      const { stage, sp } = withSpine(s, S[`stage${s.num.replace('.', '')}`](ctx));
      const sc = scrolly(s.text, stage);
      if (sp) sc.querySelector('.stage-wrap').prepend(sp.node);
      return [
      el('section', { class: sp ? 'lsection has-spine' : 'lsection', id: s.id },
        el('h2', {}, el('span', { class: 'snum', text: s.num }), el('span', { class: 'sr-only', text: '. ' }), regHeading('span', s.title)),
        sc, figure(s.figure, s),
        el('p', { class: 'sum' }, el('strong', { text: 'Главное' }), s.sum),
        s.more ? el('div', { class: 'more' }, el('p', { class: 'note', text: 'Подробнее, для тех, кому интересно. Это можно пропустить.' }),
          s.more.map(([h, t]) => el('details', {}, el('summary', { text: h }), el('p', { text: t })))) : null,
        toPlan()),
      s.id === 's3' ? el('div', { class: 'pause-band', text: 'Перерыв 10 минут' }) : null];
    });

    const words = el('section', { class: 'lsection glossary', id: 'glossary' }, el('h2', { text: 'Словарик' }),
      el('dl', {}, glossary.flatMap(([w, d, n]) => [el('dt', { text: w }), el('dd', {}, `${d} `, el('a', { href: `#s${n.slice(2)}`, text: `раздел ${n}` }))])), toPlan());

    const sources = el('section', { class: 'lsection sources', id: 'sources' },
      el('h2', { text: 'Источники' }),
      el('p', { text: 'Здесь собраны работы и сайты, на которые опирается лекция. Ссылки открываются в новой вкладке, если есть интернет.' }),
      SOURCES.map((g) => el('div', { class: 'src-group' }, el('h3', { text: g.group }),
        el('ul', {}, g.items.map((it) => el('li', {}, it.ref, ' ',
          it.url ? el('a', { href: it.url, target: '_blank', rel: 'noopener', text: it.url }) : null,
          it.note ? el('span', { class: 'note', text: ` ${it.note}` }) : null))))),
      toPlan());

    const qs = el('section', { class: 'lsection questions', id: 'questions' },
      el('h2', { text: 'Вопросы по лекции' }),
      el('p', { text: 'На каждый вопрос две попытки. Верно с первой попытки 1 балл, со второй 0,5 балла. После второй неверной попытки вы увидите верный ответ, за вопрос 0 баллов. После ответа откроется объяснение.' }),
      questions.map((q) => ctx.taskView(q).root),
      el('h3', { text: 'Открытые вопросы' }),
      el('p', { text: 'Их оценивает преподаватель. Пишите своими словами, 150–250 слов. Опирайтесь хотя бы на один источник, из списка лекции или о вашей коллекции, и назовите его.' }),
      openQuestions.map((q) => el('div', { class: 'open-q' }, el('h4', { text: q.label }), ctx.taskView(q).root)));

    this.statusEl = el('p', { class: 'status' });
    this.reportBox = el('textarea', { class: 'report-text', rows: 14, readonly: true, 'aria-label': 'Текст отчёта', hidden: true });
    this.copyBtn = el('button', { type: 'button', text: 'Копировать', hidden: true, onclick: () => this.copy() });
    this.saveBtn = el('button', { type: 'button', text: 'Скачать файл', hidden: true, onclick: () => this.save() });
    this.copyMsg = el('span', { class: 'note', 'aria-live': 'polite' });
    const report = el('section', { class: 'lsection report', id: 'report' },
      el('h2', { text: 'Отчёт' }),
      el('p', { text: 'Когда закончите, соберите отчёт, скопируйте его или скачайте файлом и отправьте преподавателю в Moodle, письмом или в чат, как он попросил. По контрольному коду в конце отчёта видно, правили ли текст вручную. Отчёт помогает и продолжить работу на другом компьютере. Откройте там лекцию и вставьте отчёт на первом экране, ответы вернутся.' }),
      this.statusEl,
      el('div', { class: 'actions' }, el('button', { type: 'button', class: 'primary', text: 'Собрать отчёт', onclick: () => this.makeReport() }), this.copyBtn, this.saveBtn, this.copyMsg),
      this.reportBox,
      toCourse(),
      this.teacherPanel());

    const who = this.store.person;
    this.root.replaceChildren(
      // D21: the plate opens the page full width, the title on the photograph
      el('header', { class: 'lhead' },
        hero({ plate, photo: heroPhoto, overlay: [
          el('p', { class: 'kicker', text: lecture.course }),
          el('h1', { text: `Лекция ${lecture.number}. ${lecture.title}` })] }),
        el('div', { class: 'lhead-text' },
          toCourse(),
          el('p', { class: 'person' }, 'Работает ', el('strong', { text: who.name }), '. ',
            el('button', { type: 'button', class: 'link', text: 'Сменить', onclick: () => this.switchPerson() }), ' ',
            el('button', { type: 'button', class: 'link', text: 'Удалить мои данные', onclick: () => this.forget() })),
          this.store.persistent ? null : notSaved())),
      el('aside', { class: 'idea' }, el('strong', { text: 'Главная мысль лекции' }), lecture.idea),
      el('p', { class: 'how' }, lecture.how),
      el('nav', { class: 'plan', id: 'plan', 'aria-label': 'План лекции' }, el('h2', { text: `План, ${lecture.minutes} минут` }), toc),
      ...sections.filter(Boolean), words, sources, qs, report);
    this.updateStatus();
  }

  // ------------------------------------------------------------ report

  items() {
    const t = (id) => (this.tasks[id] ? this.tasks[id].result() : null);
    return [
      { label: 'Рисунок 1.3. Что изменил каждый шаг', task: t('chain') },
      { label: 'Рисунок 1.4. Совмещение трёх кадров', task: this.align ? this.align.result() : null },
      { label: 'Рисунок 1.5. Предмет и работа над копией', task: t('labs-paradata') },
      ...questions.map((q) => ({ label: `Вопрос ${q.num}`, task: t(q.id) })),
    ];
  }

  updateStatus() {
    if (!this.statusEl) return;
    const items = this.items();
    const done = items.filter((i) => i.task && i.task.done);
    const pts = done.reduce((s, i) => s + i.task.points, 0);
    const open = openQuestions.filter((q) => String(this.tasks[q.id]?.saved.answer || '').trim()).length;
    this.statusEl.textContent = `Выполнено ${done.length} ${plural(done.length, 'задание', 'задания', 'заданий')} из ${items.length}, `
      + `${pointsText(pts)} ${plural(pts, 'балл', 'балла', 'баллов')}. Открытых ответов ${open} из ${openQuestions.length}.`;
  }

  async reportText(now = Date.now()) {
    const transfer = await packState(this.store.dump(PREFIX));
    return buildReport({
      course: lecture.course,
      lecture: `${lecture.number}. ${lecture.title}`,
      name: this.store.person.name,
      items: this.items(),
      open: openQuestions.map((q) => ({ label: q.prompt, text: this.tasks[q.id]?.saved.answer || '' })),
      extra: [['КАРТОЧКА ПРОЕКТА', F.cardText(this.store.get(`${PREFIX}card`) || {})]],
      transfer,
      now,
    });
  }

  async makeReport() {
    this.reportBox.value = await this.reportText();
    this.reportBox.hidden = false;
    this.copyBtn.hidden = false;
    this.saveBtn.hidden = false;
    this.copyMsg.textContent = '';
  }

  save() {
    const file = reportFileName(lecture.number, this.store.person.name);
    this.copyMsg.textContent = downloadText(file, this.reportBox.value)
      ? `Файл «${file}» скачан. Обычно он лежит в папке «Загрузки».`
      : 'Браузер не дал скачать файл. Скопируйте текст отчёта.';
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.reportBox.value);
      this.copyMsg.textContent = 'Скопировано.';
    } catch {
      this.reportBox.select();
      this.copyMsg.textContent = 'Текст выделен. Нажмите Ctrl+C.';
    }
  }

  teacherPanel() {
    const area = el('textarea', { rows: 6, 'aria-label': 'Отчёты студентов', placeholder: 'Вставьте один или несколько отчётов' });
    const out = el('div', { class: 'check-out', 'aria-live': 'polite' });
    const run = () => {
      const res = verifyReports(area.value);
      if (!res.length) { out.replaceChildren(el('p', { text: 'Отчётов не найдено.' })); return; }
      out.replaceChildren(el('ol', {}, res.map((r) => el('li', { class: r.ok ? 'ok' : 'off' },
        el('strong', { text: r.name || '(без имени)' }), '. ',
        r.ok ? `Код верный. ${r.lecture}. ${r.date}. Баллы ${r.points}.`
          : r.reason === 'noCode' ? 'Нет контрольного кода, отчёт обрезан.' : 'Код не совпадает, значит текст отчёта изменили.',
        r.ok && r.open.length ? el('div', { class: 'open-answers' }, r.open.map((o) => el('pre', { text: o }))) : null))));
    };
    return el('details', { class: 'teacher' },
      el('summary', { text: 'Проверка отчётов (для преподавателя)' }),
      el('p', { class: 'note', text: 'Вставьте отчёты, хоть все сразу, один под другим. Страница проверит контрольные коды и выпишет открытые ответы для оценки. Код ловит правку вручную, но не защищает от программиста.' }),
      area, el('div', { class: 'actions' }, el('button', { type: 'button', class: 'primary', text: 'Проверить', onclick: run })), out);
  }

  /** Names screen: answers brought from a report made on another computer (D19). */
  bringPanel() {
    const area = el('textarea', { rows: 6, 'aria-label': 'Текст отчёта', placeholder: 'Вставьте весь текст отчёта' });
    const out = el('div', { class: 'bring-out', 'aria-live': 'polite' });
    const say = (text) => out.replaceChildren(el('p', { class: 'feedback off', text }));
    const judge = async () => {
      const all = verifyReports(area.value);
      const r = all[all.length - 1];
      if (!r) return say('Отчёт не найден. Вставьте весь текст отчёта.');
      if (!r.ok) {
        return say(r.reason === 'noCode' ? 'В тексте нет контрольного кода. Скопируйте отчёт целиком, до последней строки.'
          : 'Контрольный код не совпадает, значит текст отчёта изменили. Такой отчёт перенести нельзя.');
      }
      if (!String(r.lecture || '').startsWith(`${lecture.number}. `)) return say('Это отчёт по другой лекции.');
      if (!r.transfer.length) return say('В этом отчёте нет данных для переноса. Соберите отчёт заново на том компьютере, где вы работали.');
      let state;
      try { state = await unpackState(r.transfer); } catch { return say('Данные для переноса повреждены. Скопируйте отчёт ещё раз.'); }
      const known = this.store.people().some((x) => x.name.toLowerCase() === cleanName(r.name).toLowerCase());
      const go = () => {
        const p = this.store.use(r.name);
        this.store.load(state, PREFIX);
        try { sessionStorage.setItem(CURRENT, p.id); } catch { /* ignore */ }
        this.showLecture();
        window.scrollTo(0, 0);
      };
      out.replaceChildren(el('div', { class: 'feedback ok' },
        el('p', { text: `Отчёт ${r.name}, ${r.date}. Баллы ${r.points}.` }),
        known ? el('p', { text: `На этом компьютере уже есть ответы ${r.name}. Их заменят ответы из отчёта.` }) : null,
        el('button', { type: 'button', class: 'primary', text: `Перенести ответы и продолжить`, onclick: go })));
    };
    return el('details', { class: 'bring' },
      el('summary', { text: 'Начинали на другом компьютере? Перенесите ответы из отчёта' }),
      el('p', { class: 'note', text: 'Вставьте отчёт, который вы собрали там, целиком, вместе с контрольным кодом. Страница проверит код и вернёт все ваши ответы.' }),
      area, el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Проверить отчёт', onclick: judge })), out);
  }

  switchPerson() {
    try { sessionStorage.removeItem(CURRENT); } catch { /* ignore */ }
    this.store.person = null;
    this.showWho();
    window.scrollTo(0, 0);
  }

  forget() {
    if (!window.confirm(`Удалить все ответы ${this.store.person.name} на этом компьютере? Это нельзя отменить.`)) return;
    this.store.forget();
    this.switchPerson();
  }
}
