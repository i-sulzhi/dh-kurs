# Introduction to Digital Humanities and new methods of cultural heritage research: analysis of existing materials and course proposal

Draft, 2026-12-07, written by Claude for the author's review. Course language: Russian.
This document is in English (repository rule); every text a student reads will be Russian.

## 0. Decisions of the author (2026-12-07)

| # | Decision | Consequence for this plan |
|---|---|---|
| R1 | Students are humanities students: **no code at all** | No Pyodide, R, RStudio or terminal labs, no formula language typed by students. Every mechanism is shown by an illustration the student clicks, drags or moves with a slider. Python or R stay only behind the scenes: they prepare the data and serve as the test oracle |
| R2 | **More text and more illustrations** than in the existing trainers | The ~270-character text budget of the trainers does not apply. The model is the interactive textbook (`kurs/src/book/`): a lecture is read like a chapter, with a figure after every idea. Text is still written in short plain sentences (Russian style guide, section 6) |
| R3 | **Questions on the lecture's topic at the end, with an automatically generated report** | Every lecture ends with a block of questions; answers are checked in the page, wrong answers get an explanation; the page generates a plain-text report with a check code that the student sends to the teacher (section 7, "Lecture shape") |
| R4 | **The first lecture lasts three hours** | Lecture 1 covers what DH is and digitisation as measurement (module 1 of the table) and has its own minute plan (section 7, "Lecture 1 in detail"). Assumed: 180 minutes with a break; if "three hours" means three academic hours (135 minutes), the digitisation part shortens |
| R5 | **A second try earns half a point** | Each checked question: right at the first try 1 point, at the second try 0.5, later 0. After the second wrong try the page shows the explanation and the right answer, so the question can no longer score. The same rule for the checked actions inside the text |
| R6 | **Open answers are graded** | The page cannot grade them. The report carries each open answer in full and marks it "оценивает преподаватель"; the automatic points and the open answers are listed apart. The teacher's check panel shows the open answers of each verified report, so the teacher grades them there or in Moodle. Points for an open answer and the criteria are given per question in the lecture's teacher notes |
| R7 | **The Prokudin-Gorsky collection is the material of lecture 1** | It is the case of every section of lecture 1 (section 7, "Prokudin-Gorsky in lecture 1") and the proposed common thread of later lectures |
| R8 | **The whole course focuses on the growing abilities of AI in work with cultural heritage** (2026-12-07) | Lecture 1 keeps the focus and serves as the springboard: its field map shows what AI already does in each area and names the course topic that returns to it; each section asks what AI gains and loses from the copy. The state of the field, with sources and their quality, is `docs/ai-landscape.md`; re-check it before each run of the course. The module table (section 7) is ordered around this focus: AI reads, describes and finds, counts and compares, changes heritage |

## 1. What was analysed

All repositories were pulled on 2026-12-07 before reading.

### Interactive products (trainers, lectures, textbooks)

| Product | Local path / GitHub | Form | Audience | Size and state |
|---|---|---|---|---|
| **R krok po kroku** | `C:\code\r_visual_trainer` / `i-sulzhi/r-krok-po-kroku` (public, Pages) | Trainer on a traced R interpreter written in JS, one offline HTML; plus RStudio labs (`lab/`, ESS data, Sejm scraping, R Markdown) | Humanities/sociology BA, no programming | About 64 lesson files in 8 lectures (the README table lists 50; sentiment, session 8, is being built); 14 test suites, R as oracle; lectures 7–8 on text (rvest, stringr, keywords, collocations, sentiment with plWordNet-emo) |
| **Liczby z internetu** (the shared engine) | `C:\code\Warsztat analityki internetowej\kurs` / `i-sulzhi/liczby-z-internetu-kurs` (private) | (a) trainer of 13 lessons on a tiny Polish "metric language", a Google-operator engine and a UTM parser; (b) interactive textbook, 4 chapters with ~30 figure modules; (c) "agents lab" card | Sociology MA, no Python | Oracle 136/136 vs Python, ~2 700 checks; published |
| **Analiza trendów w Internecie** | `C:\code\analiza-trendow-w-internecie` / private + public site | Uses the engine as a library; 4 topic pages; Python in the browser (Pyodide) labs with a no-code path; recorded API answers; agent sandbox (Hermes per pair, SHA-256 provenance) | Social informatics MA, mixed tech level | 15 h course, running |
| **sheet-music-agent** | `C:\code\sheet-music-agent` (private) | Not a course: a pipeline PDF → OMR (Audiveris) → MusicXML → agent check (measure sums) → MuseScore/MIDI | – | Working tool, Mac and PC |

### Research repositories with DH content (public, author's own)

| Repository | Method | DH use |
|---|---|---|
| `mllm-protest-video-annotation` (DH 2025) | GPT-4o mini vs LLaVA on 3 000+ frames of a documentary; agreement; topic modelling of annotations | Distant viewing, AI annotation of audiovisual heritage |
| `youtube-protest-tags` | Bipartite video × tag network, communities (Gephi), polysemy across 5 languages | Networks, multilingual metadata |
| `youtube-protest-semantic` | Embeddings, retrieval, gated index, κ vs human gold, datasheet | Corpus building, validation, documentation |
| `ambassadors-of-war` | Socio-semantic networks of Telegram channels (Roth & Cointet) | Networks of actors and concepts |

### Literature notes (read-only vault copy, `C:\code\nexus-backup\tree\brain\wiki`)

