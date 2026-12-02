"""Turn a generated snack photo into game art.

Usage: python process.py <cutout tool> <input.png> <output.webp>

1. Lift the snack off its background with Apple Vision (the compiled `cutout` tool, on-device).
2. Trim to the snack, centre it on a square transparent canvas with a margin.
3. Resize to 360 px (3x the ~120 pt the board shows) and save as WebP with alpha.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

SIZE = 360
FILL = 0.86  # the snack's longest side fills this share of the square


def main(tool: str, src: str, dst: str) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        cut = Path(tmp) / "cut.png"
        res = subprocess.run([tool, src, str(cut)], capture_output=True, text=True)
        if res.returncode != 0 or not cut.exists():
            sys.exit(f"cutout failed for {src}: {res.stdout.strip()} {res.stderr.strip()}")
        img = Image.open(cut).convert("RGBA")

    bbox = img.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if bbox:
        img = img.crop(bbox)
    w, h = img.size
    scale = (SIZE * FILL) / max(w, h)
    img = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    # Centre horizontally; sit slightly low so the snack looks like it rests on the board.
    x = (SIZE - img.width) // 2
    y = (SIZE - img.height) // 2 + round(SIZE * 0.02)
    canvas.alpha_composite(img, (x, min(y, SIZE - img.height)))
    canvas.save(dst, "WEBP", quality=82, method=6, exact=False)
    print(f"{dst}: {Path(dst).stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(*sys.argv[1:4])
