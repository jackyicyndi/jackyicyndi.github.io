"""生成占位照片：等你给真实照片后，把同名文件替换掉即可。"""

import colorsys
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public" / "photos"
OUT.mkdir(parents=True, exist_ok=True)

COUNT = 160
W, H = 480, 600

try:
    font = ImageFont.truetype("C:/Windows/Fonts/georgiab.ttf", 120)
except OSError:
    font = ImageFont.load_default()


def palette(i: int):
    hue = (i * 0.61803398875) % 1.0
    top = colorsys.hls_to_rgb(hue, 0.12, 0.55)
    bottom = colorsys.hls_to_rgb((hue + 0.08) % 1.0, 0.34, 0.62)
    return tuple(int(c * 255) for c in top), tuple(int(c * 255) for c in bottom)


for i in range(1, COUNT + 1):
    top, bottom = palette(i)
    img = Image.new("RGB", (W, H), top)
    draw = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        color = tuple(int(top[k] + (bottom[k] - top[k]) * t) for k in range(3))
        draw.line([(0, y), (W, y)], fill=color)

    # 柔光：一个大光斑 + 一个暗角
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    cx, cy = W * (0.3 + 0.4 * ((i * 7) % 10) / 10), H * 0.34
    gd.ellipse([cx - W * 0.5, cy - W * 0.5, cx + W * 0.5, cy + W * 0.5], fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(60))
    white = Image.new("RGB", (W, H), (255, 255, 255))
    img = Image.composite(white, img, glow.point(lambda v: v // 3))

    draw = ImageDraw.Draw(img)
    label = f"{i:02d}"
    box = draw.textbbox((0, 0), label, font=font)
    draw.text(
        ((W - (box[2] - box[0])) / 2, (H - (box[3] - box[1])) / 2 - 30),
        label,
        font=font,
        fill=(255, 255, 255, 235),
    )

    out = OUT / f"{i:02d}.webp"
    img.save(out, "WEBP", quality=80, method=5)

total = sum(p.stat().st_size for p in OUT.glob("*.webp"))
print(f"{COUNT} photos, total {total // 1024} KB")

