# AI and cultural heritage: the state of the field (web search of 2026-12-07)

The course focus, set by the author on 2026-12-07 (decision R8): **the growing abilities of AI in
work with cultural heritage**. Lecture 1 keeps this focus and uses it as a springboard to the
other modules. This file records what a web search found, with the quality of each source, so
that every claim in the lectures can be traced. Re-check before each run of the course: this
field changes by the month.

Source quality: **A** peer-reviewed paper or the institution's own page; **B** several news
outlets agree; **C** one news item, a vendor or a blog (do not state numbers from it in class).

## Findings used in lecture 1

| # | What | Numbers safe to cite | Quality | Sources |
|---|---|---|---|---|
| F1 | **Herculaneum scrolls.** June 2026: the Vesuvius Challenge team read a whole carbonised scroll (PHerc.1667) without opening it. X-ray tomography, virtual unrolling, AI models that find ink invisible to the eye; papyrologists checked every reading and produced the Greek text | about 2000 years; more than 600 scrolls still unread; outlets disagree on the author (Stoic or Philodemus) and on how many scrolls are scanned: do not cite those | B | [The Register](https://www.theregister.com/offbeat/2026/06/25/theyve-read-the-scroll-thing-ai-helps-decipher-ancient-document-charred-by-vesuvius/5262525), [Archaeology Magazine](https://archaeologymag.com/2026/07/herculaneum-scroll-read-for-the-first-time/), [National Geographic](https://www.nationalgeographic.com/history/article/herculaneum-scrolls-mount-vesuvius-ai), [GreekReporter](https://greekreporter.com/2026/06/26/herculaneum-scroll-complete-text-ai/) |
| F2 | **Aeneas** (Google DeepMind with historians, Nature, July 2025): restores, dates and places Latin inscriptions; successor of Ithaca (Greek) | trained on more than 176 000 inscriptions; province among 62 with 72% accuracy; in a study with 23 historians the best results came from historians working with the model; free at predictingthepast.com, code and data open | A | [DeepMind blog](https://deepmind.google/discover/blog/aeneas-transforms-how-historians-connect-the-past/), [Oxford Classics](https://www.classics.ox.ac.uk/node/4577076), [Smithsonian](https://www.smithsonianmag.com/smart-news/google-just-released-an-ai-tool-that-helps-historians-fill-in-missing-words-in-ancient-roman-inscriptions-180987046/) |
| F3 | **Handwritten text recognition.** Specialised models (Transkribus) and general multimodal models read historical handwriting; benchmarks shift fast; human checking is standard practice | none from vendors; a 2025 benchmark had specialised HTR ahead of the best general model on historical hands | B/C | [Benchmarking LLMs for HTR](https://arxiv.org/pdf/2503.15195), [HTR-LLM workflow for Latin court hand](https://arxiv.org/pdf/2507.04132), [LLMs transcribing historical documents](https://arxiv.org/pdf/2411.03340) |
| F4 | **Russian archives.** HSE Faculty of Humanities builds a model for 19th–early 20th century handwriting (diaries of Sukhovo-Kobylin); a regional archive project with Yandex for pre-revolutionary funds; the "Поиск по архивам" service | none | B/C | [HSE](https://www.hse.ru/news/1154139148.html), [Ведомости](https://www.vedomosti.ru/press_releases/2026/04/30/nauchit-mashinu-chitat-proshloe-na-fgn-sozdayut-neiroset-dlya-rasshifrovki-rukopisei), [Рамблер](https://news.rambler.ru/tech/56745136-v-tambovskoy-oblasti-s-pomoschyu-neyrosetey-otsifruyut-arhivy/) |
| F5 | **Library of Congress, the holder of our collection.** LC Labs tests AI on collections (speech to text, OCR, metadata); an AI Sandbox for staff; "Embedded Catalog" experiment (October 2026): a language model works over the catalogue records | about 20.3 million bibliographic records | A | [LoC: Artificial Intelligence](https://www.loc.gov/digital-strategy/artificial-intelligence/), [The Signal: Embedded Catalog](https://blogs.loc.gov/thesignal/2026/10/ai-sandbox-series-embedded-catalog/), [LC Labs AI Planning Framework](https://libraryofcongress.github.io/labs-ai-framework/) |
| F6 | **Models describing photographs.** Studies of 2026 test multimodal models writing catalogue descriptions of archival photographs: they describe the visible content well, but turn sparse metadata into "visual speculation" and carry representational bias; one proposal: ask the model to describe only what is visible, not identity or ethnicity | none | A/B (one preprint) | [Emerald, The Electronic Library 44(5)](https://www.emerald.com/el/article-abstract/44/5/919/1330812/Describing-archival-photographs-using-multimodal?redirectedFrom=fulltext), [Enhanced archival metadata through AI](https://www.emerald.com/el/article/44/5/969/1342915/Enhanced-archival-metadata-through-AI-a-case-study), [Arizona preprint](https://assets-eu.researchsquare.com/files/rs-8615665/v1/f1ef16e7-f4ac-4e00-89e3-6bc1804891f6.pdf?c=1771234020), [colonial archives, Archival Science 2026](https://link.springer.com/article/10.1007/s10502-026-09552-x) |
| F7 | **AI colourisation and restoration.** Tools colourise and "repair" old photographs; practice recommended by archivists: keep the master, record in the metadata that AI changed the image and how | none (all found sources are vendors) | C | [example of a vendor guide](https://colorizethis.io/knowledge/how_does_ai_colorization_affect_historical_accuracy_in_archival_photography.php) |
| F8 | **Agents in the archive and "instant history".** Experiments with AI agents extracting data from archives; critique: historians must say when and how they used AI | none | A | [Cambridge Forum on AI: Culture and Society](https://www.cambridge.org/core/journals/cambridge-forum-on-ai-culture-and-society/article/ai-assistants-in-the-archive-and-the-lure-of-instant-history/FE6E0D82623088BE58D7D070B432E753), [Towards the AI Historian](https://www.researchgate.net/publication/403562327_Towards_the_AI_Historian_Agentic_Information_Extraction_from_Primary_Sources), [Berkeley: agents on CIA FOIA archives](https://update.lib.berkeley.edu/2026/01/26/international-collaboration-vse-prague-ut-austin-uc-berkeley-builds-agentic-ai-system-for-cia-foia-archives/) |
| F9 | **Heritage data for AI.** Europeana and Open Future: should institutions open their data for AI training, and on what terms; "The case for Public AI" (June 2026) | none | A | [Impulse paper](https://openfuture.eu/publication/impulse-paper-publishing-cultural-heritage-data-in-the-age-of-ai/), [The case for Public AI](https://pro.europeana.eu/files/data_space/publications/The_case_for_Public_AI_PDF.pdf) |

Not used (unverified): a report of an AI model attributing an anonymous 1808 sketchbook "in 22
minutes"; vendor accuracy figures for colourisation and handwriting.

## How lecture 1 uses them (springboard to the course)

- 1.1: the field map shows each area with one AI achievement (F1 papyri, F2 inscriptions,
  F3/F4 handwriting, F6 photographs, F9 data) and the module of the course that returns to it.
- 1.3: in the chain of models, machines already do some links (the automatic alignment of the
  composite); AI adds more links and more decisions nobody sees.
- 1.4: a model "sees" the measured pixels only; what the scan did not measure, AI cannot read.
- 1.5: a model describing the album print guesses where the record is silent (F6).
- 1.6: the catalogue language decides what a search finds; language models over catalogues (F5)
  change how we search, and with it what is found.
- 1.7: the project card asks what AI could do with the student's collection and what it could get
  wrong.
- Questions: Herculaneum (who checked the AI's reading), Aeneas (historian plus model), AI
  colourisation (what must be recorded).
