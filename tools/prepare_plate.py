"""Prepare figure 1.4 (a): the three frames of glass plate prok.00805 and the Library's two colour versions.

Reads only files listed in data-sources/prokudin-gorsky/prok-00805/MANIFEST.tsv and writes
src/figures/data/plate-00805.js (images as base64 JPEG plus the measured numbers) and
src/figures/data/plate-00805.facts.json (the numbers alone, for the tests).

Steps, each printed:
1. find the three frames on the negative scan by the dark bars between them;
2. cut a window of one size from each frame;
3. measure the shift of each frame against the middle one by phase correlation;
4. find which frame is which filter by correlating each aligned frame with the channels of the
   Library's machine composite (prokc-20805);
5. scale everything to the display width and save.

    .venv/Scripts/python.exe tools/prepare_plate.py
"""
import base64
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import manifest  # noqa: E402

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data-sources" / "prokudin-gorsky" / "prok-00805"
OUT = ROOT / "src" / "figures" / "data"
NEGATIVE = "master-pnp-prok-00800-00805u.tif"
COMPOSITE = "master-pnp-prokc-20800-20805u.tif"
RENDERING = "master-pnp-ppem-02300-02346u.tif"
DISPLAY_W = 720          # width of every image on the page, px
MARGIN = 40              # px cut inside each frame's black border (full resolution)
DARK = 40                # a row or column whose mean is below this is part of a black bar


def runs(mask, min_len):
    out, start = [], None
    for i, d in enumerate(mask):
        if d and start is None:
            start = i
        if not d and start is not None:
            if i - start >= min_len:
                out.append((start, i - 1))
            start = None
    if start is not None and len(mask) - start >= min_len:
        out.append((start, len(mask) - 1))
    return out


def find_frames(neg):
    h, w = neg.shape
    rows = neg[:, int(w * 0.2):int(w * 0.8)].mean(1) < DARK
    cols = neg[int(h * 0.05):int(h * 0.95)].mean(0) < DARK
    bars = runs(rows, 10)
    vbars = runs(cols, 5)
    if len(bars) != 4 or len(vbars) != 2:
        raise SystemExit(f"expected 4 horizontal and 2 vertical bars, got {bars} {vbars}")
    frames = [(bars[i][1] + 1, bars[i + 1][0] - 1) for i in range(3)]
    return frames, (vbars[0][1] + 1, vbars[1][0] - 1), bars, vbars


def phase_shift(a, b):
    """Shift (dy, dx) to apply to b so that it lies on a, by phase correlation."""
    a = a - a.mean()
    b = b - b.mean()
    win = np.outer(np.hanning(a.shape[0]), np.hanning(a.shape[1]))
    fa, fb = np.fft.fft2(a * win), np.fft.fft2(b * win)
    r = fa * np.conj(fb)
    r /= np.abs(r) + 1e-9
    c = np.fft.ifft2(r).real
    dy, dx = np.unravel_index(np.argmax(c), c.shape)
    if dy > a.shape[0] // 2:
        dy -= a.shape[0]
    if dx > a.shape[1] // 2:
        dx -= a.shape[1]
    return int(dy), int(dx)


def shifted(img, dy, dx):
    return np.roll(np.roll(img, dy, axis=0), dx, axis=1)


def ncc(a, b):
    a = a - a.mean()
    b = b - b.mean()
    return float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum()))


def jpeg_b64(arr, quality=85):
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=quality, optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii"), len(buf.getvalue())


def resize(arr, width):
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    height = round(img.height * width / img.width)
    return np.asarray(img.resize((width, height), Image.LANCZOS), dtype=np.float32)


