#!/usr/bin/env python3
"""Build the Ladakh homepage hero assets (sibling of hero-assets.py, same helpers).

Sources (2752x1536 Gemini PNGs, not committed): .local/assets-src/ladakh/
  bg-pangong-day, bg-pangong-night        same composition, bottom ~22% #FF00FF
                                          -> bg-day/bg-night + bg-mask.png (R lake, G sky)
  ledge-cairns-magenta                    gravel ledge + cairns, #FF00FF above
  girl-ladakh-gaze, pup-ladakh, dragon-ladakh, bike-himalayan-silver, helmet-white
                                          grey background -> rembg isnet-anime
  souvenirs                               leaf, stamp, 4 polaroids on grey
Output: public/images/hero-ladakh/*.webp|avif + src/components/hero/ladakh/assets.json

Run with the venv from hero-assets.py:
  .local/venv/bin/python scripts/hero-ladakh-assets.py [--src DIR] [--preview] [--only key]
"""
import importlib.util
import json
import sys
from pathlib import Path

import cv2
from PIL import Image
import numpy as np
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("hero_assets", ROOT / "scripts/hero-assets.py")
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)

SRC = Path(sys.argv[sys.argv.index("--src") + 1]) if "--src" in sys.argv else ROOT / ".local/assets-src/ladakh"
H.SRC = SRC
H.OUT = ROOT / "public/images/hero-ladakh"
H.OUT.mkdir(parents=True, exist_ok=True)
H.manifest = {"frame": [H.W, H.H], "layers": {}}
MANIFEST = ROOT / "src/components/hero/ladakh/assets.json"
ONLY = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
if ONLY and MANIFEST.exists():  # keep the other entries
    H.manifest = json.loads(MANIFEST.read_text())

SKY_W = (640, 960, 1280, 1920, 2560)


def want(k):
    return ONLY is None or ONLY == k


def no_wm(a):
    return a * (1 - H.wm_mask(a.shape) / 255)


def keyed(name, lo=70.0, hi=190.0):
    rgb = H.load(name)
    a = no_wm(H.magenta_key(rgb, lo, hi))
    a = H.keep_components(a, dilate=4, keep="largest", min_frac=0.002)
    a = H.erode_alpha(a, 1)
    return H.unmix_despill(rgb, a), a


def magenta_rows(rgb):
    """First row (from the top) where the frame turns into the magenta key."""
    mag = (rgb[..., 0] > 200) & (rgb[..., 1] < 70) & (rgb[..., 2] > 200)
    rows = np.where(mag.mean(1) > 0.9)[0]
    return int(rows.min()) if len(rows) else H.H


