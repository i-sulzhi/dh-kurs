# Handoff

Read this first in a new session or on the other machine.

## State on 2026-12-07

- **Course focus (R8):** the growing abilities of AI in work with cultural heritage. Lecture 1
  is the springboard; the state of the field with graded sources is `docs/ai-landscape.md`
  (web search of 2026-12-07; re-check before teaching).
- **Author's decisions R1–R8** (`analysis.md`, section 0): no code; more text and
  illustrations; questions at the end with an automatic report; lecture 1 lasts three hours; a
  second try earns half a point; open answers are graded by the teacher; lecture 1 is built on
  the Prokudin-Gorsky collection; the course focuses on AI.
- **Data:** `data-sources/prokudin-gorsky/` holds plate prok.00805 (negative, composite, 2022
  rendering, film copy) and the album print prok.01958, each with `SOURCE.md` and a verified
  `MANIFEST.tsv`. Master TIFFs are not in git (D2).
- **Repository:** `i-sulzhi/dh-kurs` (private). Local commits are not pushed until the author
  says so.
- **Published:** https://i-sulzhi.github.io/dh-kurs/ (repo public since 2026-12-08). Every push to `main` runs the Node suites and deploys (`.github/workflows/pages.yml`); `index.html` is the start page (`src/pages/start.js`, D44), lectures are `lecture-N.html`, figure 1.4 (a) is `fig-1-4a.html`. Run `node test/run-all.mjs` (with the oracle) before pushing.
- **Built: lecture 1, `dist/lecture-1.html`** (D7-D29; design in D10, redone in D21 (direction A with the chain strip, `src/lecture/design.css` loaded last): opening animation, scrolly stages, two live films, `node tools/shot.mjs`
  takes screenshots of any state; since D12 no Russia-specific examples; D13 adds YIVO and the Lithuanian Metrica; D14 plain prose without AI-style traits; D15 audit fixes, open points in docs/audit-lecture-1.md; D16 Metrica language "западнорусский"; D17 four author choices, Belarusian candidates in docs/belarus-projects.md; D18 VEHA in 1.6; D19 the report brings answers to another computer; D20 closed questions asked plainly; D21 new design; D22 embedded PT fonts, `tools/prepare_fonts.py`; D23 heritage terms: digital surrogate, paradata, aura): names screen, sections 1.1-1.7 with
  figures (AI field map, three scales, chain of six steps with a match task, alignment of the
  three frames, resolution of one detail, eight international laboratories with a task sorting facts into the object and paradata (D24), who decides what is digitised, project card), 10 checked questions and 3 open ones (o3 on the imperial gaze, D25),
  report with check code, teacher's check panel. Also the stand-alone `dist/fig-1-4a.html`.
  `node test/run-all.mjs`: manifests ok, 226 + 1069 checks, oracle ok; browser walk at desktop
  and 375 px, light and dark.

## Lecture 2 on 2026-12-14 (in progress, written on the PC)

- Topic "Большие языковые модели и культурное наследие", part 1 "Что такое языковые модели и
  как они обучаются", 180 min, as lecture 1. Plan `docs/lecture-2-plan.md`, research rows
  L1-L88 `docs/research-lecture-2.md`, decisions D30-D31.
- Built: `dist/lecture-2.html`, complete draft (D30-D32): names screen, sections 2.1-2.8,
  sources, 10 checked and 2 open questions, report. Runs: `tools/wsl/next_token.py`,
  `tools/wsl/lecture2_runs.py`, `tools/wsl/agent_run.py` (pick CUDA, MPS or the processor).
  Published as lecture-2.html (D32); revised after expert and student reviews (D33): examples
  from Europe and Lithuania only, no present-day Russia.
- D34 (2026-12-15): text cut to theses, figures carry the explanations; second expert review;
  `node test/lecture-2-stages.mjs` builds every stage on a minimal DOM and presses every control.
- D35 (2026-12-15): second student walk-through (10/10, clarity 80); taller desktop stage and a
  "scroll the figure" cue, terms explained before use.
- D36 (2026-12-15): lecture 1 notes under full-height figures fit the stage; stage height and
  scroll cue shared by both lectures (design.css).
- D37 (2026-12-15): "Скачать файл" saves the report as a .txt next to "Копировать" in both lectures.

## Lecture 3 on 2026-12-22 (published 2026-12-21, audited, written on the PC)

- Topic "От сырой модели к агенту": post-training, reasoning models, tools, MCP, agents, subagents
  and orchestration, risks; 180 min. Research rows M1-M38 `docs/research-lecture-3.md`, decisions D39, D40 (audit), D41 (weak student first), D42, D43 (lectures 1 and 2 rewritten the same way).
- Built: `dist/lecture-3.html`, sections 3.1-3.9, 11 checked and 2 open questions, report. Code in
  `src/lecture3/`, page `src/pages/lecture-3.js`; it reuses `lecture2.css`.
- Runs: `tools/wsl/lecture3_runs.py` (parts inject, calls, reason, agents, short, brief, rag; `template` alone, it loads
  two models), then `node tools/lecture3_data.mjs`. MCP exchange: `node tools/mcp/record.mjs`.
- Reading copy, screenshots and layout measures: `node tools/audit_copy.mjs 3 <outdir>`.

## Lecture 4 on 2026-12-28 (written on the PC)

- Topic "Работа с агентом в Hermes": pairs lead one project with a live agent (harness, folder, MCP,
  code, skill, subagents, schedule and plugin, report); 180 min. Research rows T1-T11
  `docs/research-lecture-4.md`, decisions D45 (first version, a teaching sandbox) and D46 (Hermes).
- Built: `dist/lecture-4.html`, sections 4.1-4.8, 10 checked and 2 open questions, report. Worksheet:
  `src/lecture4/requests.js`, `worksheet.js`; after a change run `node tools/lecture4_requests.mjs`.
  The old sandbox (`lab.js`, `lab-view.js`, `scripts.js`) is at the end of the page.
- The kit for the class is `lab/`, run sheet `lab/README.md`.
- Checked on 2026-12-29: the worksheet of all eight sections was done in a live Hermes with the
  DeepSeek model, and the errors found were fixed.
- Next: a full proofreading of the new text; a check of the public tunnel and of 15 pairs at once;
  the author runs `lab/record.sh` with a DeepSeek key to put recorded answers on the page
  (`src/lecture4/hermes-runs.js` is empty), then note time and cost in D46.

## Open items

1. **The author reads lecture 1 as a student** and gives the first review (texts, the AI
   focus, the questions, the figure tasks).
2. The author checks the re-ordered module table (`analysis.md`, section 7, R8): four parts,
   AI reads, describes and finds, counts and compares, changes heritage.
3. prok.01958 is no longer used in lecture 1 (D12); its record fields are needed only if a later
   lecture returns to it.
4. The author answers the open questions of `analysis.md`, section 9 (audience and hours,
   points for open answers, course grade, em dashes in Russian, delivery).
5. Teacher notes for lecture 1: criteria and points for the three open answers (R6).
6. Engine changes for Russian in the shared engine, if later lectures reuse it
   (`analysis.md`, section 6).

## Rules

- Conversation with the author in Russian; files, code and commits in English; student text
  in Russian.
- Every number on a page comes from a file listed in a `MANIFEST.tsv`; run
  `python tools/manifest.py verify` after adding or changing raw files.
- Sites that answer with a bot check (the Library of Congress does) are not passed by Claude;
  the author downloads from them.
- D38: lecture 1 hero text moved under the picture (it overlapped the title).
