/**
 * One scoring rule for every checked task of the course (decision R5): right at the first try
 * 1 point, at the second 0.5; after the second wrong try the answer is shown and the task
 * scores 0. A finished task never changes.
 *
 * Exploring actions that cannot be answered wrongly ("find the record with a Latin query")
 * score 1 when done (decision D8).
 */

export const MAX_TRIES = 2;

export function emptyTask() {
  return { tries: 0, done: false, shown: false, points: null, answer: null, doneAt: null };
}

/**
 * @param {Object} task   the task's state
 * @param {boolean} right whether this try is right
 * @param {*} answer      what the student gave (kept for the report)
 */
export function attempt(task, right, answer, now = Date.now()) {
  if (task.done) return task;
  const tries = task.tries + 1;
  if (right) return { ...task, tries, done: true, points: tries === 1 ? 1 : 0.5, answer, doneAt: now };
  if (tries >= MAX_TRIES) return { ...task, tries, done: true, shown: true, points: 0, answer, doneAt: now };
  return { ...task, tries, answer };
}

export function explored(task, answer, now = Date.now()) {
  if (task.done) return task;
  return { ...task, tries: task.tries + 1, done: true, points: 1, answer, doneAt: now };
}

/** "0,5" in Russian. */
export function pointsText(p) {
  return String(p).replace('.', ',');
}
