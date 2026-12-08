# Audit of lecture 1 (2026-12-08)

Scope: the built page `dist/lecture-1.html` (commit 8781634), walked as a student and read as a
subject expert. Severity: **high** blocks or misleads a student, **medium** costs time or trust,
**low** polish. Each finding has a proposal; nothing here is fixed yet.

## 1. Summary

The lecture works: one idea, a real object the student measures and assembles, sourced facts,
checked tasks with explanations, a report, no errors, no network, usable at 375 px. The audit
found 25 points: 3 high, 13 medium, 9 low. The high ones are about content. The word "model"
carries two meanings that are never separated (C1). The language of the Lithuanian Metrica is
called "русинский", a term that a Belarusian audience will read as wrong (C2). The lecture names
authors and studies but gives no list of sources (C3). The main usability costs are the grey
inactive paragraphs, the missing way back to the plan on a 45-screen page, and two figures that
cut or hide content on phones. For the author: the page fills about a third to a half of the
planned 180 minutes, so the rest depends on the lecturer (U6).

## 2. Method

- Browser walk of the built file in the in-app browser at desktop width and at 375 px (mobile
  preset): names screen, header, plan, every section, the labs task solved through the UI, the
  number question with a dot instead of a comma, the report, keyboard Tab order.
- Measurements in the page (JavaScript): word counts and heights of the sections, headings,
  controls without a name, images and canvases without a text alternative, colour contrast of
  text against its background, tap target sizes at 375 px, focus styles, hidden layers in the
  Tab order, media queries for dark mode, reduced motion and print.
- Headless screenshots at 500 px (`tools/shot.mjs`) of the field map, the chain, the labs board
  and the questions in the dark theme.
- Reading of every student text against `docs/ai-landscape.md` (F1-F17 with grades A/B/C),
  `docs/analysis.md` (plan, R1-R8) and the course context (EHU, Vilnius).
- Test suites at the start: all green (fig-1-4a 226, lecture-1 1915, oracle ok).

Numbers measured: 7 sections, about 2 300 words of section text (402, 243, 255, 493, 417, 360,
143), 13 checked tasks and 2 open answers, 129 controls, all with a name; page height
22 700 px at desktop width and 36 200 px at 375 px; no horizontal scroll at 375 px; 0 console
errors; built file 1.68 MB, no network requests.

## 3. Usability

What works: the names screen is short and says where answers are kept; the warning about
storage appears when it should; every task gives feedback and an explanation; the number field
accepts both "28,3" and "28.3" and opens a decimal keyboard (`inputmode=decimal`); the report
counts what is done ("Выполнено 1 задание из 13"); no layout breaks at 375 px.

**U1. Paragraphs that are not active are hard to read (medium).** In the scrolly sections every
paragraph except the active one has opacity 0.32. A student who reads ahead, or a slow reader
whose paragraph is not yet "active", sees grey text with a contrast near 2:1. Proposal: raise the
inactive opacity to about 0.6, or keep full colour and mark the active paragraph with a rule at
its left.

**U2. No way back to the plan on a 36 000 px page (medium).** The plan is at the top only
(`position: static`), there is no "to the plan" link and no indication of the current section. At
375 px the page is about 45 screens long. Proposal: a slim sticky bar with the section number
and a link to the plan, or a "К плану" link at the end of each section.

**U3. Detail text cut off in the field map at narrow widths (medium).** At 500 px the detail
panel under the map of the field ends mid-sentence ("Лучше всего получалось, когда они...").
Proposal: let the panel grow or scroll, and test the longest card at 375 px.

**U4. Scroll inside scroll on the labs board (medium).** At narrow widths the board shows four of
eight cards; the rest is inside the board's own scroll area, which a student may not notice
while the page itself scrolls. Proposal: on phones show only the cards of the active group, or
list the cards in one column without an inner scroll.

**U5. Small tap targets on phones (low).** At 375 px the header buttons are 19 px high
("Сменить", "Удалить мои данные"), the plan links 16 px, the field map buttons 24 px. WCAG 2.2
AA needs 24 px; 44 px is the comfortable size. Proposal: padding on these links and buttons.

