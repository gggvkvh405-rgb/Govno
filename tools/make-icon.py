#!/usr/bin/env python3
"""Generate the ByAzen black-and-white icon.

Draws a black rounded tile with a white letter "A" and white sound-wave
bars (only #000000 / #ffffff), then writes:
  - web/assets/logo.png  (512x512, used by the web UI)
  - icon.ico             (16..256 px, Windows window/installer icon)

Requires Pillow:  pip install Pillow
Run from the repository root:  python3 tools/make-icon.py
The vector source of the same artwork is assets/icon.svg.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
S = 1024


def render(size: int) -> Image.Image:
    def x(v: float) -> float:
        return v * size / S

    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # Black rounded tile.
    inset = x(20)
    d.rounded_rectangle(
        [inset, inset, size - inset, size - inset],
        radius=x(225),
        fill=(0, 0, 0, 255),
    )

    # White "A" (letter A of ByAzen), slightly left of centre.
    cx, cy, w, h = x(410), x(512), x(472), x(594)
    x0, x1 = cx - w / 2, cx + w / 2
    y0, y1 = cy - h / 2, cy + h / 2
    outer = [
        (cx, y0),
        (x1, y1),
        (x1 - w * 0.186, y1),
        (cx + w * 0.087, y0 + h * 0.66),
        (cx - w * 0.087, y0 + h * 0.66),
        (x0 + w * 0.186, y1),
        (x0, y1),
    ]
    d.polygon(outer, fill=(255, 255, 255, 255))
    hole = [
        (cx, y0 + h * 0.34),
        (cx + w * 0.13, y0 + h * 0.60),
        (cx - w * 0.13, y0 + h * 0.60),
    ]
    d.polygon(hole, fill=(0, 0, 0, 255))

    # Sound-wave bars to the right of the A.
    bw, step, bx = x(43), x(70), x(671)
    for frac in (0.18, 0.34, 0.26, 0.46):
        bh = x(frac * S)
        d.rounded_rectangle(
            [bx, size / 2 - bh / 2, bx + bw, size / 2 + bh / 2],
            radius=bw / 2,
            fill=(255, 255, 255, 255),
        )
        bx += step
    return im


def main() -> None:
    master = render(1024)

    def sized(n: int) -> Image.Image:
        return master.resize((n, n), Image.LANCZOS)

    sized(512).save(ROOT / "web" / "assets" / "logo.png")
    sizes = [16, 24, 32, 48, 64, 128, 256]
    sized(256).save(
        ROOT / "icon.ico", format="ICO", sizes=[(n, n) for n in sizes]
    )
    print("wrote web/assets/logo.png and icon.ico")


if __name__ == "__main__":
    main()
