"""Web files for the artwork of the 12/2026 feedback (forest hero 2, category objects,
message card back, Christmas room, Ladakh butter lamps).

    <venv>/bin/python scripts/feedback-art.py <main checkout>/.local/feedback-2026-12/art
"""
import shutil
import sys
from pathlib import Path
from PIL import Image

ART = Path(sys.argv[1])
FINAL = ART / "final"


def webp(src, out, width, quality=82):
    im = Image.open(src).convert("RGBA")
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if im.getextrema()[3][0] == 255:
        im = im.convert("RGB")
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=quality, method=6)


for tod in ("day", "night"):
    for frame, width in (("land", 2048), ("port", 1080)):
        webp(FINAL / f"forest-hero-2/hero2-{frame}-{tod}.png", f"public/images/hero/closeup-{frame}-{tod}.webp", width)

# one object per category
for name in ("leaf", "mushroom", "pebbles", "firefly-jar", "pinecone", "feather", "wisteria", "acorn",
             "fiddlehead", "wild-strawberry", "golden-moth", "nest"):
    webp(FINAL / f"forest-categories/{name}.png", f"public/images/forest/cat/{name}.webp", 400)

webp(FINAL / "message-card-back/card-back.png", "public/images/messages/la-thu-tu-khu-rung.webp", 600)
webp(ART / "work/svg/lamps.png", "public/images/hero-ladakh/butter-lamps.webp", 440)

for width in (960, 1440, 2048):
    shutil.copyfile(FINAL / f"xmas-interior/interior-{width}.webp", f"public/images/lapland/interior-{width}.webp")

webp(FINAL / "forest-band/meadow-band.png", "public/images/forest/meadow.webp", 1920)
webp(FINAL / "ladakh-spirit/spirit-lungta.png", "public/images/hero-ladakh/spirit-lungta.webp", 240)
for index, flag in enumerate(sorted((FINAL / "ladakh-lungta").glob("flag-*.png"))):
    webp(flag, f"public/images/hero-ladakh/flag-{index}.webp", 128)