About 40 pages on DH method: Digital humanities, Distant viewing (Arnold & Tilton 2019, 2023),
Scalable reading (Müller), Scalable viewing and MovieBarcodes (Burghardt et al.), Cultural
analytics (Manovich), Photogrammar, VIAN and FilmColors (Flückiger), stylometry of film dialogue
(Hołobut & Rybicki), Text as data, and "Reproducible DH pipeline architecture" (the author's own
synthesis: raw media → units → MLLM annotation → topics → networks, with fixed seeds and logs).
These give the course its reading list and its theoretical frame.

## 2. What the existing courses do well (the method to keep)

The three courses share one method, and it fits DH unusually well, because DH is exactly the
field where a hidden mechanism (a scanner, an OCR model, a stop list, a metadata schema, a
vision model) stands between the object and the number.

1. **One idea per course, one hidden mechanism per lesson.** "Every number is a fraction over
   traces" (Liczby), "the hard part of R happens between code and result" (R trainer), "an agent
   is an instrument, its instruction is part of the method" (Hermes lesson). A DH course needs
   one such sentence too (proposal in section 7).
2. **Scenes → sandbox → task checked by result, wrong answers diagnosed by shape.** The
   diagnosis names the cause ("the denominator is the writers, not the residents"). This is what
   lets a student work alone.
3. **Pictures drawn from what actually ran**, never re-implemented in the UI. Click a part of
   the material, see what it did.
4. **Real data with provenance.** Eurostat, PKW, Sejm transcripts, Allegro reviews, the author's
   own coded protest scenes. Raw responses saved, a script regenerates the page data, a test
   checks every number on the page.
5. **An independent oracle.** Real R or Python computes the same cases; the suite diffs them.
6. **Two paths, one result.** Code path (Pyodide, RStudio) and no-code path (spreadsheet) end in
   the same checked numbers.
7. **One offline HTML file**, progress in the browser, "Kim jesteś?" for shared lab computers,
   a plain-text report with a check code for the teacher.
8. **Project from meeting 1**: source card, data-flow sketch, cards that download as text.
9. **Writing rules**: short sentences, no em dashes, no "Term: explanation", text budgets
   enforced by tests (about 270 characters before a task).
10. **Verification in layers** plus a learner's-chair walk at 375 px in both themes. The handoff
    notes record that tests did not catch unfair answer keys, grammar slips and answer leaks;
    only a read-through as student did.
11. **AI as an object of method, not only a tool**: model vs human coding with κ (lessons 8b, 8c),
    the agent lab, provenance by SHA-256, agreement between runs.

## 3. Engines and what each can carry into a DH course

After decision R1 (no code) the traced R interpreter, the formula language as typed input and
the Pyodide labs are not used by students. They stay useful behind the scenes: the R and Python
code that prepared the existing lessons' numbers becomes the oracle of the new figures. Point 6
of section 2 (two paths) becomes one path, the no-code one.

| Engine | Where | What it does | Reuse for DH |
|---|---|---|---|
| Textbook shell | `kurs/src/book/` (`book.js`, `workbench.js`, `store.js`, `rich.js`, `figures/`) | Chapters as data, sections with minutes and kind of work, meeting-plan figure, cards saved in the browser, embedded trainer lessons | **Yes, as the base.** Analiza trendów already uses it as a library; a DH course would do the same |
| Figure modules | `kurs/src/book/figures/*.js` | ~30 interactive figures: data path, error framework, ethics decision tree, consent, anonymity, decay of web data, routes to data, Salganik's traits, validity, agent trace | Many transfer almost as they are: `datapath`, `decay`, `ethics`, `consent`, `anonymity`, `routes`, `traits`, `validity`, `agent` |
| Formula language | `kurs/src/core/formula/` | Tiny metric language with Polish function names | Pattern reusable; vocabulary must be Russian; useful for counts, shares, precision/recall, κ |
| Query engine | `kurs/src/core/query/` | Google-operator search over a document set, document × operator table | **Catalogue search lesson** almost directly: search finds only what the record says |
| Trainer shell | `kurs/src/ui/`, `r_visual_trainer/src/ui/` | Code box, live material, stage, pictures, people, report | Yes |
| Traced R interpreter | `r_visual_trainer/src/core`, `src/trace` | Subset of base R, dplyr, stringr, ggplot2, lm, every step traced | Text lessons (regex, tokens, counts, tf-idf) if the course uses R |
| Pyodide labs | `analiza-trendow-w-internecie/src/pylab.js`, `pyrun.js`, `tasks/*.py` | Real Python in the page, live API with saved fallback | If the course uses Python: Wikidata/Europeana requests, OCR error rates, networks with networkx |
| Agent sandbox | `analiza-trendow-w-internecie/agents/lab/`, `kurs/agents-lab/` | Hermes per pair or chat-only agent project with `AGENTS.md`, skills, provenance | Lecture on agents and LLMs in heritage work, as a replay of recorded runs (R1) |
| Report with check code | `kurs/src/ui/report.js`, `reportbox.js`; `r_visual_trainer/src/ui/report.js` | Plain-text report a student sends, teacher's check panel | **Yes, directly** (decision R3) |
| Test layers | `test/run-all.mjs` in each repo | oracle, behaviour, lessons, pictures, i18n, bundle, style | Yes, with a Russian i18n and style test |

## 4. Content and data already at hand for DH

