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
