/**
 * Our check of the three references the assistant gave in runs-data.js (refs), 2026-12-14:
 * a web search for each exact title, and for author with topic. None was found. Real work on the
 * subject exists, for example N. Stanulevich in the HSE Journal of Art and Design (2025,
 * jad.hse.ru/article/download/39382/31465/). Sergei Kapitsa, the physicist, was born in 1928.
 */

export const REFS_CHECKED = [
  { text: 'С. А. Капица. «Особенности цветных фотографий Прокудина-Горского». Фотография и живопись, 1930.', found: false,
    verdict: 'Не найдена. Физик Сергей Капица родился в 1928 году, в 1930 году ему было два года.' },
  { text: 'В. А. Михайлов. «Колориметрия и цветная фотография в работах Прокудина-Горского». Фотографический журнал, 1945.', found: false,
    verdict: 'Не найдена ни по названию, ни по автору.' },
  { text: 'А. Н. Смирнов. «Прокудин-Горский и его цветные фотографии. Эстетика и научные аспекты». Искусство и наука, 1957.', found: false,
    verdict: 'Не найдена ни по названию, ни по автору и журналу.' },
];
