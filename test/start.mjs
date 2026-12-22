/**
 * The start page (D44): names, the list of lectures, progress counted from what the lectures
 * save, answers brought from reports, and links that lead to files and sections that exist.
 *
 *   node test/start.mjs   (after node build.mjs)
 */
import { existsSync, readFileSync } from 'node:fs';
import { installDom } from './dom-shim.mjs';

installDom();
const session = new Map();
globalThis.sessionStorage = { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, String(v)), removeItem: (k) => session.delete(k) };
const { App, LECTURES, progress } = await import('../src/pages/start.js');
const { Store } = await import('../src/lecture/store.js');
const { buildReport, packState } = await import('../src/lecture/report.js');

let passed = 0;
const failed = [];
const ok = (cond, name) => { if (cond) passed++; else failed.push(name); };
const backend = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
};
const fresh = () => { session.clear(); const root = document.createElement('div'); const store = new Store(backend()); return { root, store, app: new App(root, { store }) }; };
const button = (root, text) => root.querySelectorAll('button').find((b) => b.textContent === text);
const clean = (root, when) => ok(!/undefined|NaN|\[object /.test(root.textContent), `no undefined or NaN ${when}`);

// the first visit: a name is needed
const { root, store } = fresh();
ok(root.textContent.includes('Кто работает?') && !root.querySelector('.lectures'), 'a new visitor is asked for a name');
clean(root, 'on the first screen');
root.querySelector('input').value = '';
button(root, 'Начать').click();
ok(root.textContent.includes('Введите имя.') && !root.querySelector('.lectures'), 'an empty name is not accepted');
root.querySelector('input').value = '  Анна   Тест ';
button(root, 'Начать').click();
ok(root.querySelectorAll('.lec').length === LECTURES.length && LECTURES.length === 3, 'the list shows every lecture');
ok(root.textContent.includes('Работает Анна Тест'), 'the name is shown');
ok(session.get('dh-kurs.current') === store.person.id, 'the lectures will know the person');
ok(root.querySelectorAll('a.btn').every((a) => a.textContent === 'Начать'), 'nothing is started yet');
clean(root, 'in the list');

// every link leads to a built file and a section of that lecture
for (const a of root.querySelectorAll('a')) {
  const [file, id] = a.getAttribute('href').split('#');
  ok(existsSync(`dist/${file}`), `link to a built page: ${file}`);
  if (id) ok(LECTURES.find((l) => l.file === file).sections.some((s) => s.id === id), `link to a section: ${file}#${id}`);
}
for (const l of LECTURES) {
  ok(readFileSync(`dist/${l.file}`, 'utf8').includes('Все лекции курса'), `${l.file} leads back to the start page`);
  ok(readFileSync(`src/pages/lecture-${l.number}.js`, 'utf8').includes(`const PREFIX = '${l.prefix}';`), `lecture ${l.number}: the same key prefix`);
}
ok(readFileSync('.github/workflows/pages.yml', 'utf8').includes('cp dist/index.html _site/index.html'), 'the start page is published as the root');

// progress is counted from the lectures' own keys
const l1 = LECTURES[0], l2 = LECTURES[1];
l1.questions.forEach((q) => store.set(l1.prefix + q.id, { answer: 1, task: { done: true, points: 1 } }));
store.set(`${l2.prefix}q1`, { answer: 1, task: { done: true, points: 0.5 } });
store.set(`${l2.prefix}q2`, { answer: 1, task: { done: false, tries: 1 } });
const p2 = progress(store, l2);
ok(p2.done === 1 && p2.points === 0.5 && p2.of === l2.questions.length && p2.started, 'progress of lecture 2');
const again = document.createElement('div');
new App(again, { store });
const states = again.querySelectorAll('.lec-state').map((n) => n.textContent);
ok(states[0].startsWith('Отвечено на 10 из 10 вопросов, 10 баллов') && states[1].startsWith('Отвечено на 1 из 10 вопросов, 0,5 балла') && states[2].startsWith('Отвечено на 0 из 11 вопросов.'), `states (${states.join(' | ')})`);
ok(again.querySelectorAll('.lec')[0].classList.contains('full'), 'a finished lecture is marked');
const main = again.querySelectorAll('a.primary');
ok(main.length === 1 && main[0].getAttribute('href') === l2.file && main[0].textContent === 'Продолжить', 'the main button goes on with lecture 2');
clean(again, 'with progress');

// two reports of one student, pasted together on another computer
const report = async (l, name) => buildReport({ course: l.course, lecture: `${l.number}. ${l.title}`, name, items: [], open: [], transfer: await packState(store.dump(l.prefix)) });
const paste = async (text) => {
  const o = fresh();
  o.root.querySelectorAll('textarea')[0].value = text;
  button(o.root, 'Проверить отчёт').click();
  await new Promise((r) => { setTimeout(r, 150); }); // unpacking is asynchronous
  return o;
};
const r1 = await report(l1, 'Анна Тест'), r2 = await report(l2, 'Анна Тест');
const both = await paste(`${r1}\n\n${r2}`);
ok(both.root.textContent.includes('лекции 1, 2'), 'two reports are recognised');
button(both.root, 'Перенести ответы и продолжить')?.click();
ok(both.store.person && progress(both.store, l1).done === 10 && progress(both.store, l2).done === 1, 'the answers of both lectures are back');
ok((await paste(`${r1}\n\n${await report(l2, 'Пётр Другой')}`)).root.textContent.includes('разных студентов'), 'reports of two students are refused');
ok((await paste(r1.replace('Анна', 'Инна'))).root.textContent.includes('Контрольный код не совпадает'), 'an edited report is refused');
ok((await paste('привет')).root.textContent.includes('нет контрольного кода'), 'other text is refused');

// the teacher's check and deleting the data
const t = fresh();
t.root.querySelectorAll('textarea')[1].value = `${r1}\n\n${r2}`;
button(t.root, 'Проверить').click();
ok(t.root.querySelector('.check-out').textContent.split('Код верный').length === 3, 'the teacher sees both reports');
globalThis.window = { confirm: () => true };
button(again, 'Удалить мои данные').click();
ok(store.people().length === 0 && again.textContent.includes('Кто работает?'), 'data of the person is deleted');

// an old link to a section of lecture 1 at the site's address
let went = '';
globalThis.location = { hash: '#s3', replace: (u) => { went = u; } };
fresh();
ok(went === 'lecture-1.html#s3', 'old links to sections of lecture 1 still work');

// writing rules (D14)
const src = readFileSync('src/pages/start.js', 'utf8');
for (const [, s] of src.matchAll(/(?:text|about|placeholder): '([^']*[а-яё][^']*)'/gi)) {
  ok(!s.includes('—') && !/[а-яё]:/i.test(s) && !/, а не /.test(s), `style: ${s.slice(0, 40)}`);
}

console.log(`start page: ${passed} checks passed${failed.length ? `, ${failed.length} FAILED:` : ''}`);
for (const f of failed) console.log('  ', f);
process.exit(failed.length ? 1 : 0);
