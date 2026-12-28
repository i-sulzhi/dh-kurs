/**
 * The start page of the course (D44), after the R trainer: who is working, then the list of
 * lectures with this person's progress. The name chosen here is the one the lectures use
 * (the same store and session key), so a student types it once.
 */

import { el } from '../lecture/ui.js';
import { Store, cleanName } from '../lecture/store.js';
import { verifyReports, unpackState } from '../lecture/report.js';
import { pointsText } from '../lecture/scoring.js';
import { plural } from '../i18n/ru.js';
import { lecture as lecture1, sectionsA } from '../lecture1/content-a.js';
import { sectionsB } from '../lecture1/content-b.js';
import { questions as questions1 } from '../lecture1/questions.js';
import { lecture as lecture2, sections as sections2 } from '../lecture2/content.js';
import { questions as questions2 } from '../lecture2/questions.js';
import { lecture as lecture3, sections as sections3 } from '../lecture3/content.js';
import { questions as questions3 } from '../lecture3/questions.js';
import { lecture as lecture4, sections as sections4 } from '../lecture4/content.js';
import { questions as questions4 } from '../lecture4/questions.js';

const CURRENT = 'dh-kurs.current';

/** One entry per lecture; `about` says in plain words what the student will find out. */
export const LECTURES = [
  { ...lecture1, sections: [...sectionsA, ...sectionsB], questions: questions1,
    about: 'Как музейный предмет, рукопись или фотография становятся данными и что при этом теряется.' },
  { ...lecture2, sections: sections2, questions: questions2,
    about: 'Как языковая модель учится, почему она отвечает уверенно и почему её ответы нужно проверять.' },
  { ...lecture3, sections: sections3, questions: questions3,
    about: 'Как из модели получается помощник, который ищет в каталогах и выполняет работу по шагам.' },
  { ...lecture4, sections: sections4, questions: questions4,
    about: 'Как настроить агента Hermes и провести с ним проект. Папка, данные, код, навыки, помощники, расписание и отчёт.' },
].map((l) => ({ ...l, file: `lecture-${l.number}.html`, prefix: `l${l.number}.` }));

/** Answered questions and points of the chosen person in one lecture. */
export function progress(store, l) {
  const done = l.questions.map((q) => store.get(l.prefix + q.id)).map((v) => v && v.task).filter((t) => t && t.done);
  return { done: done.length, of: l.questions.length, points: done.reduce((s, t) => s + (t.points || 0), 0),
    started: Object.keys(store.dump(l.prefix)).length > 0 };
}

const notSaved = () => el('p', { class: 'not-saved', role: 'alert', text: 'Этот браузер не даёт сохранять ответы. Так бывает в режиме инкогнито или при строгих настройках сайта. Ответы пропадут, если закрыть страницу лекции.' });

export class App {
  constructor(root, { store = new Store() } = {}) {
    this.root = root;
    this.store = store;
    // the site's address used to open lecture 1, so old links to its sections still work
    if (/^#(s\d|plan|glossary|sources|questions|report)$/.test(globalThis.location?.hash || '')) {
      globalThis.location.replace(`lecture-1.html${globalThis.location.hash}`);
      return;
    }
    // back from a lecture: the browser may show a kept copy of this page with old numbers
    globalThis.addEventListener?.('pageshow', (e) => { if (e.persisted) this.open(); });
    this.open();
  }

  open() {
    let id = null;
    try { id = sessionStorage.getItem(CURRENT); } catch { /* no session storage */ }
    const p = id && this.store.people().find((x) => x.id === id);
    if (p) { this.store.use(p.name); this.showCourse(); } else this.showWho();
  }

  enter(name) {
    const p = this.store.use(name);
    try { sessionStorage.setItem(CURRENT, p.id); } catch { /* ignore */ }
    this.showCourse();
    globalThis.scrollTo?.(0, 0);
  }

  head() {
    return [el('p', { class: 'kicker', text: 'Курс для магистратуры' }), el('h1', { text: 'Введение в цифровые гуманитарные науки' }),
      el('p', { class: 'start-sub', text: 'Новые методы исследования культурного наследия' })];
  }

  // ------------------------------------------------------------ who is working

