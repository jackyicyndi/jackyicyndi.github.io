# 按 scripts/tape-crops.json 的人脸优先裁剪，从 E:\Desktop\歌曲 的原始封面生成磁带底图
# 每项 [x, y, width] 是原图归一化坐标；高度按磁带 560:354 比例自动算出。
from pathlib import Path
import json
from PIL import Image

site = Path(r"C:\Users\jacky\Documents\deepseek-harness\default-workspace\my-site")
songs = Path(r"E:\Desktop\歌曲")
out = site / "public" / "albums"
data = json.loads((site / "scripts" / "album-data.json").read_text(encoding="utf-8"))
crops = json.loads((site / "scripts" / "tape-crops.json").read_text(encoding="utf-8"))
aspect = 560 / 354
out.mkdir(parents=True, exist_ok=True)

for album in data:
    idx = album["index"]
    folder = songs / album["folder"]
    imgs = sorted(folder.glob("IMG*"))
    if not imgs:
        raise SystemExit(f"no IMG in {folder}")
    with Image.open(imgs[0]) as im:
        src = im.convert("RGB")
        w, h = src.size
        nx, ny, nw = crops[idx]
        cw = round(nw * w)
        ch = round(cw / aspect)
        x = round(nx * w)
        y = round(ny * h)
        crop = src.crop((x, y, x + cw, y + ch)).resize((1120, 708), Image.LANCZOS)
        crop.save(out / f"tapeart-{idx}.webp", "WEBP", quality=88, method=6)
    print(idx, album["folder"], f"crop=({x},{y},{cw}x{ch})")
print("done")
