/**
 * Checked tasks of a lecture: one model (judge) and one view per kind.
 *
 * Kinds: single (one right option), multi (a set of options), order (a sequence), match (each
 * item to one category), number (a number within a tolerance), open (free text, graded by the
 * teacher, decision R6). Scoring is the course rule R5 (scoring.js). The model is pure, so
 * the tests run every question of the lecture through it.
 */

import { el, fill } from './ui.js';
import { emptyTask, attempt, pointsText, MAX_TRIES } from './scoring.js';
import { plural } from '../i18n/ru.js';

export const T = {
  check: 'Проверить',
  first: 'Верно. 1 балл.',
  second: 'Верно со второй попытки. 0,5 балла.',
  shown: 'Это была вторая попытка. Верный ответ теперь отмечен, за задание 0 баллов.',
  wrong: 'Неверно.',
  tryAgain: 'Осталась одна попытка.',
  pick: 'Сначала выберите ответ.',
  pickAll: 'Сначала выберите ответ для каждой строки.',
  number: 'Введите число, например 12,5.',
  missed: 'Отмечены не все верные варианты.',
  up: 'Выше',
  down: 'Ниже',
  choose: 'выберите',
  why: 'Почему так',
  saved: 'Ответ сохранён в этом браузере.',
};

/** Parse a number typed with a comma or a point. */
export function parseNumber(s) {
  const clean = String(s ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (!/^[-−]?\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean.replace('−', '-'));
}

/** Deterministic shuffle that never returns the right order (for order tasks). */
export function shuffled(ids, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.every((x, i) => x === ids[i])) a.push(a.shift());
  return a;
}

/** The right answer of a task, in the shape of its answers. */
export function rightAnswer(spec) {
  switch (spec.kind) {
    case 'single': return spec.options.findIndex((o) => o.right);
    case 'multi': return spec.options.map((o, i) => (o.right ? i : -1)).filter((i) => i >= 0);
    case 'order': return spec.items.map((it) => it.id);
    case 'match': return spec.pairs.map((p) => p.to);
    case 'number': return pointsText(spec.answer);
    default: return null;
  }
}

/**
 * @returns {{complete: boolean, right?: boolean, msg: string}}
 *   complete false: the answer is not finished and costs no try.
 */
