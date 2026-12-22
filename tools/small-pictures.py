"""Makes the small copies the popup shows under the big picture: 1.webp -> 1-small.webp, 256 pixels wide.

Run it after adding pictures: python tools/small-pictures.py   (needs Pillow: pip install pillow)
"""
from pathlib import Path

from PIL import Image

for big in sorted(Path(__file__).parent.parent.glob("assets/img/games/*/*.webp")):
    small = big.with_name(big.stem + "-small.webp")
    if big.stem.endswith("-small") or (small.exists() and small.stat().st_mtime >= big.stat().st_mtime):
        continue
    picture = Image.open(big).convert("RGB")
    picture.resize((256, round(256 * picture.height / picture.width)), Image.LANCZOS).save(small, quality=78, method=6)
    print(small.relative_to(small.parents[4]), small.stat().st_size // 1024, "KB")
