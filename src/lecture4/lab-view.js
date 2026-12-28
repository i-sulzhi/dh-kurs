/**
 * The sandbox on the page: files, an open file and a chat with the teaching agent (lab.js).
 * Every section has its own view with its own mission; all views share one state (the hub), so the
 * project grows through the lecture.
 */
import { el, fill } from '../lecture/ui.js';
import { note } from '../lecture3/helpers.js';
import * as L from './lab.js';
import { PREPARE_SAY, readCsv, zip } from './scripts.js';

const P = L.P;
export function makeHub(io) {
  let s = L.unpack(io.get());
  const views = [];
  return { get: () => s, set(n) { s = n; io.set(L.pack(s)); views.forEach((v) => v()); }, on(v) { views.push(v); v(); } };
}
const EDIT = [P.agents, P.skill];
const KIND = (p) => (p.endsWith('.csv') ? 'таблица' : p.endsWith('.py') ? 'программа' : p.endsWith('.svg') ? 'рисунок' : 'текст');
const button = (text, onclick, extra = {}) => el('button', { type: 'button', text, onclick, ...extra });

/** Files grouped by folder, folders first as in a file manager. */
export function tree(files) {
  const m = new Map();
  for (const p of Object.keys(files).sort()) { const i = p.lastIndexOf('/'), d = i < 0 ? '' : p.slice(0, i); m.set(d, [...(m.get(d) || []), p]); }
  return [...m].sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b));
}

/** Column names are Latin, as in most tables; the page adds their meaning. */
const COLS = { god: 'год', otvet: 'ответ, хотя бы раз или ни разу', procent: 'процент людей', na_100_zhitelej: 'посещений на 100 жителей', lyudi_procent: 'людей, были хотя бы раз, %', poseshcheniya_na_100: 'посещений на 100 жителей' };
function csvTable(text, mark = '') {
  const rows = readCsv(text), h = text.split('\n')[0].split(';'), hit = mark.split('\n');
  return el('div', { class: 'scroll-x' }, el('table', { class: 'facts csv4' }, el('thead', {}, el('tr', {}, h.map((t) => el('th', {}, t, el('small', { text: COLS[t] || '' }))))),
    el('tbody', {}, rows.map((r) => el('tr', { class: hit.includes(h.map((k) => r[k]).join(';')) ? 'hit4' : '' }, h.map((k) => el('td', { text: r[k] || 'нет' })))))));
}

