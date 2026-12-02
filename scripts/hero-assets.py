#!/usr/bin/env python3
"""Build the layered homepage hero assets.

Source PNGs (2752x1536, Gemini) live in .local/assets-src/ (not committed).
Output: public/images/hero/*.webp + src/components/hero/heroAssets.json

Run (rembg needs its own venv):
  uv venv -p 3.11 .local/venv
  VIRTUAL_ENV=.local/venv uv pip install "rembg[cpu]" pillow numpy scipy opencv-python-headless
  .local/venv/bin/python scripts/hero-assets.py            # all
  .local/venv/bin/python scripts/hero-assets.py --preview  # also write .local/tmp/cut-*.png
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / ".local/assets-src"
OUT = ROOT / "public/images/hero"
TMP = ROOT / ".local/tmp"
MANIFEST = ROOT / "src/components/hero/heroAssets.json"
PREVIEW = "--preview" in sys.argv

W, H = 2752, 1536
# Gemini "sparkle" watermark, bottom-right.
WM_CENTER, WM_R = (2652, 1424), 62


def load(name):
    return np.asarray(Image.open(SRC / f"{name}.png").convert("RGB")).astype(np.float32)


def wm_mask(shape):
    m = np.zeros(shape[:2], np.uint8)
    cv2.circle(m, WM_CENTER, WM_R, 255, -1)
    return m


def inpaint_wm(rgb):
    out = cv2.inpaint(rgb.clip(0, 255).astype(np.uint8), wm_mask(rgb.shape), 9, cv2.INPAINT_TELEA)
    return out.astype(np.float32)


# ---------------------------------------------------------------- chroma key
MAGENTA = np.array([255.0, 0.0, 255.0])


def magenta_key(rgb, lo=70.0, hi=190.0):
    """Alpha from 'magenta-ness' = min(R,B) - G, then unmix + despill."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mag = np.minimum(r, b) - g
    # Wisteria lavender is ~30-60, pure key ~255.
    a = 1.0 - np.clip((mag - lo) / (hi - lo), 0, 1)
    return a


def unmix_despill(rgb, a, edge_px=4):
    """Remove the magenta contribution from semi-transparent pixels and
    pull residual pink out of pixels near the edge."""
    a3 = np.maximum(a, 1e-3)[..., None]
    col = (rgb - (1 - a)[..., None] * MAGENTA) / a3
    col = np.where(a[..., None] > 0.02, col, rgb)
    col = col.clip(0, 255)
    # Edge band: pixels within edge_px of transparency.
    solid = a > 0.5
    near = solid & ~ndi.binary_erosion(solid, iterations=edge_px)
    near |= (a > 0.02) & (a < 0.98)
    r, g, b = col[..., 0], col[..., 1], col[..., 2]
    spill = np.clip(np.minimum(r, b) - g - 25, 0, None)  # allow a little lavender
    r2, b2 = r - spill, b - spill * 0.85
    col[..., 0] = np.where(near, r2, r)
    col[..., 2] = np.where(near, b2, b)
    return col.clip(0, 255)


def keep_components(a, thresh=0.5, dilate=18, keep="largest", min_frac=0.0):
    m = ndi.binary_dilation(a > thresh, iterations=dilate)
    lab, n = ndi.label(m)
    if n == 0:
        return a
    sizes = ndi.sum(m, lab, range(1, n + 1))
    if keep == "largest":
        keepset = {int(np.argmax(sizes)) + 1}
    else:  # all touching the bottom edge
        keepset = set(np.unique(lab[-1][lab[-1] > 0]).tolist())
    keepset |= {i + 1 for i, s in enumerate(sizes) if s >= min_frac * m.size and min_frac > 0}
    return a * np.isin(lab, list(keepset))


def erode_alpha(a, px=1):
    if px <= 0:
        return a
    return np.minimum(a, ndi.grey_erosion(a, size=(2 * px + 1, 2 * px + 1)))


# ---------------------------------------------------------------- hills (L2)
def hills_alpha(rgb):
    """The hills source is a full scene with a magenta band at the horizon.
    Per-pixel: keep green/dark pixels below a safe line, connected to the
    bottom edge; opening removes thin stray bits (cat tail, tree trunks)."""
    hsv = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    hue, sat, val = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    green = ((hue > 55) & (hue < 175) & (sat > 0.15)) | (val < 0.25)
    green &= magenta_key(rgb) > 0.5
    h, w = green.shape
    yy = np.arange(h)[:, None]
    green &= yy >= int(0.50 * h)
    green = ndi.binary_closing(green, iterations=2)
    green = ndi.binary_opening(green, iterations=5)
    green = ndi.binary_fill_holes(green)
    lab, _ = ndi.label(green)
    green = np.isin(lab, np.unique(lab[h - 12][lab[h - 12] > 0]))
    green[h - 12:] = True
    a = green.astype(np.float32) * magenta_key(rgb, 60, 160)
    a = cv2.GaussianBlur(a, (0, 0), 1.0)
    return a, 0


