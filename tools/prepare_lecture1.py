"""Images and facts for lecture 1, sections 1.2, 1.3 and 1.5 (figure 1.4 (a) has its own tool).

Reads only files listed in the manifests of data-sources/prokudin-gorsky/ and writes
src/lecture1/data.js (base64 JPEGs and facts) and src/lecture1/data.facts.json (facts only,
for the tests).

    .venv/Scripts/python.exe tools/prepare_lecture1.py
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
PG = ROOT / "data-sources" / "prokudin-gorsky"
OUT = ROOT / "src" / "lecture1"

D805 = PG / "prok-00805"
D1958 = PG / "prok-01958"
FILES = {
    "negative": D805 / "master-pnp-prok-00800-00805u.tif",
    "filmcopy": D805 / "master-pnp-cph-3c20000-3c24000-3c24000-3c24092u.tif",
    "composite": D805 / "master-pnp-prokc-20800-20805u.tif",
    "rendering": D805 / "master-pnp-ppem-02300-02346u.tif",
    "album": D1958 / "master-pnp-prok-01900-01958u.tif",
}
# Zoom levels of section 1.2, as fractions of the rendering (x0, y0, x1, y1), chosen by eye on
# a preview: the monastery yard and buildings, and the tent-roofed tower.
ZOOM = {
    "monastery": (0.0, 0.38, 0.55, 1.0),
    "tower": (0.0, 0.38, 0.2, 0.84),
}
# Section 1.4: one detail of the tower (the dormers and the grass on the cornice), in pixels of
# the rendering, shown as it would be in copies of the whole picture this many pixels wide.
DETAIL = (0, 1440, 667, 1900)
DETAIL_WIDTHS = (3337, 1024, 400, 150)
# Section 1.4 clip "from light to numbers": a patch of the cornice with grass, in pixels of the
# rendering, inside DETAIL; its raw RGB values are shown as numbers.
PATCH = (280, 1740, 304, 1756)
ALBUM_MARGIN = 0.07   # right part of the album scan where the handwritten caption begins


def jpeg(img, width=None, height=None, quality=84):
    if width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    elif height:
        img = img.resize((round(img.width * height / img.height), height), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=quality, optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii"), img.size, len(buf.getvalue())


def tiff_facts(path):
    with Image.open(path) as im:
        tags = im.tag_v2
        dpi = tags.get(282)
        return {
            "file": path.name,
            "width": im.width,
            "height": im.height,
            "mode": im.mode,
            "ppi": round(float(dpi)) if dpi else None,
            "created": (tags.get(306) or "").strip() or None,
            "bytes": path.stat().st_size,
        }


def main():
    for d in (D805, D1958):
        if not manifest.verify(d):
            raise SystemExit(f"{d} does not match its manifest")
    facts = {k: tiff_facts(p) for k, p in FILES.items()}
    images, sizes = {}, {}

    neg = Image.open(FILES["negative"]).convert("L")
    images["strip"], sizes["strip"], _ = jpeg(neg, width=260)
    film = Image.open(FILES["filmcopy"]).convert("L")
    images["filmcopy"], sizes["filmcopy"], _ = jpeg(film, width=720)
    comp = Image.open(FILES["composite"]).convert("RGB")
    images["composite"], sizes["composite"], _ = jpeg(comp, width=720)
    rend = Image.open(FILES["rendering"]).convert("RGB")
    images["rendering"], sizes["rendering"], rend_bytes = jpeg(rend, width=720)
    facts["display_bytes"] = {"rendering": rend_bytes}
    for key, (x0, y0, x1, y1) in ZOOM.items():
        box = (round(x0 * rend.width), round(y0 * rend.height), round(x1 * rend.width), round(y1 * rend.height))
        crop = rend.crop(box)
        images[f"zoom_{key}"], sizes[f"zoom_{key}"], _ = jpeg(crop, width=720)
        facts[f"zoom_{key}"] = {"box_px": box, "share_of_width": round((box[2] - box[0]) / rend.width, 3)}

    detail = rend.crop(DETAIL)
    facts["detail"] = {"box_px": DETAIL, "levels": []}
    for w in DETAIL_WIDTHS:
        dw = round(detail.width * w / rend.width)
        key = f"detail_{w}"
        images[key], sizes[key], _ = jpeg(detail, width=dw, quality=90)
        facts["detail"]["levels"].append({"whole_width": w, "detail_width": dw,
                                          "detail_height": sizes[key][1]})

    px = np.asarray(rend.crop(PATCH), dtype=np.uint8)
    facts["patch"] = {"box_px": PATCH, "width": px.shape[1], "height": px.shape[0],
                      "rgb": px.reshape(-1, 3).tolist()}

    album = Image.open(FILES["album"]).convert("RGB")
    images["album"], sizes["album"], _ = jpeg(album, width=720)
    x = round(album.width * (1 - ALBUM_MARGIN))
    edge = album.crop((x, 0, album.width, album.height))
    images["album_edge"], sizes["album_edge"], _ = jpeg(edge, height=720)
    # How much of the right margin is album page, not print: the page is lighter and less
    # varied than the print, column by column.
    arr = np.asarray(album.convert("L"), dtype=np.float32)
    col_mean = arr.mean(0)
    facts["album_edge"] = {"from_x": x, "width_px": album.width - x,
                           "mean_last_100_columns": round(float(col_mean[-100:].mean()), 1)}

    facts["display_sizes"] = sizes
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "data.facts.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(facts, f, indent=2, ensure_ascii=False)
        f.write("\n")
    with open(OUT / "data.js", "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generated by tools/prepare_lecture1.py from data-sources/prokudin-gorsky. Do not edit.\n")
        f.write("export const facts = " + json.dumps(facts, ensure_ascii=False) + ";\n")
        f.write("export const images = " + json.dumps(images) + ";\n")
    for k, v in facts.items():
        if k != "display_sizes":
            print(k, v)
    print("written", OUT / "data.js", (OUT / "data.js").stat().st_size, "bytes")


if __name__ == "__main__":
    main()
