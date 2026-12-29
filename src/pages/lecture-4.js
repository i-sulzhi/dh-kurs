/**
 * Lecture 4 as one page: who is working, the sections with their stages, the sources, the
 * questions and the report, as lectures 1 to 3 (decisions R2-R7, D7, D19). Answers are kept
 * under the prefix l4. in the same per-person store, so one name serves all lectures.
 */

import { el } from '../lecture/ui.js';
import { Store, cleanName } from '../lecture/store.js';
import { toCourse } from '../lecture/nav.js';
import { TaskView } from '../lecture/tasks.js';
import { buildReport, verifyReports, packState, unpackState, reportFileName, downloadText } from '../lecture/report.js';
import { pointsText } from '../lecture/scoring.js';
import { plural } from '../i18n/ru.js';
import { regHeading } from '../lecture/scrolly.js';
import { flow } from '../lecture4/show.js';
import { lecture, sections as SECTIONS, glossary, practice } from '../lecture4/content.js';
import { questions, openQuestions } from '../lecture4/questions.js';
import { SOURCES } from '../lecture4/sources.js';
import * as S from '../lecture4/stages.js';
import { HERMES_RUNS } from '../lecture4/hermes-runs.js';
import { makeSheet, sheetView } from '../lecture4/worksheet.js';
import { ALL_STEPS } from '../lecture4/requests.js';
import { makeHub, labView } from '../lecture4/lab-view.js';
import { MISSIONS, missionsDone } from '../lecture4/lab.js';

const CURRENT = 'dh-kurs.current';
const PREFIX = 'l4.';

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
    this.root.removeAttribute('role');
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
    this.sheet = makeSheet(this.io('hermes'));
    this.hub = makeHub(this.io('lab'));
    const BREAK_AFTER = 's4';
    const toc = el('ol', { class: 'toc' },
      SECTIONS.flatMap((s, i) => [
        el('li', { value: String(i + 1) }, el('a', { href: `#${s.id}`, text: `${s.num}. ${s.title}` }), el('span', { class: 'min', text: ` ${s.min} мин` })),
        s.id === BREAK_AFTER ? el('li', { class: 'pause', text: 'Перерыв, 10 мин' }) : null]),
      el('li', { value: String(SECTIONS.length + 1) }, el('a', { href: '#glossary', text: 'Словарик' })),
      el('li', { class: 'pause' }, el('a', { href: '#practice', text: practice.title })),
      el('li', { value: String(SECTIONS.length + 2) }, el('a', { href: '#sources', text: 'Источники' })),
      el('li', { value: String(SECTIONS.length + 3) }, el('a', { href: '#questions', text: 'Вопросы по лекции' }), el('span', { class: 'min', text: ' 20 мин' })),
      el('li', { value: String(SECTIONS.length + 4) }, el('a', { href: '#report', text: 'Отчёт' })));
    const sections = SECTIONS.flatMap((s) => [
      el('section', { class: 'lsection', id: s.id },
        el('h2', {}, el('span', { class: 'snum', text: s.num }), el('span', { class: 'sr-only', text: '. ' }), regHeading('span', s.title)),
        flow(s.text, S[`stage${s.num.replace('.', '')}`]()),
        sheetView(s.id, this.sheet, onChange, HERMES_RUNS),
        el('p', { class: 'sum' }, el('strong', { text: 'Главное' }), s.sum),
        s.more ? el('div', { class: 'more' }, el('p', { class: 'note', text: 'Подробнее, для тех, кому интересно. Это можно пропустить.' }),
          s.more.map(([h, t]) => el('details', {}, el('summary', { text: h }), el('p', { text: t })))) : null,
        toPlan()),
      s.id === BREAK_AFTER ? el('div', { class: 'pause-band', text: 'Перерыв 10 минут' }) : null]);

    const taskView = (spec) => (this.tasks[spec.id] = new TaskView({ ...spec, mix: this.store.person.id }, this.io(spec.id), onChange));
    const words = el('section', { class: 'lsection glossary', id: 'glossary' }, el('h2', { text: 'Словарик' }),
      el('dl', {}, glossary.flatMap(([w, d, n]) => [el('dt', { text: w }), el('dd', {}, `${d} `, el('a', { href: `#s${n.slice(2)}`, text: `раздел ${n}` }))])), toPlan());
    const spot = el('div', {}), names = el('div', { class: 'seg', role: 'group', 'aria-label': 'Задания песочницы' });
    const btns = MISSIONS.map(([id, name], i) => el('button', { type: 'button', text: `${i + 1}. ${name}`, onclick: () => { btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); spot.replaceChildren(labView(id, this.hub)); } }));
    names.append(...btns);
    const spare = el('section', { class: 'lsection practice', id: 'practice' }, el('h2', { text: practice.title }), el('p', { text: practice.text }),
      el('details', {}, el('summary', { text: 'Открыть учебную песочницу' }), names, spot), toPlan());
    btns[0].click();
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
      questions.map((q) => taskView(q).root),
      el('h3', { text: 'Открытые вопросы' }),
      el('p', { text: 'Их оценивает преподаватель. Пишите своими словами, 150–250 слов. Опирайтесь хотя бы на один источник, из списка лекции или о вашей коллекции, и назовите его.' }),
      openQuestions.map((q) => el('div', { class: 'open-q' }, el('h4', { text: q.label }), taskView(q).root)));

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
    this.root.setAttribute('role', 'main');
    this.root.replaceChildren(
      el('header', { class: 'lhead plain' },
        el('div', { class: 'lhead-text' },
          toCourse(),
          el('p', { class: 'kicker', text: lecture.course }),
          el('h1', { text: `Лекция ${lecture.number}. ${lecture.title}` }),
          el('p', { class: 'part', text: lecture.part }),
          el('p', { class: 'person' }, 'Работает ', el('strong', { text: who.name }), '. ',
            el('button', { type: 'button', class: 'link', text: 'Сменить', onclick: () => this.switchPerson() }), ' ',
            el('button', { type: 'button', class: 'link', text: 'Удалить мои данные', onclick: () => this.forget() })),
          this.store.persistent ? null : notSaved())),
      el('aside', { class: 'idea' }, el('strong', { text: 'Главная мысль лекции' }), lecture.idea),
      el('p', { class: 'how' }, lecture.how),
      el('nav', { class: 'plan', id: 'plan', 'aria-label': 'План лекции' }, el('h2', { text: `План, ${lecture.minutes} минут` }), toc),
      ...sections.filter(Boolean), words, spare, sources, qs, report);
    this.updateStatus();
  }

  // ------------------------------------------------------------ report

  items() {
    const t = (id) => (this.tasks[id] ? this.tasks[id].result() : null);
    return questions.map((q) => ({ label: `Вопрос ${q.num}`, task: t(q.id) }));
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
      open: [...openQuestions.map((q) => ({ label: q.prompt, text: this.tasks[q.id]?.saved.answer || '' })),
        { label: 'Рабочий лист Hermes', info: true, text: `Отмечено шагов ${this.sheet.count()} из ${ALL_STEPS.length}. ${ALL_STEPS.filter((s) => (s.num || s.note || s.own) && this.sheet.get().val[s.id]).map((s) => `${s.num ? s.num.label : s.own ? s.own.label : s.note}, ${String(this.sheet.get().val[s.id]).replace(/[.\s]+$/, '')}.`).join(' ')}`.trim() },
        { label: 'Учебная песочница', info: true, text: `Выполнено заданий ${missionsDone(this.hub.get())} из ${MISSIONS.length}.` }],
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
