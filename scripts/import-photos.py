"""把原始照片批量导入为站点用的 240x312 webp（居中裁成 3:4）。"""

import json
from pathlib import Path

from PIL import Image, ImageOps

SRC = Path(r"E:\Desktop\网页\60")
ORDER_FILE = Path(__file__).resolve().parent / "photo-order.json"
DST = Path(__file__).resolve().parent.parent / "public" / "photos"

TW, TH = 240, 312
RATIO = TW / TH


def crop_34(im: Image.Image) -> Image.Image:
    im = ImageOps.exif_transpose(im)  # 按 EXIF 摆正
    w, h = im.size
    if w / h > RATIO:  # 太宽 → 裁左右
        new_w = round(h * RATIO)
        left = (w - new_w) // 2
        im = im.crop((left, 0, left + new_w, h))
    else:  # 太高 → 裁上下
        new_h = round(w / RATIO)
        top = (h - new_h) // 2
        im = im.crop((0, top, w, top + new_h))
    return im


def main() -> None:
    if ORDER_FILE.exists():
        names = json.loads(ORDER_FILE.read_text(encoding="utf-8"))
        files = [SRC / name for name in names]
        missing = [str(path) for path in files if not path.exists()]
        if missing:
            raise SystemExit("photo-order.json 里有找不到的图片：" + "\n".join(missing))
    else:
        files = (
            sorted(SRC.glob("*.jpg"))
            + sorted(SRC.glob("*.jpeg"))
            + sorted(SRC.glob("*.png"))
        )[:60]
    if not files:
        raise SystemExit(f"没有找到图片：{SRC}")

    DST.mkdir(parents=True, exist_ok=True)
    for i, f in enumerate(files, start=1):
        with Image.open(f) as im:
            im = crop_34(im.convert("RGB"))
            im = im.resize((TW, TH), Image.LANCZOS)
            out = DST / f"{i:03d}.webp"
            im.save(out, "WEBP", quality=82, method=5)

    total = sum(p.stat().st_size for p in DST.glob("*.webp"))
    print(f"imported {len(files)} photos -> {DST}  ({total // 1024} KB)")


if __name__ == "__main__":
    main()