| Existing piece | Becomes in the DH course |
|---|---|
| Lesson L2 "Wzmianki i odmiana" (inflection, precision/recall vs hand coding) | Search in an inflected language (Russian), and OCR quality measured against a hand transcription |
| Lesson L3 + query engine | Searching a digital catalogue or archive: operators, fields, what the record does not say |
| Lessons 8b/8c (model vs person, κ) and `mllm-protest-video-annotation` | AI annotation of images and film, validated against human coding |
| R trainer lectures 7–8 (rvest, stringr, cleaning, keywords, collocations, lemmas, sentiment as a join to a lexicon) | Distant reading block; the traps (encoding, greedy patterns, stop lists, inflection, lexicon coverage 2.6% → 6.7% with lemmas) are DH traps exactly |
| Textbook figures on web decay, ethics, consent, anonymity | Digital preservation, archives of the web, ethics of heritage data and of living communities |
| `youtube-protest-tags`, `ambassadors-of-war` | Network block: bipartite networks, communities, concept networks |
| `sheet-music-agent` (OMR, measure check) | Music heritage: from a printed score to data; the "measure must add up" check is a clean example of validating machine recognition with a rule |
| Hermes lesson (instruction changes the result, SHA-256, agreement between runs) | Reproducibility and provenance of AI-assisted heritage research |
| Vault notes (distant viewing, scalable reading/viewing, MovieBarcodes, cultural analytics, Photogrammar, VIAN) | Theory lectures and the reading list |

## 5. What is missing for DH and heritage

None of the existing materials covers these, and a DH course on heritage cannot skip them:

| Gap | Why it matters | New engine or figure needed |
|---|---|---|
| **Digitisation as measurement** (resolution, colour, bit depth, what a scan loses) | The first hidden mechanism of every heritage project | Figure: an object sampled at different DPI and colour depth; file size against detail |
| **Metadata and catalogues** (Dublin Core, controlled vocabularies, authority files, Wikidata) | Search, aggregation and linking all depend on the record | Record editor + query engine over records; a SPARQL-lite or faceted search |
| **OCR and HTR** (CER/WER, old orthography, confidence) | Most text heritage reaches researchers through OCR | Alignment picture: machine text against transcription, each error coloured; pre-1918 orthography as the Russian case |
| **Markup (XML/TEI)** | The standard of scholarly editions | Clickable XML tree: element, attribute, what a query selects |
| **Linked open data** (URI, triples, Wikidata, IIIF) | How collections connect | Triple graph picture; IIIF manifest anatomy |
| **Stylometry** (most frequent words, Burrows' Delta) | Classic DH method with a visible mechanism | Formula figure: z-scores and distances, authorship of a disputed text |
| **Space** (gazetteers, georeferencing, historical maps) | Heritage is located | Map figure: place names to coordinates, ambiguity of names |
| **Images at scale** (colour palettes, MovieBarcodes, object detection, CLIP-like search) | Distant viewing | Picture: frames → mean colours → barcode; detector output vs human |
| **Licences and openness** (public domain, CC, FAIR, CARE for communities) | Every dataset in the course must pass it | Decision-tree figure (adapt `ethics.js`) |
| **Digital preservation** (formats, fixity, OAIS in short) | Heritage is about time | Reuse `decay.js` and the SHA-256 picture of the Hermes lesson |

## 6. Moving from Polish to Russian

The engines are deliberately Polish-only, and this is enforced in code:

- `kurs/build.mjs` (line ~178) and `r_visual_trainer/build.mjs` (line ~153) **refuse to write a
  bundle containing Cyrillic**; `kurs/test/i18n.mjs` fails on Cyrillic in `src/`. A Russian
  course needs the guard turned around (for example: no Polish diacritics in the Russian bundle)
  and made a per-project setting, not removed.
- **Plural rules differ.** `kurs/src/i18n/index.js` implements the Polish rule: 1 / 2–4 except
  12–14 / else, so 21, 31… take the "many" form. Russian takes the "one" form for 21, 31, 101
  ("21 документ"). A Russian `plural()` with its own test is needed.
- Number formatting (`kurs/src/core/format.js`) is Polish; Russian conventions are close (comma
  decimal, space thousands) but must be checked by a test, not assumed.
- The formula language and lessons use Polish function names and Polish examples (Kraków,
  Sejm, PKW). Content must be rebuilt on Russian-language heritage data, not translated.
- `kurs/docs/style.md` is a Polish style guide derived from the author's Polish. A Russian one
  should be written the same way, from a sample of the author's own Russian text, with the same
  bans (no em dashes in student text, short sentences, colons only where needed). Russian
  typography uses the dash more than Polish, so this rule needs the author's decision.
- Lemmatisation for Russian: udpipe has Russian models (SynTagRus, GSD), and pymorphy3 exists for
  Python; the R lecture 8 pattern (lemma join doubles coverage) carries over directly.

## 7. Course proposal

Working title (Russian): **«Введение в цифровые гуманитарные науки: новые методы исследования
культурного наследия»**, with the focus on AI (R8). Assumed format until the author decides: 15 meetings of 90 minutes,
humanities students without programming, grade from class tasks and a small project on one
heritage collection. Hours and audience are open questions of section 9; the code question is settled by R1.

### The one idea

**AI can now read, describe, search and even restore heritage, and it gets better every
year. But between a heritage object and a research result stands a chain of models: scan,
record, recognition, markup, a list of words, an algorithm, and now AI in several links. Each
link decides what we can see. The course shows what AI can do with heritage, makes each link
visible, and teaches how to check the AI's work.** (Russian draft: «ИИ всё лучше читает,
описывает и ищет наследие. Но между объектом и выводом исследователя стоит цепочка моделей, и
ИИ уже в нескольких её звеньях. Курс показывает, что ИИ умеет, и учит проверять его работу».)