def main():
    if not manifest.verify(SRC):
        raise SystemExit("raw files do not match their manifest")
    neg = np.asarray(Image.open(SRC / NEGATIVE), dtype=np.float32)
    frames, (x0, x1), bars, vbars = find_frames(neg)
    print("1. negative", neg.shape, "bars", bars, vbars)
    print("   frames (top, bottom):", frames, "heights", [b - t + 1 for t, b in frames], "columns", (x0, x1))

    height = min(b - t + 1 for t, b in frames) - 2 * MARGIN
    width = x1 - x0 + 1 - 2 * MARGIN
    cuts = [neg[t + MARGIN:t + MARGIN + height, x0 + MARGIN:x0 + MARGIN + width] for t, _ in frames]
    print("2. window", width, "x", height, "from each frame")

    # Shift against the middle frame, measured on a 4x smaller copy, then refined at full size
    # in a small window around the coarse answer.
    ref = 1
    shifts = []
    for i, cut in enumerate(cuts):
        if i == ref:
            shifts.append((0, 0))
            continue
        small = [resize(c, width // 4) for c in (cuts[ref], cut)]
        cdy, cdx = phase_shift(*small)
        fdy, fdx = phase_shift(cuts[ref], shifted(cut, cdy * 4, cdx * 4))
        shifts.append((cdy * 4 + fdy, cdx * 4 + fdx))
    print("3. shift of each frame onto frame 2 (dy, dx), full resolution px:", shifts)
    aligned = [shifted(c, dy, dx) for c, (dy, dx) in zip(cuts, shifts)]
    pad = max(max(abs(dy), abs(dx)) for dy, dx in shifts) + 8
    inner = (slice(pad, height - pad), slice(pad, width - pad))
    for i in range(3):
        print(f"   NCC frame {i + 1} vs frame 2 after alignment: {ncc(aligned[i][inner], aligned[ref][inner]):.4f}"
              f" (before: {ncc(cuts[i][inner], cuts[ref][inner]):.4f})")

    comp = np.asarray(Image.open(SRC / COMPOSITE).convert("RGB"), dtype=np.float32)
    # The composite is at the negative's resolution (both 1000 ppi), so both are reduced by the
    # same factor; reducing both to one width would give them different scales.
    factor = 6
    order_scores = []
    comp_small = [resize(comp[:, :, ch], comp.shape[1] // factor) for ch in range(3)]
    frames_small = [resize(a[inner], a[inner].shape[1] // factor) for a in aligned]
    # Put the reduced frames onto the composite once (by the reference frame), then compare.
    h = min(frames_small[0].shape[0], comp_small[0].shape[0])
    w = frames_small[0].shape[1]
    lum = sum(comp_small)[:h, :w] / 3
    dy, dx = phase_shift(lum, frames_small[ref][:h])
    fs = [shifted(f[:h], dy, dx)[30:-30, 30:-30] for f in frames_small]
    cs = [c[:h, :w][30:-30, 30:-30] for c in comp_small]
    z = lambda a: (a - a.mean()) / a.std()  # noqa: E731
    fs_z, cs_z = [z(f) for f in fs], [z(c) for c in cs]
    f_mean, c_mean = sum(fs_z) / 3, sum(cs_z) / 3
    chroma_scores = []
    for i in range(3):
        order_scores.append([ncc(fs[i], cs[ch]) for ch in range(3)])
        chroma_scores.append([ncc(fs_z[i] - f_mean, cs_z[ch] - c_mean) for ch in range(3)])
    names = ["red", "green", "blue"]
    perms = [(0, 1, 2), (0, 2, 1), (1, 0, 2), (1, 2, 0), (2, 0, 1), (2, 1, 0)]
    best = max(perms, key=lambda p: sum(order_scores[i][p[i]] for i in range(3)))
    best_chroma = max(perms, key=lambda p: sum(chroma_scores[i][p[i]] for i in range(3)))
    channel_of_frame = [names[c] for c in best]
    print("4. each frame against the composite's channels (R, G, B), composite placed by", (dy, dx))
    for i in range(3):
        print(f"   frame {i + 1}: brightness " + ", ".join(f"{v:.3f}" for v in order_scores[i])
              + " | colour difference " + ", ".join(f"{v:.3f}" for v in chroma_scores[i]))
    print("   best permutation by brightness:", [names[c] for c in best],
          "by colour difference:", [names[c] for c in best_chroma])
    if best != best_chroma:
        raise SystemExit("the two checks disagree on the filter order")

    scale = DISPLAY_W / width
    disp = [resize(c, DISPLAY_W) for c in cuts]
    images = {}
    sizes = {}
    for i, d in enumerate(disp):
        images[f"frame{i + 1}"], sizes[f"frame{i + 1}"] = jpeg_b64(d)
    rend = np.asarray(Image.open(SRC / RENDERING).convert("RGB"), dtype=np.float32)
    for key, arr in (("composite", comp), ("rendering", rend)):
        img = Image.fromarray(arr.astype(np.uint8)).resize(
            (DISPLAY_W, round(arr.shape[0] * DISPLAY_W / arr.shape[1])), Image.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=85, optimize=True)
        images[key] = base64.b64encode(buf.getvalue()).decode("ascii")
        sizes[key] = len(buf.getvalue())
    print("5. display width", DISPLAY_W, "scale", round(scale, 5), "JPEG bytes", sizes)

    facts = {
        "source": "data-sources/prokudin-gorsky/prok-00805",
        "negative": {"file": NEGATIVE, "width": int(neg.shape[1]), "height": int(neg.shape[0]),
                     "ppi": 1000, "frames": [[int(t), int(b)] for t, b in frames],
                     "columns": [int(x0), int(x1)]},
        "window": {"width": int(width), "height": int(height), "margin": MARGIN},
        "reference_frame": ref + 1,
        "shift_full": [[dy, dx] for dy, dx in shifts],
        "display": {"width": DISPLAY_W, "height": int(disp[0].shape[0]), "scale": scale},
        "shift_display": [[round(dy * scale), round(dx * scale)] for dy, dx in shifts],
        "channel_of_frame": channel_of_frame,
        "channel_scores": [[round(v, 4) for v in r] for r in order_scores],
    }
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "plate-00805.facts.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(facts, f, indent=2, ensure_ascii=False)
        f.write("\n")
    with open(OUT / "plate-00805.js", "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generated by tools/prepare_plate.py from data-sources/prokudin-gorsky/prok-00805. Do not edit.\n")
        f.write("export const facts = " + json.dumps(facts, ensure_ascii=False) + ";\n")
        f.write("export const images = " + json.dumps(images) + ";\n")
    print("written", OUT / "plate-00805.js", (OUT / "plate-00805.js").stat().st_size, "bytes")


if __name__ == "__main__":
    main()
