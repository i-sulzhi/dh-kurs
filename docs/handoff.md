# Handoff

Read this first in a new session or on the other machine.

## State on 2026-12-07

- **Planning stage.** No page is built yet. `analysis.md` holds the analysis of the existing
  courses (R trainer, Liczby z internetu, Analiza trendów, sheet-music-agent, the author's
  public research repositories, the vault's DH notes), the course proposal (15 modules), the
  lecture shape and the 180-minute plan of lecture 1.
- **Author's decisions R1–R7** (`analysis.md`, section 0): no code; more text and
  illustrations; questions at the end with an automatic report; lecture 1 lasts three hours; a
  second try earns half a point; open answers are graded by the teacher; lecture 1 is built on
  the Prokudin-Gorsky collection.
- **Data:** `data-sources/prokudin-gorsky/prok-01958/` holds the scan of an album print (monochrome) of item
  prok.01958 (master TIFF and service JPEG), with `SOURCE.md` and a verified `MANIFEST.tsv`.
- **Repository:** `i-sulzhi/dh-kurs` (private), created 2026-12-07; master TIFFs are not in it (D2).

- **Built:** figure 1.4 (a), `dist/fig-1-4a.html` (D4, D5): three frames of plate prok.00805
  aligned by the student, then compared with the Library's composite and 2022 rendering.
  `node test/run-all.mjs`: manifests ok, 226 checks, oracle ok; walked in the browser at
  desktop and 375 px, light and dark. Not yet in a lecture page; no names screen yet (a shared
  lab computer keeps one person's state in localStorage key `dh-kurs.fig-1-4a`).

## Open items

1. Choose a second item with a **three-exposure glass negative and a colour composite** for 1.4 (a); for prok.01958
   copy the record fields Date, Notes and Rights Advisory (see `SOURCE.md`).
2. The author answers the open questions of `analysis.md`, section 9 (audience and hours,
   points for open answers, course grade, em dashes in Russian, delivery).
3. A Russian style guide from a sample of the author's own Russian text.
4. Engine changes for Russian in the shared engine (Cyrillic guard, plural rule, number
   format), with the Polish courses kept green (`analysis.md`, section 6).
5. Then: lecture 1 design file in `docs/lectures/`, figures, question block, report, tests.

## Rules

- Conversation with the author in Russian; files, code and commits in English; student text
  in Russian.
- Every number on a page comes from a file listed in a `MANIFEST.tsv`; run
  `python tools/manifest.py verify` after adding or changing raw files.
- Sites that answer with a bot check (the Library of Congress does) are not passed by Claude;
  the author downloads from them.