# ---------------------------------------------------------------- rembg
_sessions = {}


def cutout(name, model="isnet-anime"):
    from rembg import new_session, remove

    if model not in _sessions:
        _sessions[model] = new_session(model)
    im = Image.open(SRC / f"{name}.png").convert("RGB")
    res = remove(im, session=_sessions[model], post_process_mask=True)
    arr = np.asarray(res).astype(np.float32)
    rgb, a = arr[..., :3], arr[..., 3] / 255
    a = a * (1 - wm_mask(a.shape) / 255)
    return np.asarray(im).astype(np.float32), a


def defringe_grey(rgb, a, grey=(205, 205, 205)):
    """Unmix the light grey background from soft edges."""
    g = np.array(grey, np.float32)
    a3 = np.maximum(a, 1e-3)[..., None]
    col = (rgb - (1 - a)[..., None] * g) / a3
    return np.where((a[..., None] > 0.05) & (a[..., None] < 0.97), col, rgb).clip(0, 255)


# ---------------------------------------------------------------- export
def bbox(a, pad=4, thresh=0.02):
    ys, xs = np.where(a > thresh)
    return (max(xs.min() - pad, 0), max(ys.min() - pad, 0),
            min(xs.max() + pad + 1, a.shape[1]), min(ys.max() + pad + 1, a.shape[0]))


manifest = {"frame": [W, H], "layers": {}}


