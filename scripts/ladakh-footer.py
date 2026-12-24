#!/usr/bin/env python3
"""Paint the Ladakh footer from layers that already exist (no new art):
sky-{day,night}-peaks -> hills-magenta -> ledge-cairns-magenta (gravel, left cairn) -> stupa + golden tree (right part of
foreground-magenta; its carved wall on the left is left out). Night = the same land graded to moonlight.

  <main checkout>/.local/venv/bin/python scripts/ladakh-footer.py --src <main checkout>/.local/assets-src/ladakh
Output: public/images/hero-ladakh/footer-{day,night}-{960,1600,2560}.webp|avif
"""
import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("hero_assets", ROOT / "scripts/hero-assets.py")
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
SRC = Path(sys.argv[sys.argv.index("--src") + 1]) if "--src" in sys.argv else ROOT / ".local/assets-src/ladakh"
OUT = ROOT / "public/images/hero-ladakh"
W, HT = 2752, 1350


def rgb(name):
    a = np.asarray(Image.open(SRC / f"{name}.png").convert("RGB")).astype(np.float32)
    return H.inpaint_wm(a.astype(np.uint8)).astype(np.float32) if name.startswith("sky") else a


def keyed(name):
    a = rgb(name)
    alpha = H.magenta_key(a)
    return H.unmix_despill(a, alpha), alpha


def place(img, alpha, scale, x, y):
    """Scale + shift a layer onto the W×HT canvas."""
    m = np.float32([[scale, 0, x], [0, scale, y]])
    f = lambda a: cv2.warpAffine(a.astype(np.float32), m, (W, HT), flags=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    a = np.clip(f(alpha), 0, 1)
    return np.clip(f(img * alpha[..., None]) / np.maximum(a, 1e-3)[..., None], 0, 255), a  # premultiplied: no fringe


def over(base, img, a):
    return base * (1 - a[..., None]) + img * a[..., None]


def night(img, k=(0.34, 0.41, 0.60)):
    g = img @ np.float32([0.3, 0.59, 0.11])
    return (img * 0.6 + g[..., None] * 0.4) * np.float32(k)


def sky(name, dy):
    a = rgb(name)
    out = np.empty((HT, W, 3), np.float32)
    n = min(HT, a.shape[0] - dy)
    out[:n] = a[dy:dy + n]
    out[n:] = a[-1]
    return out


hills, ha = keyed("hills-magenta")
ha[1200:] = 0
hills, ha = place(hills, ha, 1.0, 0, 20)

# gravel with its tall cairn; the right-hand cairns make room for the stupa
gravel, ga = keyed("ledge-cairns-magenta")
G = 0.86
gravel, ga = place(gravel, ga, G, 0, 313)
fore, fa = keyed("foreground-magenta")
# leftover key colour between the golden leaves -> neighbouring leaf colour
y0, y1, xa, xb = 430, 850, 2280, 2720
t = fore[y0:y1, xa:xb]
leafy = cv2.blur(((t[..., 0] > t[..., 2] * 1.8) & (fa[y0:y1, xa:xb] > 0.9)).astype(np.float32), (41, 41)) > 0.45
bad = ((t[..., 2] > t[..., 0] * 0.75) & (t.max(-1) > 105) & (fa[y0:y1, xa:xb] > 0.05) & leafy).astype(np.uint8)
fore[y0:y1, xa:xb] = cv2.inpaint(t.astype(np.uint8), cv2.dilate(bad, np.ones((5, 5), np.uint8)), 5, cv2.INPAINT_TELEA)
S = 0.86
fore, fa = place(fore, fa, S, W - 2752 * S, 20 + (1 - S) * 1000)
# keep the right part (stupa, tree, boulders); melt its ground into the plain gravel on the left
x0 = (W - 2752 * S) + 1290 * S
fore_top = fa.copy()
fa = fa * np.clip((np.arange(W) - x0) / 260, 0, 1)[None, :]

# the gravel's skyline runs down into the stupa's ground instead of ending in a step
XL, XR = 1500, 1762
top = lambda a, x: int(np.argmax(a[:, x] > 0.5))
tl, tr = top(ga, XL), top(fore_top, XR)
clean = gravel.copy()
for x in range(XL, XR):
    u = (x - XL) / (XR - XL)
    y = tl + (tr - tl) * u * u * (3 - 2 * u) + 5 * np.sin(x * 0.045) * np.sin(np.pi * u)
    edge = np.clip(np.arange(HT) - y, 0, 1)
    ga[:, x] = edge
    k = np.clip(1 - np.abs(np.arange(HT) - y - 2) / 2.5, 0, 1)[:, None] * 0.8  # ink line like the painted ones
    n = int(y) + 30  # under the new skyline: a copy of the gravel a little further down
    q = min(1, u * 5)
    gravel[:n, x] = clean[:n, x] * (1 - q) + clean[170:170 + n, x] * q
    for layer in (gravel, fore):
        layer[:, x] = layer[:, x] * (1 - k) + np.float32([58, 50, 44]) * k
    fa[:, x] *= edge
ga[:, XR:] = 0

for tod, sk in (("day", sky("sky-day-peaks", 330)), ("night", sky("sky-night-peaks", 330))):
    g = (lambda v: v) if tod == "day" else night
    im = over(sk, g(hills), ha)
    im = over(im, g(gravel), ga)
    im = over(im, g(fore), fa)
    im = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    if "--preview" in sys.argv:
        im.save(ROOT / f".local/w/footer-{tod}.png")
        continue
    for w in (960, 1600, 2560):
        r = im.resize((w, round(HT * w / W)), Image.LANCZOS)
        r.save(OUT / f"footer-{tod}-{w}.webp", quality=76, method=6)
        r.save(OUT / f"footer-{tod}-{w}.avif", quality=54)
