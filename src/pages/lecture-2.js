/**
 * Lecture 2, part 1, as one page. Draft for the author (2026-12-14): sections 2.1 and 2.2 with
 * their stages. The name screen, questions and report of lecture 1 come once the sections are
 * agreed (docs/lecture-2-plan.md).
 */

import { el } from '../lecture/ui.js';
import { scrolly, regHeading } from '../lecture/scrolly.js';
import { lecture, sections } from '../lecture2/content.js';
import * as S from '../lecture2/stages.js';
import { LM } from '../lecture2/lm-data.js';
import { TOKENS } from '../lecture2/tokens-data.js';
import { LANGS } from '../lecture2/languages-data.js';
import { TinyModel } from '../lecture2/tiny.js';
import { sectionsA } from '../lecture1/content-a.js';
import { sectionsB } from '../lecture1/content-b.js';

/** The tiny model of 2.4 learns from the text of lecture 1. */
export const LECTURE1_TEXT = [...sectionsA, ...sectionsB].flatMap((s) => s.text).join(' ');

/** "Qwen3, 0,6 млрд параметров" from the saved run. */
export function modelName(lm) {
  const b = (lm.params / 1e9).toFixed(1).replace('.', ',');
  return `${lm.model.split('/')[1].split('-')[0]} (${b} млрд параметров)`;
}

export class App {
  constructor(root) {
    this.root = root;
    const ctx = { lm: { ...LM, name: modelName(LM) }, tokens: TOKENS, langs: LANGS, makeModel: () => new TinyModel(LECTURE1_TEXT) };
    const toc = el('ol', { class: 'toc' }, sections.map((s) => el('li', {},
      el('a', { href: `#${s.id}`, text: `${s.num}. ${s.title}` }), el('span', { class: 'min', text: ` ${s.min} мин` }))));
    const body = sections.map((s) => el('section', { class: 'lsection', id: s.id },
      el('h2', {}, el('span', { class: 'snum', text: s.num }), el('span', { class: 'sr-only', text: '. ' }), regHeading('span', s.title)),
      scrolly(s.text, S[`stage${s.num.replace('.', '')}`](ctx)),
      el('p', { class: 'to-plan' }, el('a', { href: '#plan', text: 'К плану лекции' }))));
    root.replaceChildren(
      el('header', { class: 'lhead plain' },
        el('div', { class: 'lhead-text' },
          el('p', { class: 'kicker', text: lecture.course }),
          el('h1', { text: `Лекция ${lecture.number}. ${lecture.title}` }),
          el('p', { class: 'part', text: lecture.part }),
          el('p', { class: 'draft', text: 'Черновик для автора курса. Пока готовы разделы 2.1–2.4.' }))),
      el('aside', { class: 'idea' }, el('strong', { text: 'Главная мысль лекции' }), lecture.idea),
      el('nav', { class: 'plan', id: 'plan', 'aria-label': 'План лекции' }, el('h2', { text: 'План' }), toc),
      ...body);
  }
}
