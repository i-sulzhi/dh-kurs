/** The way from a lecture back to the start page of the course (D44). */
import { el } from './ui.js';

export function toCourse() {
  return el('p', { class: 'to-course' }, el('a', { href: 'index.html', text: 'Все лекции курса' }));
}