/** Words in an open answer: runs of letters or digits, so dashes and numbers alone do not count twice. */
export function wordCount(text) {
  return (String(text || '').match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
}

export function judge(spec, answer) {
  switch (spec.kind) {
    case 'single': {
      if (answer === null || answer === undefined || answer < 0) return { complete: false, msg: T.pick };
      const o = spec.options[answer];
      return { complete: true, right: !!o.right, msg: o.right ? '' : o.why };
    }
    case 'multi': {
      const set = new Set(answer || []);
      if (!set.size) return { complete: false, msg: T.pick };
      const wrong = spec.options.findIndex((o, i) => set.has(i) && !o.right);
      if (wrong >= 0) return { complete: true, right: false, msg: spec.options[wrong].why };
      const missed = spec.options.some((o, i) => o.right && !set.has(i));
      return { complete: true, right: !missed, msg: missed ? T.missed : '' };
    }
    case 'order': {
      const ids = spec.items.map((it) => it.id);
      const k = (answer || []).filter((id, i) => id === ids[i]).length;
      const right = k === ids.length;
      return { complete: true, right,
        msg: right ? '' : `На своих местах ${k} ${plural(k, 'шаг', 'шага', 'шагов')} из ${ids.length}.` };
    }
    case 'match': {
      const a = answer || [];
      if (spec.pairs.some((_, i) => a[i] === null || a[i] === undefined || a[i] < 0)) return { complete: false, msg: T.pickAll };
      const k = spec.pairs.filter((p, i) => a[i] === p.to).length;
      const right = k === spec.pairs.length;
      return { complete: true, right, msg: right ? '' : `Верно ${k} из ${spec.pairs.length}.` };
    }
    case 'number': {
      const v = parseNumber(answer);
      if (v === null) return { complete: false, msg: T.number };
      const right = Math.abs(v - spec.answer) <= spec.tolerance + 1e-9;
      return { complete: true, right, msg: right ? '' : spec.hint };
    }
    default: throw new Error(`unknown task kind ${spec.kind}`);
  }
}

/** One try: returns the new saved state and the message to show. */
export function tryTask(spec, saved, answer, now = Date.now()) {
  const j = judge(spec, answer);
  if (!j.complete || saved.task.done) return { saved: { ...saved, answer }, msg: j.msg, counted: false };
  const task = attempt(saved.task, j.right, answer, now);
  let msg;
  if (task.shown) msg = `${T.wrong} ${j.msg} ${T.shown}`.replace(/ +/g, ' ');
  else if (task.done) msg = task.points === 1 ? T.first : T.second;
  else msg = `${T.wrong} ${j.msg} ${T.tryAgain}`.replace(/ +/g, ' ');
  return { saved: { task, answer: task.shown ? rightAnswer(spec) : answer }, msg, counted: true };
}

export const freshSaved = (spec) => ({
  task: emptyTask(),
  answer: spec.kind === 'order' ? shuffled(spec.items.map((it) => it.id), spec.id)
    : spec.kind === 'multi' ? [] : spec.kind === 'match' ? spec.pairs.map(() => -1)
      : spec.kind === 'number' || spec.kind === 'open' ? '' : -1,
});

/**
 * The view of one task.
 * @param {Object} spec
 * @param {{get: Function, set: Function}} io   saved state of this task
 * @param {Function} onChange                    called after every try
 */
export class TaskView {
  constructor(spec, io, onChange = () => {}) {
    this.spec = spec;
    this.io = io;
    this.onChange = onChange;
    this.saved = io.get() || freshSaved(spec);
    this.msg = '';
    this.root = el('div', { class: `task task-${spec.kind}`, id: `task-${spec.id}` });
    this.render();
  }

  get done() { return this.saved.task.done; }

  setAnswer(answer) {
    if (this.done) return;
    this.saved = { ...this.saved, answer };
    this.io.set(this.saved);
    if (this.spec.kind !== 'open') this.render();
  }

  onCheck() {
    const r = tryTask(this.spec, this.saved, this.saved.answer);
    this.saved = r.saved;
    this.msg = r.msg;
    this.io.set(this.saved);
    this.render();
    this.onChange(this);
  }

  inputs() {
    const s = this.spec;
    const a = this.saved.answer;
    const off = this.done;
    const name = `q-${s.id}`;
    if (s.kind === 'single' || s.kind === 'multi') {
      // spec.mix (lecture 4) shows the options in an order of its own; answers keep the original numbers
      const order = s.mix ? shuffled(s.options.map((_, i) => i), `${s.mix}-${s.id}`) : s.options.map((_, i) => i);
      return el('div', { class: 'options', role: s.kind === 'single' ? 'radiogroup' : 'group' },
        order.map((i) => {
          const o = s.options[i];
          const checked = s.kind === 'single' ? a === i : (a || []).includes(i);
          const input = el('input', { type: s.kind === 'single' ? 'radio' : 'checkbox', name, checked, disabled: off,
            onchange: () => {
              if (s.kind === 'single') this.setAnswer(i);
              else this.setAnswer(checked ? a.filter((x) => x !== i) : [...a, i].sort((x, y) => x - y));
            } });
          const mark = off ? (o.right ? 'right' : checked ? 'wrong' : '') : '';
          return el('label', { class: `option ${mark}` }, input, el('span', { text: o.text }),
            off && (o.right || checked) && o.why ? el('small', { class: 'why', text: o.why }) : null);
        }));
    }
    if (s.kind === 'order') {
      const byId = Object.fromEntries(s.items.map((it) => [it.id, it]));
      const move = (i, d) => {
        const next = [...a];
        [next[i], next[i + d]] = [next[i + d], next[i]];
        this.setAnswer(next);
        // keyboard focus follows the moved row (its button in the same direction, else the other one)
        const row = this.root.querySelectorAll && this.root.querySelectorAll('.order li')[i + d];
        const btns = row ? [...row.querySelectorAll('.ord-btn')] : [];
        const b = (d < 0 ? btns[0] : btns[1]);
        const target = b && !b.disabled ? b : btns.find((x) => !x.disabled);
        if (target && target.focus) target.focus();
      };
      return el('ol', { class: 'order' }, a.map((id, i) => el('li', { class: off && id === s.items[i].id ? 'right' : '' },
        el('span', { class: 'order-text', text: byId[id].text }),
        el('span', { class: 'order-btns' },
          el('button', { type: 'button', class: 'ord-btn', 'aria-label': `${T.up}: ${byId[id].text}`, text: '↑', disabled: off || i === 0, onclick: () => move(i, -1) }),
          el('button', { type: 'button', class: 'ord-btn', 'aria-label': `${T.down}: ${byId[id].text}`, text: '↓', disabled: off || i === a.length - 1, onclick: () => move(i, 1) })))));
    }
    if (s.kind === 'match') {
      return el('div', { class: 'match' }, s.pairs.map((p, i) => {
        const sel = el('select', { disabled: off, 'aria-label': p.text,
          onchange: (e) => { const next = [...a]; next[i] = Number(e.target.value); this.setAnswer(next); } },
        el('option', { value: '-1', text: `(${T.choose})` }),
        s.to.map((label, j) => el('option', { value: String(j), text: label, selected: a[i] === j })));
        return el('label', { class: `match-row ${off ? (a[i] === p.to ? 'right' : 'wrong') : ''}` },
          el('span', { class: 'match-text', text: p.text }), sel);
      }));
    }
    if (s.kind === 'number') {
      const input = el('input', { type: 'text', inputmode: 'decimal', value: a ?? '', disabled: off, 'aria-label': s.prompt,
        oninput: (e) => { this.saved = { ...this.saved, answer: e.target.value }; this.io.set(this.saved); },
        onkeydown: (e) => { if (e.key === 'Enter') this.onCheck(); } });
      return el('div', { class: 'number' }, input, s.unit ? el('span', { text: s.unit }) : null);
    }
    if (s.kind === 'open') {
      const count = el('small', { class: 'note words', 'aria-live': 'polite' });
      const showCount = (v) => { const n = wordCount(v); const short = s.minWords && n > 0 && n < s.minWords ? ` Нужно хотя бы ${s.minWords} ${plural(s.minWords, 'слово', 'слова', 'слов')}.` : ''; count.textContent = `${n} ${plural(n, 'слово', 'слова', 'слов')}.${short} ${T.saved}`; };
      const area = el('textarea', { rows: 8, 'aria-label': s.prompt,
        oninput: (e) => { this.saved = { ...this.saved, answer: e.target.value }; this.io.set(this.saved); this.onChange(this); showCount(e.target.value); } });
      area.value = a || '';
      showCount(area.value);
      return el('div', { class: 'open' }, area, count);
    }
    throw new Error(`unknown task kind ${s.kind}`);
  }

  render() {
    const s = this.spec;
    const t = this.saved.task;
    const tries = s.kind === 'open' ? null
      : t.done ? null : el('small', { class: 'tries', text: t.tries ? `Попытка 2 из ${MAX_TRIES}` : `Попытка 1 из ${MAX_TRIES}` });
    const msgCls = t.done ? (t.shown ? 'shown' : 'ok') : (this.msg ? 'off' : '');
    let msg = this.msg;
    if (!msg && t.done) msg = t.shown ? T.shown : t.points === 1 ? T.first : T.second;
    fill(this.root, 
      // a short heading per question, the prompt as text (audit A2)
      s.num ? el('div', { class: 'task-head' },
        el('h3', { class: 'task-num' }, el('span', { class: 'qnum', 'aria-hidden': 'true', text: s.num }), el('span', { class: 'sr-only', text: `Вопрос ${s.num}` })),
        el('p', { class: 'task-title', text: s.prompt })) : el('p', { class: 'task-prompt', text: s.prompt }),
      s.lead ? el('p', { class: 'note', text: s.lead }) : null,
      this.inputs(),
      s.kind === 'open' ? null : el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'primary', text: T.check, disabled: t.done, onclick: () => this.onCheck() }), tries),
      s.kind === 'open' ? null : el('p', { class: `feedback ${msgCls}`, 'aria-live': 'polite', text: msg }),
      t.done && s.explain ? el('p', { class: 'explain' }, el('strong', { text: `${T.why}. ` }), s.explain) : null);
  }

  /** For the report. */
  result() { return this.saved.task; }
}