  showWho() {
    const people = this.store.people();
    const input = el('input', { type: 'text', id: 'who-name', autocomplete: 'off', maxlength: '60', placeholder: 'Имя и фамилия' });
    const msg = el('p', { class: 'feedback off', 'aria-live': 'polite' });
    const go = () => { if (cleanName(input.value)) this.enter(input.value); else msg.textContent = 'Введите имя.'; };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    this.root.replaceChildren(el('main', { class: 'start' }, ...this.head(),
      el('p', { text: 'Здесь собраны лекции курса. Каждую можно читать, рассматривать рисунки, нажимать на них и отвечать на вопросы. Опыта с искусственным интеллектом не нужно.' }),
      el('section', { class: 'start-card' },
        el('h2', { text: 'Кто работает?' }),
        ...(people.length ? [el('p', { text: 'Если вы уже начинали на этом компьютере, нажмите на своё имя.' }),
          el('div', { class: 'people' }, people.map((p) => el('button', { type: 'button', text: p.name, onclick: () => this.enter(p.name) })))] : []),
        el('p', {}, el('label', { for: 'who-name', text: people.length ? 'Или введите новое имя.' : 'Введите имя и фамилию. Они попадут в отчёт для преподавателя.' })),
        el('div', { class: 'who-row' }, input, el('button', { type: 'button', class: 'primary', text: 'Начать', onclick: go })),
        msg,
        this.store.persistent ? el('p', { class: 'note', text: 'Имя и ответы хранятся только в этом браузере и никуда не отправляются. Ваше имя видят те, кто работает на этом компьютере после вас.' }) : notSaved()),
      this.bringPanel(), this.teacherPanel()));
    input.focus?.();
  }

  // ------------------------------------------------------------ the list of lectures

