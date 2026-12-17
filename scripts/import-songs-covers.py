# 按 scripts/album-data.json 的 17 张专辑顺序，从 E:\Desktop\歌曲\<专辑>\IMG*.jpg 生成 420px 方形封面
from pathlib import Path
import json
from PIL import Image

site = Path(r"C:\Users\jacky\Documents\deepseek-harness\default-workspace\my-site")
songs = Path(r"E:\Desktop\歌曲")
out = site / "public" / "albums"
data = json.loads((site / "scripts" / "album-data.json").read_text(encoding="utf-8"))
out.mkdir(parents=True, exist_ok=True)
for album in data:
    folder = songs / album["folder"]
    imgs = sorted(folder.glob("IMG*"))
    if not imgs:
        print("NO IMG", album["folder"])
        continue
    with Image.open(imgs[0]) as im:
        im = im.convert("RGB")
        w, h = im.size
        s = min(w, h)
        left = (w - s) // 2
        top = (h - s) // 2
        im = im.crop((left, top, left + s, top + s)).resize((420, 420), Image.LANCZOS)
        im.save(out / f"{album['index']}.webp", "WEBP", quality=80, method=6)
    print(album["index"], album["folder"], "<-", imgs[0].name)
# 清理旧的第 18-21 张
for i in range(18, 22):
    p = out / f"{i:02d}.webp"
    if p.exists():
        p.unlink()
print("done", len(list(out.glob("*.webp"))), "webp files in total")
