from pathlib import Path
from PIL import Image
src = Path(r"E:\Desktop\专辑")
dst = Path(r"C:\Users\jacky\Documents\deepseek-harness\default-workspace\my-site\public\albums")
files = sorted(src.glob("*.jpg"))
assert len(files) == 21, len(files)
# 删除旧的中间贴图（磁带盒/托盘/内页）
for pat in ["case-*.webp", "tray.webp", "tape-*.webp", "lidback-*.webp"]:
    for f in dst.glob(pat):
        f.unlink()
for i, f in enumerate(files, 1):
    with Image.open(f) as im:
        im = im.convert("RGB")
        w, h = im.size
        s = min(w, h)
        left = (w - s) // 2; top = (h - s) // 2
        im = im.crop((left, top, left + s, top + s)).resize((500, 500), Image.LANCZOS)
        im.save(dst / f"{i:02d}.webp", "WEBP", quality=86, method=6)
print("albums:", len(list(dst.glob("*.webp"))), "files")
print("first:", [p.name for p in sorted(dst.glob("*.webp"))[:3]])