def export(key, rgb, a=None, widths=(), box=None, quality=78, alpha_quality=80):
    if box is None:
        box = bbox(a) if a is not None else (0, 0, W, H)
    x0, y0, x1, y1 = box
    rgb_c = rgb[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    if a is not None:
        a_c = (a[y0:y1, x0:x1].clip(0, 1) * 255).astype(np.uint8)
        im = Image.fromarray(np.dstack([rgb_c, a_c]), "RGBA")
    else:
        im = Image.fromarray(rgb_c, "RGB")
    if PREVIEW:
        TMP.mkdir(parents=True, exist_ok=True)
        im.save(TMP / f"cut-{key}.png")
    cw, ch = im.size
    files = {}
    for w in widths:
        w = min(w, cw)
        r = im.resize((w, round(ch * w / cw)), Image.LANCZOS)
        p = OUT / f"{key}-{w}.webp"
        kw = dict(quality=quality, method=6)
        if a is not None:
            kw["alpha_quality"] = alpha_quality
        r.save(p, "WEBP", **kw)
        files[w] = p.stat().st_size
    manifest["layers"][key] = {
        "box": [int(x0), int(y0), int(x1 - x0), int(y1 - y0)],
        "widths": sorted(files),
        "bytes": files,
    }
    print(f"{key:12s} box={box} " + " ".join(f"{w}:{s // 1024}K" for w, s in files.items()))
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.webp"):
        f.unlink()

    # L1 sky + far mountains (opaque)
    sky = inpaint_wm(load("L1-sky-mountains"))
    export("sky", sky, None, (1280, 1920, 2560), quality=72)

    # Loose cloud puffs cut from the sky, drawn in front of the dragon.
    for key, (x0, y0, x1, y1) in {"cloud-a": (0, 300, 1250, 900), "cloud-b": (1850, 140, 2752, 880)}.items():
        reg = sky[y0:y1, x0:x1]
        mn, mx = reg.min(axis=2), reg.max(axis=2)
        # white-ish AND bright; excludes the pale blue haze above the mountains
        a = np.clip((mn / np.maximum(mx, 1) - 0.78) / 0.12, 0, 1) * np.clip((mn - 130) / 60, 0, 1)
        hh, ww = a.shape
        ry = (np.arange(hh)[:, None] - hh / 2) / (hh / 2)
        rx = (np.arange(ww)[None, :] - ww / 2) / (ww / 2)
        a = a * np.clip((1 - np.sqrt(rx**2 + ry**2)) / 0.45, 0, 1)  # radial falloff
        a = cv2.GaussianBlur(a, (0, 0), 1.5)
        full_a = np.zeros((H, W), np.float32)
        full_a[y0:y1, x0:x1] = a
        export(key, sky, full_a, (480, 720), quality=72)

    # L2 hills
    src = load("L2-hills-scene-magenta-band")
    src = inpaint_wm(src)
    a, _ = hills_alpha(src)
    # The old tree left a hole in the hills: fill everything below each
    # column's top edge and inpaint the hole so nothing shows through.
    solid = a > 0.5
    below = np.maximum.accumulate(solid, axis=0)
    hole = (below & ~solid).astype(np.uint8) * 255
    hole = cv2.dilate(hole, np.ones((5, 5), np.uint8))
    small = cv2.resize(src.astype(np.uint8), (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    hs = cv2.resize(hole, (W // 4, H // 4), interpolation=cv2.INTER_NEAREST)
    fill = cv2.resize(cv2.inpaint(small, hs, 12, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC)
    src = np.where(hole[..., None] > 0, fill.astype(np.float32), src)
    a = np.where(below, np.maximum(a, 1.0), a)
    rgb = unmix_despill(src, np.clip(a * 1.0, 0, 1))
    export("hills", rgb, a, (1280, 1920, 2560), quality=72)

    # L3 wisteria tree
    src = load("L3-wisteria-tree-magenta")
    a = magenta_key(src)
    a = keep_components(a, dilate=22, keep="largest")
    a *= 1 - wm_mask(a.shape) / 255
    rgb = unmix_despill(src, a)
    a = erode_alpha(a, 1)
    # Source canopy touches the top edge: fade it so there is no hard cut.
    a *= np.clip(np.arange(H)[:, None] / 260, 0, 1) ** 1.5
    a *= np.clip((1440 - np.arange(H)[:, None]) / 110, 0, 1)  # soft ground edge
    export("tree", rgb, a, (800, 1200, 1600), quality=76)

    # L4 foreground grass
    src = inpaint_wm(load("L4-grass-magenta"))
    a = magenta_key(src)
    # Drop the stray wisteria clump floating above the grass.
    hsv = cv2.cvtColor(src.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    stray = ((hsv[..., 0] * 2 > 230) & (hsv[..., 1] > 40)) | (hsv[..., 2] < 80)
    stray = ndi.binary_dilation(stray, iterations=6)
    stray[720:] = False
    stray[:, :1450] = False
    a = a * ~stray
    a = keep_components(a, dilate=2, keep="bottom")
    rgb = unmix_despill(src, a)
    a = erode_alpha(a, 1)
    export("grass", rgb, a, (1280, 1920, 2560), quality=72)

    # Characters (grey backgrounds)
    for key, name, widths in [
        ("girl", "girl-drawing", (360, 540)),
        ("pup", "cloud-pup", (240, 360)),
        ("spirit", "spirit-wood-mask", (200, 300)),
    ]:
        rgb, a = cutout(name)
        export(key, defringe_grey(rgb, a), a, widths, quality=80)

    # Dragon: the source is in a landscape; cut it and fade the lower body
    # (it's meant to drift between clouds anyway).
    rgb, a = cutout("dragon-in-scene", "isnet-general-use")
    yy = np.arange(H)[:, None] / H
    # Fill belly holes rembg left, but not real background (grey) gaps.
    m = a > 0.5
    holes, n = ndi.label(ndi.binary_fill_holes(m) & ~m)
    hsv = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    for i in range(1, n + 1):
        h_ = holes == i
        if hsv[..., 1][h_].mean() > 25:  # coloured (cream belly), not grey bg
            a = np.where(h_, 1.0, a)
    fade = np.clip((0.64 - yy) / 0.14, 0, 1)  # fade lower body into cloud
    a = a * fade
    a = keep_components(a, dilate=10, keep="largest")
    export("dragon", rgb, a, (320, 480), quality=80)

    # Cat: two frames, same crop.
    rgb_o, a_o = cutout("cat-eyes-open")
    rgb_c, a_c = cutout("cat-eyes-closed")
    # Align closed frame onto open frame (Gemini edits can shift a few px).
    go = cv2.cvtColor(rgb_o.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    gc = cv2.cvtColor(rgb_c.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    (dx, dy), resp = cv2.phaseCorrelate(gc, go)
    print(f"cat frame offset dx={dx:.2f} dy={dy:.2f} (resp {resp:.2f})")
    M = np.float32([[1, 0, dx], [0, 1, dy]])
    rgb_c = cv2.warpAffine(rgb_c, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
    a_c = cv2.warpAffine(a_c, M, (W, H))
    box = bbox(np.maximum(a_o, a_c))
    export("cat-open", defringe_grey(rgb_o, a_o), a_o, (240, 360), box=box, quality=80)
    export("cat-closed", defringe_grey(rgb_c, a_c), a_c, (240, 360), box=box, quality=80)

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, indent=2))
    print("manifest ->", MANIFEST.relative_to(ROOT))


if __name__ == "__main__":
    main()
