"""Category vignettes for the forest theme ("Những ngăn chuyện", ticket 10, 12/2026).

Small square details cut from the paintings already used by the hero, one per
category, so each one is really painted in the blog's own style (no new art).
Run from a worktree:  <main checkout>/.local/venv/bin/python scripts/forest-category-art.py <assets-src dir>
Output: public/images/forest/cat/<slug>.webp (360 px).
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SRC = Path(sys.argv[1])
OUT = Path("public/images/forest/cat")
HERO = Path("public/images/hero")
SIZE = 360


def layer(name):  # keyed (transparent) hero layer at its largest size
    return Image.open(HERO / f"{name}.webp").convert("RGBA")


def src(name):
    return Image.open(SRC / f"{name}.png").convert("RGBA")


def crop(im, cx, cy, s):
    """square detail centred on (cx, cy), side s, in fractions of the width"""
    w, h = im.size
    d = s * w
    x, y = cx * w - d / 2, cy * h - d / 2
    return im.crop((round(x), round(y), round(x + d), round(y + d))).resize((SIZE, SIZE), Image.LANCZOS)


def over(*ims):
    out = ims[0].copy()
    for i in ims[1:]:
        out.alpha_composite(i)
    return out


def sprite(im, scale, dx=0.0, dy=0.0, flip=False):
    """a character placed on an empty tile; scale = height / tile"""
    box = im.getbbox()
    im = im.crop(box)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    h = round(SIZE * scale)
    im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    t = Image.new("RGBA", (SIZE, SIZE))
    x, y = round((SIZE - im.width) / 2 + dx * SIZE), round((SIZE - h) / 2 + dy * SIZE)
    t.paste(im, (x, y), im) if x < 0 or y < 0 else t.alpha_composite(im.crop((0, 0, min(im.width, SIZE - x), min(h, SIZE - y))), (x, y))
    return t


def soft(im, k=0.35):  # lighter, a touch hazy: background behind a character
    a = np.asarray(im).astype(float)
    a[..., :3] = a[..., :3] * (1 - k) + np.array([253, 252, 248]) * k
    return Image.fromarray(a.astype("uint8"), "RGBA")


def main():
    sky, night, hills = src("L1-sky-mountains"), src("sky-night"), layer("hills-2560")
    grass, tree = layer("grass-2560"), layer("tree-2000")
    girl, pup, spirit = layer("girl-440"), layer("pup-300"), layer("spirit-150")
    day = crop(sky, 0.44, 0.36, 0.3)
    tiles = {
        "doc-cham-cham": crop(grass, 0.13, 0.71, 0.2),                       # ferns in the meadow
        "chung-mot-bau-troi": crop(sky, 0.44, 0.33, 0.36),                   # the big day cloud
        "duoi-ngon-co-lungta": crop(sky, 0.62, 0.66, 0.24),                  # blue mountains, wind
        "hooponopono": over(soft(crop(sky, 0.2, 0.55, 0.2)), crop(tree, 0.7, 0.2, 0.2)),   # wisteria in bloom
        "child": over(soft(day), sprite(pup, 0.8, 0, 0.04)),                 # the cloud pup
        "reiki": crop(night, 0.62, 0.24, 0.26),                               # stars
        "endearment": over(soft(day, 0.45), sprite(girl, 1.7, -0.02, 0.42)), # Ngọc smiling
        "hit-tho": crop(grass, 0.66, 0.5, 0.16),                            # sunlit grass, flowers
        "healing-memoir": over(soft(crop(sky, 0.86, 0.4, 0.2)), crop(tree, 0.12, 0.62, 0.2)),  # one raceme on the branch
        "toi-dang-la": over(soft(crop(grass, 0.8, 0.66, 0.2), 0.3), sprite(spirit, 1.0, 0, 0.1)),  # the quiet spirit
        "tu-trai-long": over(soft(crop(sky, 0.5, 0.75, 0.2)), crop(tree, 0.83, 0.78, 0.22)),   # the old trunk
        "chiem-nghiem": over(soft(crop(sky, 0.7, 0.5, 0.2), 0.2), crop(hills, 0.115, 0.44, 0.17)),  # pines on the hill
    }
    OUT.mkdir(parents=True, exist_ok=True)
    for k, im in tiles.items():
        im.convert("RGB").save(OUT / f"{k}.webp", quality=84, method=6)
        print(k, (OUT / f"{k}.webp").stat().st_size)


main()
