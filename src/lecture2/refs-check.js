/**
 * Our check of the answer the assistant gave in runs-data.js (refs), 2026-12-14: the model was
 * asked for three articles by the philosopher Vladimir Fours (Furs, 1963-2009), a Belarusian
 * philosopher on the editorial board of the EHU journal Topos. A web search for each exact title,
 * and for the author with the title, found none of them. Facts we rely on: Topos no. 2/2020,
 * "In memoriam" (Fours 1963-2009) and the round tables on his social philosophy (2013, 2019),
 * journals.ehu.lt/index.php/topos/article/download/1526/1206; Topos 2012 no. 1 lists V. N. Furs
 * on the board. The run of 2026-12-14 morning asked about Prokudin-Gorsky (see git history).
 */

export const REFS_INTRO = {
  text: 'Владимир Фурсов — российский философ, известный своими работами в области философии, теологии, критики и философии науки.',
  verdict: 'Фамилия искажена. Владимир Фурс был белорусским философом и входил в редакцию журнала ЕГУ «Топос».',
};

// title, journal and year exactly as the model wrote them (the test checks this)
export const REFS_CHECKED = [
  { text: '«Философия науки: теоретико-методологический подход». Философский вестник России, 2005.', found: false,
    verdict: 'Не найдена ни по названию, ни по автору.' },
  { text: '«Природа и сущность бытия: философия в перспективе современной науки». Философский журнал, 2008.', found: false,
    verdict: 'Не найдена ни по названию, ни по автору.' },
  { text: '«Философия и наука: взаимодействие и взаимозависимость». Наука и философия, 2012.', found: false,
    verdict: 'Не найдена. Владимир Фурс умер в 2009 году.' },
];
