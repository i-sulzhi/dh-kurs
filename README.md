# Введение в цифровые гуманитарные науки

**New session? Start with [`docs/handoff.md`](docs/handoff.md)** (state, rules, open items).

An interactive course in Russian: *Введение в цифровые гуманитарные науки: новые методы
исследования культурного наследия* (Introduction to Digital Humanities: new methods of cultural
heritage research). Authors: dr Ilya Sulzhytski and Claude.

For humanities students: no code at all. Each lecture is one offline HTML page with text,
illustrations the student can click, a block of questions at the end and a report generated
for the teacher (decisions R1–R7 in `docs/analysis.md`, section 0).

The one idea: between a heritage object and a research result stands a chain of models (scan,
record, recognition, markup, word lists, algorithms); each link decides what we can see, and
the course makes each link visible.

## Layout

| Path | What |
|---|---|
| `docs/analysis.md` | Analysis of the existing courses and engines, the course proposal, lecture 1 plan |
| `docs/decisions.md` | Decisions and their reasons |
| `docs/handoff.md` | State of the work for the next session and the other machine |
| `docs/lectures/` | Design of each lecture (minute plan, figures, questions, data) |
| `data-sources/` | Raw source files, one folder per item, each with `SOURCE.md` and `MANIFEST.tsv` |
| `src/lectures/` | Lecture content as data (Russian text) |
| `src/figures/` | Interactive illustrations |
| `src/questions/` | The question block and its entries in the report |
| `src/i18n/` | Interface strings in Russian, Russian plural rule |
| `test/` | Tests: numbers on the page against the data, questions, report, style |
| `lab/` | Hermes for the class of lecture 4, one per pair (run sheet in `lab/README.md`) |
| `tools/` | Scripts: `manifest.py` (SHA-256 provenance of raw files) |
| `syllabus/` | The course card, when there is one |
| `dist/` | Built pages (not committed) |

## Engine

The textbook shell, figures and the report with a check code come from the shared engine in
`../Warsztat analityki internetowej/kurs` (`i-sulzhi/liczby-z-internetu-kurs`), used as a
library, as `analiza-trendow-w-internecie` does. The engine is Polish-only today; the changes it
needs for Russian are listed in `docs/analysis.md`, section 6.

## Commands

```bash
uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
.venv/Scripts/python.exe tools/prepare_plate.py   # figure 1.4 (a) data from the masters
node build.mjs                                     # dist/*.html, one file each
node test/run-all.mjs                              # manifests, build, tests, oracle
```

Built so far: `dist/fig-1-4a.html`, figure 1.4 (a) of lecture 1 (decision D4).

## Rules

Russian for everything a student reads; English for code, comments and docs. Every number on
a page comes from a file in `data-sources/` and is checked by a test. Large master files are not
committed; their hashes are (decision D2). No keys or personal data in the files.
