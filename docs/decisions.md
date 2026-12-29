# Decisions

Course-level decisions of the author (R1–R7) are in `analysis.md`, section 0. This file holds
decisions about how the project is built.

## D1. A project of its own, the shared engine as a library (2026-12-07)

The course lives in `C:\code\dh-kurs`, apart from the Polish courses, and uses
`../Warsztat analityki internetowej/kurs` as a library, the way `analiza-trendow-w-internecie`
does. Reason: the Polish courses stay untouched; what differs (language, content, question
block) lives here.

## D2. Raw files with provenance; masters not committed (2026-12-07)

Each source item has its own folder under `data-sources/` with `SOURCE.md` (origin, licence,
who downloaded it and when, what is still missing) and `MANIFEST.tsv` (SHA-256, size, name),
written and checked by `tools/manifest.py`. Uncompressed masters (`*.tif`, tens of MB each) are
not committed; small copies and the manifests are. Reason: the repository stays small, and the
hash proves that a master downloaded again on the other machine is the same file.
Proposed by Claude; the author may decide to commit the masters instead.

## D3. Original file names are kept (2026-12-07)

Files keep the names the holder gave them (`master-pnp-prok-01900-01958u.tif`). Reason: the name
carries the holder's identifier and leads back to the source.

## D4. Figure 1.4 (a) first, as a page of its own (2026-12-07)

The main figure of lecture 1 is built before the lecture shell, as `dist/fig-1-4a.html`, with
its own small builder (`build.mjs`, `tools/build_single_file.mjs` from the interactive-lecture
skill). Reason: the shared Polish engine refuses Cyrillic today (analysis, section 6), and the
figure is the riskiest part of the lecture. Its model (`src/figures/align-model.js`) has no DOM,
and `result()` returns what the report will need, so the figure moves into the lecture page
unchanged.

What the figure does: the three frames of plate prok.00805 are three colour layers; the green
frame stays, the student moves the blue and red ones with sliders or one-pixel buttons;
"Проверить" judges by result with a tolerance of 1 px, names the layer and the axis that are
off, and scores by R5 (1, 0.5, then the answer is shown and scores 0). Then the student's
assembly stands beside the Library's machine composite and its 2022 rendering.

## D5. The numbers of the figure are measured, then measured again another way (2026-12-07)

`tools/prepare_plate.py` finds the frames by the black bars, measures each shift by phase
correlation at full resolution, and finds the filter of each frame by correlating it with the
channels of the Library's composite (two checks, brightness and colour difference, must agree:
blue, green, red from top to bottom). `test/oracle_plate.py` decodes the frames the page
carries and finds the shifts again by exhaustive search; both agree: blue (23, 1), red (11, -2)
px on the page. The generated `src/figures/data/plate-00805.js` is committed, because the masters
it comes from are not (D2).

## D6. Python environment (2026-12-07)

`.venv` made by uv with Python 3.12 (3.13 from uv failed on this PC), packages pinned in
`requirements.txt` (numpy 2.5.5, Pillow 13.0.0). Only the tools and the oracle need it; the page
does not.

## D7. Lecture 1 as one page; answers kept per person in the browser (2026-12-07)

`dist/lecture-1.html` holds the whole lecture: a "who is working" screen, sections 1.1-1.7 with
their figures, the break, ten checked questions and two open ones, the report and the teacher's
check of reports. Answers are stored in `localStorage` under a key per person
(`src/lecture/store.js`, the same design as the R trainer on a shared lab computer); the chosen
person lasts for the browser tab (`sessionStorage`), "Удалить мои данные" removes the person
and all their keys. Nothing leaves the browser except the report the student sends (R3).
The report format and check code are ported from the shared engine (`src/lecture/report.js`).
Figure 1.4 (a) is the same module as the stand-alone page, given the lecture's store.

Verified: `node test/run-all.mjs` (figure 226 checks, lecture 780 checks, oracle), mutation
checks (second try scored 1; search made case-sensitive) caught; browser walk of the built
page at desktop and 375 px, light and dark: every task solved through the page (first try,
second try, shown), report generated and checked in the teacher panel (one valid, one edited),
answers restored after reload, no console errors, no horizontal scroll; test person deleted.

## D8. Exploring tasks score 1 point when done (2026-12-07)

Figure 1.6 asks the student to find a query that finds the catalogue record. It cannot be
answered wrongly, only explored, so R5 does not fit: it scores 1 point once a query of at least
4 characters finds the record (`explored()` in `src/lecture/scoring.js`), and the report says
"выполнено". The resolution figure (1.4 b) and the scale figure (1.2) are not scored: whether a
detail is still "readable" at a size is a judgement, not a checkable answer.

## D9. Claims about AI are sourced and graded (2026-12-07)

Every statement about what AI can do comes from `docs/ai-landscape.md` (F1-F9), where each
finding has its sources and a quality grade (A paper or institution, B several outlets, C one
outlet or a vendor). Numbers are stated in class only from A or B findings. Vendor accuracy
figures and one unverified news item were left out on purpose.

## D10. Design of lecture 1: light table, stages, live films (2026-12-07)

Identity of a "light table": cool grey ground, three filter colours (blue, green, red) as the
only accents, Bahnschrift for the interface, Constantia for text. Every section is a scrolly
block: short text steps beside a sticky stage whose state follows the step (on phones the
stage sticks to the top and scrolls inside). The opening picture plays once: the three frames
of prok.00805 take their colours and snap into register by the measured offsets. Two films
(the path of the plate, light to numbers) are drawn live on canvas from the same scans and
numbers, not video files: ffmpeg is not installed, and live drawing cannot drift from the
data; an MP4 export is possible later. Verified: all suites (989 lecture checks, guards
mutation-checked), headless screenshots of every stage state, browser walk of 28 steps, both
films, the chain task and the report, 375 px without horizontal scroll, dark theme.

## D11. Moodle delivery and closed storage (2026-12-08)

The lecture goes to Moodle as a "File" resource shown with "Open" (not "Page", whose editor
strips scripts; not "Force download", which moves saved answers to another origin). When the
browser refuses storage (private window, strict settings, a sandboxed frame) or a save fails
later, the store keeps answers in memory and the page says so in a red-edged notice on the
names screen and in the header: answers are lost on reload, collect the report before closing.
Verified: tests for a memory-only and a failing backend (993 checks), a headless shot with
localStorage blocked, a normal shot without the notice. Not verified: the author's Moodle.

## D12. International laboratories instead of Russia-specific examples (2026-12-08)

The author asked to remove the examples tied to Russia and to focus on international
laboratories and their results; the photo task stays. Kept: plate prok.00805 (Dalmatov) with the
opening animation, the chain of copies, the films and the alignment task (1.3, 1.4), neutral in
wording ("снимал в цвете на стеклянные пластины"). Removed: the album print prok.01958 (Olonets
province) from 1.1 and 1.5 and from the data, the transliteration of a Russian title and the
Cyrillic search task (1.6, its exploring task and src/lecture/search.js), the HSE handwriting
project (F4) from the field map, the "Russian title" loss of the chain. New: 1.5 "Лаборатории мира
и их результаты", seven laboratories with a matching task (Vesuvius Challenge, Aeneas,
Transkribus, Living with Machines, Distant Viewing Lab, Venice Time Machine, LC Labs; sources
F10-F15 in docs/ai-landscape.md); 1.6 "Кто решает, что оцифровать" with the Living with Machines
finding on the bias of digitised newspapers and the Europeana debate; questions 7, 9, 10 rewritten.
A test forbids Russia-specific words in what the student reads and checks that every
laboratory is sourced. The report has one figure task less (no exploring task in 1.6).

## D13. Two Lithuanian examples for EHU in Vilnius (2026-12-08)

