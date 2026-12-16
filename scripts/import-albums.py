from pathlib import Path
from PIL import Image
src = Path(r"E:\Desktop\专辑")
dst = Path(r"C:\Users\jacky\Documents\deepseek-harness\default-workspace\my-site\public\albums")
files = sorted(src.glob("*.jpg"))
assert len(files) == 21, len(files)
for i, f in enumerate(files, 1):
    with Image.open(f) as im:
        im = im.convert("RGB")
        w, h = im.size
        s = min(w, h)
        left = (w - s) // 2; top = (h - s) // 2
        im = im.crop((left, top, left + s, top + s)).resize((420, 420), Image.LANCZOS)
        im.save(dst / f"{i:02d}.webp", "WEBP", quality=80, method=6)
total = sum(p.stat().st_size for p in dst.glob("*.webp"))
print("total KB:", total // 1024)
