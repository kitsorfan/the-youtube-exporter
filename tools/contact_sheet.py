"""Tile PNG stills into one contact sheet for quick visual review.

    voice/.venv/Scripts/python tools/contact_sheet.py "out/episodes/example/stills/ep01/*.png" --out out/episodes/example/stills/ep01-sheet.png [--cols 3]
    voice/.venv/Scripts/python tools/contact_sheet.py "out/episodes/example/stills/ep01s/*.png" --out out/episodes/example/stills/ep01s-sheet.png --aspect 9:16 --cols 6 --width 300
    voice/.venv/Scripts/python tools/contact_sheet.py "public/media/example/*.jpg" --out out/episodes/example/stills/media.png --fit

(voice/.venv/bin/python on macOS and Linux.) `npm run episode:still -- <ep> all --beats --sheet` makes
the sheet for you. --aspect sets the tile shape (16:9 for videos, 9:16 for Shorts); --fit keeps each
image's own proportions inside its tile instead of stretching it.
"""
from __future__ import annotations

import argparse
import glob

from PIL import Image, ImageDraw


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("patterns", nargs="+")
    ap.add_argument("--out", required=True)
    ap.add_argument("--cols", type=int, default=3)
    ap.add_argument("--width", type=int, default=640)
    ap.add_argument("--aspect", default="16:9", help="tile shape, e.g. 16:9 or 9:16")
    ap.add_argument("--fit", action="store_true", help="keep each image's aspect ratio (letterboxed)")
    args = ap.parse_args()
    files: list[str] = []
    for p in args.patterns:
        files.extend(sorted(glob.glob(p)) or [p])
    w = args.width
    aw, ah = (int(x) for x in args.aspect.split(":"))
    h = w * ah // aw
    cols = args.cols
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (w * cols, h * rows), "white")
    draw = ImageDraw.Draw(sheet)
    for i, f in enumerate(files):
        im = Image.open(f).convert("RGB")
        x, y = (i % cols) * w, (i // cols) * h
        if args.fit:
            im.thumbnail((w, h))
            sheet.paste(Image.new("RGB", (w, h), "#222222"), (x, y))
            sheet.paste(im, (x + (w - im.width) // 2, y + (h - im.height) // 2))
        else:
            sheet.paste(im.resize((w, h)), (x, y))
        draw.rectangle([x, y, x + w - 1, y + h - 1], outline="#999999")
        draw.text((x + 6, y + h - 16), f.replace("\\", "/").split("/")[-1], fill="#E5484D")
    sheet.save(args.out)
    print(f"wrote {args.out} ({len(files)} stills)")


if __name__ == "__main__":
    main()
