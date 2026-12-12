"""生成 10 张占位照片，等你给了真实照片后直接替换同名文件即可。"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public" / "photos"
OUT.mkdir(parents=True, exist_ok=True)

W, H = 900, 1200
PALETTES = [
    ((28, 32, 44), (86, 108, 160)),
    ((40, 30, 38), (170, 96, 120)),
    ((22, 36, 34), (86, 150, 130)),
    ((34, 28, 22), (176, 132, 84)),
    ((26, 26, 34), (120, 118, 176)),
    ((30, 36, 28), (128, 152, 92)),
    ((36, 26, 24), (168, 104, 92)),
    ((24, 30, 40), (92, 128, 176)),
    ((32, 30, 26), (156, 148, 120)),
    ((28, 26, 32), (140, 120, 168)),
]

try:
    font_big = ImageFont.truetype("C:/Windows/Fonts/georgiab.ttf", 260)
    font_small = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 34)
except OSError:
    font_big = ImageFont.load_default()
    font_small = ImageFont.load_default()


def gradient(top, bottom):
    img = Image.new("RGB", (W, H), top)
    draw = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        color = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (W, y)], fill=color)
    return img


for index, (top, bottom) in enumerate(PALETTES, start=1):
    img = gradient(top, bottom)
    draw = ImageDraw.Draw(img)

    # 一点斜向光晕，让占位图不至于太平
    glow = Image.new("L", (W, H), 0)
    gdraw = ImageDraw.Draw(glow)
    gdraw.ellipse([-W * 0.3, -H * 0.2, W * 1.1, H * 0.7], fill=48)
    white = Image.new("RGB", (W, H), (255, 255, 255))
    img = Image.composite(white, img, glow.point(lambda v: v // 2))

    draw = ImageDraw.Draw(img)
    number = f"{index:02d}"
    text = f"PHOTO {number}"
    bbox = draw.textbbox((0, 0), number, font=font_big)
    draw.text(
        ((W - (bbox[2] - bbox[0])) / 2, (H - (bbox[3] - bbox[1])) / 2 - 60),
        number,
        font=font_big,
        fill=(255, 255, 255, 230),
    )
    sbbox = draw.textbbox((0, 0), text, font=font_small)
    draw.text(
        ((W - (sbbox[2] - sbbox[0])) / 2, H * 0.72),
        text,
        font=font_small,
        fill=(255, 255, 255, 190),
    )

    out = OUT / f"{index:02d}.webp"
    img.save(out, "WEBP", quality=82, method=5)
    print(f"wrote {out.name} {out.stat().st_size // 1024} KB")