This is the same move as "the denominator and the selection rule" in Liczby z internetu, and
it ties the course to the vault's frame: distant and close reading are two ends of one scale
(scalable reading), and a computer "sees" in a culturally situated way (distant viewing).

### Lecture shape (decisions R1–R3)

Each lecture is one page, one offline HTML file, built on the textbook shell:

1. **Opening question** (one paragraph): what a researcher wants to know about a heritage object.
2. **Sections of text with an illustration after each idea.** About 3–6 sections, each
   400–1 200 characters of text and one figure. Figures are of three kinds:
   - *static* illustrations (scheme, annotated scan, photograph with a caption);
   - *explorable* figures: a slider, a toggle or a click changes the picture, and the
     picture is computed from real data (the scan at 72 / 300 / 600 dpi; the OCR text against
     the transcription with errors coloured; the network as the threshold moves);
   - *worked cases* from real research, including the author's own (DH 2025 frames, the
     protest-tag network), told step by step.
   No figure asks the student to type code. Inputs are clicks, choices, sliders, dragging a
   card onto a category, or typing a word to search.
3. **"Попробуйте сами"** inside the text: small checked actions on a figure (put five
   catalogue records into the right facet; find the word the OCR broke). They count in the report.
4. **Questions on the lecture** at the end, 8–12 per lecture, of these types:
   - single and multiple choice, each wrong option with its own explanation (the pattern of
     `ethicsExercise` in `kurs/src/book/figures/ethics.js`: a wrong choice still shows the
     reasoning and can be changed);
   - "put in order" (the steps of a digitisation or OCR chain);
   - "match" (a method to the question it answers; a licence to what it allows);
   - a number read from a figure (CER of a page, the size of a network), checked with a
     tolerance;
   - one or two open answers (2–4 sentences, for instance "what does this method not see in
     your collection?"). The teacher grades them (R6).
   Scoring of checked questions (R5): 1 point at the first try, 0.5 at the second, then the
   explanation and the right answer are shown and the question is closed.
5. **Report.** A button "Сформировать отчёт" builds a plain-text report:
   ```
   Отчёт по лекции 1 «…»   Имя: …   Дата: …
   Вопросы с проверкой: 9,5 из 12 баллов
     1. Что такое метаданные? ответ B, верно с 1-й попытки, 1 балл
     2. Порядок шагов оцифровки. верно со 2-й попытки, 0,5 балла
     …
   Действия в тексте: 3 из 4 (2,5 балла)
   Открытые ответы (оценивает преподаватель):
     О1. «…полный текст ответа…»
   Карточка проекта, шаг 1: …
   Контрольный код: 3f9a01c2
   ```
   The automatic points and the open answers are apart, so the teacher adds the grade for the
   open answers. The last line is a check code. The student copies the text or downloads a
   `.txt` and sends it through Moodle, Teams or e-mail. The teacher pastes reports into the
   check panel on any lecture page and sees each verdict with the open answers below it.

The report needs almost no new code: `kurs/src/ui/report.js` (`buildReport`,
`verifyReports`, FNV-1a check code, verification tolerant of pasting) and
`kurs/src/ui/reportbox.js` (name, copy, download, the teacher's folded check panel) already do
this for the Polish chapters, and the R trainer has the same design (its D17). New is only the
question block, its entries in the report (tries, half points, open answers in full), and
the open answers shown in the teacher's panel. The R5 rule needs a test: a question answered
wrong twice scores 0 and cannot be answered again after a reload.

### Lecture 1 in detail (180 minutes, R4)

Title draft: «Цифровые гуманитарные науки: от объекта к данным». Lecture 1 is module 1 of
the table below and takes a double meeting, so the course has 14 meetings after it. One idea: **a digital copy is a
model of the object, made by people and machines with choices; DH studies the objects through
these models and must know what each model keeps and loses.**

| Min | § | Section (Russian draft) | Text | Illustration (no code) | In-text action |
|---|---|---|---|---|---|
| 0–15 | 1.1 | Что такое цифровые гуманитарные науки | What DH is and is not; three short examples (a corpus of letters, a photo archive, a film) | Map of the field: text, image, sound, space, networks, each with one real project | – |
| 15–35 | 1.2 | Дальнее и близкое чтение | Moretti's distant reading, Müller's scalable reading; why not "either/or" | Zoom figure: a collection as a scatter of points, zoom into a group, then into one object | Choose the zoom level that answers each of three questions |
| 35–60 | 1.3 | Цепочка моделей | The chain object → scan → record → recognised text → numbers → result; who decides at each link. Case: the path of one Prokudin-Gorsky photograph from the glass plate to the screen | Data-path figure (adapt `kurs/src/book/figures/datapath.js`) on the Prokudin-Gorsky chain: click a link, see what it keeps and what it loses | Put the six links of this chain in order |
| 60–70 | | Перерыв | | | |
| 70–100 | 1.4 | Оцифровка как измерение | Resolution, colour depth, compression; a scan is a measurement with a scale. The colour of these photographs never existed as an object: it is put together from three black-and-white exposures | (a) Three-channel figure: the three exposures of one plate as red, green and blue layers; sliders shift each layer, misalignment gives colour fringes, alignment gives the picture. (b) Resolution slider on the same image, file size beside the detail | Align the three layers; find the lowest resolution at which a chosen detail is still readable |
| 100–120 | 1.5 | Лаборатории мира и их результаты | Eight international laboratories and one result each: Vesuvius Challenge, Aeneas, Transkribus, YIVO Vilna Collections (with three Lithuanian institutions), Living with Machines, Distant Viewing Lab, Venice Time Machine, LC Labs (docs/ai-landscape.md) | Board of the seven laboratories, lit by group (texts; manuscripts and newspapers; images, cities, catalogues) | Match each result to its laboratory |
| 120–140 | 1.6 | Кто решает, что оцифровать | Selection: who digitised and described the plates (an American library, in English); the Lithuanian Metrica (books of one state in archives of several countries, 115 of about 700 open in EAIS); the bias of digitised newspapers found by Living with Machines; AI inherits the selection; opening heritage data for AI (Europeana) | Timeline of the collection; the Metrica in four facts; schematic of the press and its digitised part; the chain from collection to model answer | None (read and discuss) |
| 140–155 | 1.7 | Проект курса | One open collection for the whole course; how to choose it; licence first | Project card, step 1 (adapt the source card of `kurs` chapter 1) | Fill step 1 of the card |
| 155–180 | | Вопросы по лекции | 10 checked questions + 2 open answers (R5, R6) | – | Report generated and sent |

Material: the Prokudin-Gorsky plate prok.00805 (R7) for 1.3–1.4, the photo task and the questions;
international laboratories for 1.5–1.6; the vault notes for 1.1 and 1.2. Changed on 2026-12-08
(decision D12): no Russia-specific examples; the album print prok.01958 and the case "one caption,
five forms" below are kept as background, not used in the lecture.

### Prokudin-Gorsky in lecture 1 (R7)

**Why this collection fits the one idea.** Prokudin-Gorsky (1863–1944) photographed the Russian
Empire in the 1900s–1910s on glass plates, each with three black-and-white exposures through
blue, green and red filters. The colour picture students know is a digital reconstruction made
by aligning the three exposures. So the chain of models is visible in a single photograph:
plate → scan of the negative → alignment of the channels → colour correction → a JPEG copy →
an English catalogue record. Every link was a decision by people and software.

**What was checked on 2026-12-07.**
- Wikimedia Commons hosts copies with the licence "Public domain" and a credit linking to the
  Library of Congress record. Example checked through the Commons API:
  `File:Antique dress of a peasant woman from Olonetskaia Province. -prok-01900-01958v.jpg`,
  dated 1909, 1024 × 939 px, 366 558 bytes, JPEG. The title shows the English record and the
  transliteration ("Olonetskaia"), which section 1.6 needs.
- The Commons category `Category:Sergey Prokudin-Gorsky` has 37 files and two subcategories
  (photographs, postcards). The bulk of the collection is at the Library of Congress, not on
  Commons.
- **Not checked:** the Library of Congress site (`loc.gov`, item ids `prok-…`) answers automated
  requests and the in-app browser with a bot check (HTTP 403, Cloudflare). Claude does not pass
  such checks. The rights statement of the collection, the scans of the three-exposure negatives
  and the high-resolution files must be read and downloaded by the author in a normal browser,
  or through another route the author chooses.

**The item page opens for the author (2026-12-07).** The item link
`https://hdl.loc.gov/loc.pnp/prok.01958` opens in the author's browser. Its title, as copied by
the author:

`Starinnyĭ kosti︠u︡m krestʹi︠a︡nki Olonet︠s︡koĭ gub. [Rossiĭskai︠a︡ imperii︠a︡]`

**What item prok.01958 is (corrected 2026-12-07).** The record says "digital file from print in
album", with a second reproduction number LC-USZ62-69855 for a "b&w film copy neg.". The
downloaded files are a colour scan of a **monochrome (sepia) print pasted in the photographer's
album**, with a handwritten caption on the right margin that the scan cuts off. They are not a
colour composite and not the glass negative; an earlier version of this document said
"composite" without looking at the image. Details: `data-sources/prokudin-gorsky/prok-01958/SOURCE.md`.

This makes the item a better case for sections 1.3 and 1.5, because its own chain has more links
and one visible loss:

glass plate (three exposures) → the photographer's monochrome contact print → the album page with
his handwritten caption → a 20th-century b&w film copy negative (LC-USZ62-69855) → a colour
scan of the print, 900 ppi, 2000 (LC-DIG-prok-01958) → the service JPEG, 1024 px → the copy on
Wikimedia Commons with an English title.

- *Lost in the scan:* the handwritten caption is cropped by the edge; only the first strokes of
  its letters are visible. The record's title is the cataloguer's reading of that caption.
- *Kept by the scan:* the sepia tone, the album paper and stains. A colour scan of a monochrome
  print records the object, not only the image.

Section 1.4 (a), the alignment of three exposures, uses **another item**: prok.00805, Dalmatov,
1912. Its record lists five reproductions of one plate: the glass negative (prok-00805), one
frame (prok-10805), a "digital color composite" (prokc-20805), a "digital color rendering"
(ppem-02346) and a film copy negative of a print (LC-USZ62-124092). Figure 1.4 (a) therefore has
two parts: the student aligns the three frames of the negative, then compares the result with the
Library's two colour versions of the same plate. The colour differs between them, which shows
that colour is made, not found. The river and the sky may show colour fringes where something
moved between exposures; to check on the downloaded files.

The record also has a "Title Translation" field, so the English title is the Library's own, not
only Wikimedia's.

**Case for section 1.6: one caption, five forms.** The record keeps the Russian caption only in
ALA-LC romanisation. Decoded by a script (scratchpad `title_probe.py`, reversed ALA-LC table):

| Form | Text | Where it is found |
|---|---|---|
| Russian (reconstructed) | Старинный костюм крестьянки Олонецкой губ. [Российская империя] | Nowhere in the record; reconstructed from the romanisation. The original caption is to be checked against the plate box or album |
| ALA-LC romanisation | Starinnyĭ kosti︠u︡m krestʹi︠a︡nki Olonet︠s︡koĭ gub. [Rossiĭskai︠a︡ imperii︠a︡] | Library of Congress title |
| Same without tie marks | Starinnyĭ kostium krestʹianki Olonetskoĭ gub. … | What many systems keep after copying |
| ASCII form | Starinnyi kostium krestianki Olonetskoi gub. … | What a user can type |
| English translation | Antique dress of a peasant woman from Olonetskaia Province | Wikimedia Commons file title |

What the characters are (78 code points): ĭ is U+012D (3 times, for й); ʹ is U+02B9 MODIFIER
LETTER PRIME (once, for ь); the arcs over "iu", "ia", "ts" are two combining characters,
U+FE20 and U+FE21 (5 pairs), that join two Latin letters into one Russian letter (ю, я, ц).
They are invisible in some fonts and break naive search and some software (a Python print to the
Windows console failed on U+FE20 during this analysis).

Teaching points for 1.6 and for modules 5-6 (descriptions and search):
- A Russian reader searching for «Олонецкая губерния» or «костюм» finds nothing: the record has
  no Cyrillic.
- Three romanisations of one name live side by side: "Olonet︠s︡koĭ" (ALA-LC), "Olonetskoi"
  (ASCII), "Olonetskaia" (Commons, adjective in another case and without the breve).
- The record and its translation are interpretations made by catalogue staff a century later;
  "[Rossiĭskai︠a︡ imperii︠a︡]" in brackets is the cataloguer's addition, not the photographer's.

Figure for 1.6: the five forms stacked; the student types a search word (in Cyrillic, in ASCII,
with or without the breve) and sees which forms it matches. Question for the block: "Why does a
search for «Олонецкая» not find this photograph in the Library of Congress catalogue?"

**Data the lecture needs, and how to get it.**

| Need | For | Source | State |
|---|---|---|---|
| Scan of one three-exposure glass negative and the colour versions of the same photograph | 1.4 (a) | **prok.00805**, Dalmatov, view of the Iset River from the monastery bell tower, 1912; glass plate 24 × 9 cm; record copied by the author (`data-sources/prokudin-gorsky/prok-00805/SOURCE.md`) | Chosen 2026-12-07; received 2026-12-07: negative prok-00805, composite prokc-20805, rendering ppem-02346, film copy cph-3c24092 |
| Album print, high resolution | 1.3, 1.4 (b), 1.5 | Library of Congress item prok.01958 | Received 2026-12-07: master TIFF 3023 × 2773 and service JPEG, in `data-sources/prokudin-gorsky/prok-01958/` |
| The catalogue record (title, date, place, notes, rights) | 1.3, 1.6, questions | Library of Congress record `prok.01958` | Title received from the author; date, notes and rights still to copy |
| The photographer's original caption (Russian) | 1.6 | Handwritten on the album page, cropped in this scan; the full caption may be in the record notes | To find |
| Description of the plate (size, material) | 1.5 | Library of Congress collection description | To read by the author |

All figures are computed from these saved files; a script records each file with its source URL,
date and SHA-256, as in the existing courses. The three layers in 1.4 (a) must come from the real
negative, not from splitting a colour JPEG into channels: that would be a model presented as the
original, the very error the lecture is about.

**Proposed thread through later lectures.** The same collection can carry several modules:
handwritten captions (3), model descriptions against the records (5), search across
transliterations (6), places of the journeys on a map (10), colour palettes and model labels
against human labels (11), measured against guessed colour (13), and the ethics of depicting
the peoples of the Empire (14). The author decides whether to keep one collection for the whole
course or to change material per module.

Question draft (to be written in Russian with explanations for every wrong option):
1. Which of these is a DH question, which is a question for a single object (match).
2. What distant reading cannot tell (choice).
3. Order of the steps of the chain (order).
4. Which link of the chain lost this information (choice, three cases).
5. Read from the 1.4 figure the size of the file at 300 dpi, 24 bits (number).
6. Where the colour of a Prokudin-Gorsky photograph comes from (choice; wrong options: "colour film", "hand colouring").
7. What a copy of a book loses (multiple choice).
8. Which collection is a source for a course project, and why not the others (choice).
9. What the licence allows (match).
10. Who decides what is digitised first (choice).
- O1. Choose one object of your collection and name two things its digital copy does not show.
- O2. Which link of the chain of models is the weakest for your collection, and why?

### Modules and meetings (re-ordered around AI, R8, 2026-12-07)

The arc of the course follows what AI does with heritage, from the easiest to check to the
hardest: it **reads** (part I), it **describes and finds** (II), it **counts and compares**
(III), it **changes the heritage itself and acts in the archive** (IV). Every module has the
same three beats, so students learn one habit:

1. **What AI can do now**: one real, recent case (sources in `docs/ai-landscape.md`, F1-F9).
2. **The hidden mechanism**: what the model actually works on and decides, made visible by a
   figure (R1: no code).
3. **How to check it**: one verification habit the student applies to the model's output, and
   one checked task in the page where the student catches a model's error.

Lecture 1 takes the first double meeting (180 minutes, R4); 14 meetings follow. The column
"Interactive part" means illustrations and figure actions only (R1).

| # | Module (Russian title draft) | What AI can do now | Hidden mechanism made visible | How to check the AI (the habit) | Interactive part | Source of material |
|---|---|---|---|---|---|---|
| 1 | Цифровые гуманитарные науки и ИИ: от объекта к данным (lecture 1, built) | The map of the field: AI reads, restores, describes, searches (F1-F9) | A digital copy is a model; AI sees only what the copy measured (pixels, resolution, crop, catalogue language) | Ask what the copy kept and lost before trusting any model that reads it | Built: field map, scales, chain of models, alignment of three frames, resolution, cut caption, five forms of one title, project card | Prokudin-Gorsky collection (R7) |
| **I** | **ИИ читает** | | | | | |
| 2 | Машина читает печатный текст: OCR | Recognition of printed pages, also in pre-1918 orthography; language models correct OCR output | Errors per character and per word; old letters (ять, ер) break search; a "corrected" text can contain words the page never had | Compare a sample with the page: CER and WER on a hand transcription; mark every word the correction added | Alignment picture of page, OCR and correction; CER/WER computed live; search before and after normalisation | Pre-1918 printed pages with a hand transcription (candidate: Wikisource scans + text) |
| 3 | Машина читает рукописи: HTR | Specialised HTR (Transkribus) and general multimodal models read historical hands; Russian projects for 19th-century diaries and regional archives (F3, F4); the Herculaneum scroll read without unrolling (F1) | A model reads the most likely word, not the written one; the training hands decide what it reads well | Check a stratified sample, by hand and by page quality; keep the image beside the transcription | Line image beside two machine readings; the student finds and classifies the errors; error rate by hand and by year | A public-domain handwritten collection with transcriptions (candidate: a Prokudin-Gorsky caption, a Wikisource manuscript) |
| 4 | Древние тексты: восстановить, датировать, найти параллели | Aeneas and Ithaca restore gaps, date and place inscriptions; historians with the model did best (F2) | A restoration is a ranked list of guesses with probabilities, built from similar texts; a date is a range | Read the model's alternatives and parallels, not only its first answer; check against the physical object | A damaged inscription with the model's top-5 restorations and parallels; the student chooses and justifies | Published examples of Aeneas/Ithaca (predictingthepast.com, open code and data); an inscription with a known restoration |
| **II** | **ИИ описывает и ищет** | | | | | |
| 5 | Метаданные: ИИ пишет описания | Multimodal models write catalogue descriptions of photographs; libraries test language models over catalogues (F5, F6) | A record is a set of fields and words chosen by someone; a model fills empty fields with "visual speculation" | Separate what is visible from what is inferred; a model's place, name and date are hypotheses with a source to find | Record editor: the student marks each sentence of a model's description as seen or guessed, then compares with the real record | Prokudin-Gorsky records; a recorded model description (made once, saved, shown as data) |
| 6 | Поиск по смыслу и связанные данные | Semantic (embedding) search finds records across languages and spellings; Wikidata joins collections | Exact match vs similarity; a fact as a triple; one URI joins two records; a similar record is not the same record | Test a search with known items: what it finds, what it misses, what it finds wrongly | Two searches side by side over the same records (exact, by similarity); a triple graph from a recorded Wikidata answer | A small set of real catalogue records; Wikidata (CC0) |
| 7 | Имена, места, даты: извлечение и разметка | Language models and agents extract people, places and dates from documents and archives (F8); TEI makes it explicit | Extraction is markup: each name is a decision (who, which place); a scholarly edition is a tree | Precision and recall against a hand-marked sample; check every ambiguous name | Text with the model's marks; the student accepts, corrects or rejects each; XML tree lights the elements | A short letter or document with a hand TEI encoding |
| **III** | **ИИ считает и сравнивает** | | | | | |
| 8 | Текст как данные: дальнее чтение с языковыми моделями | Models label thousands of texts by theme, genre, emotion | Tokens, stop list, lemmas: each step changes the top words; a model's label is a measurement with an instruction | Agreement with a person (Cohen's κ) on a sample before counting anything | The steps of R lectures 7–8 as toggles over a Russian text; model labels against hand labels, κ live | Russian public-domain literature or letters |
| 9 | Стилометрия: кто автор? | Attribution by most frequent words; claims of AI attribution in the news | Most frequent words → z-scores → Delta distance; the result depends on the word list and the candidates | Run with other word lists and candidate sets: does the answer hold? | Disputed text placed among candidates as the word list grows | Public-domain prose of several authors |
| 10 | Сети и карты: люди, письма, места | Agents build tables of letters and places from archives (F8) | A network is a choice of nodes and of what counts as a tie; a place name is not a place | Check the ties and the coordinates the model added; one name may be many people | Bipartite → one-mode projection with a threshold; map with wrong matches marked | Correspondence metadata; gazetteer (GeoNames, Wikidata) |
| 11 | Изображения: дальнее смотрение | Detectors and vision-language models label and describe thousands of photographs (F6) | Mean colours, labels and their vocabulary; what the model was trained to see; bias in labels | κ of model against person; look at what each label hides | Palette and barcode figures; model labels against human labels (lessons 8b/8c pattern) | Prokudin-Gorsky photographs; DH 2025 study as a worked case |
| 12 | Звук и ноты | Speech-to-text for old recordings (Library of Congress experiments, F5); optical music recognition | OMR turns a page into MusicXML; a measure must add up; speech recognition drops what it does not expect | Check with the source's own rules: durations per measure, a listened sample | Score page beside its recognised measures, broken measures lit | `sheet-music-agent` pipeline on a public-domain score |
| **IV** | **ИИ меняет наследие** | | | | | |
| 13 | Восстановление, раскраска, генерация | AI restores damaged photographs, colourises black-and-white ones, generates "historical" images (F7) | Measured colour (Prokudin-Gorsky's filters) against guessed colour; a generated image has no source | Keep the master; record what the model changed and how (provenance, C2PA); say it to the viewer | Measured vs guessed colour on one view; the student writes the provenance note | Prokudin-Gorsky (measured colour); a public-domain b&w photograph |
| 14 | ИИ-агенты в архиве, этика и права | Agents search and extract from archives; heritage data offered for AI training (F8, F9) | An agent's run is a trace of steps under an instruction; whose heritage enters the models; licences, FAIR and CARE | Record the instruction and the trace, say when AI was used ("instant history"); check the licence before use | Replay of recorded agent runs (no terminal): instruction and trace; licence decision tree (adapt `ethics.js`) | `kurs/agents-lab`, `analiza-trendow-w-internecie` topic 4; Europeana papers |
| 15 | Проекты | Each project: a collection, one AI method, its check | The chain of models of the project, AI links marked | The project's own validation: sample, agreement or error rate | Presentation with the project card | Student projects |

Modules 8, 9 and 14 have the most reusable material (R trainer lessons, Delta, agents lab);
modules 2–7, 10, 12 and 13 need new figures. Modules 3–5 and 13 can reuse the Prokudin-Gorsky
collection (R7), which keeps one thread through the course.

What changed against the first proposal (to check by the author): "OCR and HTR" split into
printed (2) and handwritten (3); new modules 4 (ancient texts) and 13 (restoration and
generation); "metadata" and "linked data" became "AI writes descriptions" (5) and "semantic
search" (6); markup became extraction (7); "AI in heritage research" is no longer one module
at the end but the thread of every module, and its agent part joins ethics (14).

### Project thread

From meeting 1 each student (or pair) picks one open heritage collection and fills a card that
grows each week, as in the existing courses: the collection, its licence and what AI could do
with it (1, 14), how AI reads it (2–4), how it is described and found (5–6), one AI method
applied to it (7–13) and its check, the drawing of the chain of models with the AI links marked
(15).

## 8. Build plan

1. **New repository**, kept apart from the Polish courses (as Analiza trendów is kept apart from
   the workshop), using `kurs` as the engine library. Before that, a small change in the engine:
   the Cyrillic guard, `plural()` and number format become per-project settings, with tests.
   The Polish courses must stay green after the change.
2. **Russian style guide** from a sample of the author's own Russian text (as `style.md` was made).
3. **Data first**: for each module, one real open dataset with a recorded raw copy, a fetch
   script, a licence note and a test that checks every number on the page. Candidate sources in
   section 7 are proposals; each licence is checked before use.
4. **Question block** (new, shared by all lectures): question types of section 7, explanations
   per wrong option, entries in the existing report (`report.js`), tests that every question has
   one right answer, an explanation for every wrong option, and that the report of a fully
   answered lecture verifies.
5. **Build lecture by lecture** in the lecture shape of section 7 (text, figures, actions,
   questions, report), in course order, because each module leans on the one before (R8 arc);
   lecture 1 is built. Reused material speeds up 8 (text), 9 (Delta) and 14 (agents, ethics);
   new figures are needed for OCR/HTR alignment, ranked restorations, the description editor,
   two searches, the markup tree, map, barcode, score and measured-vs-guessed colour.
6. **Verification per lecture**: oracle (Python or R computes every number a figure shows:
   CER/WER, word counts, Delta, network measures), figures drawn headlessly without NaN or
   overflow, question and report tests, i18n and style tests, then a walk at 375 px in both
   themes as a student, reading the whole text and answering every question wrong and right.

## 9. Questions for the author

1. Who are the students (field, level, BA/MA), which university, and how many hours? The
   15 × 90 min plan above is an assumption.
2. ~~Code language, scoring~~ Answered by R1, R5, R6. Still open: how many points an open answer
   is worth, and how the lectures add up to the course grade.
3. Is there a syllabus card to follow? If yes, the modules map onto its topics first.
4. Which heritage material should lead: Russian-language (pre-1918 print, letters, film), the
   author's Belarusian protest-film case, or international open collections (Europeana, Library
   of Congress)?
5. Em dashes: keep the Polish ban in Russian student text, or allow the dash where Russian
   grammar needs it (between subject and predicate)?
6. Delivery: one offline HTML file per module (as now), and a public site on GitHub Pages hidden
   from search engines?
