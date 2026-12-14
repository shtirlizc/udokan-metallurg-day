"""Normalize supplied ornament layers to the same canvas. Requires Pillow."""

from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1] / "public/new-year"
OUTPUT = PUBLIC / "ornaments"
CANVAS = (1845, 2439)
SIZE = (1230, 1626)

# Offsets restore the tree origin from the supplied composite reference frames.
# Filenames within the source export retain the frame numbers from Figma.
LAYERS = {
    "truck": (4994, 0, 0),
    "scroll": (4995, 0, 0),
    "portrait": (4996, 0, 0),
    "gold": (4997, -177, 0),
    "garland-sand": (4999, -7, -8),
    "garland-copper": (4998, 0, -26),
    "copper": (5002, 0, -71),
    "helmet": (5011, -5, -5),
    "bow-white": (5001, 0, -26),
    "bow-yellow": (5009, -7, -8),
    "kaizen": (5007, 0, -26),
    "pinecone": (5010, -7, -8),
}

OUTPUT.mkdir(exist_ok=True)

def save(name, canvas):
    canvas.resize(SIZE, Image.Resampling.LANCZOS).save(
        OUTPUT / f"{name}.webp", lossless=True, method=6
    )

base = Image.new("RGBA", CANVAS)
tree = Image.open(PUBLIC / "tree.webp").convert("RGBA")
base.alpha_composite(tree.resize((1845, 2343), Image.Resampling.LANCZOS))
save("base", base)

for name, (frame, left, top) in LAYERS.items():
    source = Image.open(HERE / "source" / f"Frame 132131{frame}.png").convert("RGBA")
    canvas = Image.new("RGBA", CANVAS)
    canvas.alpha_composite(source, (left, top))
    save(name, canvas)

# The separately supplied toppers have no full-canvas positioning.
# Their bases meet the same tree tip, at approximately (923, 287).
for name, filename, height, top in [
    ("star", "image 385.png", 260, 40),
    ("spire", "image 384.png", 270, 26),
]:
    source = Image.open(HERE / "source" / filename).convert("RGBA")
    source = source.crop(source.getbbox())
    source = source.resize(
        (round(source.width * height / source.height), height), Image.Resampling.LANCZOS
    )
    canvas = Image.new("RGBA", CANVAS)
    canvas.alpha_composite(source, (round(923 - source.width / 2), top))
    save(name, canvas)

print(f"Prepared {len(LAYERS) + 2} ornament layers and base, canvas {SIZE}")