**U6. Lecture time versus page time (medium, for the author).** The plan gives 180 minutes. The
page itself holds about 2 300 words of text (15 to 20 minutes of reading), five interactive
figures, two films (65 seconds) and the questions. Done alone, it takes about 60 to 80 minutes.
The rest has to come from the lecturer. Proposal: a short teacher's script per section
(discussion questions, what to show live), or mark the page as material for the lecture rather
than the lecture itself. Section 1.6 has no action at all; it is planned as "read and discuss",
but the page gives no discussion question.

**U7. Other students' names on a shared computer (low).** The names screen lists everyone who
worked on this computer. This is the intended design for a lab, but it shows classmates' names.
Proposal: keep it, but say on the screen that "Удалить мои данные" removes your name.

## 4. Accessibility and technical quality

What works: `lang="ru"`; all 129 controls have a name; every image has an `alt` (thumbnails
inside labelled buttons have an empty one); keyboard focus is visible (2 px outline on
`:focus-visible`); hidden stage layers are `visibility: hidden` and leave the Tab order; dark
mode and reduced motion are supported; 22 live regions announce task feedback; no network
requests; the build guards forbid external resources.

**A1. Canvases without a text alternative (medium).** Six canvases have no `aria-label`: one in
1.1 (the pixel picture of the "source becomes data" layer) and five in 1.4 (the loupe, the three
frame canvases of the stage and the mixed picture). A screen reader user hears nothing there.
Proposal: `role="img"` with a short label, the way the opening picture and the films already do.

**A2. Heading levels skip (low).** In 1.1 the stage cards are `h4` directly under the section
`h2`; question titles are `h3` that hold the whole question prompt (up to 230 characters).
Proposal: make the stage card titles `h3` or plain text, and give each question a short heading
("Вопрос 5") with the prompt as a paragraph.

**A3. Section number glued to the title for assistive technology (low).** The heading reads
"1.1Что такое..." in the accessibility tree (two spans without a space). Proposal: a visually
hidden space or a dot after the number.

**A4. No print stylesheet (low).** A student or teacher who prints the page gets the scrolly
layout with dimmed paragraphs and sticky stages. Proposal: `@media print` with every paragraph at
full opacity and stages shown once in their final state.

Contrast: body text and notes pass (notes 86/99/106 on light ground). The section titles have
3.8:1 at 24 px, which passes AA for large text.

## 5. Content and expert review

What works: one idea carried through the whole lecture (a copy is a model with choices); a real
object (plate prok.00805) that the student measures and assembles; figures computed from the real
files; the bias of digitised newspapers (Living with Machines) as a concrete, sourced case; human
checking of AI shown in every laboratory; rights and licences in the project card; every stated
number tested against its source.

