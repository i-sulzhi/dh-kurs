"""Provenance manifest of raw source files: write it, or verify files against it.

Every folder under data-sources/ that holds raw files has a SOURCE.md (where the files came
from, licence, who downloaded them and when) and a MANIFEST.tsv written by this tool: one row
per file with its SHA-256, size in bytes and name. Figures are computed only from files listed
in a manifest, so any number on a page can be traced back to a file that can be checked.

    python tools/manifest.py write  data-sources/prokudin-gorsky/prok-01958
    python tools/manifest.py verify            # every manifest under data-sources/

`verify` exits with status 1 when a listed file is missing or changed, or when a raw file in
the folder is not listed.
"""
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"MANIFEST.tsv", "SOURCE.md", ".gitkeep"}


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def raw_files(folder):
    return sorted(p for p in folder.iterdir() if p.is_file() and p.name not in SKIP)


def write(folder):
    rows = ["sha256\tbytes\tfile"]
    for p in raw_files(folder):
        rows.append(f"{sha256(p)}\t{p.stat().st_size}\t{p.name}")
    with open(folder / "MANIFEST.tsv", "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(rows) + "\n")
    print(f"{folder.relative_to(ROOT)}: {len(rows) - 1} files written")


def verify(folder):
    problems = []
    with open(folder / "MANIFEST.tsv", encoding="utf-8") as f:
        lines = f.read().splitlines()[1:]
    listed = set()
    for line in lines:
        digest, size, name = line.split("\t")
        listed.add(name)
        p = folder / name
        if not p.exists():
            problems.append(f"missing: {name}")
        elif p.stat().st_size != int(size) or sha256(p) != digest:
            problems.append(f"changed: {name}")
    for p in raw_files(folder):
        if p.name not in listed:
            problems.append(f"not in manifest: {p.name}")
    if not (folder / "SOURCE.md").exists():
        problems.append("no SOURCE.md")
    status = "ok" if not problems else "; ".join(problems)
    print(f"{folder.relative_to(ROOT)}: {len(lines)} files, {status}")
    return not problems


def main(argv):
    if len(argv) >= 2 and argv[0] == "write":
        write((ROOT / argv[1]).resolve())
        return 0
    if argv and argv[0] == "verify":
        folders = [m.parent for m in sorted((ROOT / "data-sources").rglob("MANIFEST.tsv"))]
        if not folders:
            print("no manifests found")
            return 1
        return 0 if all([verify(f) for f in folders]) else 1
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
