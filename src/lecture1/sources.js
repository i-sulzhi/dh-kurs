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
  // F20 in docs/ai-landscape.md: heritage terms of 1.1 and 1.3 (D23, checked 2026-12-09)
  { group: 'Копия, подлинник и сведения о копии', items: [
    { ref: 'Conway P. Digital transformations and the archival nature of surrogates // Archival Science. 2015. Vol. 15, no. 1. P. 51–69. DOI 10.1007/s10502-014-9219-z.', note: 'Цифровой суррогат как самостоятельный архивный документ.' },
    { ref: 'The London Charter for the Computer-based Visualisation of Cultural Heritage. Draft 2.1. 2009.', url: 'https://londoncharter.org', note: 'Хартия, которая ввела понятие paradata для наследия.' },
    { ref: 'Беньямин В. Произведение искусства в эпоху его технической воспроизводимости. 1936.', note: 'Эссе об ауре подлинника и копии.' },
    { ref: 'Latour B., Lowe A. The Migration of the Aura, or How to Explore the Original through Its Facsimiles // Switching Codes / ed. T. Bartscherer, R. Coover. Chicago: University of Chicago Press, 2011. P. 275–297.', url: 'https://www.bruno-latour.fr/node/151.html', note: 'Почему хорошая копия может унаследовать ауру.' },
    // F23: the facsimile the essay builds on
    { ref: 'Factum Arte. A facsimile of The Wedding at Cana by Paolo Veronese.', url: 'https://www.factum-arte.com/pag/38/a-facsimile-of-the-wedding-at-cana-by-paolo-veronese', note: 'Как делали копию картины Веронезе для Венеции.' },
  ] },
  { group: 'Коллекция лекции', items: [
    // data-sources/prokudin-gorsky/prok-00805/SOURCE.md
    { ref: 'Library of Congress, Prokudin-Gorskii Collection. Пластина prok.00805, Далматов, 1912.', url: 'https://hdl.loc.gov/loc.pnp/prok.00805', note: 'Скан пластины, машинная сборка и запись каталога.' },
    { ref: 'Library of Congress. Цветная версия Уолтера Франкхаузера, ppem.02346.', url: 'https://hdl.loc.gov/loc.pnp/ppem.02346' },
    // D28: why any colour from the three frames is a reconstruction
    { ref: 'In Search of True Color: Sergei Prokudin-Gorsky’s Flawed Images // The Public Domain Review.', url: 'https://publicdomainreview.org/essay/in-search-of-true-color/', note: 'Почему «настоящий» цвет снимков Прокудина-Горского тоже реконструкция.' },
    // F21: who made the rendering, the gift of 2021-2022 (D27)
    { ref: 'Library of Congress, Picture This blog. Unlocking the Color Photographs by Sergei M. Prokudin-Gorskii, 1909 to 1915. 2022.', url: 'https://blogs.loc.gov/picturethis/2022/08/unlocking-the-color-photographs-by-sergei-m-prokudin-gorskii-1909-to-1915/', note: 'Интервью с Уолтером Франкхаузером о том, как он делает цветные версии, и о его подарке библиотеке.' },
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
    // F12, D28: the break with the State Archive of Venice, 2019
    { ref: 'Castelvecchi D. Venice “time machine” project suspended amid data row // Nature. 2019. Vol. 574. P. 607.', url: 'https://www.nature.com/articles/d41586-019-03240-w', note: 'Почему архив Венеции прервал сотрудничество с EPFL.' },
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
