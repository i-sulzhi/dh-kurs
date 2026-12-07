"""Independent check of figure 1.4 (a): find the shifts again by another method.

tools/prepare_plate.py measures the shifts by phase correlation on the full-resolution
negative. This test decodes the frames the page actually carries (the base64 JPEGs in
src/figures/data/plate-00805.js) and searches every shift in the slider range by normalised
correlation. Both answers must agree within the figure's tolerance (1 px).

    .venv/Scripts/python.exe test/oracle_plate.py
"""
import base64
import io
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RANGE = 40
TOLERANCE = 1


def load():
    js = (ROOT / "src" / "figures" / "data" / "plate-00805.js").read_text(encoding="utf-8")
    facts = json.loads(re.search(r"export const facts = (\{.*?\});\n", js).group(1))
    images = json.loads(re.search(r"export const images = (\{.*?\});\n", js).group(1))
    frames = [np.asarray(Image.open(io.BytesIO(base64.b64decode(images[f"frame{i}"]))).convert("L"),
                         dtype=np.float32) for i in (1, 2, 3)]
    return facts, frames


def best_shift(ref, img, coarse=4):
    """Exhaustive search: coarse grid, then every shift around the best coarse one."""
    h, w = ref.shape
    m = RANGE + 2
    core = ref[m:h - m, m:w - m]
    core = (core - core.mean()) / core.std()

    def score(dy, dx):
        part = img[m - dy:h - m - dy, m - dx:w - m - dx]
        part = (part - part.mean()) / part.std()
        return float((core * part).mean())

    grid = [(dy, dx) for dy in range(-RANGE, RANGE + 1, coarse) for dx in range(-RANGE, RANGE + 1, coarse)]
    cy, cx = max(grid, key=lambda s: score(*s))
    near = [(dy, dx) for dy in range(cy - coarse, cy + coarse + 1) for dx in range(cx - coarse, cx + coarse + 1)
            if abs(dy) <= RANGE and abs(dx) <= RANGE]
    best = max(near, key=lambda s: score(*s))
    return best, score(*best), score(0, 0)


def main():
    facts, frames = load()
    problems = []
    ref = facts["reference_frame"] - 1
    shapes = {f.shape for f in frames}
    if len(shapes) != 1:
        problems.append(f"frames differ in size: {shapes}")
    if frames[0].shape != (facts["display"]["height"], facts["display"]["width"]):
        problems.append(f"frame size {frames[0].shape} is not the display size in facts")
    for i, f in enumerate(frames):
        if i == ref:
            continue
        (dy, dx), s_best, s_zero = best_shift(frames[ref], f)
        ty, tx = facts["shift_display"][i]
        ok = abs(dy - ty) <= TOLERANCE and abs(dx - tx) <= TOLERANCE
        print(f"frame {i + 1} ({facts['channel_of_frame'][i]}): search ({dy}, {dx}), "
              f"facts ({ty}, {tx}), correlation {s_zero:.3f} -> {s_best:.3f}  {'ok' if ok else 'MISMATCH'}")
        if not ok:
            problems.append(f"frame {i + 1}: search {(dy, dx)} vs facts {(ty, tx)}")
        if s_best - s_zero < 0.05:
            problems.append(f"frame {i + 1}: alignment gains too little ({s_zero:.3f} -> {s_best:.3f})")
    scale = facts["display"]["scale"]
    for i, (full, disp) in enumerate(zip(facts["shift_full"], facts["shift_display"])):
        if [round(full[0] * scale), round(full[1] * scale)] != disp:
            problems.append(f"frame {i + 1}: shift_display is not shift_full x scale")
    if sorted(facts["channel_of_frame"]) != ["blue", "green", "red"]:
        problems.append("channels are not a permutation of red, green, blue")
    cm = facts["negative"]["height"] / facts["negative"]["ppi"] * 2.54
    print(f"plate height from the scan: {cm:.1f} cm (record: 24 cm)")
    if not 23 <= cm <= 26:
        problems.append(f"plate height {cm:.1f} cm does not match the record")
    print("oracle:", "ok" if not problems else "; ".join(problems))
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main())
