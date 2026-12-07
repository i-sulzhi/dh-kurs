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
