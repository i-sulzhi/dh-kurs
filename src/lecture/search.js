/**
 * The simple search of figure 1.6: an exact substring match that ignores case and nothing
 * else, the way many programs search. It does not model the Library of Congress catalogue.
 */

export function matches(query, text) {
  const q = String(query).trim().toLocaleLowerCase('ru');
  if (!q) return false;
  return String(text).toLocaleLowerCase('ru').includes(q);
}

/** The five forms of the title of prok.01958 (docs/analysis.md, "one caption, five forms"). */
export const FORMS = [
  { id: 'ru', label: 'По-русски (восстановлено по латинской записи)', where: 'В записи каталога этого написания нет.',
    text: 'Старинный костюм крестьянки Олонецкой губ. [Российская империя]' },
  { id: 'loc', label: 'Запись Библиотеки Конгресса', where: 'Так название стоит в каталоге.', catalogue: true,
    text: 'Starinnyĭ kosti︠u︡m krestʹi︠a︡nki Olonet︠s︡koĭ gub. [Rossiĭskai︠a︡ imperii︠a︡]' },
  { id: 'noties', label: 'Та же запись без дужек', where: 'Так её часто сохраняют программы после копирования.',
    text: 'Starinnyĭ kostium krestʹianki Olonetskoĭ gub. [Rossiĭskaia imperiia]' },
  { id: 'ascii', label: 'Простыми латинскими буквами', where: 'Так её может набрать человек на обычной клавиатуре.',
    text: 'Starinnyi kostium krestianki Olonetskoi gub. [Rossiiskaia imperiia]' },
  { id: 'en', label: 'Английский перевод', where: 'Название копии на Викискладе.',
    text: 'Antique dress of a peasant woman from Olonetskaia Province' },
];

export const CHIPS = ['Олонецкой', 'Olonetskoi', 'Olonetskoĭ', 'Olonet', 'peasant'];

/** The exploring task is done when a query of at least 4 letters finds the catalogue record. */
export const findsCatalogue = (query) => String(query).trim().length >= 4
  && matches(query, FORMS.find((f) => f.catalogue).text);
