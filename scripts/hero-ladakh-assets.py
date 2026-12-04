#!/usr/bin/env python3
"""Build the Ladakh homepage hero assets (sibling of hero-assets.py, same helpers).

Sources (2752x1536 Gemini PNGs, not committed): .local/assets-src/ladakh/
  sky-day-peaks, sky-night-peaks          opaque, same composition
  hills-magenta, lake-magenta, foreground-magenta   #FF00FF chroma key
  girl-ladakh, pup-ladakh, dragon-ladakh  grey background -> rembg isnet-anime
  souvenirs                               leaf, stamp, 4 polaroids on grey
Output: public/images/hero-ladakh/*.webp|avif + src/components/hero/ladakh/assets.json
The cat and the spirit reuse the forest hero files in public/images/hero/.

Run with the venv from hero-assets.py:
  .local/venv/bin/python scripts/hero-ladakh-assets.py [--src DIR] [--preview] [--only key]
"""
import importlib.util
import json
import sys
from pathlib import Path

import cv2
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


def main():
    if want("sky-day"):
        H.export("sky-day", H.inpaint_wm(H.load("sky-day-peaks")), None, SKY_W, quality=74, avif_quality=42)
    if want("sky-night"):
        H.export("sky-night", H.inpaint_wm(H.load("sky-night-peaks")), None, SKY_W, quality=72, avif_quality=40)
    if want("hills"):
        rgb, a = keyed("hills-magenta")
        H.export("hills", rgb, a, (640, 960, 1280, 1920, 2560), quality=74)
    if want("lake"):
        rgb, a = keyed("lake-magenta")
        H.export("lake", rgb, a, (640, 960, 1280, 1920, 2560), quality=76)
    if want("foreground"):
        rgb = H.inpaint_wm(H.load("foreground-magenta"))
        a = H.magenta_key(rgb)
        a = H.keep_components(a, dilate=3, keep="largest", min_frac=0.0005)
        a = H.erode_alpha(a, 1)
        H.export("foreground", H.unmix_despill(rgb, a), a, (640, 960, 1280, 1920, 2560), quality=76)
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
    if want("bike"):
        # rembg finds the silhouette; the flat grey between the spokes / under
        # the frame is cut with a distance-to-background key so wheels read open
        rgb, a = H.cutout("bike-himalayan")
        bg = np.median(np.concatenate([rgb[:40].reshape(-1, 3), rgb[:, :40].reshape(-1, 3)]), axis=0)
        d = np.abs(rgb - bg).max(-1)
        key = np.clip((d - 7) / 16, 0, 1)
        key = np.maximum(key, ndi.binary_erosion(key > 0.5, iterations=1).astype(np.float32))
        a = np.minimum(a, cv2.GaussianBlur(key, (0, 0), 0.7))
        a = H.keep_components(a, dilate=10, keep="largest")
        H.export("bike", H.defringe_grey(rgb, a, tuple(bg)), a, (320, 480, 720, 1080), quality=82)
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