def build_bg():
    """Pangong day/night (same composition, bottom ~22% magenta, later covered by
    the ledge): opaque layers cropped above the key + a mask texture
    (R = lake, G = open sky) for the lake shader and the sky grading."""
    day = H.inpaint_wm(H.load("bg-pangong-day"))
    night = H.inpaint_wm(H.load("bg-pangong-night"))
    y0 = min(magenta_rows(day), magenta_rows(night)) - 2
    # repeat the last clean rows of lake 90 px down so the ledge can sit lower
    y1 = y0 + 90
    for im in (day, night):
        im[y0 - 8:y1] = im[y0 - 18:y0 - 10].mean(0, keepdims=True)
        im[y0 - 8:y1] = cv2.GaussianBlur(im[y0 - 8:y1].astype(np.float32), (0, 0), sigmaX=10, sigmaY=4)
    box = (0, 0, H.W, y1)
    if want("bg-day"):
        H.export("bg-day", day, None, SKY_W, box=box, quality=76, avif_quality=44)
    if want("bg-night"):
        H.export("bg-night", night, None, SKY_W, box=box, quality=72, avif_quality=40)
    if want("bg-mask"):
        hsv = cv2.cvtColor(day.clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
        blue = (hsv[..., 0] > 95) & (hsv[..., 0] < 125) & (hsv[..., 1] > 90)
        blue[y0:] = False
        lab, _ = ndi.label(ndi.binary_opening(blue, iterations=2))
        # sky = blue component touching the top, lake = biggest one touching the key line
        top = set(np.unique(lab[2])) - {0}
        low = lab[y0 - 4]
        cand = [l for l in np.unique(low) if l and l not in top]
        lake = np.isin(lab, [max(cand, key=lambda l: (lab == l).sum())]) if cand else np.zeros_like(blue)
        lake = ndi.binary_fill_holes(ndi.binary_closing(lake, iterations=4))
        lake[y0:y1] = lake[y0 - 1]
        sky = np.isin(lab, list(top))
        sky = ndi.binary_fill_holes(ndi.binary_closing(sky, iterations=3))
        lk = cv2.GaussianBlur(lake.astype(np.float32), (0, 0), 1.5)
        sk = cv2.GaussianBlur(sky.astype(np.float32), (0, 0), 3)
        m = np.dstack([lk, sk, np.zeros_like(lk)])[:y1]
        ys = np.where(lake.any(1))[0]
        print("lake rows", ys.min(), ys.max(), "bg h", y1)
        img = Image.fromarray((m * 255).astype(np.uint8), "RGB").resize((1376, round(y1 / 2)), Image.LANCZOS)
        img.save(H.OUT / "bg-mask.png", optimize=True)
        H.manifest["layers"]["bg-mask"] = {"box": [0, 0, H.W, y1], "widths": [1376], "lake": [int(ys.min()), int(ys.max())]}


def grey_cutout(src, pad_key=7):
    """rembg silhouette, then a distance-to-grey key so gaps read open."""
    rgb, a = H.cutout(src)
    bg = np.median(np.concatenate([rgb[:40].reshape(-1, 3), rgb[:, :40].reshape(-1, 3)]), axis=0)
    d = np.abs(rgb - bg).max(-1)
    key = np.clip((d - pad_key) / 16, 0, 1)
    key = np.maximum(key, ndi.binary_erosion(key > 0.5, iterations=1).astype(np.float32))
    a = np.minimum(a, cv2.GaussianBlur(key, (0, 0), 0.7))
    a = no_wm(a)
    a = H.keep_components(a, dilate=10, keep="largest")
    return H.defringe_grey(rgb, a, tuple(bg)), a


def main():
    build_bg()
    if want("ledge"):
        rgb = H.inpaint_wm(H.load("ledge-cairns-magenta"))
        a = H.magenta_key(rgb)
        a = H.keep_components(a, dilate=3, keep="largest", min_frac=0.0005)
        a = H.erode_alpha(a, 1)
        H.export("ledge", H.unmix_despill(rgb, a), a, (640, 960, 1280, 1920, 2560), quality=78)
    if want("bike"):
        rgb, a = grey_cutout("bike-himalayan-silver")
        H.export("bike", rgb, a, (320, 480, 720, 1080), quality=82)
    if want("helmet"):
        rgb, a = grey_cutout("helmet-white", pad_key=5)
        H.export("helmet", rgb, a, (120, 180, 270, 400), quality=82)
    for key, src, ws in (("girl", "girl-ladakh-gaze", (240, 360, 540, 800)), ("pup", "pup-ladakh", (160, 240, 360))):
        if want(key):
            rgb, a = H.cutout(src)
            a = H.keep_components(a, dilate=8, keep="largest")
            if key == "girl":
                # rembg leaves the beige poncho half transparent and keeps grey gaps
                # by the hair: inside its (dilated) silhouette, key on the distance
                # to the flat grey background instead
                bg = np.median(rgb[:40].reshape(-1, 3), axis=0)
                k = np.clip((np.abs(rgb - bg).max(-1) - 8) / 14, 0, 1)
                region = ndi.binary_dilation(a > 0.08, iterations=6)
                a = np.where(region, np.maximum(k, np.where(a > 0.97, 1.0, 0.0)), 0.0)
                a = H.keep_components(cv2.GaussianBlur(a, (0, 0), 0.7), dilate=4, keep="largest")
                a = H.erode_alpha(a, 1)  # no pale grey rim around the hair
            H.export(key, H.defringe_grey(rgb, a), a, ws, quality=82)
    if want("dragon"):
        rgb, a = H.cutout("dragon-ladakh")
        # drop the cast shadow (dark, low-saturation blob under the body) + smoke puffs
        hsv = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
        low = np.arange(H.H)[:, None] > 1150
        a = np.where(low & (hsv[..., 1] < 60), 0.0, a)
        a = H.keep_components(a, dilate=6, keep="largest")
        H.export("dragon", H.defringe_grey(rgb, a), a, (320, 480, 720), quality=80)
    if want("souvenirs"):
        # flat grey sheet: alpha from the distance to the background colour
        # (rembg keeps only the biggest object), then per-object soft edges
        rgb = H.load("souvenirs")
        bg = np.median(np.concatenate([rgb[:40].reshape(-1, 3), rgb[-40:].reshape(-1, 3)]), axis=0)
        d = np.abs(rgb - bg).max(-1)
        a = np.clip((d - 10) / 22, 0, 1)
        a = no_wm(a)
        m = ndi.binary_fill_holes(ndi.binary_opening(a > 0.5, iterations=2))
        a = np.maximum(a, m.astype(np.float32))
        a = cv2.GaussianBlur(a * ndi.binary_dilation(m, iterations=2), (0, 0), 0.8)
        lab, n = ndi.label(ndi.binary_dilation(m, iterations=6))
        objs = ndi.find_objects(lab)
        sizes = ndi.sum(m, lab, range(1, n + 1))
        items = [(i + 1, objs[i]) for i in range(n) if sizes[i] > 20000]
        # name by position: leftmost = leaf, smallest = stamp, polaroids by centre
        cents = {i: ((s[1].start + s[1].stop) / 2, (s[0].start + s[0].stop) / 2) for i, s in items}
        area = {i: (s[0].stop - s[0].start) * (s[1].stop - s[1].start) for i, s in items}
        leaf = min(cents, key=lambda i: cents[i][0])
        rest = [i for i in cents if i != leaf]
        stamp = min(rest, key=lambda i: area[i])
        pol = sorted([i for i in rest if i != stamp], key=lambda i: (cents[i][1] > H.H * 0.55, cents[i][0]))
        names = {leaf: "leaf", stamp: "stamp"}
        for i, nm in zip(pol, ("pol-stupa", "pol-tea", "pol-gompa", "pol-stars")):
            names[i] = nm
        print("souvenirs:", {names[i]: cents[i] for i in names})
        for i, nm in names.items():
            ai = a * (lab == i)
            H.export(nm, H.defringe_grey(rgb, ai, tuple(bg)), ai, (160, 240, 360), quality=82)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(H.manifest, indent=2))
    print("manifest ->", MANIFEST.relative_to(ROOT))


if __name__ == "__main__":
    main()
