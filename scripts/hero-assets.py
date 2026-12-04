#!/usr/bin/env python3
"""Build the layered homepage hero assets.

Source PNGs (2752x1536, Gemini) live in .local/assets-src/ (not committed).
Output: public/images/hero/*.webp + src/components/hero/heroAssets.json

Run (rembg needs its own venv):
  uv venv -p 3.11 .local/venv
  VIRTUAL_ENV=.local/venv uv pip install "rembg[cpu]" pillow numpy scipy opencv-python-headless
  .local/venv/bin/python scripts/hero-assets.py            # all
  .local/venv/bin/python scripts/hero-assets.py --preview  # also write .local/tmp/cut-*.png
  .local/venv/bin/python scripts/hero-assets.py --only dragon  # just one layer (dragon | sky-night)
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


def unmix_despill(rgb, a, edge_px=4, allow=25.0, b_factor=0.85, clamp_green=False):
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
    spill = np.clip(np.minimum(r, b) - g - allow, 0, None)  # allow a little lavender
    r2, b2 = r - spill, b - spill * b_factor
    if clamp_green:  # foliage: edge pixels may not be redder/bluer than green
        r2, b2 = np.minimum(r2, g * 1.08), np.minimum(b2, g)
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


def fill_small_holes(m, max_area):
    holes = ndi.binary_fill_holes(m) & ~m
    lab, n = ndi.label(holes)
    if n == 0:
        return m
    sz = ndi.sum(holes, lab, range(1, n + 1))
    return m | np.isin(lab, [i + 1 for i, s in enumerate(sz) if s < max_area])


def cat_mask(rgb, a):
    """The cat is blue-black (hue ~212deg), its log is brown/moss (~30deg)."""
    hsv = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    h, s, v = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    cat = (a > 0.3) & (v < 0.62) & (((h > 150) & (h < 290)) | (s < 0.07))
    ears = (a > 0.3) & ((h > 290) | (h < 15)) & (v < 0.78) & (s > 0.08)
    cat = ndi.binary_opening(cat, iterations=2)
    cat = fill_small_holes(cat | (ears & ndi.binary_dilation(cat, iterations=25)), 8000)
    lab, n = ndi.label(cat)
    sz = ndi.sum(cat, lab, range(1, n + 1))
    cat = lab == (np.argmax(sz) + 1)
    cat = ndi.binary_closing(cat, iterations=2)
    return fill_small_holes(cat, 8000)


# ---------------------------------------------------------------- export
def bbox(a, pad=4, thresh=0.02):
    ys, xs = np.where(a > thresh)
    return (max(xs.min() - pad, 0), max(ys.min() - pad, 0),
            min(xs.max() + pad + 1, a.shape[1]), min(ys.max() + pad + 1, a.shape[0]))


manifest = {"frame": [W, H], "layers": {}}


def export(key, rgb, a=None, widths=(), box=None, quality=78, alpha_quality=80, avif_quality=None):
    """Write <key>-<w>.webp and <key>-<w>.avif for each width."""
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
        pa = OUT / f"{key}-{w}.avif"
        r.save(pa, "AVIF", quality=avif_quality or max(quality - 30, 35), speed=4)
        files[w] = pa.stat().st_size
    manifest["layers"][key] = {
        "box": [int(x0), int(y0), int(x1 - x0), int(y1 - y0)],
        "widths": sorted(files),
        "bytes": files,
    }
    print(f"{key:12s} box={box} avif " + " ".join(f"{w}:{s // 1024}K" for w, s in files.items()))
    return im


def build_sky_night():
    """Night version of L1 (same framing): stars + moonlit clouds. Opaque."""
    night = inpaint_wm(load("sky-night"))
    export("sky-night", night, None, (640, 960, 1280, 1920, 2560), quality=72, avif_quality=40)


def build_dragon():
    """Straight, horizontal dragon on flat grey; head faces RIGHT (snout x≈2630).
    Drop the small smoke puffs under the paws (separate components) and the
    Gemini watermark (masked in cutout())."""
    rgb, a = cutout("dragon-straight")
    # puffs are near-white, low-saturation blobs below the belly
    hsv = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    puff = (hsv[..., 1] < 22) & (hsv[..., 2] > 200) & (np.arange(H)[:, None] > 880)
    puff = ndi.binary_dilation(puff, iterations=3)
    a = np.where(puff, 0.0, a)
    a = keep_components(a, dilate=6, keep="largest")
    export("dragon", defringe_grey(rgb, a), a, (320, 480, 720), quality=80)


ONLY = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    builders = {"dragon": build_dragon, "sky-night": build_sky_night}
    if ONLY in builders:  # rebuild one layer, keep the rest of the manifest
        manifest["layers"] = json.loads(MANIFEST.read_text())["layers"]
        for f in [*OUT.glob(f"{ONLY}-*.webp"), *OUT.glob(f"{ONLY}-*.avif")]:
            f.unlink()
        builders[ONLY]()
        MANIFEST.write_text(json.dumps(manifest, indent=2))
        print("manifest ->", MANIFEST.relative_to(ROOT))
        return
    for f in [*OUT.glob("*.webp"), *OUT.glob("*.avif")]:
        f.unlink()

    # L1 sky + far mountains (opaque)
    sky = inpaint_wm(load("L1-sky-mountains"))
    export("sky", sky, None, (640, 960, 1280, 1920, 2560), quality=72, avif_quality=40)
    build_sky_night()

    # Loose cloud puffs cut from the sky, drawn in front of the dragon.
    for key, (x0, y0, x1, y1) in {"cloud-a": (0, 300, 1250, 900)}.items():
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
    # Soften cliffs in the detected ridge: the top edge may only rise gradually
    # (a jump straight up becomes a slope).
    solid = a > 0.5
    top = np.where(solid.any(0), solid.argmax(0), H).astype(np.float32)
    # Limit how steeply the ridge may rise (both directions) right of the pine
    # forest, so a plateau ending in a vertical drop becomes a slope.
    ts = top.copy()
    k = 1.6
    for x in range(1001, W):
        ts[x] = max(ts[x], ts[x - 1] - k)
    for x in range(W - 2, 999, -1):
        ts[x] = max(ts[x], ts[x + 1] - k)
    # Round the corners the limiter leaves (a gaussian lowers sharp peaks).
    sm = ndi.gaussian_filter1d(ts, 28)
    ts[1000:] = np.maximum(ts[1000:], sm[1000:])
    yy = np.arange(H)[:, None]
    a = a * np.clip((yy - np.maximum(top, ts)[None, :] + 2) / 3, 0, 1)
    rgb = unmix_despill(src, np.clip(a * 1.0, 0, 1))
    a = erode_alpha(a, 3)  # drop the despilled (greenish) rim along the ridge
    export("hills", rgb, a, (800, 1280, 1920, 2560), quality=72)

    # L3 wisteria tree
    src = load("L3-wisteria-tree-magenta")
    a = magenta_key(src)
    a = keep_components(a, dilate=22, keep="largest")
    a *= 1 - wm_mask(a.shape) / 255
    rgb = unmix_despill(src, a)
    a = erode_alpha(a, 1)
    # The canopy touches the source's top edge; the layout pushes that edge
    # above the stage instead of fading it.
    export("tree", rgb, a, (480, 640, 960, 1400, 2000), quality=74)

    # L4 foreground grass
    src = inpaint_wm(load("L4-grass-magenta"))
    a = magenta_key(src)
    # Drop the stray wisteria clump floating above the grass.
    hsv = cv2.cvtColor(src.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    # Clear its blossoms (purple) and twigs (brown/dark) inside the clump's
    # box; the remaining leaves float free and keep_components drops them.
    hue, sat, val = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    clump = ((hue > 230) & (sat > 0.15)) | ((hue < 50) & (val < 0.6)) | (val < 0.3)
    box = np.zeros_like(clump)
    box[:676, 1500:2250] = True
    clump = ndi.binary_dilation(clump & box, iterations=5) & box
    a = a * ~clump
    a = keep_components(a, dilate=1, keep="bottom")
    # Grass has no lavender near its top edge: despill harder and deeper there.
    rgb = unmix_despill(src, a, edge_px=14, allow=0, b_factor=1.0, clamp_green=True)
    a = erode_alpha(a, 2)
    export("grass", rgb, a, (800, 1280, 1920, 2560), quality=72)

    # Characters (grey backgrounds)
    for key, name, widths in [
        ("girl", "girl-drawing", (180, 300, 440)),
        ("pup", "cloud-pup", (120, 200, 300)),
        ("spirit", "spirit-wood-mask", (60, 100, 150)),
    ]:
        rgb, a = cutout(name)
        export(key, defringe_grey(rgb, a), a, widths, quality=80)

    build_dragon()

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
    # Drop the cat's own log: keep the blue-black cat (+ pink ears), one shared
    # mask for both frames so they stay pixel-aligned.
    m = cat_mask(rgb_o, a_o) | cat_mask(rgb_c, a_c)
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8)
    a_o, a_c = a_o * m, a_c * m
    box = bbox(np.maximum(a_o, a_c))
    export("cat-open", defringe_grey(rgb_o, a_o), a_o, (120, 200, 300), box=box, quality=80)
    export("cat-closed", defringe_grey(rgb_c, a_c), a_c, (120, 200, 300), box=box, quality=80)

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, indent=2))
    print("manifest ->", MANIFEST.relative_to(ROOT))


if __name__ == "__main__":
    main()
