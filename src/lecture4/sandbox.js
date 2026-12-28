/**
 * The recorded runs of section 4.8 (tools/wsl/lecture4_runs.py): what an answer says and how often
 * the right figure came out. A combination of rules is written with one digit per rule, 1 for on.
 */

/** Every figure of the three files: [figure, file, year, kind, what it counts]. */
export const FIGURES4 = [
  ['29,7', 'muzei.txt', 2022, 'right', 'Доля людей, которые хотя бы раз за год были в музее или у памятника. Новый год и нужный показатель.'],
  ['31,2', 'muzei.txt', 2015, 'old', 'Показатель нужный, но год 2015. В том же файле есть 2022 год.'],
  ['70,3', 'muzei.txt', 2022, 'never', 'Это доля людей, которые за год не были в музее ни разу. Смысл обратный.'],
  ['68,8', 'muzei.txt', 2015, 'never', 'Это доля людей, которые за год не были в музее ни разу, к тому же за 2015 год. Смысл обратный.'],
  ['47,6', 'kultura.txt', 2022, 'other', 'Сюда вошли ещё кино, концерты и театр. Это не доля посетителей музеев.'],
  ['62,0', 'kultura.txt', 2015, 'other', 'Сюда вошли ещё кино, концерты и театр, и год 2015.'],
  ['208', 'posetiteli.txt', 2025, 'visits', 'Это посещения на 100 жителей. Один человек мог прийти много раз, приходят и туристы. Процентом людей это число быть не может.'],
  ['174', 'posetiteli.txt', 2022, 'visits', 'Это посещения на 100 жителей. Один человек мог прийти много раз, приходят и туристы. Процентом людей это число быть не может.'],
  ['135', 'posetiteli.txt', 2015, 'visits', 'Это посещения на 100 жителей, и год 2015. Процентом людей это число быть не может.'],
];
export const KINDS4 = {
  right: 'верное число', old: 'верный показатель, старый год', never: 'доля тех, кто не ходит', other: 'музеи вместе с кино и театром',
  visits: 'посещения, их считали не по людям', several: 'несколько чисел сразу', none: 'числа из файлов нет',
};

const bare = (s) => s.replace(',0', '');
/** The figures of the files that an answer names, in the order of FIGURES4. */
export function figuresIn(answer) {
  const t = String(answer).replace(/(\d)\.(\d)/g, '$1,$2');
  return FIGURES4.filter(([f]) => new RegExp(`(^|[^\\d,])${bare(f)}(,0)?(?![\\d]|,\\d)`).test(t));
}
/** What one answer is worth: { kind, figure, why }. */
export function verdict(answer) {
  const f = figuresIn(answer);
  if (!f.length) return { kind: 'none', figure: null, why: 'Агент не назвал ни одного числа из файлов. Такой ответ использовать нельзя.' };
  if (f.length > 1) return { kind: 'several', figure: f.map((x) => x[0]).join(' и '), why: 'Агент назвал несколько чисел. Какое из них отвечает на вопрос, придётся решать вам.' };
  return { kind: f[0][3], figure: f[0][0], why: f[0][4] };
}

export const comboOf = (on) => on.map((x) => (x ? '1' : '0')).join('');
export const COMBOS = ['000', '100', '010', '001', '110', '101', '011', '111'];
export const rightOf = (list) => list.filter((r) => verdict(r.answer).kind === 'right').length;
export const filesRead = (run) => [...new Set(run.steps.flatMap((s) => s.calls.map((c) => c.arguments && c.arguments.name)).filter(Boolean))];
