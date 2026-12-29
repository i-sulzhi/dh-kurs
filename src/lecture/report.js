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
  // Capitals only: the open-answer reader stops at a line without lower-case letters.
  transfer: 'ДАННЫЕ ДЛЯ ПЕРЕНОСА НА ДРУГОЙ КОМПЬЮТЕР (НЕ МЕНЯТЬ)',
};

// ---------------------------------------------------------------- transfer data (D19)
//
// A student who starts in the lab and finishes at home pastes the report into the names
// screen, and the page puts every saved answer back. The report carries them as one block of
// base64url lines under R.transfer: JSON of the person's saved keys, deflated when the browser
// can, so a full report stays short. The block is part of the checked text, so an edited block
// fails the check code and is never loaded. First character: 'z' deflated, 'j' plain JSON.

const LINE = 76;

function toB64url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(text) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function through(stream, bytes) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

/** Saved state as report lines. @param {Object} state  plain JSON-able object */
export async function packState(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let code;
  try { code = `z${toB64url(await through(new CompressionStream('deflate-raw'), bytes))}`; } catch { code = `j${toB64url(bytes)}`; }
  const lines = [];
  for (let i = 0; i < code.length; i += LINE) lines.push(code.slice(i, i + LINE));
  return lines;
}

/** Report lines back to the state object; throws on damaged data. */
export async function unpackState(lines) {
  const code = lines.join('').replace(/\s+/g, '');
  if (!/^[zj][A-Za-z0-9_-]+$/.test(code)) throw new Error('bad transfer data');
  let bytes = fromB64url(code.slice(1));
  if (code[0] === 'z') bytes = await through(new DecompressionStream('deflate-raw'), bytes);
  return JSON.parse(new TextDecoder().decode(bytes));
}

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
  .replace(/\ufeff/g, '')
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
 * @param {Array<{label: string, text: string, info?: boolean}>} a.open   open answers (R6); info marks a note that is printed but not counted
 * @param {Array<[string, string]>} [a.extra]           further sections (the project card)
 * @param {string[]} [a.transfer]                       packState() lines, printed last
 */
export function buildReport({ course, lecture, name, items, open, extra = [], transfer = [], now = Date.now() }) {
  const max = items.length;
  const got = items.reduce((s, it) => s + (it.task && it.task.done ? it.task.points : 0), 0);
  const asked = open.filter((o) => !o.info);
  const answered = asked.filter((o) => String(o.text || '').trim()).length;
  const lines = [
    R.head,
    `${R.course} ${course}`,
    `${R.lecture} ${lecture}`,
    `${R.person} ${String(name).replace(/\s+/g, ' ').trim()}`,
    `${R.date} ${stamp(now)}`,
    `${R.points} ${pointsText(got)} из ${max}`,
    `${R.open} ${answered} из ${asked.length}`,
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
    ...(transfer.length ? ['', R.transfer, ...transfer] : []),
  ];
  const body = lines.join('\n');
  return `${body}\n\n${R.code} ${hash(normalise(body))}`;
}

const after = (body, p) => body.find((l) => l.startsWith(p))?.slice(p.length).trim();

/**
 * Check pasted text holding one report or several, one under another.
 * @returns {Array<{ok: boolean, reason?: 'noCode'|'mismatch', name?, lecture?, date?, points?, open?: string[], transfer?: string[]}>}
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
    const t = body.indexOf(R.transfer);
    out.push({ ok: true, name, lecture: after(body, R.lecture), date: after(body, R.date),
      points: after(body, R.points), open, transfer: t >= 0 ? body.slice(t + 1) : [] });
  });
  const rest = lines.slice(from);
  const start = rest.indexOf(R.head);
  if (start >= 0 || (!out.length && lines.length)) {
    out.push({ ok: false, reason: 'noCode', name: after(rest.slice(Math.max(start, 0)), R.person) });
  }
  return out;
}

/**
 * File name for a downloaded report: "Отчёт_лекция_1_Анна_Ковальчик_2026-12-15.txt".
 * Characters that Windows forbids in file names and spaces become "_".
 */
export function reportFileName(lectureNumber, name, now = Date.now()) {
  const d = new Date(now);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const who = String(name || '').trim().replace(/[\\/:*?"<>|\s.]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'без_имени';
  return `Отчёт_лекция_${lectureNumber}_${who}_${day}.txt`;
}

/** The bytes of a downloaded report: UTF-8 with a byte-order mark and Windows line ends, so Notepad shows Cyrillic. */
export const reportFileText = (text) => `﻿${String(text).replace(/\r?\n/g, '\r\n')}`;

/** Save text as a file through the browser, no server needed. Returns false if the browser refused. */
export function downloadText(fileName, text, doc = globalThis.document) {
  try {
    const url = URL.createObjectURL(new Blob([reportFileText(text)], { type: 'text/plain;charset=utf-8' }));
    const a = doc.createElement('a');
    a.href = url;
    a.download = fileName;
    a.hidden = true;
    doc.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}
