# Design plan for lecture 1 (draft for the author's choice)

Status: proposal, 2026-12-08. Nothing in `src/` changes until the author picks a direction.
Mockups: `design/mockups/` (open the `.html` files in a browser; images in `design/mockups/img/`).

## 1. The brief, as I read it

- **Subject.** One object, a glass plate by Prokudin-Gorsky (Dalmatov, 1912), followed from
  glass to scan to colour to screen to catalogue record, and what AI does at each step. Around it,
  the world of DH labs and archives (YIVO, the Lithuanian Metrica, VEHA).
- **Audience.** First-year humanities students at EHU in Vilnius, Russian-speaking, no code.
  They open one offline HTML file in class (projector and lab PCs, Windows) and at home (phones,
  Macs).
- **Job of the page.** Carry a 180-minute lecture: the teacher scrolls it on a projector, the
  student reads it, works the figures and questions, and sends a report.
- **What the current page gets wrong** (screenshots 2026-12-08): stages are large grey boxes
  with a small figure floating in empty space; captions and the plan are small and grey; the
  opening is a black box with three small frames, the colour photograph never appears large;
  native form controls make questions look like a survey; sizes and spacing are chosen per
  place, with no scale.

## 2. Material the design can use

- The colour rendering of 2022, now cut at 1800 px from the local master (enough for a hero on
  a projector; the bundle keeps the 720 px copies elsewhere).
- The negative itself, three frames on one strip (3800 × 9763 master, 900 px copy).
- Palette found in the photograph: verdigris roofs, pink-washed brick tower, meadow green,
  pale overexposed sky, graphite of the glass.
- Fonts: the file must work offline, so either system fonts (Windows has Sitka, Constantia,
  Bahnschrift, Segoe UI Variable; Macs have none of these) or open fonts embedded as woff2
  (PT Serif / PT Sans by ParaType, made for Russian; Literata; IBM Plex). Embedding two faces
  adds about 150-250 KB to a 1.7 MB file. Decision for the author (section 6).

## 3. Three directions

Each mockup shows the same three things: the opening screen, the start of section 1.1 with its
figure, and question 2.

### A. «На просвет» (the plate on a light table)

The page is a light table. The opening is the negative itself, dark glass with three grey
frames, and on load the frames slide over each other and turn into the full-colour photograph,
which then fills the screen. That one moment is the lecture's thesis: colour is assembled, not
taken. After it the page is quiet: a reading column on cool white, figures as prints laid on
the table, the filter colours only where a figure is about channels.

```
+------------------------------------------------------------+
| [ dark glass: frame | frame | frame ]  -> slide together   |
| [            full colour photograph, edge to edge        ] |
|  Лекция 1                                                  |
|  Цифровые гуманитарные науки и ИИ: от объекта к данным     |
+------------------------------------------------------------+
|  text column (34em)          |  print of the figure        |
```

- Colour: glass `#1F2427`, table `#EEF1EE`, ink `#1B2124`, verdigris `#5E8F7C` (interface),
  brick `#B9756A` (marks and errors), filters only in channel figures.
- Type: headings Bahnschrift SemiCondensed (archive-label sans), text Sitka Text.
- Risk: the hero animation must stay short (under 2 s) and be skipped with reduced motion.

### B. «Опись» (the catalogue record)

The lecture is about how an object becomes a record, so every section opens as a record: a
short card with real fields (what, where it is held, call number, date) that the section then
questions. Questions are styled as the archivist's check of a record. Bold move: the record
fields are the structure of the page; plain text elsewhere.

```
+------------------------------------------------------------+
|  prok.00805 | Библиотека Конгресса | стеклянная пластина   |
|  Лекция 1. Цифровые гуманитарные науки и ИИ                |
|  [ photograph ]  [ record card: Название / Дата / Фонд ]   |
+------------------------------------------------------------+
```

- Colour: archive board `#DCE1DC`, card `#F7F8F5`, ink `#20262B`, stamp red `#A83A2E` (only for
  checked and verified states), blue-black link `#2C4A7A`.
- Type: record fields in Bahnschrift, text in Constantia.
- Risk: can feel like a form; must not turn into a newspaper of rules and columns.

### C. «Цепочка копий» (the chain of copies as the page's spine)

The same photograph stays on screen in a narrow column at the side and changes as the lecture
moves: plate, scan, colour, small screen copy, catalogue text. The reader always sees which
copy of the object the current section is about. Text column beside it; questions full width.

```
+-----------+------------------------------------------------+
| [plate]   |  1.1 Что такое цифровые гуманитарные науки     |
|  scan     |  text ...                                      |
|  colour   |                                                |
|  screen   |                                                |
|  record   |                                                |
+-----------+------------------------------------------------+
```

- Colour: paper `#FAFAF7`, ink `#15191C`, verdigris `#4F8A75` (interface and the current step
  of the chain), muted steps `#9AA5A8`.
- Type: one family, Sitka (Banner for headings, Text for reading); UI in Segoe UI Variable.
- Risk: on phones the column becomes a strip on top; on the projector it takes width.

## 4. Review against the defaults

- None uses warm cream with terracotta, near-black with an acid accent, or the card-and-shadow
  kit. The palettes come from the photograph and the archive, not from a template.
- No all-caps eyebrow labels. Section numbers stay because the sections are a sequence; the
  chain steps are numbered because they are a sequence too.
- B risks the "broadsheet" look (rules, dense columns); kept to one record card per section,
  no hairline grid.
- One memorable thing per direction: A the assembling photograph, B the record card, C the
  changing copy at the side. Everything else quiet.

## 5. Common to all directions (the quality floor)

- A type scale (ratio 1.25 from 18 px body text): 14 / 18 / 22 / 28 / 35 / 44 / 55. Captions
  and notes never below 15 px; grey only for secondary text with at least 4.5:1 contrast.
- Line length 60-75 characters for text.
- Figures sized to their content: no stage taller than its figure plus caption.
- Own controls for choices and matching (cards to click, not native selects), visible focus.
- Light and dark theme, reduced motion, 375 px to a projector at 1920 px.
- Charts and diagrams by the `dataviz` method: one colour system, direct labels, no legends
  where a label fits.

## 6. Decisions for the author

1. Direction: A, B or C (or a mix: for example A's opening with C's spine).
2. Fonts: system fonts (look different on Mac and phones) or embedded open fonts (+~200 KB,
   the same everywhere).


Chosen (2026-12-09): direction A with C's chain strip, shown over 1.4 only; system fonts for
now. See D21 in docs/decisions.md.
