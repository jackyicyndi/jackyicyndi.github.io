"""把原始照片批量导入为站点用的 240x312 webp（居中裁成 3:4）。"""

from pathlib import Path

from PIL import Image, ImageOps

SRC = Path(r"E:\Desktop\80")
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
    files = sorted(SRC.glob("*.jpg")) + sorted(SRC.glob("*.jpeg")) + sorted(SRC.glob("*.png"))
    files = files[:80]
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
