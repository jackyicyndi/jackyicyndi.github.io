"""把 160 张照片拼成一张雪碧图：整页只发一个图片请求，国内访问快很多。"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "photos"
OUT = ROOT / "public" / "sprite.webp"

COLS, ROWS = 10, 8
TW, TH = 200, 260  # 单格尺寸，比例 1:1.3

sheet = Image.new("RGB", (COLS * TW, ROWS * TH), (10, 10, 16))

for i in range(1, COLS * ROWS + 1):
    path = SRC / f"{i:03d}.webp"
    if not path.exists():
        continue
    img = Image.open(path).convert("RGB").resize((TW, TH), Image.LANCZOS)
    col = (i - 1) % COLS
    row = (i - 1) // COLS
    sheet.paste(img, (col * TW, row * TH))

sheet.save(OUT, "WEBP", quality=72, method=6)
print(f"sprite {sheet.size[0]}x{sheet.size[1]}  {OUT.stat().st_size // 1024} KB")