The course is taught at EHU in Vilnius. From the search in `docs/lithuania-projects.md` the
author chose two examples for lecture 1. 1.5 gets an eighth laboratory, YIVO Vilna Collections
(YIVO Institute with the National Library of Lithuania, the Central State Archives and the
Wroblewski Library): a digitisation project, not AI, said so in the text ("прежде чем ИИ что-то
прочитает, документы надо оцифровать"). 1.6 gets a paragraph and a stage state on the
Lithuanian Metrica: books of the chancellery of the Grand Duchy in Ruthenian, Latin and Polish,
about 700 known, now in archives of several countries, 115 open in EAIS. Numbers come from F16
and F17 in `docs/ai-landscape.md`; a test checks that each stated number is in those findings.
Not added (left for later modules): ePaveldas, LIMIS, LIEPA-3, the Lithuanian language corpus,
the Vilnius University social media archive.

## D14. Plain prose without the typical AI style (2026-12-08)
The author asked to remove the typical traits of AI-written text from the lecture. Rewritten in
sections 1.1-1.7, the questions, the field map, the chain, the labs, the stages, both films, the
page messages and figure 1.4 (a): a colon in place of a connective ("X: Y"), "not X but Y"
contrasts, slogan-like closing lines ("Оцифровать значит измерить", "ИИ наследует выбор"),
rhetorical questions that open a paragraph, anaphoric triads ("Кто-то... Кто-то... Кто-то..."),
paragraphs that open with a fragment ("Рукописи и газеты."), scare quotes, "Попробуйте сами".
Paragraph count per section is kept, so the scrolly stages still match their paragraphs. Facts and
the numbers tests check are unchanged. A test now rejects a colon in prose (a colon before a
quoted answer stays), ", а не" and the removed scare quotes; captions in stages and films may not
use "word: ". Left on purpose: the course and lecture titles and the module titles of the course
plan, which have a colon but are the author's working titles; labels of the report form
("Студент:"); the credit line "Источник: ...".

## D15. Fixes from the audit of lecture 1 (2026-12-08)
The author asked to fix the audit findings that need no decision of theirs
(`docs/audit-lecture-1.md`, section 7 lists them and how each was checked): the two meanings of
"model", a list of sources, named 2026 studies, definitions of three terms, the colour wording,
question 5 arithmetic, the Aeneas partner; readable inactive paragraphs, a link back to the plan,
the field map and the labs board on phones, tap targets, a note on the names screen; canvas
labels, heading levels, print styles. Open for the author: the term for the Metrica's language,
the source for question 8, the definition of DH, question types, a Belarusian example, the
imperial context, the course title, and how the 180 minutes are filled.

## D16. The language of the Lithuanian Metrica is "западнорусский" (2026-12-08)
Audit finding C2: "по-русински" (from "Ruthenian" in F17) reads in Russian as the Rusyn language
of the Carpathians. Of four options (both national names, "руська мова", "старобелорусский",
"западнорусский") the author chose the neutral academic term "западнорусский канцелярский язык".
Changed in 1.6 and on the Metrica stage ("западнорусский, латынь, польский"). A test checks the
term and that "русинск" is gone; the guard against Russia-specific examples now matches "русск"
only at the start of a word, so "западнорусский" passes and "русский" is still caught (checked).

## D17. Author's choices on four audit findings, and a source for question 8 (2026-12-08)
- C5: question 8 now rests on F18, the FADGI draft TCR4CAP (8 September 2026, Library of
  Congress staff): record AI involvement in provenance, keep derivative-to-source links. The
  draft text was read (pages 5 and 13-14); it does not name colourisation, so the explanation
  says only what the draft says. F7 (vendor sources, grade C) is no longer the basis.
- C6 (history and kinds): 1.1 adds Busa's Index Thomisticus (1949, IBM, punched cards) and the
  kinds of DH work; "самое сильное" became "одно из самых сильных". Source: S. E. Jones, 2016.
- C11 (replace two): q3 (Aeneas, recall) became q3b, a multi-choice transfer task on an AI
  description of a letter; q9 (Living with Machines, recall) became q9b, the bias lesson on a
  hypothetical Vilnius press collection. New ids, so no stored answer carries over. Still 10.
- C13 (one sentence in 1.6): the Tsar's support, the railroad car darkroom and permits, and
  Central Asia; source: the Library of Congress exhibition "The Empire That Was Russia".
- C12 (search first): `docs/belarus-projects.md` lists five sourced candidates (B1-B5) with a
  recommendation; nothing is in the lecture until the author picks one.

## D18. VEHA as the Belarusian example in 1.6 (2026-12-08)

The author picked candidate B2 from `docs/belarus-projects.md` (audit C12).

- Section 1.6, the Metrica paragraph, gains five sentences: decisions about what becomes data
  are made not only by state archives. Since 2017 the Belarusian archive VEHA collects amateur
  photos from family albums; it is independent and run by two people with volunteers; it takes
  only digital copies, originals stay with the families; owners give place, date and names, and
  the archive catalogues, processes and retouches the photos. The paragraph count stays 5.
- Finding F19 (grade B) in `docs/ai-landscape.md`; the source list cites the Magazyn RTV article.
- Left out on purpose: the photo count (one press figure, unconfirmed) and any link to veha.by,
  which now redirects to an unrelated betting site. A test fails if "veha.by" appears in the text
  or the source list.
- Verified: all suites green (fig-1-4a 226, lecture-1 1952, oracle ok); screenshot of 1.6.

## D19. The report brings answers to another computer (2026-12-08)

As in the R trainer (its D36): a student who starts in the lab and finishes at home pastes the
report on the names screen ("Начинали на другом компьютере?") and gets every answer back.

- The report ends with a block "ДАННЫЕ ДЛЯ ПЕРЕНОСА НА ДРУГОЙ КОМПЬЮТЕР (НЕ МЕНЯТЬ)": the
  person's saved keys under `l1.` as JSON, deflated (`deflate-raw`) and written as base64url
  lines of at most 76 characters (`packState` / `unpackState` in `src/lecture/report.js`,
  `Store.dump` / `Store.load`). The trainer restores only statuses; the lecture restores the
  answers themselves, open answers and the project card included, so it carries the full state.
- The block is inside the checked text: an edited report or block is refused, and so is a
  report of another lecture or one made before D19. An existing person of the same name gets
  the report's answers in place of their own, and the screen says so before the click.
- The teacher's check is unchanged: the block's title is in capitals, so it is not read as an
  open answer.
- Verified: lecture-1 suite 1964 checks (round trip, pasting with CRLF and nbsp, edited block,
  damaged data, foreign keys ignored); in the browser a report pasted with a greeting, CRLF and
  nbsp restored all saved keys byte for byte (open answer with a blank line included), an edited
  copy was refused, 0 console errors; test person removed.

## D20. Closed questions asked plainly (2026-12-08)

Students said the checked tasks were worded strangely: they read like prompts for open
answers. Every checked task was reread and rewritten by one rule: one plain question, each
option a complete thought of the same kind, the right one found by understanding the lecture,
not by spotting a detail.

- Inverted or jargon prompts rewritten: q1 ("Какой способ чтения нужен для каждого вопроса?",
  with both kinds of reading defined), q2 ("Кто в итоге прочитал…"), q6 ("Каких сведений о
  пластине нет в её скане?"), the labs task ("Какая лаборатория получила…"), the chain task
  ("К какому шагу цепочки относится каждое описание?").
- Chain rows now say what was lost or appeared ("Пропали…", "Появились…"); lab results start
  with what was done ("Создали…", "Сделали…").
- Traps removed: q3 asks which facts the model added (catalogue quoted in the prompt); q6 lost
  the option on the plate's width, which the scan does give, in favour of "what each frame
  shows". q9 is a yes/no question with reasons.
- In every single-choice question the right option was the longest, a tell for guessing.
  Options were balanced; a test keeps the right one from being the longest.
- Ids, the order of tasks and the positions of right options are unchanged, so saved answers
  and reports still fit. Every number and source is unchanged.
- Verified: suites green (fig-1-4a 226, lecture-1 1970, oracle ok); in the browser q2, q9b,
  q10 answered right give 1 point each, 0 console errors; test person removed.

## D21. Design: the lecture "against the light", with the chain strip over 1.4 (2026-12-09)

The author judged the first published design raw. Three directions were mocked up
(docs/design-plan.md, design/mockups/); the author chose A, "На просвет", with the chain of
copies from C.

- A design layer `src/lecture/design.css` is loaded last and overrides the older theme: a quiet
  light-table page (#eef1ee, panels #fbfcfa), verdigris for the interface (#3f7563), Sitka Text
  for prose and Bahnschrift for the interface (system fonts, nothing downloaded), one type
  scale, square corners, stages without their own background, figures as lit panels.
- The opening is a full-width picture: the three frames of prok.00805 slide into register and
  then give way to the colour version of 2022; the title stands on the photograph. The
  photograph is embedded (`src/lecture1/hero-photo.js`, 1600 by 1380, made by
  `tools/prepare_hero.py` from the local master). Click replays it; reduced motion shows the end
  state at once. The three-layer heading strips of the old header are gone.
- The chain strip (`spine` in stages.js) stays above the stage of 1.4 and lights the copies
  each paragraph speaks about, with one line naming them. It is not shown in 1.3, where the
  stage itself is the chain: two chains one above the other repeated each other on screen.
- Questions: options as quiet blocks that take the accent colour when chosen, selects and
  inputs restyled, "Вопрос N" above each title. Native controls were kept (not cards), so
  keyboard and screen readers behave as before.
- Fix found on the way: the design layer's two-column grid overrode the theme's phone rule, so
  at 768 px the text was squeezed beside the stage. The phone rule now lives in design.css too.
- Verified: suites green (fig-1-4a 226, lecture-1 2008 with new checks on the strip labels,
  the copies it lights, the embedded photograph and the CSS order; a colon put into a label
  fails the suite); screenshots at 1440 light and dark, 768 and 375; on a 375 px phone no
  horizontal scroll, the strip lights scan, rendering and screen in paragraph 3 of 1.4, the
  opening ends in the photograph; 0 console errors.
- Left open: embedded open fonts (PT Serif / PT Sans, about 200 KB) would make the page look
  the same on Mac and phones; needs the author's word to download them.

## D22. Embedded fonts: PT Serif, PT Sans, PT Sans Narrow (2026-12-09)

System fonts (Sitka Text, Bahnschrift) exist only on Windows; on a Mac or a phone the page fell
back to other faces. The author asked to embed PT Serif and PT Sans.

- Originals from github.com/google/fonts (ParaType, SIL Open Font License 1.1) are kept with
  their licence texts in `data-sources/fonts/`.
- `tools/prepare_fonts.py` cuts them to the characters the lecture uses (Latin with
  Latin Extended-A, Cyrillic, punctuation, arrows), packs WOFF2 and writes
  `src/lecture/fonts.css` with the files as data URLs, loaded before design.css. The page
  stays one offline file.
- Six faces, 128 KB (the page grows from 2107 to 2281 KB): text regular, italic, bold;
  interface regular, bold; Narrow bold for headings, which replaces the condensed Bahnschrift.
- The OFL reserves the names "PT Sans" and "PT Serif" for the originals, so the subsets are
  renamed DH Text, DH Interface and DH Interface Narrow, inside the files and in CSS.
- Verified: suites green (lecture-1 2017 checks; new ones: six WOFF2 faces under 200 KB, no
  reserved names (a face renamed to "PT Text" fails), licences present, every letter of the
  lecture texts inside the subset); in the browser the faces load at 768 and 375 px, no
  horizontal scroll, 0 console errors; test person removed.

## D23. Professional heritage terms in 1.1 and 1.3 (2026-12-09)

The expert review found the lecture too elementary for master's students in cultural heritage:
"цепочка моделей" was the lecture's own term, not tied to the field's words and literature.
The author approved a draft and chose to keep "paradata" in English.

- 1.1, paragraph 4 gains three sentences: the digital surrogate (Conway, Archival Science 2015)
  as a record that keeps traces of its source and of how it was made.
- 1.3 gains a third paragraph (now five): paradata as defined by the London Charter (2009),
  metadata against paradata, trust in a copy as evidence, Benjamin's aura (1936), Latour and
  Lowe's migration of the aura (2011), and the link to the FADGI draft of question 8.
- The stage of 1.3 shifts by one state: the new paragraph keeps the picture of paragraph 2
  (all copies lit), the AI branch moves to state 3, the open steps to state 4.
- Sources: a new group "Копия, подлинник и сведения о копии" with the four works; finding F20
  in docs/ai-landscape.md records them and the years stated.
- Not done (author did not take them up): an open question on the paradata of a copy from the
  student's collection; the Seville Principles.
- Verified: suites green (lecture-1 2029 checks; new ones: the terms and Conway in 1.1, the
  paradata paragraph third in 1.3, each year sourced in F20, the four sources listed, stage
  states shifted); in the browser 1.3 has five steps, states 0-4 light the plate, all copies,
  all copies, the AI branch, then the open steps with one pressed; 0 console errors; test
  person removed.

## D24. Task 1.5: the object or the work on its copy (2026-12-09)

The expert review called the matching of eight laboratories to their results recall, the
weakest task of the lecture for master's students. The author agreed to replace it with an
analytical one.

- New task `labs-paradata` (figure 1.5 "Предмет и работа над копией"): eight short facts from
  the laboratories' cases, each to be sorted as a fact about the object itself or about the
  work on its copy, that is paradata (the term of 1.3, D23). Four of each kind, mixed; rows from
  Vesuvius, Aeneas, Living with Machines and YIVO, each sourced in docs/ai-landscape.md (F1, F2,
  F10, F16). The explanation says why paradata matter before using a laboratory's result.
- The board of eight laboratories stays as the stage of 1.5; the last paragraph now announces
  the new task. The report line is renamed; the old `labs` answers are no longer read (a new id,
  so stale answers cannot be judged against the new rows).
- Verified: suites green (lecture-1 1997 checks: fewer generic checks, since the task now has 2
  choices per row instead of 8; new checks on the two kinds, four rows each, sourced
  laboratories, mixing, short rows, the term in prompt and text); in the browser one wrong row
  gives "Верно 7 из 8", the second try scores 0.5, the explanation opens, the report shows
  "Рисунок 1.5. Предмет и работа над копией"; 0 console errors; test person removed.

## D25. Fewer basics, two laboratories in depth, the imperial gaze (2026-12-09)

Point 3 of the expert review, approved by the author: cut school-level explanations, spend the
time on two laboratories in depth and on whose view the archive keeps.

- Cut in 1.4: the inch in centimetres (question 5 still gives it) and the long description of
  pixels, now one sentence. The definitions of corpus, language model and text recognition
  (audit C9) stay: the students are humanists, these terms are new to many of them.
- 1.5, Vesuvius and Aeneas in depth: models found ink invisible to the eye on the tomograms,
  papyrologists read the letters and checked every reading (F1); in the Aeneas study with 23
  historians the best results came from historians working with the model (F2).
- 1.6, the imperial gaze: the photographs show the borderlands as the capital saw them; a
  model describing them may name a person's people from clothes and looks and so repeat the
  view of the photographer and the catalogue; one 2026 study proposes asking the model to
  describe only what is visible (F6).
- New open question o3 "Чей взгляд в архиве": whose view is fixed in the photographs and their
  description, what a model may repeat, and how to check it. The teacher grades it.
- Verified: suites green (lecture-1 2007 checks; new: the cut explanations are gone, the added
  facts are in F1, F2, F6, three open questions); in the browser o3 is shown, its answer and
  prompt reach the report ("Открытые ответы: 1 из 3"); 0 console errors; test person removed.

## D26. Questions 4 and 5 ask for a judgement; longer open answers (2026-12-09)

Point 4 of the expert review, approved by the author.

- Question 4 (new id `q4b`): may a researcher trust the colour of the 2022 version to tell the
  colour of the roofs in 1912? Right: partly, the colour comes from the frames but people
  balanced it; the explanation ties it to paradata (D23).
- Question 5 (new id `q5b`, now single choice): a museum wants a 50 cm print from the 2022
  version. Right: 3337 pixels at 300 per inch give about 28 cm; 50 cm needs about 5906 pixels,
  more than even a frame of the plate scan (3800 across the plate), so the plate would have to
  be scanned again. Wrong options include enlarging by software, which adds pixels but no
  measurements. Numbers are computed from the file facts in the tests.
- Rewritten questions get new ids, so answers saved for the old wording are not judged against
  the new options. Right options are not the longest (D20 rule).
- Open answers: 150–250 words, relying on at least one named source; the text field is larger
  and shows a live word count.
- Verified: suites green (lecture-1 2056 checks; new: q5 numbers from the facts, q4 explanation,
  word count, the number task kind still tested on its own spec); in the browser q4 and q5
  answered right give 1 point each, the word count updates, 0 console errors; test person
  removed.

## D27. Facts corrected after an independent review (2026-12-09)

A fresh subagent, without this project's history, reviewed lecture 1 (79/100). Its factual
findings were checked on the web before fixing.

- **The colour rendering ppem-02346 is Walter Frankhauser's**, not "the version of 2022". The
  LC-DIG-ppem numbers are his renderings (records give 2005-2020 or 2017-2022); he gave 1,258 of
  them to the Library in 2021-2022. The year 2022 came from the TIFF header, the date the file
  was saved. Renamed everywhere (chain, spine, stages, films, hero caption, questions 4 and 5,
  figure 1.4 (a), sources); 1.4 now uses the case as an example of paradata read wrongly and
  says that 300 ppi in the header is only a print tag (review point on ppi). New finding F21.
- **The Herculaneum scroll**: what survived was read end to end; parts were lost in earlier
  attempts to open it (1.1, 1.5, the labs board, F1).
- **Photogrammar**: 1935-1945, not 1935-1943 (1.5, the labs board, F11).
- **Lithuanian Metrica**: after the Third Partition it was taken to Russia; more than 600 books
  are in Moscow, several dozen in Poland (1.6, F17).
- **Question 7**: the season is partly visible on the photograph, so the AI's description now
  claims only a year and a place; the explanation no longer says the season cannot be seen.
- Found on the way: horizontal scroll on desktops with a visible scrollbar. The full-bleed
  hero is 100vw, and D21 let stage contents overflow (the camera of 1.2 reached 1387 px).
  Stages now clip with a 28 px margin for shadows; html and body clip horizontal overflow
  (`overflow-x: clip` keeps sticky stages working).
- Not done, left to the author: metadata against paradata (PREMIS), the "measured" colour of
  questions 4 and 8, the catalogue's transliterated title, more critical DH literature, naming
  1.5 "projects" and the Venice Time Machine conflict of 2019.
- Verified: suites green (lecture-1 2064 checks; new: no "version of 2022" left in texts or
  code, Frankhauser and the years sourced in F21, the scroll, Photogrammar, the Metrica, q7);
  in the browser no "версия 2022" on the page, the chain, spine, timeline and hero caption
  name Frankhauser, page width equals the viewport (1009 px, was 1035), stages still sticky,
  0 console errors; test person removed.

## D28. The author's choices on the rest of the review (2026-12-10)

- **Metadata and paradata** (1.3): descriptive metadata describe the object; technical and
  preservation metadata (PREMIS) record when and with what a file was made; paradata are wider
  and include people's decisions. In task 1.5 the YIVO row (its split by the war is custodial
  history, neither the object nor paradata) is replaced by the Photogrammar dates.
- **Colour** (questions 4 and 8): the response of the filters and plates is not documented, so
  any colour from the three frames is a reconstruction; question 8 keeps the contrast as a
  reconstruction with data against a guess without any (F22, Public Domain Review in sources).
- **Catalogue** (1.6 and the timeline of 1.3): the title is kept in the caption's language in
  Latin letters, the translation and description are in English; finding it needs the
  library's romanisation rules.
- **Venice Time Machine** (1.5): the State Archive of Venice suspended (September 2019) and
  ended (27 December 2019) its collaboration with EPFL over open data and unverified images
  put online; EPFL went on with other partners (F12, Nature 2019 in sources).
- Declined by the author: more critical DH literature, renaming 1.5 to "projects".
- Verified: suites green (lecture-1 2072 checks, new D28 block); browser: all four changes on
  the page, the YIVO row gone, page width equals the viewport, 0 console errors; test person
  removed.

## D29. Latour and Lowe introduced with the Veronese facsimile (2026-12-11)

The author asked who Latour and Lowe are: the lecture named them without a word on why they
matter. 1.3 now calls them a sociologist and an artist and tells the case their essay builds
on: Lowe's Factum Arte recorded Veronese's Wedding at Cana in the Louvre (taken from Venice by
Napoleon's troops in 1797), and in 2007 the facsimile was hung in its old place in the
refectory of San Giorgio Maggiore. Sourced in F23; Factum Arte's page added to the sources.
Verified: suites green (lecture-1 2075 checks), the paragraph and source on the page, page
width equals the viewport, 0 console errors; test person removed.

## D30. Lecture 2, part 1: first two sections as a draft page (2026-12-14)

The author chose the next topic, "Большие языковые модели и культурное наследие", part 1 "what
language models are and how they are trained", as a lecture like lecture 1 (180 minutes).
Plan and sources: `docs/lecture-2-plan.md`, `docs/research-lecture-2.md` (82 sourced rows,
L1-L82, from a research subagent; count checked, two surprising rows re-checked).

- **2.1 Модель продолжает текст.** Everything on the stage comes from a saved run of a real
  base model, Qwen/Qwen3-0.6B-Base (revision recorded), in WSL (torch does not run under Smart
  App Control): the next-piece probabilities for «Археолог тщательно раскопал древнюю», the word
  each piece grows into, the greedy chain of six steps, the probabilities at four temperatures
  over the whole vocabulary, and 40 sampled answers per temperature. The page computes nothing.
  `tools/wsl/setup_lm.sh` sets up the env (python3-venv installed as root in WSL);
  `tools/wsl/next_token.py` writes `src/lecture2/lm-data.js`.
- **2.2 Как модель видит текст.** One label about the plate in five languages, tokenised by
  tiktoken (`tools/tokenize_samples.py`, `src/lecture2/tokens-data.js`) with the GPT-4 and
  GPT-4o vocabularies; a letter split across tokens (ў, Š in GPT-4) is drawn once with ×2. The
  ratios of Petrov et al. 2023 (L12) back the text. The Belarusian, Lithuanian and Polish
  sentences are drafts for the author to check.
- The build lets lecture 2 contain Polish letters (the guard against engine leaks stays for
  the other pages).
- Not yet: the name screen, questions and report (they come once the sections are agreed).
- Verified: `node test/run-all.mjs` green (lecture-2 85 checks: the runs, every number in the
  texts, the writing rules); browser at desktop and 375 px, no horizontal scroll, 0 errors after
  the fix of the temperature keys; on a phone two states scroll inside the stage (10 bars in
  2.1 shows 5 there, the five-language view of 2.2).

## D31. Lecture 2, sections 2.3 and 2.4 (2026-12-14)

- **2.3 Библиотека для обучения.** Sizes of training sets (Llama 3 about 15T tokens, Llama 4
  more than 30T; L1, L4) made tangible with the Harvard collection of 983,004 volumes and 242
  billion tokens (L58): about 250 thousand tokens a volume, so 15T is about 60 million books,
  drawn as 61 squares. A scheme of how a crawl becomes a training set (L2, L5). Language shares
  of the Common Crawl crawl CC-MAIN-2026-47 from its published statistics
  (`data-sources/common-crawl/`, CSV with SOURCE.md and MANIFEST.tsv; `tools/language_shares.py`):
  English 42.7%, Russian 5.9%, Polish 1.9%, Lithuanian 0.18%, Belarusian 0.014%. Who pays for
  books (L53, L54, L57, L59) and models of the past (Ranke L61, Wieszcz-XIX L63).
- **2.4 Угадать и поправить.** A tiny model trained in the page (`src/lecture2/tiny.js`): it reads
  letters (35 signs), four letters of context, an embedding, one hidden layer of 64 and a
  softmax, 5,249 parameters, plain gradient descent, seeded. It learns from the text of lecture 1
  (about 16 thousand letters). The stage shows the model before training, one step on «плас» → «т»
  on a copy with the share of one example in a training step (2.9% → 3.4%, "the step is small,
  so thousands are needed"), then 5,000 steps with the curve of "how many letters it chooses
  between" (35 → about 6) and samples at steps 0, 300, 1,000, 2,000 and 5,000. Training runs in
  chunks with setTimeout (requestAnimationFrame stops in a hidden tab); about 12 seconds.
- Verified: suites green (lecture-2 194 checks, among them the whole training run in Node, the
  CSV values, every number of the texts against the research rows); browser at desktop and 375
  px, training run to the end, no horizontal scroll, no new console errors; on a phone the cards
  of "who pays" scroll a little inside the stage.

## D32. Lecture 2, part 1 complete: sections 2.5-2.8, questions, report (2026-12-14)

- **Runs.** Qwen3-1.7B (base and chat). On the Mac (MPS, float16, commit 756d66d): attention in
  the Corinth label, the answers of the base model, the assistant and the assistant with
  thinking to one question on provenance, three references asked for, and agent run 1. On the
  PC (WSL, bfloat16): the word points again, because the Mac's raw cosines were all about 1
  (the first position and a few dimensions carry huge values); now each word sits in one carrier
  phrase, the first positions are left out and every dimension is standardised; and agent run 2.
  WSL with ~10 GB hung twice with float32 1.7B models; the scripts now pick CUDA, MPS or the
  processor and save after every part.
- **2.5** words as points (9 of 20 nearest neighbours in our group; the closest pair, архив and
  археолог, share their first three tokens, a link to 2.2) and attention («Город» gives 61% to
  «Коринфе» in layer 14 of 28; mean over 16 heads, first token left out). **2.6** base model,
  assistant, reasoning, three stages of training. **2.7** two recorded agent runs on Wikidata and
  Commons: run 1 writes all calls at once and makes up the item id (404); run 2, told to call one
  tool at a time and not to invent ids, finds 1644, the file and 1912, then writes the
  photographer as «Прохоров»; METR horizons with their intervals. **2.8** the three references
  (none found by our web search; Kapitsa was born in 1928), SimpleQA (L41), fabricated references
  in PubMed Central (L45), what a researcher checks.
- 10 checked questions, 2 open ones, sources, report with check code and the teacher's panel, as
  in lecture 1 (answers under the prefix l2.). Timing 150 min of sections, a break, 20 min of
  questions.
- Verified: `node test/run-all.mjs` green (lecture-2 715 checks: every number of the texts
  against the runs and the research rows, data integrity, questions, writing rules on texts,
  questions and captions); browser walk at desktop and 375 px, light and dark, no console
  errors, no horizontal scroll; questions answered, report built and its code verified in the
  teacher's panel. On a phone some stages scroll a little inside (at most about 60 px).
- Not yet: lecture 2 is not in `.github/workflows/pages.yml`, so it is not on the site; the
  author checks the be/lt/pl translations of 2.2.

## D33. Lecture 2 revised after an expert read and a student test (2026-12-14)

- **Europe and Lithuania, no present-day Russia** (the author: students of EHU). The agent task
  is now Pažaislis monastery in Kaunas (was Dalmatovo); 2.8 asks for articles by the Belarusian
  philosopher Vladimir Fours (Furs, 1963-2009, Topos board) instead of Prokudin-Gorsky; 2.3 adds
  the Munich ruling against OpenAI (L56), Lithuanian models of Neurotechnology (L68) and EuroLLM
  (L70); the sources list gains these.
- **Agent runs again, on one machine (PC, bfloat16, no thinking), differing only in the system
  prompt.** Run 1: three calls at once, a made-up id, 404, no answer. Run 2 (asked to call one
  tool at a time): still three calls in step 1, then search, item (Kaunas, 1667, the photo),
  Commons (author, 2023, CC BY-SA 4.0), then the same three steps again for no reason; the answer
  writes «Кайнас» and names no sources. 1667 in Wikidata is the start of building (L84).
- **Fours run:** the model renamed him «Фурсов, российский философ» and gave three articles, none
  found; one is dated 2012, after his death in 2009 (L85). The page quotes the model's titles,
  journals and years exactly (tested against runs-data.js).
- **Fixed from the student test (Mac session):** question 4 (its buttons had the class `step` of
  the scrolly; renamed `ord-btn`); Kapitsa argument removed (the physicist was S. P.); «пример
  1920 года придумала» removed (a conditional example in the reasoning); agent results shown in
  full; 2.4 readout at step 0, slower training, "train again"; one scale for all temperatures;
  all five Ranke cutoffs; «983 004 тома»; clickable word map without label overlaps; METR chart
  with a 16 h tick, a note on the log scale and on the two right-hand points; readable verdicts in
  dark mode; open answers warn below 150 words.
- **Fixed from the expert read:** context window (2.2), both model sizes named, layers and the
  first token explained, attention is not an explanation, the US rulings are first-instance and
  disagree (L53, L55), ChatGPT named, METR tasks are mostly software (L83), «верно/неверно» in 2.8
  no longer contradicts 2.4, one run per figure, a closing pointer to grounding in sources.
- Verified: `node test/run-all.mjs` green (lecture-2 729 checks); browser at 1366x768 with no
  inner overflow in any stage state or agent step, no console errors, no horizontal scroll at
  375 px; dark mode checked on 2.8. On a phone the stages scroll inside as designed (largest
  2.3 state 3, about 330 px).

## D34. Lecture 2: figures instead of prose, and a second expert review (2026-12-15)

The author asked for a bug and expert-error hunt until the page scores at least 90/100, and for
everything that can be shown to be shown, with only theses left as text.

- **Text cut to theses.** 34 paragraphs, about 100 sentences (was about 200). Every number the
  text still states stays a tested fact; numbers that moved into figures are tested there
  (constants exported from the stage modules: PREMIUM, WINDOW, COURTS, NATIONAL, SCALE,
  AGENT_FACTS, MARKS, FOURS, TOKENIZED, score/breakEven).
- **New figures.** 2.1 the answer built step by step (four candidates per step) and forty saved
  answers per temperature grouped by first word; 2.2 the 2.1 phrase in Qwen3 tokens, Petrov et al.
  premiums, old vs new dictionary as one row per language, how many captions fit in a
  1M-token window; 2.3 Llama 3 / Llama 4 toggle, a numbered pipeline with language
  identification, a x100 zoom of language shares, national models, a vertical timeline of rulings
  (Meta added), Wieszcz-XIX and five Ranke cutoffs with what each cannot know; 2.4 a scale ladder
  (our model against real ones, log bars, rows L1, L4, L16, L57, L58, L61, L63); 2.5 map with
  lines to the three nearest words, a 20x20 similarity heatmap ordered by our groups with the
  tokenization of архив/археолог (L88), attention of one word in all 28 layers; 2.6 the base
  model's appended questions highlighted, errors marked in both answers, token counts, the three
  training stages as a pipeline; 2.7 the loop as a ring, each run as a strip of steps (width =
  seconds, ✓/✗ per call, hatched repeats), a fact table for the final answer, METR points named;
  2.8 Fours's life line with the article years, "rule and choice" from the 2.1 chain, a penalty
  slider that shows when the newer OpenAI model wins (k > 2/49), fabricated references.
- **Expert fixes (review 1, score 72).** Rest of vocabulary counted from the ten pieces shown
  (53%, was 41%); the guess in 2.1 is compared by its first piece; 2.2 claims about be/lt/pl hold
  for the dictionary on screen; FineWeb pipeline as in its paper (language filter, rules, no
  classifier; L5); Kadrey v. Meta does not make training lawful (L55, quote added); the word map
  described as our layer-14 states, chance level given (about 3 of 20 against 9), the shared
  pieces of архив/археолог shown; the reasoning answer's «документ» marked too; small Qwen3
  models learned reasoning by distillation (L86); rare facts "learned poorly and often guessed";
  METR interval 13 h for the 40 h model; Common Crawl shares and Qwen3 architecture got rows (L86,
  L87); Bartz source dated and linked; Kadrey page number dropped (sources disagree); Lancet
  letter cited without an invented title; cl100k labelled «GPT-4 и ChatGPT (2022)».
- **Bugs fixed.** Stages were `role="img"` and hid their controls from screen readers (now
  `role="group"`); stage layers scroll instead of being clipped; double click on «Учить» started
  two loops; the curve started above the "random" line; one scale before and after a training
  step; CSS left from the old 2.5 hid the legends of every stage in state 1 and the slider in
  state 2.
- **New test.** `test/lecture-2-stages.mjs` builds every stage on a minimal DOM
  (`test/dom-shim.mjs`), shows every state, presses every control and checks for thrown errors,
  undefined/NaN, empty drawings and empty labels; a mutation (SVG children dropped) fails it.
  Added to run-all and to CI.
- **Review 2 (score 84) and fixes.** The attention example was a previous-word artefact
  («Город» right after «Коринфе»; in layer 14 the previous word is the top target for 12 of 17
  words). Now «славился» in layer 9: 40% to «Коринфе», more than to its left neighbour «Город»
  (19%); the stage notes the left-neighbour pattern and q5 asks about «славился». The 2.6 length
  bars say that the first two answers were cut at 160 and 400 tokens (the run's caps). The GPT-4
  premium chart says the order of languages differs in the new dictionary. The word map thesis is
  "the order exists but is weak"; the heatmap scale is clipped at the 95th percentile so one pair
  does not set it; the carrier phrase and the averaging over pieces are stated. Smaller: provenance
  vs attribution, «не знаю» is taught in fine-tuning, the 1667 sentence, Harvard books digitised
  by Google, Common Corpus also under open licences, a note that 40 samples vary, METR points come
  from three task suites, the scale ladder counts our text in letters. The 2.1 answer grid and the
  2.5 table are one tab stop each with arrow keys (tested); run steps have spoken labels.
- **Review 3 (score 88) and fixes.** «Город» is the subject of «славился» and names the same
  place: the text now says the word looks at both, «Коринфе» gets 40% in layer 9 "if the first word
  is not counted", «Город» gets more in 14 of 28 layers; the stage says the rest is renormalised to
  100% (as `lecture2_runs.py` does). 2.6 says our small Qwen3 learned reasoning from the large ones
  in the paragraph itself. Captions true in dark mode («гуще цвет»), the Fours answer is
  "shortened", 1667 is marked wrong as in the text, keyboard edge cases fixed and tested. A stage
  at laptop width (1024 px, 301 px wide) overflowed in 2.4 and 2.6: container queries give it the
  phone layout of its figures. No horizontal overflow at 375, 1024 and 1366 px.
- **Review 4 (score 91) and fixes.** The assistant and the reasoning answer in 2.6 come from the
  same Qwen3 1.7B with thinking off and on; the text says so, and the note says small Qwen3 models
  got stages 2 and 3 from the large ones (L86). "First piece of text" instead of "first word" (the
  generator drops the first token); the bars do not show attention to the word itself; Down in
  the 2.1 grid goes to the second line of forty answers first; two wording fixes.
- Verified: `node test/run-all.mjs` green (lecture-2 863 checks, stages 72); browser at 375,
  1024 and 1366 px with no horizontal overflow in any stage state and no console errors.

## D35. Lecture 2: second student walk-through (2026-12-15)

The Mac session walked the live page again as a cultural-heritage master's student with no
programming background (1280x860, test name "Студент Тест 2"): 10 of 10 on the checked
questions, clarity 80/100, about 1 h 50 min. Every point was checked against the page before
fixing.

- Vertical clipping, the main finding. A stage layer taller than the stage scrolled inside it
  with no sign, so notes at the bottom looked cut off (2.2 GPT-4 note, 2.6 reasoning answer,
  2.7 run 2 last step). On desktop the lecture 2 stage is now 94vh (96vh below 820 px of height,
  at most 980 px) instead of min(78vh, 680px). `scrolly.js` marks a stage `more` when its
  layer goes on below the edge, and lecture2.css shows a fade with "ниже ещё, прокрутите
  рисунок". Lecture 1 gets the class but no style, its layout is unchanged.
- Terms before use: 2.1 names Qwen3 0,6B and 1,7B and what the B number means; 2.2 says every
  model has its own dictionary; 2.5 explains layers before "14-м слое", heads before "головам",
  and why the first piece of text is left out; 2.6 says how the small Qwen3 learned from the
  large ones; 2.7 glosses MCP.
- Figures: 2.1 hollow squares of the 40-answer grid took no clicks (`fill: none`), now they do;
  the chosen square is outlined in red; punctuation candidates read «знак «,»»; the chain says
  it was stopped on purpose. 2.3 zoom explains the cut bars. 2.5 map labels no longer overlap;
  the map note no longer speaks of numbers the map does not show. 2.7 run 1 says its last step
  is the agent's answer and that the item had been found. 2.8 the score bars name the zero
  line; METR labels sit left of both interval lines.
- Questions: q2 explanation uses the Belarusian phrase (19 instead of 29 tokens, from the
  tokenizer run); q9 explanation says why models guess; q6 list is wide enough for the long
  stage name; in q4 keyboard focus follows the moved row (shared tasks.js).
- Left as is: the report counts an open answer as given even under 150 words, the page warns
  and the teacher grades it. Lecture 1 has the same hidden-bottom problem in sections 1 and 6
  (full-height blocks plus a note), not touched here.
- Verified: `node test/run-all.mjs` green (lecture-2 871 checks with four new ones, one
  mutation-checked; stages 72; lecture-1 2075); browser walk of all 82 stage states (every
  paragraph, button and step arrow): nothing below the stage edge at 1280x860; at 1366x768 one
  state (2.6 reasoning, 43 px) scrolls and shows the cue; 375 px dark: no horizontal overflow;
  no console errors; test data removed.

## D36. Lecture 1: notes no longer hidden below the stage (2026-12-15)

In lecture 1 on desktop some layers were taller than the stage and, unlike lecture 2, did not
scroll, so the note under the figure could not be reached (sections 1 and 6: the decision chain,
the three archives, the timeline, the press list, the metrics). Text blocks that fill the stage
(.s-grid3, .dchain, .timeline, .translit, .lanes, .press, .descr, .metrica) now share the stage
height with the title and the note in a flex column instead of taking 100% of it. The taller
desktop stage, the scrolling layer and the "прокрутите рисунок" cue of D35 moved from
lecture2.css to the shared design.css; the orbit layer of 1.1 keeps `overflow: visible`, its
outer nodes stick out a few pixels by design.

- Verified: `node test/run-all.mjs` green; browser walk of all 42 lecture 1 stage states with
  their buttons: nothing below the stage edge at 1280x860 and 1366x768, no horizontal overflow at
  375 px, no console errors; lecture 2 re-walked at 1280x860 (82 states, nothing below the
  edge); test data removed.

## D37. Report as a downloaded file (2026-12-15)

Next to "Копировать" both lectures now have "Скачать файл" (shown once the report is built).
The browser builds the file itself, no server: `Отчёт_лекция_1_Анна_Ковальчик_2026-12-15.txt`
(characters Windows forbids and spaces become "_"), UTF-8 with a byte-order mark and Windows
line ends, so Notepad shows Cyrillic. The text is the report box word for word, check code
included; `normalise` drops a byte-order mark, so the whole file pasted into the teacher's
panel still verifies. If the browser refuses (a sandboxed frame), the page says to copy the
text instead. This was planned in docs/analysis.md and never built until now.

- Verified: `node test/run-all.mjs` green (lecture-1 2081 checks, six new: file name, forbidden
  characters, empty name, BOM and CRLF, the file passes verifyReports, the link is clicked with
  the file name); browser on both lectures with the link click intercepted: the button appears
  after "Собрать отчёт", the file is named as above, starts with EF BB BF, and equals the report
  box; test data removed. A real download to the Downloads folder was not triggered.

## D38. Lecture 1: the title no longer lies over the opening picture (2026-12-15)

The author found the opening of lecture 1 unreadable: the kicker, title and caption were placed
over the bottom of the hero picture, so on a laptop (1366x768) the coloured frame edges ran
through the title, and on a phone the three frames covered the kicker. The text block now sits
under the picture on the dark band (`.hero-text` is static). The picture area is
`min(56vh, 560px)` on desktop and keeps the canvas proportions (1200 / 1040) on phones.
Verified: at 1366x768 the picture ends at 430 px and the kicker starts at 452 px; at 375 px the
picture ends at 325 px and the kicker starts at 341 px, no horizontal scroll; all suites pass.

## D39. Lecture 3: from a raw model to an agent (2026-12-21)

The author asked for a lecture in the same format on post-training, reasoning models, agents,
subagents, orchestration and MCP. Nine sections, 180 minutes, ten checked and two open questions,
answers under the prefix `l3.`.

- **Real runs, nothing edited.** Qwen3 1.7B on the processor of the PC (seed 1912,
  `tools/wsl/lecture3_runs.py`): the chat template, a tool call, a hidden instruction, four
  checkable tasks, one agent against an orchestrator. One run or six to eight samples each; the
  page says so.
- **The runs changed the text.** One agent named all 18 facts of six letters, the orchestrator with
  subagents 6: it invented years and towns in the tasks before anybody read a letter, and copied
  them into the answer. The hidden instruction worked in 8 of 8 runs, with a warning in the system
  prompt too. Answering at once 0 of 24, after reasoning 19 of 24; ten of the 24 direct answers
  were cut at the 16-token limit and are drawn as unfinished, not as wrong.
  Inside the chat template the raw model answered in 3 of 5 runs and repeated one word in 2; the
  trained model answered in order and stopped by itself, but never said that an engraving is printed.
- **Two models learn in the page.** `judge.js` fits a four-weight reward model to the student's six
  choices; `policy.js` is REINFORCE on one number, with the success rates of our runs.
- **MCP:** a teaching server written after the specification of 2026-07-28 (`tools/mcp/`); the
  exchange was recorded without a model, and the page says so.
- **Invented for teaching, and said so on the page:** the six letters, the catalogue record, the
  sample dialogue, the token numbers of the window example.
- Left out on purpose: who leads the benchmarks today, product comparisons, press figures that the
  current version of a paper does not state.
- Verified: `node test/run-all.mjs` green (lecture 3: 1121 checks, stages 114); browser walk of all
  41 stage states with 49 buttons at 1366x768 and 1280x860 (nothing below the stage edge) and at
  375 px dark (long states scroll and show the cue, no horizontal overflow); no console errors;
  all ten questions answered and the report built; test data removed.

## D40. Lecture 3: audit in five rounds with three readers (2026-12-22)

The author asked for an audit of lecture 3 by an expert (Opus), a strong student (Sonnet) and a
beginner (Haiku), to be repeated until 90 of 100. Every round had fresh readers who did not know
earlier scores. Findings were checked against sources and run records before a change.

| Reader | R1 | R2 | R3 | R4 | R5 |
|---|---|---|---|---|---|
| Expert | 78 | 87 | 85.5 | 87 | 85.5 |
| Strong student | 64 | 73.5 | 73.5 | 71.5 | 75.5 |
| Beginner | 58 | 51.5 | 56 | 60 | 66 |

- **The target of 90 was not reached.** The expert's score has been flat since round 2. The students
  pull apart: one asks to cut explanations, the other to add them. The fixes after round 5 were not
  scored again.
- **Errors of the published version (2c612e1), corrected:** 3.3 "49% more often" was a difference in
  percentage points (now 39% against 87%); 3.4 said the small model came to reasoning by itself (it
  was distilled); 3.8 counted 18 of 18 facts as right (years and towns 12 of 12, requests with
  errors). The direct answers of 3.4 were run again without the short limit: 10 of 24 right,
  after reasoning 19 of 24, compared inside one task. This replaces the figures in D39.
- **Corrected in round 5:** larger models are not safer from injected instructions (AgentDojo);
  old handwriting outside English is read badly (Crosilla et al.); years and towns were lost at every
  step of the orchestrated run, only one helper of six returned them.
- New: search over the letters with real answers (3.5), Roman dates by code (3.5), first trial in
  five steps (3.7), sampling in two paragraphs with a slider (3.9), sorting exercises, eleven
  questions. `policy.js` removed, the figure now counts real runs. Section 3.9 has 25 minutes.
- Kept against the strong student's advice: MCP, A2A and DPO, because the author asked for them.
- `tools/audit_copy.mjs` writes the reading copy, screenshots and layout measures of a lecture.
- Verified: `node test/run-all.mjs` green (lecture 3: 1409 checks, stages 163); 1366x768 dark and
  375 px light: figures fit or scroll with the cue, no horizontal overflow, no console errors; all
  eleven questions and the report walked in the browser; test data removed.

## D41. The course is written for the weak student (2026-12-22)

After the audit (D40) the author decided: orient on the weak student with little experience in this
at all. Where the strong student and the beginner disagree, the beginner wins. Lecture 3 rewritten:

- One idea per paragraph, at most 75 words (tested). Everyday comparisons: phone chargers for MCP,
  a trainee in an archive for an agent.
- `sum` closes every section with what to remember. `more` holds the depth (English names, study
  figures, limits of our runs) in closed blocks; the questions never depend on it.
- A glossary of 19 terms with links to sections; figure notes shortened, raw records marked as
  optional reading.
- A fresh beginner (Haiku) read the first draft: 65 of 100 (66 before the rewrite), all eleven
  questions right. So the score did not rise. One blocking and eleven major remarks were then
  fixed (one more, "similar letters", by renaming), among them "twenty in a row" against "chosen at
  random" and "raw" against "base". The corrected version was not scored again.
- Lectures 1 and 2 are not yet reviewed against this decision.

## D42. Lecture 1 rewritten for the weak student (2026-12-22)

D41 applied to lecture 1, with the same shape as lecture 3.

- One idea per paragraph, at most 75 words (tested), one paragraph per state of the figure. Terms are
  explained where they first appear. `sum` closes every section, `more` holds the depth of D17, D23,
  D25, D28 and D29 (Busa, Conway, PREMIS, Benjamin, Latour and Lowe, VEHA, Venice, file sizes), a
  glossary of 17 terms ends the lecture. The questions do not depend on `more`.
- Styles of these blocks moved to `src/lecture/beginner.css`, shared by lectures 1 and 3.
- Errors found on the way: the height of the scan was cut to "763" in figure 1.4; figure 1.1 showed
  text recognition as a human decision; figure 1.5 read as if the word of 2023 and the text of 2026
  came from one scroll.
- Beginners (Haiku): 41 of 100 for the old text, 55 for the new draft. The second reader's copy
  lacked the glossary (our extraction tool skipped it, now fixed), which cost 6 points by the
  reader's own count. The remarks were then fixed; the corrected version was not scored again.
- Lecture 2 trains its tiny model (2.4) on the text of lecture 1. It now reads the paragraphs, the
  summaries and the optional blocks, about 18 thousand letters instead of 16, and 2.4 says so.

## D43. Lecture 2 rewritten for the weak student (2026-12-22)

D41 applied to lecture 2, with the same shape as lectures 1 and 3.

- One idea per paragraph, at most 75 words (tested), one paragraph per state of the figure. `sum`
  closes every section, `more` holds the depth (training set sizes, 2048 axes, shares of attention,
  MCP, limits of METR), a glossary of 17 terms ends the lecture. The questions do not depend on `more`.
- Captions shortened: no attention heads, no "logarithmic" or "95%". The word map (2.5) is wider, its
  labels are larger and no longer cover each other; the learning curve (2.4) has a mark at 6
  characters; 2.8 rounds probabilities as 2.1 does; the penalty slider says who wins and why.
- Beginners (Haiku): 57 of 100 for the old text, 65 for the new draft, all closed questions right
  both times. Most of the second reader's remarks were then fixed; the corrected version was not
  scored again. Not taken: EuroLLM stays 2025 (release December 2025, the report is of 2026, L70).

## D44. A start page for the course (2026-12-22)

The author asked for a start page like the one of the R trainer.

- `src/pages/start.js` builds `dist/index.html`, the root of the site; before, the root was lecture 1.
  Old links to its sections at the root (`/#s3`) are sent on to `lecture-1.html`.
- First screen as in the trainer: who is working, answers from another computer, the teacher's check.
  Then the list of lectures with a sentence on each, sections, answered questions and points, and one
  main button for the first lecture not finished. Same store and session key as the lectures, so the
  name is typed once. Several reports of one student can be brought at once.
- Progress counts the questions at the end only, not the tasks inside lecture 1.
- Lectures lead back with "Все лекции курса" (`src/lecture/nav.js`). A new lecture is added to
  `LECTURES` in `start.js`, to `build.mjs` and to the workflow. Tests: `test/start.mjs`.

## D45. Lecture 4, a working sandbox (2026-12-28)

The author asked for an analogue of a sandbox lecture on agents from a shared chat, and then said
what it is for: students must learn to work with an agent as a whole, with skills, commands,
plugins, connections to data, code, visualisations and reports, a project folder and projects,
"in the best way, simply in the sandbox".

- The shared chat needs a sign-in and was not read. Topic 4 of the author's Polish course ("Agent
  badawczy w piaskownicy") was the model for the rhythm: see, do, check.
- One project runs through the lecture: how many residents of Lithuania go to museums. Seven
  missions, one per section, share one saved project; "do it for me" lets a student start anywhere.
- The agent is a program with fixed tasks (`src/lecture4/lab.js`), and every sandbox says so. A live
  model would need a server, accounts and a key. What the agent writes follows from the student's
  choices: rules in AGENTS.md, the description and rules of the skill, permissions, connections.
- The data are published figures. The Python programs are real, and the test compares what they
  write with what the page shows, byte for byte.
- The trap: 174 visits per 100 residents is not 174% of people; 29.7% went at least once. Without
  rules the agent's report makes this mistake and invents a reason.
- 4.8 shows recorded answers of a real small model (Qwen3-1.7B, 40 runs) to the same question, so
  that the obedient teaching agent does not mislead, and leads to Claude and ChatGPT at home. The
  folder can be downloaded with its skills in the places where both look for them.
- Not done: no reader has scored the lecture yet.

## D46. Lecture 4 is a class with a live Hermes (2026-12-28)

The author reviewed D45: students work with an agent, so practice in Hermes must be the main part.
Skills, the harness, subagents, connections, routines, plugins and MCP are set up there, and people
use agents through harness applications, so a small local model was not the best choice. The author
approved the plan with a ready Hermes in the browser for each pair.

- The main idea is the harness: the model stays the same, the program around it is set up by people.
- Eight blocks, each a short explanation and a worksheet (`src/lecture4/requests.js`): a request to
  copy or an action, what to look at, three numbers that the page checks against the data.
- The kit is in `lab/` (Docker, one container per pair, a public address through a tunnel). The
  museum data come from our own MCP server and the report check from our own plugin, both off at the
  start, because switching them on is part of the class. Nothing to install for students.
- Memory across sessions is off, so that pairs see what the agent learns from the folder. Scheduled
  jobs get only files and the terminal.
- The Qwen3 recordings of D45 are removed. The teaching sandbox stays, closed, at the end of the
  page for those who missed the class. Recordings of real Hermes answers come from `lab/record.sh`.
- bb is one optional paragraph: it drives other agents and needs one that is already set up.
- Live check (2026-12-29): the worksheet of all eight sections was done in a live Hermes with the
  DeepSeek model, and the errors found were fixed.
- Not done: `lab/record.sh` has not been run for the page, so `hermes-runs.js` is empty; the cost is
  not measured; 15 pairs at once and the public tunnel are not checked; no reader has scored the new text.

## D47. Lecture 4: one paragraph, one figure, and figures that play (2026-12-29)

Five readers of the D40 scheme audited lecture 4 (Haiku on a laptop and on a phone, Sonnet, Opus for
content, Opus for design): 47 to 60 of 100, visualisation the weakest. The author chose to fix the
errors and replace the figures, with the engine and lectures 1 to 3 left as they are.

- Showing (`src/lecture4/show.js`): every paragraph is followed by its own figure. The sticky stage of
  `scrolly.js` lost its paragraph at half a screen, which is how a pair works beside Hermes.
- Played figures (`src/lecture4/plates.js`) are dark plates across the page. A colour always means who:
  you, harness, model, files. Nothing moves until the student presses a button; play stops off the
  screen; with reduced motion the steps change without movement; words and buttons stay in sight.
- Replies of agents in the figures are ours and simplified; the recorded answers are still missing.
- Questions: options are mixed on the screen for each student (`spec.mix` in `tasks.js`, used only by
  lecture 4) and saved under their original numbers, so saved answers stay valid.
- The report counts only open answers (`info` in `report.js`); notes on the worksheet are still printed.
- Worksheet: the pair writes a rule (4.2), the description of the skill (4.5), the missing rule after the
  check (4.8, then a second report) and what they checked for the agent card. A per cent sign is
  refused where per cent are not counted. Two steps are marked as optional to save time.
- Kept: the prefix `l4.`, ids of questions and steps, option numbers, the transfer block, the address.
- `lab/record.py` also allows the write to AGENTS.md in the new step `rule`; not tried with a live Hermes.
- Not done: the new steps in a live Hermes, a second scoring by readers, a real phone, a screen reader,
  timing in class. Open for the author: a second open question at home, new cases for questions 8 to 10.

## D48. Lecture 4: every student works alone (2026-12-29)

The author reviewed D47: each student has their own Hermes, no roles and no pairs; the plan shows no
minutes; the files in figure 4.2 have Latin names, as the text above it advises.

- Scripts in `lab/` keep "pair" in file names and in the login `para`, so that an image built earlier
  still accepts the cards. `lab/serve.sh start N` needs N equal to the number of students.
