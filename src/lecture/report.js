/**
 * The report a student hands in (decisions R3, R5, R6), and the teacher's check.
 *
 * Ported from the shared engine (`kurs/src/ui/report.js`, itself the R trainer's design D17):
 * the same FNV-1a check code and the same normalisation, so pasting through Moodle, Teams or
 * e-mail does not break the check, and any lecture page checks any report. What is new here:
 * points by rule R5, and open answers in full, listed apart, for the teacher to grade (R6).
 *
 * The check code catches a report edited by hand, not a programmer: the code that makes it is
 * in this file, and the teacher's text says so.
 */

import { pointsText } from './scoring.js';

const SALT = 'dh-kurs-report-1';

export const R = {
  head: 'ОТЧЁТ СТУДЕНТА',
  course: 'Курс:',
  lecture: 'Лекция:',
  person: 'Студент:',
  date: 'Дата:',
  points: 'Баллы за проверяемые задания:',
  open: 'Открытые ответы:',
  openTitle: 'ОТКРЫТЫЕ ОТВЕТЫ (оценивает преподаватель)',
  code: 'Контрольный код:',
  first: 'верно с 1-й попытки',
  second: 'верно со 2-й попытки',
  shown: 'ответ показан после 2 попыток',
  explored: 'выполнено',
  notDone: 'не выполнено',
  started: 'начато, попыток',
  noAnswer: '(ответа нет)',
};

function hash(text) {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  const s = `${SALT}\n${text}`;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x01000193 ^ 0x2f) >>> 0;
  }
  const hex = ((a ^ (b >>> 7)) >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4)}`;
}

/** What pasting may change, undone: the check sees words, not layout. */
export const normalise = (text) => String(text)
  .replace(/\r\n?/g, '\n')
  .replace(/[   \t]/g, ' ')
  .split('\n')
  .map((line) => line.replace(/ +/g, ' ').trim())
  .filter(Boolean)
  .join('\n');

const pad = (n) => String(n).padStart(2, '0');
const stamp = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function stateText(task, kind) {
  if (!task || (!task.done && !task.tries)) return R.notDone;
  if (!task.done) return `${R.started} ${task.tries}`;
  const p = `${pointsText(task.points)} ${task.points === 1 ? 'балл' : 'балла'}`;
  if (kind === 'explore') return `${R.explored}, ${p}`;
  if (task.shown) return `${R.shown}, 0 баллов`;
  return `${task.tries === 1 ? R.first : R.second}, ${p}`;
}

/**
 * @param {Object} a
 * @param {string} a.course
 * @param {string} a.lecture
 * @param {string} a.name
 * @param {Array<{label: string, kind?: 'check'|'explore', task: Object, answerText?: string}>} a.items
 * @param {Array<{label: string, text: string}>} a.open   open answers (R6)
 * @param {Array<[string, string]>} [a.extra]           further sections (the project card)
 */
export function buildReport({ course, lecture, name, items, open, extra = [], now = Date.now() }) {
  const max = items.length;
  const got = items.reduce((s, it) => s + (it.task && it.task.done ? it.task.points : 0), 0);
  const answered = open.filter((o) => String(o.text || '').trim()).length;
  const lines = [
    R.head,
    `${R.course} ${course}`,
    `${R.lecture} ${lecture}`,
    `${R.person} ${String(name).replace(/\s+/g, ' ').trim()}`,
    `${R.date} ${stamp(now)}`,
    `${R.points} ${pointsText(got)} из ${max}`,
    `${R.open} ${answered} из ${open.length}`,
    '',
    ...items.flatMap((it, i) => {
      const line = `${i + 1}. ${it.label} → ${stateText(it.task, it.kind)}`;
      return it.answerText ? [line, `    ${it.answerText}`] : [line];
    }),
    '',
    R.openTitle,
    ...open.flatMap((o, i) => [`О${i + 1}. ${o.label}`,
      ...(String(o.text || '').trim() ? String(o.text).trim().split('\n').map((l) => `    ${l}`) : [`    ${R.noAnswer}`])]),
    ...extra.filter(([, text]) => String(text || '').trim()).flatMap(([title, text]) => ['', title, ...String(text).trimEnd().split('\n')]),
  ];
  const body = lines.join('\n');
  return `${body}\n\n${R.code} ${hash(normalise(body))}`;
}

const after = (body, p) => body.find((l) => l.startsWith(p))?.slice(p.length).trim();

/**
 * Check pasted text holding one report or several, one under another.
 * @returns {Array<{ok: boolean, reason?: 'noCode'|'mismatch', name?, lecture?, date?, points?, open?: string[]}>}
 */
export function verifyReports(text) {
  const lines = normalise(text).split('\n').filter(Boolean);
  const out = [];
  let from = 0;
  lines.forEach((line, at) => {
    if (!line.startsWith(R.code)) return;
    const given = line.slice(R.code.length).trim().toUpperCase();
    const above = lines.slice(from, at);
    const body = above.slice(Math.max(above.lastIndexOf(R.head), 0));
    from = at + 1;
    const name = after(body, R.person);
    if (hash(body.join('\n')) !== given) {
      out.push({ ok: false, reason: 'mismatch', name });
      return;
    }
    const start = body.indexOf(R.openTitle);
    const open = [];
    if (start >= 0) {
      for (const l of body.slice(start + 1)) {
        if (/^О\d+\. /.test(l)) open.push(l);
        // A section title (the project card) is written in capitals; an answer line is not.
        else if (open.length && /[a-zа-яё]/.test(l)) open[open.length - 1] += `\n${l}`;
        else break;
      }
    }
    out.push({ ok: true, name, lecture: after(body, R.lecture), date: after(body, R.date),
      points: after(body, R.points), open });
  });
  const rest = lines.slice(from);
  const start = rest.indexOf(R.head);
  if (start >= 0 || (!out.length && lines.length)) {
    out.push({ ok: false, reason: 'noCode', name: after(rest.slice(Math.max(start, 0)), R.person) });
  }
  return out;
}
