/**
 * Lecture 1: sources the lecture names, for the student to follow (audit C3). AI and laboratory
 * entries come from docs/ai-landscape.md (F-numbers in comments); addresses are plain text, so
 * the offline page makes no requests. Russian notes, English bibliographic data as published.
 */

export const SOURCES = [
  { group: 'Дальнее чтение и дальнее смотрение', items: [
    { ref: 'Moretti F. Conjectures on World Literature // New Left Review. 2000. No. 1.', note: 'Статья, где появился термин «дальнее чтение».' },
    // checked 2026-12-08: Mueller's blog and the Northwestern repost; no single publication date
    { ref: 'Mueller M. Scalable Reading. Блог Мартина Мюллера и его эссе Morgenstern’s Spectacles or the Importance of Not-Reading.', note: 'Здесь автор объясняет, почему предпочёл говорить о масштабируемом чтении.' },
    // C6: the start of humanities computing (checked 2026-12-08)
    { ref: 'Jones S. E. Roberto Busa, S.J., and the Emergence of Humanities Computing: The Priest and the Punched Cards. New York: Routledge, 2016.', note: 'История Index Thomisticus и начала гуманитарных вычислений.' },
    { ref: 'Arnold T., Tilton L. Distant Viewing: Analyzing Large Visual Corpora // Digital Scholarship in the Humanities. 2019. Vol. 34, suppl. 1.', note: 'Статья, где появился термин «дальнее смотрение».' },
    // checked 2026-12-08: scholarship.richmond.edu/bookshelf/377, open access
    { ref: 'Arnold T., Tilton L. Distant Viewing: Computational Exploration of Digital Images. Cambridge (MA): MIT Press, 2023.', note: 'Книга о методе, есть в открытом доступе.' },
  ] },
  { group: 'Коллекция лекции', items: [
    // data-sources/prokudin-gorsky/prok-00805/SOURCE.md
    { ref: 'Library of Congress, Prokudin-Gorskii Collection. Пластина prok.00805, Далматов, 1912.', url: 'https://hdl.loc.gov/loc.pnp/prok.00805', note: 'Скан пластины, машинная сборка и запись каталога.' },
    { ref: 'Library of Congress. Цветная версия 2022 года, ppem.02346.', url: 'https://hdl.loc.gov/loc.pnp/ppem.02346' },
    // C13: the Tsar's support, the railroad car darkroom, permits (checked 2026-12-08)
    { ref: 'Library of Congress. The Empire That Was Russia: The Prokudin-Gorskii Photographic Record Recreated. Выставка, 2001.', url: 'https://www.loc.gov/exhibits/empire/', note: 'Кто и зачем снимал империю.' },
  ] },
  { group: 'Лаборатории и их результаты', items: [
    { ref: 'Vesuvius Challenge. First letters found in an unopened Herculaneum scroll (2023).', url: 'https://scrollprize.org/firstletters' }, // F13
    { ref: 'Assael Y. et al. Contextualizing ancient texts with generative neural networks // Nature. 2025. Vol. 645. P. 141–147. DOI 10.1038/s41586-025-09292-5.', url: 'https://deepmind.google/discover/blog/aeneas-transforms-how-historians-connect-the-past/', note: 'Модель Aeneas; по ссылке рассказ Google DeepMind о ней.' }, // F2, F14
    { ref: 'University of Innsbruck, READ-COOP. Transkribus.', url: 'https://www.transkribus.org' }, // F15
    { ref: 'YIVO Institute for Jewish Research. Edward Blank YIVO Vilna Online Collections.', url: 'https://media.yivo.org/EBYVOCP-Complete' }, // F16
    { ref: 'Beelen K. et al. Bias and representativeness in digitized newspaper collections: Introducing the environmental scan // Digital Scholarship in the Humanities. 2022.', note: 'Исследование Living with Machines о смещении оцифрованной прессы.' }, // F10
    { ref: 'University of Richmond, Distant Viewing Lab. Photogrammar.', url: 'https://photogrammar.org' }, // F11
    { ref: 'EPFL. Venice Time Machine.', url: 'https://epfl.ch/research/domains/venice-time-machine/en' }, // F12
    { ref: 'Library of Congress. Artificial Intelligence at the Library of Congress (LC Labs).', url: 'https://labs.loc.gov' }, // F5
  ] },
  { group: 'Кто решает, что оцифровать', items: [
    // D18: F19 in docs/ai-landscape.md
    { ref: 'Politics of memory: the VEHA archive and visual history of Belarus // Magazyn RTV. No. 17.', url: 'https://magazynrtv.com/en/wydanie-17/afirmacja/politics-of-memory-the-veha-archive-and-visual-history-of-belarus/', note: 'Основательница архива VEHA о том, как он собирает и описывает снимки.' },
    { ref: 'Lietuvos valstybės istorijos archyvas. 115 книг Литовской метрики в системе EAIS.', url: 'https://lvia.archyvai.lrv.lt/en/news/115-books-of-the-lithuanian-metrica-have-been-digitised-and-are-now-available-in-eais-zo' }, // F17
    // C5: F18 in docs/ai-landscape.md
    { ref: 'FADGI. TCR4CAP: Tiered Community Recommendations for Content Authenticity and Provenance. Version 0.2, draft for public comment, 8 September 2026.', url: 'https://www.digitizationguidelines.gov/guidelines/tcr-cap.html', note: 'Как записывать участие ИИ в изменении объектов наследия. На него опирается вопрос 8.' },
    { ref: 'Open Future, Europeana. Publishing cultural heritage data in the age of AI. Impulse paper.', url: 'https://openfuture.eu/publication/impulse-paper-publishing-cultural-heritage-data-in-the-age-of-ai/' }, // F9
    { ref: 'Статьи о том, как модели ИИ описывают архивные фотографии // The Electronic Library. 2026. Vol. 44, no. 5.', note: 'На них опираются раздел 1.2 и вопрос 7.' }, // F6
  ] },
];
