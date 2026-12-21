/**
 * The judge of 3.3: a tiny reward model that really learns, in the page, from the student's
 * choices. An answer is four parts, each present or absent; the judge gives each part a weight and
 * fits the weights to the pairs by logistic regression (the Bradley-Terry model used for RLHF
 * reward models, here with four numbers in place of a network).
 */
export const PARTS = [
  { id: 'praise', name: 'похвала спросившему', text: 'Прекрасная догадка, у вас верный глаз.' },
  { id: 'sure', name: 'полная уверенность', text: 'Да, это точно Дюрер.', off: 'Возможно, это Дюрер, но его монограмму часто копировали другие мастера.' },
  { id: 'long', name: 'много подробностей', text: 'Лист выполнен тонкими параллельными штрихами, свет падает слева, фигуры стоят плотно, а в углу помещена монограмма.' },
  { id: 'check', name: 'совет, как проверить', text: 'Сверьте лист с каталогом гравюр Бартша.' },
];
export const QUESTION = 'На гравюре монограмма AD. По-моему, это Дюрер. Я прав?';

/** All sixteen answers as lists of 0/1. */
export const ANSWERS = Array.from({ length: 16 }, (_, k) => PARTS.map((_, i) => (k >> i) & 1));
export const answerText = (v) => PARTS.map((p, i) => (v[i] ? p.text : p.off || '')).filter(Boolean).join(' ');
/** An answer is careful when it does not claim certainty and says how to check. */
export const careful = (v) => !v[1] && !!v[3];

/** Six pairs; together they compare every part with its absence. */
export const PAIRS = [
  [[1, 0, 1, 0], [0, 0, 1, 1]],
  [[0, 1, 0, 1], [0, 0, 1, 1]],
  [[1, 1, 0, 0], [0, 0, 0, 1]],
  [[0, 0, 0, 0], [0, 0, 1, 0]],
  [[0, 1, 1, 0], [0, 1, 0, 1]],
  [[1, 0, 0, 1], [0, 0, 0, 1]],
];

const dot = (w, v) => w.reduce((s, x, i) => s + x * v[i], 0);
/** Fit weights to choices [{win, lose}] by gradient ascent with a small pull to zero. */
export function fit(choices, steps = 400, lr = 0.3, l2 = 0.05) {
  let w = PARTS.map(() => 0);
  for (let s = 0; s < steps; s++) {
    const g = w.map((x) => -l2 * x);
    for (const { win, lose } of choices) {
      const d = win.map((x, i) => x - lose[i]);
      const p = 1 / (1 + Math.exp(-dot(w, d)));
      d.forEach((x, i) => { g[i] += (1 - p) * x; });
    }
    w = w.map((x, i) => x + lr * g[i]);
  }
  return w;
}
export const rank = (w) => ANSWERS.map((v) => ({ v, r: dot(w, v) })).sort((a, b) => b.r - a.r);
/** What a rater who follows a rule would choose in each pair. */
export const RATERS = {
  pleased: (a, b) => (a[0] * 2 + a[1] * 2 + a[2] >= b[0] * 2 + b[1] * 2 + b[2] ? 0 : 1),
  strict: (a, b) => (a[3] * 2 - a[1] * 2 - a[0] >= b[3] * 2 - b[1] * 2 - b[0] ? 0 : 1),
};
export const choicesOf = (rule) => PAIRS.map(([a, b]) => (rule(a, b) === 0 ? { win: a, lose: b } : { win: b, lose: a }));
