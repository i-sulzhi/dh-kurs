/** The worksheet under a section: steps for the student, each with a message to copy and a tick. */
import { el } from '../lecture/ui.js';
import { STEPS, ALL_STEPS, judgeNumber, message, vague } from './requests.js';

const empty = () => ({ done: {}, val: {} });
export function makeSheet(io) {
  const get = () => ({ ...empty(), ...(io.get() || {}) });
  return { get, set: io.set, count: () => ALL_STEPS.filter((s) => get().done[s.id]).length };
}

async function copy(text, area, say) {
  try { await navigator.clipboard.writeText(text); say.textContent = 'Скопировано.'; } catch {
    const r = document.createRange?.(); if (r) { r.selectNodeContents(area); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
    say.textContent = 'Текст выделен. Нажмите Ctrl+C.';
  }
}

export function sheetView(id, sheet, onChange = () => {}, runs = {}) {
  const steps = STEPS[id], state = el('p', { class: 'state4', 'aria-live': 'polite' });
  const draw = () => { const n = steps.filter((s) => sheet.get().done[s.id]).length; state.textContent = `Сделано ${n} из ${steps.length}`; state.setAttribute('class', `state4 ${n === steps.length ? 'ok' : ''}`); };
  const keep = (part, key, v) => { const s = sheet.get(); s[part] = { ...s[part], [key]: v }; sheet.set(s); draw(); onChange(); };
  const items = steps.map((s) => {
    const say = el('span', { class: 'note', 'aria-live': 'polite' }), words = el('p', { class: 'ask4', text: s.own ? message(s, sheet.get().val[s.id]) : s.ask || s.act });
    const send = s.ask ? el('button', { type: 'button', text: 'Копировать', onclick: () => copy(words.textContent, words, say) }) : null;
    const tick = el('input', { type: 'checkbox', id: `w-${s.id}`, onchange: (e) => keep('done', s.id, e.target.checked) });
    tick.checked = !!sheet.get().done[s.id];
    const field = () => {
      const out = el('p', { class: 'verdict-l', 'aria-live': 'polite' }), i = el('input', { type: 'text', id: `n-${s.id}`, maxlength: '20', autocomplete: 'off' });
      const judge = () => { const v = s.num ? judgeNumber(s.num, i.value) : null; out.textContent = v ? v.text : ''; out.setAttribute('class', `verdict-l ${v ? (v.ok ? 'ok' : 'off') : ''}`); };
      i.value = sheet.get().val[s.id] || ''; i.addEventListener('input', () => { keep('val', s.id, i.value); judge(); }); judge();
      return el('div', { class: 'num4' }, el('label', { for: `n-${s.id}`, text: s.num ? s.num.label : s.note }), i, out);
    };
    /** The part of the message that the student writes; without it there is nothing to copy. */
    const ownField = () => {
      const hint = el('p', { class: 'note', 'aria-live': 'polite' }), i = el('input', { type: 'text', id: `n-${s.id}`, maxlength: '160', autocomplete: 'off' });
      const show = () => { words.textContent = message(s, i.value); send.disabled = i.value.trim().length < 8; hint.textContent = vague(i.value) ? 'Как вы проверите, что агент это выполнил. Назовите действие.' : s.own.hint; };
      const set = () => { keep('val', s.id, i.value); show(); };
      i.value = sheet.get().val[s.id] || ''; i.addEventListener('input', set); show();
      return el('div', { class: 'own4' }, el('label', { for: `n-${s.id}`, text: s.own.label }), i, el('div', { class: 'own-foot4' }, hint, el('button', { type: 'button', class: 'link', text: 'Взять пример', onclick: () => { i.value = s.own.example; set(); } })));
    };
    const run = runs[s.id];
    return el('li', { class: s.ask ? 'step4 ask' : 'step4 act' },
      el('p', { class: 'cap4', text: `${s.ask ? (s.own ? 'Допишите и отправьте агенту' : 'Отправьте агенту') : 'Сделайте сами'}${s.optional ? ', если осталось время' : ''}` }), s.own ? ownField() : null, words,
      s.ask ? el('div', { class: 'actions' }, send, say) : null,
      el('p', { class: 'look4', text: s.look }), s.num || s.note ? field() : null,
      run ? el('details', { class: 'run4' }, el('summary', { text: 'Как ответил наш Hermes' }), el('p', { class: 'note', text: `Запись от ${run.date}, ${run.seconds} с. ${run.tools.length ? `Инструменты по порядку, ${run.tools.join(', ')}.` : 'Инструменты не понадобились.'}` }), el('p', { class: 'answer4', text: run.answer })) : null,
      el('label', { class: 'tick4', for: `w-${s.id}` }, tick, 'Готово'));
  });
  draw();
  return el('section', { class: 'lab4 sheet4', 'aria-label': 'Рабочий лист' }, el('div', { class: 'lab-h' }, el('h3', { text: 'Рабочий лист для Hermes' }), state), el('ol', { class: 'steps4' }, items));
}