**C1. "Model" in two senses (high).** The lecture's key sentence calls a digital copy a model of
the object ("цепочка моделей"), and the same word means an AI model from 1.1 on ("Такие модели
создают..."). Neither sense is defined. A first-year student will merge them, and questions 6, 7
and 10 use "модель" in the AI sense right after the chain. Proposal: one sentence in 1.3 that
names the two meanings, and "модель ИИ" wherever the AI sense is meant.

**C2. "По-русински" for the language of the Metrica (high for EHU).** F17 says "Ruthenian". In
Russian "русинский язык" usually means the Rusyn language of the Carpathians. Scholarly Russian
uses "западнорусский письменный язык", "руська мова", or, in Belarusian and Ukrainian
historiography, "старобелорусский" and "староукраинский". EHU is a Belarusian university, and the
Grand Duchy is part of Belarusian history, so the choice of term will be noticed. Proposal:
"на руськом (западнорусском) канцелярском языке, который белорусские историки называют
старобелорусским"; check the wording with the author.

**C3. No list of sources (high).** The lecture names Moretti, Mueller, Arnold and Tilton, a 2026
study of AI descriptions, Nature 2025 (Aeneas) and the Living with Machines survey, but the page
has no references. The sources exist in `docs/ai-landscape.md`. A university lecture should let a
student follow them. Proposal: a section "Источники и что почитать" after 1.7 with 8 to 12
entries (author, year, title, address as text).

**C4. Unattributed "исследования 2026 года" (medium).** Used in 1.2 and question 7. F6 names the
studies; the lecture does not. Proposal: name one study and its authors.

**C5. Claims on weak sources (medium).** F7 (archivists keep the master and record AI
colourisation) has grade C, all sources are vendors; question 8 grades students on it. F3 (special
HTR models beat general ones) is B/C. Proposal: find an archival guideline for F7 (for example a
national archive's policy on AI-altered images) or soften question 8's explanation; keep "пока
часто" in question 10.

**C6. DH defined narrowly (medium).** 1.1 defines DH as old questions with new tools and calls AI
"самое сильное из этих средств". The plan promised "what DH is and is not". Missing: the history
(Roberto Busa, the Index Thomisticus from 1949, humanities computing), digital editions and
encoding (TEI), digital archives and infrastructure, and the study of digital culture itself.
The AI claim is an opinion stated as fact. Proposal: two sentences of history and one on the
kinds of DH work; "одно из самых сильных" instead of "самое сильное".

**C7. "Снимал в цвете" (medium).** 1.1 says Prokudin-Gorsky "фотографировал в цвете на
стеклянные пластины"; 1.4 says there is no colour on the plate. Proposal: "снимал для цвета: на
каждую пластину три чёрно-белых кадра через три фильтра".

**C8. Arithmetic in question 5 explanation (low).** "11,12 × 2,54 = 28,3" is 28,24 when computed
from the rounded 11,12; the answer 28,3 comes from 11,123. The check accepts 28,2 to 28,4, so no
student loses a point, but a careful one will see the mismatch. Proposal: "3337 / 300 = 11,123
дюйма. 11,123 × 2,54 = 28,25, после округления 28,3 см."

**C9. Undefined terms (medium).** "Корпус" (1.6), "языковая модель" (1.5), "распознавание текста"
(1.1, OCR and HTR appear only as course topic names) are used without a sentence that says what
they are. Proposal: define each where it first appears, or a short glossary next to the sources.

**C10. Aeneas partners (low).** "Историки университетов ... Афин" suggests the University of
Athens; F14 says the Athens University of Economics and Business. Proposal: "Афинского
экономического университета".

**C11. Questions test recall more than use (medium).** Eight of the ten checked questions ask what
the text said (who read the scroll, what Living with Machines found, why Transkribus trains its
own models). Only 5 (a calculation) and 7 (judging an AI description) ask the student to apply
the idea. Proposal: replace two recall questions with transfer tasks on a new object, for
example "here is a catalogue record and a scan of another plate: what will an AI description add
that you must check?".

**C12. The EHU context (medium, for the author).** The lecture is given in Vilnius to students of
a Belarusian university. It now has two Lithuanian examples and none from Belarusian heritage,
while its main example shows a town in Russia (kept on purpose, R7). Proposal: consider one
Belarusian example in 1.6 or 1.7 (digitised Belarusian collections held abroad, or the Belarusian
side of the Metrica), sourced the same way as F16 and F17.

**C13. The empire behind the photographs (low).** Prokudin-Gorsky photographed the Russian Empire
as a commission with the Tsar's support, including colonised regions. The lecture treats the
photographs only as a technical object. For a course on heritage this context is worth one
sentence (who commissioned the images and why), which also strengthens 1.6 (who decides).

**C14. Stale plan text (low).** `docs/analysis.md` still says "Board of the seven laboratories";
there are eight. The course title in the brief was "Введение в digital humanities...", the page
says "цифровые гуманитарные науки"; worth the author's decision.

## 6. Findings by priority

| # | Finding | Severity | Effort | Who decides |
|---|---|---|---|---|
| C1 | "Model" in two senses, neither defined | high | small | fix |
| C2 | "По-русински" for the language of the Metrica | high | small | author (term) |
| C3 | No list of sources in the lecture | high | medium | fix |
| U6 | Page fills about 60-80 of 180 minutes; no discussion prompt in 1.6 | medium | medium | author |
| U1 | Inactive paragraphs at opacity 0.32 | medium | small | fix |
| U2 | No way back to the plan on a long page | medium | small | fix |
| U3 | Field map detail cut off on phones | medium | small | fix |
| U4 | Labs board scrolls inside the page on phones | medium | small | fix |
| A1 | Six canvases without a text alternative | medium | small | fix |
| C4 | "Исследования 2026 года" without names | medium | small | fix |
| C5 | Question 8 graded on a grade-C claim | medium | medium | fix (find a source) |
| C6 | DH defined narrowly, AI "самое сильное" | medium | small | author |
| C7 | "Снимал в цвете" against "на пластине нет цвета" | medium | small | fix |
| C9 | Корпус, языковая модель, распознавание not defined | medium | small | fix |
| C11 | Questions mostly test recall | medium | medium | author |
| C12 | No Belarusian example at EHU | medium | medium | author |
| U5 | Tap targets 16-24 px on phones | low | small | fix |
| U7 | Classmates' names on the names screen | low | small | fix (one sentence) |
| A2 | Heading levels skip; long question headings | low | small | fix |
| A3 | "1.1Что" without a space for screen readers | low | small | fix |
| A4 | No print stylesheet | low | small | fix |
| C8 | Arithmetic in the explanation of question 5 | low | small | fix |
| C10 | Aeneas partner named as "университет Афин" | low | small | fix |
| C13 | Imperial context of the photographs | low | small | author |
| C14 | Stale plan text; "digital humanities" in the course title | low | small | author |

Suggested order: first the small fixes that need no decision (C1, C3, C4, C7, C8, C9, C10, U1-U5,
A1-A4), in one pass with the tests; then the author's decisions (C2, C6, C12, C13, C14, U6, C11),
then C5 once a source is found.

## 7. Status after the fixes (2026-12-08, decision D15)

Fixed without the author's decision: C1 (one sentence in 1.3 names the two meanings of "model";
"модели ИИ" at the first AI use in 1.1, 1.2, 1.4 and question 6), C3 (section "Источники" with
17 entries in four groups, `src/lecture1/sources.js`; Mueller, the Arnold and Tilton book and
the Aeneas article checked on the web on 2026-12-08; links open in a new tab), C4 (The Electronic
Library, 2026, named in 1.2 and question 7), C7, C8, C9 (корпус, языковая модель, распознавание
текста defined at first use), C10, U1 (inactive paragraphs at opacity 0.6), U2 ("К плану лекции"
after every section and the sources; the plan has `id="plan"`), U3 (smaller map and detail text
on phones), U4 (phones: names only while all laboratories are lit, then one group in one column,
no scroll inside the board), U5 (tap targets at least 30 px at 375 px), U7 (one sentence on the
names screen), A1 (every canvas has `role="img"` and a label, the loupe is `aria-hidden`), A2
(stage cards are `h3`; each question has a short heading "Вопрос N" for screen readers and the
prompt as text), A3 (a hidden ". " between number and title), A4 (`@media print`: paragraphs in
full, stages and buttons hidden; the figures after the stages still print). C14 in part: the plan
says "eight laboratories".

Found while fixing: the laboratory cards used the class `who`, which the names screen also uses
(`padding-top: 6vh`); this pushed the line "кто" down inside every card. Renamed to `lab-who`.

Left for the author: C2, C5, C6, C11, C12, C13, C14 (course title), U6.

Verified: all suites green (fig-1-4a 226, lecture-1 1943 with new checks for C1, C3, C4, C7, C9,
C10, oracle ok); at 375 px no horizontal scroll, smallest tap target 30 px, 0 canvases without
a label, "К плану лекции" scrolls to the plan, 11 source links, the labs task scores 1 point
through the UI, the report lists it; 0 console errors; screenshots of the field map, the labs
board (phone and desktop), the questions and the sources looked at.

C2 resolved on 2026-12-08 (decision D16): the author chose "западнорусский канцелярский язык".

C5, C6, C11, C13 resolved on 2026-12-08 (decision D17). C12: candidates in Resolved by D18 (VEHA, F19).
`docs/belarus-projects.md`, waiting for the author's pick. Still open: C14 (course title), U6
(180 minutes).