  showCourse() {
    const list = LECTURES.map((l) => ({ l, p: progress(this.store, l) }));
    // the one to go on with: the first lecture whose questions are not all answered
    const next = list.find(({ p }) => p.done < p.of);
    const card = ({ l, p }) => {
      const full = p.done === p.of;
      return el('li', { class: `lec${full ? ' full' : ''}` },
        el('span', { class: 'lec-num', 'aria-hidden': 'true', text: String(l.number) }),
        el('div', { class: 'lec-body' },
          el('h2', {}, el('a', { href: l.file, text: `Лекция ${l.number}. ${l.title}` })),
          el('p', { text: l.about }),
          el('div', { class: 'lec-bar', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.round(100 * p.done / p.of)}%` })),
          el('p', { class: 'note lec-state', text: `Отвечено на ${p.done} из ${p.of} вопросов${p.done ? `, ${pointsText(p.points)} ${plural(p.points, 'балл', 'балла', 'баллов')}` : ''}. На лекцию нужно около ${l.minutes / 60} часов.` }),
          el('div', { class: 'actions' },
            el('a', { class: `btn${next && next.l === l ? ' primary' : ''}`, href: l.file, 'aria-label': `${full ? 'Открыть' : p.started ? 'Продолжить' : 'Начать'} лекцию ${l.number}`, text: full ? 'Открыть' : p.started ? 'Продолжить' : 'Начать' }),
            p.done ? el('a', { class: 'btn', href: `${l.file}#report`, text: 'Собрать отчёт' }) : null),
          el('details', {}, el('summary', { text: 'Разделы лекции' }),
            el('ul', { class: 'lec-toc' }, l.sections.map((s) => el('li', {}, el('a', { href: `${l.file}#${s.id}`, text: `${s.num}. ${s.title}` })))))));
    };
    this.root.replaceChildren(el('main', { class: 'start' }, ...this.head(),
      el('p', { class: 'person' }, 'Работает ', el('strong', { text: this.store.person.name }), '. ',
        el('button', { type: 'button', class: 'link', text: 'Сменить', onclick: () => this.switchPerson() }), ' ',
        el('button', { type: 'button', class: 'link', text: 'Удалить мои данные', onclick: () => this.forget() })),
      ...(this.store.persistent ? [] : [notSaved()]),
      el('ol', { class: 'lectures' }, list.map(card)),
      el('p', { class: 'note', text: 'Идите по порядку, каждая лекция опирается на прошлую. Когда ответите на вопросы, соберите в конце лекции отчёт и отправьте его преподавателю. По каждой лекции нужен свой отчёт.' }),
      this.teacherPanel()));
  }

  switchPerson() {
    try { sessionStorage.removeItem(CURRENT); } catch { /* ignore */ }
    this.store.person = null;
    this.showWho();
    globalThis.scrollTo?.(0, 0);
  }

  forget() {
    if (!window.confirm(`Удалить все ответы ${this.store.person.name} по всем лекциям на этом компьютере? Это нельзя отменить.`)) return;
    this.store.forget();
    this.switchPerson();
  }

  // ------------------------------------------------------------ reports

  /** Answers brought from another computer: one report or several of the same student (D19). */
  bringPanel() {
    const area = el('textarea', { rows: 6, 'aria-label': 'Текст отчёта', placeholder: 'Вставьте весь текст отчёта' });
    const out = el('div', { class: 'bring-out', 'aria-live': 'polite' });
    const say = (text) => out.replaceChildren(el('p', { class: 'feedback off', text }));
    const judge = async () => {
      const all = verifyReports(area.value);
      if (!all.length) return say('Отчёт не найден. Вставьте весь текст отчёта.');
      const broken = all.find((r) => !r.ok);
      if (broken) {
        return say(broken.reason === 'noCode' ? 'В тексте нет контрольного кода. Скопируйте отчёт целиком, до последней строки.'
          : 'Контрольный код не совпадает, значит текст отчёта изменили. Такой отчёт перенести нельзя.');
      }
      const name = all[0].name;
      if (all.some((r) => cleanName(r.name).toLowerCase() !== cleanName(name).toLowerCase())) return say('Это отчёты разных студентов. Вставьте только свои.');
      const parts = [];
      for (const r of all) {
        const l = LECTURES.find((x) => String(r.lecture || '').startsWith(`${x.number}. `));
        if (!l) return say('Это отчёт из другого курса.');
        if (!r.transfer.length) return say('В этом отчёте нет данных для переноса. Соберите отчёт заново на том компьютере, где вы работали.');
        try { parts.push({ l, state: await unpackState(r.transfer) }); } catch { return say('Данные для переноса повреждены. Скопируйте отчёт ещё раз.'); }
      }
      const known = this.store.people().some((x) => x.name.toLowerCase() === cleanName(name).toLowerCase());
      const nums = [...new Set(parts.map(({ l }) => l.number))];
      return out.replaceChildren(el('div', { class: 'feedback ok' },
        el('p', { text: `Отчёт ${name}, ${nums.length > 1 ? 'лекции' : 'лекция'} ${nums.join(', ')}.` }),
        known ? el('p', { text: `На этом компьютере уже есть работа под именем ${name}. Ответы из отчёта заменят прежние ответы по этой лекции.` }) : null,
        el('button', { type: 'button', class: 'primary', text: 'Перенести ответы и продолжить', onclick: () => {
          this.store.use(name);
          for (const { l, state } of parts) this.store.load(state, l.prefix);
          this.enter(name);
        } })));
    };
    return el('details', { class: 'bring' },
      el('summary', { text: 'Начинали на другом компьютере? Перенесите ответы из отчёта' }),
      el('p', { class: 'note', text: 'Вставьте отчёт, который вы собрали там, целиком, вместе с контрольным кодом. Можно вставить сразу отчёты по нескольким лекциям.' }),
      area, el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Проверить отчёт', onclick: judge })), out);
  }

  teacherPanel() {
    const area = el('textarea', { rows: 6, 'aria-label': 'Отчёты студентов', placeholder: 'Вставьте один или несколько отчётов' });
    const out = el('div', { class: 'check-out', 'aria-live': 'polite' });
    const run = () => {
      const res = verifyReports(area.value);
      if (!res.length) { out.replaceChildren(el('p', { text: 'Отчётов не найдено.' })); return; }
      out.replaceChildren(el('ol', {}, res.map((r) => el('li', { class: r.ok ? 'ok' : 'off' },
        el('strong', { text: r.name || '(без имени)' }), '. ',
        r.ok ? `Код верный. Лекция ${r.lecture}. ${r.date}. Баллы ${r.points}.`
          : r.reason === 'noCode' ? 'Нет контрольного кода, отчёт обрезан.' : 'Код не совпадает, значит текст отчёта изменили.',
        r.ok && r.open.length ? el('div', { class: 'open-answers' }, r.open.map((o) => el('pre', { text: o }))) : null))));
    };
    return el('details', { class: 'teacher' },
      el('summary', { text: 'Проверка отчётов (для преподавателя)' }),
      el('p', { class: 'note', text: 'Вставьте отчёты по любым лекциям, хоть все сразу, один под другим. Страница проверит контрольные коды и выпишет открытые ответы для оценки.' }),
      area, el('div', { class: 'actions' }, el('button', { type: 'button', class: 'primary', text: 'Проверить', onclick: run })), out);
  }
}