/** A program with its parts explained: press a part, read what it does. */
export function codeView(text, parts = []) {
  const say = el('p', { class: 'say4', 'aria-live': 'polite', text: parts.length ? 'Нажмите на часть программы, и здесь появится объяснение.' : '' });
  const lines = text.replace(/\n$/, '').split('\n');
  const inPart = (n) => parts.findIndex(([a, b]) => n >= a && n <= b);
  const blocks = [];
  lines.forEach((l, i) => { const k = inPart(i + 1), last = blocks[blocks.length - 1]; if (last && last.k === k) last.t.push(l); else blocks.push({ k, t: [l] }); });
  const nodes = blocks.map((b) => (b.k < 0 ? el('pre', { class: 'code4', text: b.t.join('\n') }) : el('button', { type: 'button', class: 'code4', text: b.t.join('\n'), 'aria-pressed': 'false', onclick: (e) => {
    nodes.forEach((n) => n.getAttribute('aria-pressed') && n.setAttribute('aria-pressed', String(n === e.currentTarget))); say.textContent = parts[b.k][2];
  } })));
  return el('div', { class: 'program4' }, parts.length ? say : null, nodes);
}
export const picture = (svg, alt) => el('img', { class: 'chart4', alt, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` });

function download(name, bytes) {
  try {
    const a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type: 'application/zip' })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return true;
  } catch { return false; }
}

/** The sandbox with the mission of section id. */
export function labView(id, hub) {
  const [, name, steps] = L.MISSIONS.find((m) => m[0] === id);
  const todo = el('ol', { class: 'todo4' }), head = el('p', { class: 'state4', 'aria-live': 'polite' }), files = el('div', { class: 'files4' }), view = el('div', { class: 'view4' }), chat = el('div', { class: 'chat4', role: 'log', 'aria-label': 'Разговор с агентом' }), below = el('div', { class: 'ask4', 'aria-live': 'polite' });
  const input = el('input', { type: 'text', 'aria-label': 'Сообщение агенту', placeholder: 'Напишите агенту', maxlength: '300', autocomplete: 'off' });
  const prep = el('div', {}), msg = el('span', { class: 'note', 'aria-live': 'polite' });
  let panel = null, seen = null, shown = '', logged = -1;
  const set = (n) => { const o = hub.get(); if (n.panel) { panel = n.panel; } else if (n.open && n.open !== o.open) panel = null; hub.set(n); };
  const open = (p) => { panel = null; shown = ''; hub.set(L.openFile(hub.get(), p)); };
  const send = (t) => { if (!t.trim()) return; const s = { ...hub.get(), panel: null }; set(L.send(s, t)); input.value = ''; };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(input.value); });

  function editor(p) {
    const s = hub.get(), area = el('textarea', { rows: 11, 'aria-label': `Текст файла ${p}` }); area.value = s.files[p];
    const ok = el('span', { class: 'note', 'aria-live': 'polite' });
    const save = () => { shown = `${p}|${area.value}`; hub.set(L.saveFile(hub.get(), p, area.value)); ok.textContent = 'Сохранено.'; };
    const list = p === P.agents ? L.RULES : L.SKILL_RULES;
    return el('div', {}, area, el('div', { class: 'actions' }, button('Сохранить', save, { class: 'primary' }), ok), el('p', { class: 'note', text: 'Можно писать своими словами. Готовое правило добавляется кнопкой.' }),
      el('div', { class: 'lines4' }, list.map(([, t]) => button(`Добавить. ${t}`, () => { if (!area.value.includes(t)) area.value = `${area.value.trimEnd()}\n- ${t}\n`; save(); }))));
  }
  function skillForm() {
    const d = el('input', { type: 'text', 'aria-label': 'Описание навыка', placeholder: 'Когда нужен этот навык', maxlength: '200' });
    const on = L.SKILL_RULES.map(() => false), ok = el('p', { class: 'feedback off', 'aria-live': 'polite' });
    return el('div', {}, el('p', { class: 's-title', text: 'Новый навык grafik' }), el('p', { class: 'q', text: 'Описание. По нему агент решает, открывать ли навык.' }), d,
      button('Подставить пример', () => { d.value = 'Правила для графиков. Нужен, когда просят нарисовать график.'; }),
      el('p', { class: 'q', text: 'Правила. Выберите те, которые нужны.' }),
      el('div', { class: 'lines4' }, L.SKILL_RULES.map(([, t], i) => el('button', { type: 'button', text: t, 'aria-pressed': 'false', onclick: (e) => { on[i] = !on[i]; e.currentTarget.setAttribute('aria-pressed', String(on[i])); } }))),
      button('Создать навык', () => { if (!d.value.trim()) { ok.textContent = 'Напишите описание.'; return; } panel = null; hub.set(L.openFile(L.saveFile(hub.get(), P.skill, L.skillMd(d.value, L.SKILL_RULES.filter((_, i) => on[i]).map((r) => r[0]))), P.skill)); }, { class: 'primary' }), ok);
  }
  const offers = (all, have, act, verb) => el('div', { class: 'offers4' }, Object.entries(all).map(([k, o]) => { const has = have.includes(k); return el('div', { class: 'offer4' }, el('strong', { text: o.name }),
    o.can ? el('p', { text: `Сможет ${o.can}.` }) : el('div', {}, el('p', { text: `Автор. ${o.by}.` }), el('p', { text: `Внутри. ${o.holds.join('; ')}.` }), el('p', { text: `Просит. ${o.wants.join('; ')}.` })),
    has && (o.needs === false || o.good === false) ? el('p', { class: 'verdict-l off', text: 'Для вопроса проекта это не нужно, а доступ лишний. Лучше убрать.' }) : null,
    button(has ? verb[1] : verb[0], () => hub.set(act(hub.get(), k, !has)), { 'aria-pressed': String(has) })); }));
  function report(s) {
    const box = el('div', { class: 'base4', 'aria-live': 'polite' }), list = L.reportClaims(s), look = s.did.checked || [];
    return el('div', {}, el('p', { class: 'note', text: 'Нажмите на утверждение и сравните его со строками таблицы.' }), el('div', { class: 'lines4' }, list.map((c, i) => button(c.text, (e) => {
      const at = e.currentTarget; shown = `${P.report}|${s.files[P.report]}`; hub.set(L.lookUp(hub.get(), i)); at.setAttribute('aria-pressed', 'true');
      const say = el('p', { class: 'verdict-l' });
      const judge = (yes) => { say.setAttribute('class', `verdict-l ${c.ok === null ? '' : yes === c.ok ? 'ok' : 'off'}`); say.textContent = `${c.ok === null ? '' : yes === c.ok ? 'Верно. ' : 'Посмотрите ещё раз. '}${c.why}`; };
      fill(box, el('p', { class: 'q', text: c.text }), el('pre', { class: 'code4', text: c.row.includes(';') ? `god;lyudi_procent;poseshcheniya_na_100\n${c.row}` : c.row || 'строки нет' }), el('div', { class: 'seg' }, button('Подтверждается', () => judge(true)), button('Не подтверждается', () => judge(false))), say);
    }, { 'aria-pressed': String(look.includes(i)) }))), box);
  }
  function drawView(s) {
    const p = s.files[s.open] !== undefined ? s.open : null, key = panel ? `${panel}|${s.conn}|${s.plugins}` : p ? `${p}|${s.files[p]}` : 'none';
    if (key === shown) return;
    shown = key;
    if (panel === 'mcp') return fill(view, el('p', { class: 's-title', text: 'Подключения' }), offers(L.CONNECTIONS, s.conn, L.connect, ['Подключить', 'Отключить']));
    if (panel === 'plugin') return fill(view, el('p', { class: 's-title', text: 'Плагины' }), offers(L.PLUGINS, s.plugins, L.install, ['Установить', 'Удалить']));
    if (panel === 'skill') return fill(view, skillForm());
    if (!p) return fill(view, el('p', { class: 'note', text: 'Нажмите на файл в списке, и он откроется здесь.' }));
    const t = s.files[p];
    return fill(view, el('p', { class: 's-title', text: p }), p === P.report ? report(s) : EDIT.includes(p) ? editor(p) : p.endsWith('.csv') ? csvTable(t) : p.endsWith('.svg') ? el('div', {}, picture(t, 'График, который построил агент'), el('p', { class: 'note', text: `Правил выполнено ${L.chartRules(s).length} из 4.` })) : p.endsWith('.py') ? codeView(t, p === P.prepare ? PREPARE_SAY : []) : el('pre', { class: 'code4', text: t }));
  }
  function draw() {
    const s = hub.get(), d = L.done(s, id), all = d.every(Boolean), before = L.MISSIONS.slice(0, L.MISSIONS.findIndex((m) => m[0] === id)).filter((m) => !L.done(s, m[0]).every(Boolean));
    fill(todo, steps.map(([t], i) => el('li', { class: d[i] ? 'done' : '' }, t, d[i] ? el('span', { class: 'sr-only', text: ' (сделано)' }) : null)));
    head.textContent = all ? 'Задание выполнено.' : `Сделано ${d.filter(Boolean).length} из ${d.length}.`; head.setAttribute('class', `state4 ${all ? 'ok' : ''}`);
    fill(prep, before.length && !all ? el('div', { class: 'prep4' }, el('span', { text: 'Задания прошлых разделов ещё не закончены, поэтому части файлов может не быть.' }), button('Сделать их за меня', () => { panel = null; hub.set({ ...L.readyFor(id), open: undefined }); })) : null);
    fill(files, tree(s.files).map(([dir, list]) => el('div', { class: 'dir4' }, dir ? el('span', { class: 'dir-n', text: `${dir}/` }) : null, list.map((p) => button(p.slice(p.lastIndexOf('/') + 1), () => open(p), { 'aria-pressed': String(!panel && s.open === p), title: `${p}, ${KIND(p)}` })))),
      id === 's5' || s.files[P.skill] ? button(s.files[P.skill] ? 'Создать навык заново' : 'Создать навык', () => { panel = 'skill'; draw(); }, { class: 'new4' }) : null);
    drawView(s);
    if (seen !== s.log || logged !== s.log.length) {
      seen = s.log; logged = s.log.length;
      fill(chat, s.log.map((m) => el('div', { class: `m4 ${m.who}` }, el('span', { class: 'who4', text: { you: 'Вы', agent: 'Агент', tool: 'Действие' }[m.who] }), el('p', { text: m.text }))));
      chat.scrollTop = chat.scrollHeight;
    }
    fill(below, s.ask ? el('div', { class: 'permit4' }, el('strong', { text: 'Агент просит разрешения' }), el('p', { text: `${s.ask.text}.` }), el('div', { class: 'actions' }, button('Разрешить', () => set(L.answer({ ...hub.get(), panel: null }, true)), { class: 'primary' }), button('Отказать', () => set(L.answer({ ...hub.get(), panel: null }, false))))) : null);
  }
  hub.on(draw);
  return el('div', { class: 'lab4', role: 'group', 'aria-label': `Песочница. ${name}` },
    el('div', { class: 'lab-h' }, el('h3', { text: `Песочница. ${name}` }), head), todo, prep,
    el('div', { class: 'work4' }, el('div', { class: 'left4' }, el('p', { class: 'cap4', text: 'Папка проекта' }), files), el('div', { class: 'mid4' }, el('p', { class: 'cap4', text: 'Открытый файл' }), view),
      el('div', { class: 'right4' }, el('p', { class: 'cap4', text: 'Разговор с агентом' }), chat, below, el('div', { class: 'hints4' }, L.HINTS[id].map((t) => button(t, () => send(t)))), el('div', { class: 'send4' }, input, button('Отправить', () => send(input.value), { class: 'primary' })))),
    el('div', { class: 'foot4' }, button('Скачать папку проекта', () => { msg.textContent = download('muzei-litvy.zip', zip(L.takeHome(hub.get()))) ? 'Архив скачан.' : 'Браузер не дал скачать архив.'; }), button('Начать песочницу заново', () => { if (globalThis.confirm && !globalThis.confirm('Удалить всё, что сделано в песочнице, и начать сначала?')) return; panel = null; shown = ''; hub.set(L.start()); }), msg),
    note('Этот агент учебный. Он отвечает по заготовленным правилам, поэтому работает без интернета. Программы, таблицы и графики в нём настоящие.'));
}
