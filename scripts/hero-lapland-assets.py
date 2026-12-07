#!/usr/bin/env python3
"""Build the Lapland (Christmas theme) hero assets.

Sources (2752x1536 Gemini PNGs on flat magenta #FF00FF, not committed):
  .local/assets-src/lapland/   (see the list in CLAUDE.md, "Christmas theme")
Output: public/images/lapland/<key>-<w>.webp + src/themes/lapland/hero/assets.json

The keying helpers are copies of scripts/hero-assets.py on the hero branches
(magenta key -> unmix + despill, keep the largest connected component(s),
Gemini sparkle watermark masked bottom-right).

Run with the shared venv (opencv-python, pillow, numpy, scipy):
  ../venv/bin/python scripts/hero-lapland-assets.py [--src DIR] [--only key] [--preview]
(from a worktree in .local/; from the main checkout use .local/venv/bin/python)
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[sys.argv.index("--src") + 1]) if "--src" in sys.argv else ROOT.parent / "assets-src/lapland"
if not SRC.exists():
    SRC = ROOT / ".local/assets-src/lapland"
OUT = ROOT / "public/images/lapland"
OUT.mkdir(parents=True, exist_ok=True)
TMP = ROOT / ".local/tmp"
TMP.mkdir(parents=True, exist_ok=True)
MANIFEST = ROOT / "src/themes/lapland/hero/assets.json"
ONLY = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
PREVIEW = "--preview" in sys.argv
W, H = 2752, 1536
WM_CENTER, WM_R = (2652, 1424), 70
MAGENTA = np.array([255.0, 0.0, 255.0])

manifest = json.loads(MANIFEST.read_text()) if (ONLY and MANIFEST.exists()) else {"frame": [W, H], "layers": {}}


def want(k):
    return ONLY is None or ONLY == k


def load(name):
    return np.asarray(Image.open(SRC / f"{name}.png").convert("RGB")).astype(np.float32)


def wm_mask(shape):
    m = np.zeros(shape[:2], np.uint8)
    cv2.circle(m, WM_CENTER, WM_R, 255, -1)
    return m


def inpaint_wm(rgb):
    return cv2.inpaint(rgb.clip(0, 255).astype(np.uint8), wm_mask(rgb.shape), 9, cv2.INPAINT_TELEA).astype(np.float32)


def magenta_key(rgb, lo=60.0, hi=180.0):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mag = np.minimum(r, b) - g
    return 1.0 - np.clip((mag - lo) / (hi - lo), 0, 1)


def unmix_despill(rgb, a, edge_px=4, allow=8.0):
    a3 = np.maximum(a, 1e-3)[..., None]
    col = (rgb - (1 - a)[..., None] * MAGENTA) / a3
    col = np.where(a[..., None] > 0.02, col, rgb).clip(0, 255)
    solid = a > 0.5
    near = (solid & ~ndi.binary_erosion(solid, iterations=edge_px)) | ((a > 0.02) & (a < 0.98))
    r, g, b = col[..., 0], col[..., 1], col[..., 2]
    spill = np.clip(np.minimum(r, b) - g - allow, 0, None)
    col[..., 0] = np.where(near, r - spill, r)
    col[..., 2] = np.where(near, b - spill * 0.85, b)
    return col.clip(0, 255)


def keep_components(a, thresh=0.5, dilate=6, n_keep=1, min_frac=0.0, grow=0):
    """Keep the n biggest blobs of (alpha > thresh), dilated by `dilate` before
    labelling (joins nearby bits); `grow` instead labels tight blobs and only
    grows the kept mask afterwards (drops detached strays close to the body)."""
    if grow:
        lab, n = ndi.label(a > thresh)
        if n == 0:
            return a
        sizes = ndi.sum(a > thresh, lab, range(1, n + 1))
        keep = [int(i) + 1 for i in np.argsort(sizes)[::-1][:n_keep]]
        return a * ndi.binary_dilation(np.isin(lab, keep), iterations=grow)
    m = ndi.binary_dilation(a > thresh, iterations=dilate)
    lab, n = ndi.label(m)
    if n == 0:
        return a
    sizes = ndi.sum(m, lab, range(1, n + 1))
    order = list(np.argsort(sizes)[::-1])
    keep = {int(i) + 1 for i in order[:n_keep]}
    keep |= {i + 1 for i, s in enumerate(sizes) if min_frac > 0 and s >= min_frac * m.size}
    return a * np.isin(lab, list(keep))


def erode_alpha(a, px=1):
    return np.minimum(a, ndi.grey_erosion(a, size=(2 * px + 1, 2 * px + 1))) if px > 0 else a


def despill_light(col, a, lum_min=150.0):
    """Pale semi-transparent bits (steam, breath, snow spray) keep a pink cast
    after unmixing: neutralise magenta in light pixels anywhere in the sprite
    (dark hat stripes / red wool are untouched)."""
    r, g, b = col[..., 0], col[..., 1], col[..., 2]
    lum = col.mean(-1)
    spill = np.clip(np.minimum(r, b) - g - 4, 0, None) * np.clip((lum - lum_min) / 40, 0, 1)
    out = col.copy()
    out[..., 0] = r - spill
    out[..., 2] = b - spill * 0.8
    return out.clip(0, 255)


def keyed(name, n_keep=1, dilate=6, min_frac=0.0, erode=1, rgb=None, band=False, grow=0, light=True):
    """band: layer reaching the bottom-right corner -> inpaint the watermark instead of cutting it out."""
    rgb = load(name) if rgb is None else rgb
    if band:
        rgb = inpaint_wm(rgb)
        a = magenta_key(rgb)
    else:
        a = magenta_key(rgb) * (1 - wm_mask(rgb.shape) / 255)
    a = keep_components(a, dilate=dilate, n_keep=n_keep, min_frac=min_frac, grow=grow)
    a = erode_alpha(a, erode)
    col = unmix_despill(rgb, a)
    return (despill_light(col, a) if light else col), a


def bbox(a, pad=4, thresh=0.02):
    ys, xs = np.where(a > thresh)
    return (int(max(xs.min() - pad, 0)), int(max(ys.min() - pad, 0)),
            int(min(xs.max() + pad + 1, a.shape[1])), int(min(ys.max() + pad + 1, a.shape[0])))



def erase_regions(rgb, a, box, regions):
    """Paint out baked-in smoke/steam: regions are (u0, v0, u1, v1, mode) in the crop box's uv;
    mode 'grey' only removes low-saturation light pixels (steam), 'all' removes everything (detached wisps)."""
    from PIL import ImageFilter
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    m = np.zeros(a.shape, np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    # steam: light, low saturation and neutral-to-bluish (the cream jacket is warm: b well below r)
    grey = ((mx - mn) < 48) & (b >= r - 8) & ((r + g + b) / 3 > 100)
    # thin: far from the thick body (morphological opening of the alpha), i.e. detached wisps/tails
    # soft: semi-transparent paint (steam/smoke); jacket, hair and outlines are opaque
    soft = a < 0.93
    A = Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8))
    def thin(k):
        core = A.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.MaxFilter(25))
        return np.asarray(core, np.float32) < 128
    for u0, v0, u1, v1, mode in regions:
        sl = (slice(y0 + int(v0 * h), y0 + int(v1 * h)), slice(x0 + int(u0 * w), x0 + int(u1 * w)))
        if mode.startswith('round'):  # round off a cut edge: keep only the opened (smoothed) silhouette
            k = int(mode.split(':')[1])
            op = np.asarray(A.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k)), np.float32) / 255
            frac = 1 - np.minimum(1, op / np.maximum(a, 1e-3))
            m[sl] = np.maximum(m[sl], frac[sl])
            continue
        sel = grey if mode == 'grey' else soft if mode == 'soft' else thin(int(mode.split(':')[1])) if mode.startswith('thin') else np.ones_like(soft)
        m[sl] = np.maximum(m[sl], sel[sl])
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 255
    return a * (1 - m)


def export(key, rgb, a=None, widths=(), box=None, quality=80, extra=None):
    if box is None:
        box = bbox(a) if a is not None else (0, 0, rgb.shape[1], rgb.shape[0])
    x0, y0, x1, y1 = box
    rgb_c = rgb[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    if a is not None:
        im = Image.fromarray(np.dstack([rgb_c, (a[y0:y1, x0:x1].clip(0, 1) * 255).astype(np.uint8)]), "RGBA")
    else:
        im = Image.fromarray(rgb_c, "RGB")
    if PREVIEW or True:
        im.save(TMP / f"cut-{key}.png")
    cw, ch = im.size
    files = {}
    for w in widths:
        w = min(w, cw)
        r = im.resize((w, round(ch * w / cw)), Image.LANCZOS)
        p = OUT / f"{key}-{w}.webp"
        kw = dict(quality=quality, method=6)
        if a is not None:
            kw["alpha_quality"] = 85
        r.save(p, "WEBP", **kw)
        files[w] = p.stat().st_size
    manifest["layers"][key] = {"box": [x0, y0, x1 - x0, y1 - y0], "widths": sorted(files), "bytes": files, **(extra or {})}
    print(f"{key:18s} box={box} " + " ".join(f"{w}:{s // 1024}K" for w, s in files.items()))
    return im


BAND = (640, 960, 1440, 2048)
SPRITE = (240, 360, 540, 720)


def build_skies():
    for k in ("sky-day", "sky-night"):
        if want(k):
            rgb = inpaint_wm(load(k))
            export(k, rgb, None, (960, 1920), quality=74)


def build_bands():
    for k in ("fells", "forest-far", "lake", "spruce-near", "snowbank"):
        if not want(k):
            continue
        # bands may have several pieces (two spruces, lake shore bits)
        rgb, a = keyed(k, n_keep=2 if k == "spruce-near" else 1, dilate=3, min_frac=0.01, band=True)
        extra = None
        if k == "lake":
            # ice mask (blue-grey, more saturated than snow) for the aurora reflection, in the layer's alpha box
            hsv = cv2.cvtColor(rgb.clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
            ice = (hsv[..., 0] > 90) & (hsv[..., 0] < 125) & (hsv[..., 1] > 30) & (hsv[..., 2] < 225) & (a > 0.5)
            ice = ndi.binary_opening(ice, iterations=2)
            lab, n = ndi.label(ndi.binary_closing(ice, iterations=6))
            if n:
                sz = ndi.sum(ice, lab, range(1, n + 1))
                ice = lab == (np.argmax(sz) + 1)
                ice = ndi.binary_fill_holes(ice)
            ys, xs = np.where(ice)
            print("ice rows", ys.min(), ys.max(), "cols", xs.min(), xs.max())
            box = bbox(a)
            m = cv2.GaussianBlur(ice.astype(np.float32), (0, 0), 3)
            x0, y0, x1, y1 = box
            Image.fromarray((m[y0:y1, x0:x1] * 255).astype(np.uint8), "L").resize(((x1 - x0) // 4, (y1 - y0) // 4), Image.LANCZOS).save(OUT / "lake-ice.png", optimize=True)
            export(k, rgb, a, BAND, box=box, quality=68)
            continue
        if k == "forest-far":
            # the mist wall has a hard keyed top: feather it (and the treetips) vertically
            soft = cv2.GaussianBlur(a.astype(np.float32), (0, 0), sigmaX=2, sigmaY=22)
            a = a * np.clip(soft * 1.25, 0, 1)
        if k == "spruce-near":  # two trees at the frame edges -> separate sprites
            cols = np.where((a > 0.5).any(0))[0]
            gap = cols[np.argmax(np.diff(cols))]
            for kk, (x0, x1) in (("spruce-l", (0, gap + 2)), ("spruce-r", (cols[np.argmax(np.diff(cols)) + 1] - 2, W))):
                ai = a.copy(); ai[:, :x0] = 0; ai[:, x1:] = 0
                export(kk, rgb, ai, (360, 540, 800, 1100), quality=58)
            continue
        export(k, rgb, a, BAND, quality=68, extra=extra)


def build_cabin():
    if not (want("cabin") or want("cabin-dark")):
        return
    lit_rgb, a = keyed("cabin", dilate=3)
    dark_rgb, a2 = keyed("cabin-dark", dilate=3)
    (dx, dy), _ = cv2.phaseCorrelate((a2 > 0.5).astype(np.float32), (a > 0.5).astype(np.float32))
    print("cabin-dark shift", round(dx, 2), round(dy, 2))
    if abs(dx) > 0.5 or abs(dy) > 0.5:
        M = np.float32([[1, 0, -dx], [0, 1, -dy]])
        dark_rgb = cv2.warpAffine(dark_rgb, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
    a = np.maximum(a, 0)
    box = bbox(a)
    # light mask: warm & brighter in the lit painting than in the dark one
    lum = lambda c: c @ np.array([0.3, 0.55, 0.15])
    warm = lit_rgb[..., 0] - lit_rgb[..., 2]
    d = np.clip((lum(lit_rgb) - lum(dark_rgb) - 18) / 60, 0, 1) * np.clip((warm - 20) / 60, 0, 1) * (a > 0.5)
    d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), 1.2)
    lab, n = ndi.label(d > 0.25)
    sizes = ndi.sum(d > 0.25, lab, range(1, n + 1))
    big = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 3000])
    win = d * cv2.GaussianBlur(big.astype(np.float32), (0, 0), 3).clip(0, 1) * 1.4
    bulbs = d * (1 - big)
    # bulb id (for random twinkle phase) in B
    ids = np.zeros_like(d)
    for i in range(n):
        if sizes[i] <= 3000:
            ids[lab == i + 1] = ((i * 97) % 251) / 251.0 + 0.002
    ids = ndi.grey_dilation(ids, size=(5, 5))
    print("cabin windows px", int(big.sum()), "bulbs", int((sizes <= 3000).sum()))
    wl, wn = ndi.label(big)
    wins = sorted([[int(sl[1].start - box[0]), int(sl[0].start - box[1]), int(sl[1].stop - sl[1].start), int(sl[0].stop - sl[0].start)]
                   for sl in ndi.find_objects(wl)], key=lambda r: r[0])
    print("windows (in cabin box px)", wins)
    export("cabin", lit_rgb, a, SPRITE, box=box, quality=74, extra={"windows": wins})
    export("cabin-dark", dark_rgb, a, SPRITE, box=box, quality=74)
    x0, y0, x1, y1 = box
    mask = np.dstack([win.clip(0, 1), bulbs.clip(0, 1) * 1.5, ids]).clip(0, 1)[y0:y1, x0:x1]
    Image.fromarray((mask * 255).astype(np.uint8), "RGB").resize(((x1 - x0) // 2, (y1 - y0) // 2), Image.LANCZOS).save(OUT / "cabin-lights.png", optimize=True)


def build_props():
    if want("bench"):
        rgb, a = keyed("bench")
        export("bench", rgb, a, SPRITE, quality=82)
    if want("sled"):
        rgb, a = keyed("sled")
        # faces left in the source: flip so the curled front leads to the right like the ride frames
        rgb, a = rgb[:, ::-1].copy(), a[:, ::-1].copy()
        export("sled", rgb, a, (240, 480), quality=82)


def build_characters():
    if want("girl"):
        cut = {k: keyed(k, dilate=4) for k in ("girl-lapland", "girl-lapland-gaze")}
        boxes = [bbox(a) for _, a in cut.values()]
        box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        # the painted mug steam floats beside the mug; the engine draws steam from the rim instead
        steam = {"girl-lapland": [(0.36, 0.22, 0.53, 0.356, 'soft')], "girl-lapland-gaze": [(0.42, 0.36, 0.50, 0.468, 'soft')]}
        for k, (rgb, a) in cut.items():
            a = erase_regions(rgb, a, box, steam[k])
            export("girl" if k == "girl-lapland" else "girl-gaze", rgb, a, SPRITE, box=box, quality=76)
    boy = sorted(SRC.glob("poodle-boy*.png"))
    if want("poodle") and boy:
        # the owner's poodle is a boy (feedback 07/12 #4): new painting with a bow tie replaces the old one
        rgb, a = keyed(boy[0].stem, dilate=3)
        export("poodle", rgb, a, (240, 480), quality=84)
    elif want("poodle"):
        rgb, a = keyed("poodle-lapland", dilate=3)
        box = bbox(a)
        # cloud-pup smoke curls beside the head (read as breath): paint them out, keep the curly fur + flower
        a = erase_regions(rgb, a, box, [(0.0, 0.08, 0.178, 0.35, 'all'), (0.0, 0.05, 0.25, 0.36, 'thin:121'), (0.62, 0.22, 1.0, 0.46, 'thin:61')])
        a = erase_regions(rgb, a, box, [(0.0, 0.12, 0.24, 0.36, 'round:45')])
        export("poodle", rgb, a, (240, 480), box=box, quality=84)
    if want("cat"):
        rgb = load("cat-window")
        # grey band at the bottom: rows where most pixels are grey (not magenta, low saturation)
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        grey = (np.abs(r - g) < 20) & (np.abs(b - g) < 20) & (g > 120)
        band = np.where(grey.mean(1) > 0.6)[0]
        y_cut = int(band.min()) - 4 if len(band) else H
        print("cat band from", y_cut)
        a_all = magenta_key(rgb)
        a_all[y_cut - 30:] = np.minimum(a_all[y_cut - 30:], 0) if False else a_all[y_cut - 30:]
        a_all[y_cut:] = 0
        a_all *= 1 - wm_mask(rgb.shape) / 255
        a_all = np.where(grey & (np.arange(H)[:, None] > y_cut - 80), 0, a_all)
        cuts = {}
        for side, x0, x1 in (("cat-open", 0, W // 2), ("cat-closed", W // 2, W)):
            a = np.zeros_like(a_all)
            a[:, x0:x1] = a_all[:, x0:x1]
            a = keep_components(a, dilate=4)
            a = erode_alpha(a, 1)
            cuts[side] = (unmix_despill(rgb, a), a)
        # register the closed one onto the open one (same pose)
        bo, bc = bbox(cuts["cat-open"][1], 0), bbox(cuts["cat-closed"][1], 0)
        dx = (bc[0] - bo[0])
        dy = (bc[3] - bo[3])
        rc, ac = cuts["cat-closed"]
        M = np.float32([[1, 0, -dx], [0, 1, -dy]])
        rc, ac = cv2.warpAffine(rc, M, (W, H)), cv2.warpAffine(ac, M, (W, H))
        ro, ao = cuts["cat-open"]
        box = bbox(np.maximum(ao, ac))
        # faces right in the source; the sill is on the cabin's front-left window, cat looks left (toward the bench)
        for k, (c, al) in (("cat-open", (ro, ao)), ("cat-closed", (rc, ac))):
            c2, a2 = c[:, ::-1].copy(), al[:, ::-1].copy()
            bx = (W - box[2], box[1], W - box[0], box[3])
            export(k, c2, a2, (160, 320), box=bx, quality=84)


SPIRIT = {
    "spirit-sled": "spirit-sled",
    "spirit-wave": "spirit-sled-wave",
    "spirit-zoom": "spirit-sled-zoom",
    "spirit-flip": "spirit-sled-flip",
    "spirit-dust": "spirit-dust",
    "spirit-pull": "spirit-pull",
}


def build_spirit():
    if not want("spirit"):
        return
    for key, src in SPIRIT.items():
        if key == "spirit-flip":  # hat + snow puff are separate pieces near the body
            rgb, a = keyed(src, dilate=60)
        else:  # blurry stray sled fragment top-right on sled/wave: label tight, then grow
            rgb, a = keyed(src, grow=3)
        # anchor = bottom centre of the alpha (runners / feet on the snow), in source px
        ys, xs = np.where(a > 0.5)
        ay = ys.max()
        ax = xs[ys > ay - 40].mean()
        box = bbox(a)
        x0, y0, x1, y1 = box
        export(key, rgb, a, (180, 360), box=box, quality=84,
               extra={"anchor": [round((ax - x0) / (x1 - x0), 4), round((ay - y0) / (y1 - y0), 4)]})


def build_sleigh():
    """Santa's sleigh behind the dragon: day = asleep, night = awake tossing presents.
    Both share one crop box so they swap in place; `ring` is the harness ring (reins attach there).
    The present painted at the night sleigh's side is removed (the sleigh side under it is patched
    from the day painting, same composition); the engine draws the falling presents itself."""
    if not want("sleigh"):
        return
    from PIL import ImageFilter
    S, D = load("sleigh-santa-sleep"), load("sleigh-santa-drop")
    diff = np.abs(D.astype(np.float32) - S.astype(np.float32)).sum(2) > 60
    gm = np.zeros(diff.shape, bool)
    gm[1012:1232, 1335:1565] = diff[1012:1232, 1335:1565]
    gm = np.asarray(Image.fromarray(gm.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
    # night sleigh without the present
    Dp = D.astype(np.float32) * (1 - gm[..., None]) + S.astype(np.float32) * gm[..., None]
    cut = {"sleigh-sleep": keyed("sleigh-santa-sleep", rgb=S), "sleigh-drop": keyed("sleigh-santa-drop", rgb=Dp)}
    boxes = [bbox(a) for _, a in cut.values()]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    x0, y0, x1, y1 = box
    ring = [round((2045 - x0) / (x1 - x0), 4), round((810 - y0) / (y1 - y0), 4)]
    for k, (rgb, a) in cut.items():
        export(k, rgb, a, (240, 360, 540), box=box, quality=82, extra={"ring": ring})


def build_dragon_wear():
    """Santa hat, scarf loop and scarf tails for the dragon fly-by (owner-painted sheet `dragon-hat-scarf`).
    Each piece is keyed from its own region of the sheet (the sparkle watermark is masked by keyed())."""
    if not want("dragon-wear"):
        return
    src = load("dragon-hat-scarf")
    regions = {"dragon-hat": (300, 140, 1270, 720), "dragon-scarf-loop": (1580, 190, 2350, 700), "dragon-scarf-tails": (320, 740, 2260, 1450)}
    for key, (x0, y0, x1, y1) in regions.items():
        rgb = np.full_like(src, 0)
        rgb[..., 0] = 255; rgb[..., 2] = 255  # magenta everywhere outside the region
        rgb[y0:y1, x0:x1] = src[y0:y1, x0:x1]
        rgb, a = keyed("dragon-hat-scarf", rgb=rgb, dilate=8)
        export(key, rgb, a, (128, 256, 384), quality=84)


def keyed_region(src, region, n_keep=1, dilate=6, erode=1):
    """Key one region of a sheet: magenta everywhere else, largest component(s) only, no watermark
    circle (separate sparkles are dropped by keep_components because they don't touch the art)."""
    x0, y0, x1, y1 = region
    rgb = np.zeros_like(src)
    rgb[..., 0] = 255; rgb[..., 2] = 255
    rgb[y0:y1, x0:x1] = src[y0:y1, x0:x1]
    a = magenta_key(rgb)
    a = keep_components(a, dilate=dilate, n_keep=n_keep)
    a = erode_alpha(a, erode)
    col = unmix_despill(rgb, a)
    return despill_light(col, a), a


def build_reindeer():
    """Reindeer pair (owner sheet `reindeer-sheet`, all facing left): adult standing, the same adult
    grazing, a calf. The sparkle sits right next to the calf's hind hoof, so no watermark circle is cut:
    the calf is keyed as its own largest component and the detached sparkle falls away.
    Stand/graze share one crop size aligned on the hind hooves + rump (`reindeer-stand` / `reindeer-graze`
    swap in place); `foot` is the hoof line (v) and the body centre (u) for placement."""
    if not want("reindeer"):
        return
    src = load("reindeer-sheet")
    cuts = {
        "reindeer-stand": keyed_region(src, (100, 40, 1000, 1040)),
        "reindeer-graze": keyed_region(src, (1040, 520, 2030, 1150)),
    }
    calf = keyed_region(src, (2120, 900, 2620, 1480))
    # align stand and graze on the rump (right edge) and the hoof line (bottom)
    bb = {k: bbox(a) for k, (_, a) in cuts.items()}
    wmax = max(b[2] - b[0] for b in bb.values())
    hmax = max(b[3] - b[1] for b in bb.values())
    for k, (rgb, a) in cuts.items():
        x0, y0, x1, y1 = bb[k]
        box = (x1 - wmax, y1 - hmax, x1, y1)
        pad = max(0, -box[0]), max(0, -box[1])
        if pad != (0, 0):  # out of the sheet: pad with transparent pixels
            rgb = np.pad(rgb, ((pad[1], 0), (pad[0], 0), (0, 0)))
            a = np.pad(a, ((pad[1], 0), (pad[0], 0)))
            box = (box[0] + pad[0], box[1] + pad[1], box[2] + pad[0], box[3] + pad[1])
        export(k, rgb, a, (160, 240, 360, 540), box=box, quality=84)
    rgb, a = calf
    export("reindeer-calf", rgb, a, (120, 160, 240, 360), quality=84)


def build_reindeer_flying():
    """Flying reindeer that pull Santa's sleigh (feedback 07/12 #2, replaces the dragon). Sources
    `reindeer-flying*.png` (one sheet with several poses, or one file per frame), all facing LEFT like
    `reindeer-sheet`. Every pose (connected component, left -> right, top -> bottom) becomes a frame
    `reindeer-fly-N`; all frames share one crop size, aligned on their centre, so they swap in place.
    The engine plays them as a gallop cycle; without them it flies the standing reindeer."""
    if not want("reindeer-fly"):
        return
    files = sorted(SRC.glob("reindeer-flying*.png"))
    for k in [k for k in manifest["layers"] if k.startswith("reindeer-fly-")]:
        del manifest["layers"][k]
    frames = []
    for f in files:
        src = load(f.stem)
        a = magenta_key(src)
        a *= 1 - wm_mask(src.shape) / 255
        lab, n = ndi.label(ndi.binary_dilation(a > 0.5, iterations=8))
        sizes = ndi.sum(np.ones_like(a), lab, range(1, n + 1))
        big = [i + 1 for i, sz in enumerate(sizes) if sz > sizes.max() * 0.25]
        objs = ndi.find_objects(lab)
        big.sort(key=lambda i: (round(objs[i - 1][0].start / 300), objs[i - 1][1].start))
        for i in big:
            ai = np.where(lab == i, a, 0).astype(np.float32)
            col = despill_light(unmix_despill(src, ai), ai)
            frames.append((col, ai))
    if not frames:
        print("reindeer-fly: no reindeer-flying*.png yet (engine uses the fallback)")
        return
    bbs = [bbox(a) for _, a in frames]
    hw = max(b[2] - b[0] for b in bbs) // 2 + 2
    hh = max(b[3] - b[1] for b in bbs) // 2 + 2
    for n, ((rgb, a), b) in enumerate(zip(frames, bbs)):
        cx, cy = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
        pad = hw + hh
        rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)))
        a = np.pad(a, ((pad, pad), (pad, pad)))
        export(f"reindeer-fly-{n}", rgb, a, (120, 180, 270), box=(cx + pad - hw, cy + pad - hh, cx + pad + hw, cy + pad + hh), quality=84)


def build_interior():
    """Hero scene 2, inside the cabin (feedback 07/12 #5): opaque paintings `interior*.png` (landscape) and
    optionally `interior-portrait*.png` (phones) -> `interior` / `interior-port`. Also finds the twinkle points
    (small bright warm blobs = fairy lights, u/v/r of the painting) and the fire (largest bright orange area,
    u/v/w/h) so CabinInterior can put its twinkle + flicker overlay on them."""
    if not want("interior"):
        return
    land = [f for f in sorted(SRC.glob("interior*.png")) if not f.stem.startswith("interior-portrait")]
    for key, files in (("interior", land), ("interior-port", sorted(SRC.glob("interior-portrait*.png")))):
        if not files:
            print(f"{key}: no painting yet (CabinInterior shows its placeholder)")
            continue
        rgb = load(files[0].stem)
        if rgb.shape[:2] == (H, W):
            rgb = inpaint_wm(rgb)  # Gemini sparkle bottom-right
        h, w = rgb.shape[:2]
        hsv = cv2.cvtColor(rgb.clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
        # fairy lights: small warm spots much brighter than their surroundings (local contrast, so the
        # smooth fire glow / lit walls don't count; the blue-white snow in the window is not warm)
        v = hsv[..., 2]
        pop = v - cv2.GaussianBlur(v, (0, 0), 9)
        warm = (pop > 38) & (v > 190) & (hsv[..., 1] > 60) & (hsv[..., 0] < 35)
        lab, n = ndi.label(warm)
        lights = []
        for i, sl in enumerate(ndi.find_objects(lab)):
            hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            cy, cx = (sl[0].start + sl[0].stop) // 2, (sl[1].start + sl[1].stop) // 2
            if 3 <= hh <= 22 and 3 <= ww <= 22 and abs(hh - ww) <= max(hh, ww) * 0.6:
                lights.append([round(cx / w, 4), round(cy / h, 4), round(max(hh, ww) / w, 4)])
        # keep the dense strings (tree garlands): a light needs several neighbours within ~3 % of the width
        P = np.array([[u * w, v * h] for u, v, _ in lights]) if lights else np.zeros((0, 2))
        if len(P):
            dd = np.hypot(P[:, None, 0] - P[None, :, 0], P[:, None, 1] - P[None, :, 1])
            keep = (dd < w * 0.03).sum(1) >= 6
            # then only the biggest chain of them (the Christmas tree), linked at < 3.5 % of the width
            idx = np.where(keep)[0]
            if len(idx):
                comp = -np.ones(len(P), int)
                c = 0
                for i0 in idx:
                    if comp[i0] >= 0:
                        continue
                    stack = [i0]; comp[i0] = c
                    while stack:
                        j = stack.pop()
                        for k2 in idx[(dd[j, idx] < w * 0.035) & (comp[idx] < 0)]:
                            comp[k2] = c; stack.append(k2)
                    c += 1
                biggest = np.bincount(comp[idx]).argmax()
                lights = [l for l, cc in zip(lights, comp) if cc == biggest]
        if len(lights) > 160:  # evenly thinned, not just the top rows
            lights = [lights[int(i)] for i in np.linspace(0, len(lights) - 1, 160)]
        fire = (hsv[..., 2] > 250) & (hsv[..., 0] < 22) & (hsv[..., 1] > 90)  # flames: the brightest saturated orange
        flab, fn = ndi.label(ndi.binary_closing(fire, iterations=3))
        extra = {"lights": lights}
        if fn:
            big = 1 + int(np.argmax(ndi.sum(fire, flab, range(1, fn + 1))))
            ys, xs = np.where(flab == big)
            extra["fire"] = [round(xs.min() / w, 4), round(ys.min() / h, 4), round((xs.max() - xs.min()) / w, 4), round((ys.max() - ys.min()) / h, 4)]
        export(key, rgb, None, (960, 1440, 2048) if key == "interior" else (540, 720, 1080), quality=74, extra=extra)


def build_igloo():
    """Glass igloo, day (left half of `igloo-sheet`) and lit at night (right half). The two paintings
    share the outline but not the position: the night half is shifted onto the day one by
    phase correlation of the alpha masks, then both are cut with one box so they cross-fade in place.
    `igloo-lights`: just the fairy-light specks of the night painting (small bright warm blobs), split
    by blob id into the R/G/B channels (3 twinkle groups) for the engine."""
    if not want("igloo"):
        return
    src = load("igloo-sheet")
    day = keyed_region(src, (0, 0, W // 2, H))
    nig = keyed_region(src, (W // 2, 0, W, H))
    a0, a1 = day[1], nig[1]
    (dx, dy), _ = cv2.phaseCorrelate(a0.astype(np.float32), a1.astype(np.float32))
    M = np.float32([[1, 0, -dx], [0, 1, -dy]])
    sh = lambda im: cv2.warpAffine(im.astype(np.float32), M, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
    nrgb, na = sh(nig[0]), sh(a1)
    print(f"igloo night->day shift {dx:.1f},{dy:.1f}")
    b0, b1 = bbox(a0), bbox(na)
    box = (min(b0[0], b1[0]), min(b0[1], b1[1]), max(b0[2], b1[2]), max(b0[3], b1[3]))
    export("igloo-day", day[0], a0, (160, 240, 360, 540), box=box, quality=84)
    export("igloo-night", nrgb, na, (160, 240, 360, 540), box=box, quality=84)
    # fairy lights: bright, warm, much lighter than the local paint, small blobs
    lum = nrgb.mean(2)
    loc = cv2.GaussianBlur(lum, (0, 0), 9)
    r, g, b = nrgb[..., 0], nrgb[..., 1], nrgb[..., 2]
    spec = (lum > 215) & (lum - loc > 18) & (r >= b) & (na > 0.9)
    n, lab, st, _ = cv2.connectedComponentsWithStats(spec.astype(np.uint8), 8)
    groups = [np.zeros((H, W), np.float32) for _ in range(3)]
    kept = 0
    for i in range(1, n):
        if 2 <= st[i, cv2.CC_STAT_AREA] <= 140:
            groups[i % 3][lab == i] = 1
            kept += 1
    print("igloo lights", kept)
    warm = np.zeros((H, W, 3), np.float32)
    warm[...] = (255, 226, 150)
    for gi, gm in enumerate(groups):
        core = cv2.dilate(gm, np.ones((3, 3), np.uint8))
        halo = cv2.GaussianBlur(cv2.dilate(gm, np.ones((5, 5), np.uint8)), (0, 0), 4) * 0.55
        la = np.maximum(core, halo).clip(0, 1)
        export(f"igloo-lights-{gi}", warm, la, (160, 240, 360, 540), box=box, quality=80)


def build_port_ground():
    """Painted snowy foreground for the portrait frame (`ground-portrait`, 1536x2752, top half magenta).
    The 4-point sparkle at ~(1421, 2642) is inpainted with its star shape only (a lingonberry sits in its
    upper-right notch). `port-ground-front`: the bottom drift with the berries, same pixels, drawn in
    front of the characters (it replaces the snowbank in the portrait frame)."""
    if not want("port-ground"):
        return
    rgb = load("ground-portrait")
    cx, cy, R, r = 1421, 2642, 50, 11
    star = np.array([[cx, cy - R], [cx + r, cy - r], [cx + R, cy], [cx + r, cy + r], [cx, cy + R], [cx - r, cy + r], [cx - R, cy], [cx - r, cy - r]], np.int32)
    m = np.zeros(rgb.shape[:2], np.uint8)
    cv2.fillPoly(m, [star], 255)
    m = cv2.dilate(m, np.ones((5, 5), np.uint8))
    rgb = cv2.inpaint(rgb.clip(0, 255).astype(np.uint8), m, 7, cv2.INPAINT_TELEA).astype(np.float32)
    a = keep_components(magenta_key(rgb), dilate=6, n_keep=1)
    a = erode_alpha(a, 1)
    col = despill_light(unmix_despill(rgb, a), a)
    export("port-ground", col, a, (360, 540, 720, 1080), quality=68)
    fa = a.copy()
    fa[:FRONT_Y] = 0
    ramp = np.clip((np.arange(H_PG) - FRONT_Y) / 40.0, 0, 1)[:, None]
    fa = fa * ramp
    export("port-ground-front", col, fa, (360, 540, 720, 1080), box=(0, FRONT_Y, rgb.shape[1], rgb.shape[0]), quality=68)
    lay_p = ROOT / "src/themes/lapland/hero/layout.json"
    L = json.loads(lay_p.read_text())
    apply_port_ground(L)
    lay_p.write_text(json.dumps(L, indent=2))


H_PG = 2752
# portrait frame with the painted ground: fells/forest raised onto its horizon, smaller cabin on the far
# snow, bench in the open middle, poodle on the right, reindeer pair + igloo by the lake (left)
PORT_DY = -390
PORT_GROUND = {
    "cabin": {"key": "cabin", "x": 620, "y": 880, "w": 640},
    "girl": {"key": "girl", "x": 270, "y": 1380, "w": 760},
    "poodle": {"key": "poodle", "x": 870, "y": 1760, "w": 270},
}


def apply_port_ground(L):
    """Point the portrait lake/snowbank at the painted ground and move the rest onto it (idempotent:
    fells/forest are offset from their uncropped port.src placements)."""
    if "port-ground" not in manifest["layers"]:
        return
    P = L["port"]["layers"]
    g, gf = manifest["layers"]["port-ground"]["box"], manifest["layers"]["port-ground-front"]["box"]
    fw, fh = L["port"]["frame"]
    sc = fw / g[2]
    gy = fh - g[3] * sc
    P["lake"] = {"key": "port-ground", "x": 0, "y": round(gy, 1), "w": fw}
    P["snowbank"] = {"key": "port-ground-front", "x": 0, "y": round(gy + (gf[1] - g[1]) * sc, 1), "w": fw}
    for lid in ("fells", "forest"):
        if not P[lid]["key"].startswith("port-"):
            continue
        base = L["port"].get("ground_base", {}).get(lid)
        if base is None:
            L["port"].setdefault("ground_base", {})[lid] = base = P[lid]["y"]
        P[lid]["y"] = base + PORT_DY
    P.update(json.loads(json.dumps(PORT_GROUND)))
    c = P["cabin"]
    P["cat"] = {"key": "cat-open", "x": round(c["x"] + 0.1767 * c["w"], 1), "y": round(c["y"] + 0.4233 * c["w"], 1), "w": round(0.1209 * c["w"], 1)}
    sp = L["port"]["spirit"]
    if "ground_base" in L["port"] and "spirit" not in L["port"]["ground_base"]:
        L["port"]["ground_base"]["spirit"] = [sp["a"][1], sp["b"][1]]
    ya, yb = L["port"]["ground_base"]["spirit"]
    sp["a"][1], sp["b"][1] = ya + PORT_DY, yb + PORT_DY
FRONT_Y = 2400  # top of the front drift in ground-portrait px (tuned against the bench placement)


PORT_BANDS = ("sky", "fells", "forest", "lake", "spruceL", "spruceR", "snowbank")


def build_port_skies():
    """Painted 9:16 skies (sky-day-portrait / sky-night-portrait, 1536x2752) for
    the portrait frame; Gemini sparkle sits at ~(1423, 2641) in these."""
    for k in ("sky-day", "sky-night"):
        rgb = load(f"{k}-portrait")
        m = np.zeros(rgb.shape[:2], np.uint8)
        cv2.circle(m, (1423, 2641), 70, 255, -1)
        rgb = cv2.inpaint(rgb.clip(0, 255).astype(np.uint8), m, 9, cv2.INPAINT_TELEA).astype(np.float32)
        export(f"port-{k}", rgb, None, (360, 540, 720, 1080), quality=70)


def build_port_crops():
    """Portrait frame (phones): the shared wide layers are mostly off-stage, so
    export crops of just the part inside the 1300 px portrait frame (+ margin
    for parallax) as port-<key>, and point layout.json's portrait placements at
    them (same on-screen position, far fewer bytes)."""
    lay_p = ROOT / "src/themes/lapland/hero/layout.json"
    L = json.loads(lay_p.read_text())
    fw = L["port"]["frame"][0]
    # always crop from the uncropped placements (kept under port.src), so reruns are idempotent
    src_pl = L["port"].setdefault("src", json.loads(json.dumps(L["port"]["layers"])))
    for lid in PORT_BANDS:
        L["port"]["layers"][lid] = dict(src_pl[lid])
    portrait_sky = (SRC / "sky-day-portrait.png").exists() and (SRC / "sky-night-portrait.png").exists()
    if portrait_sky:
        build_port_skies()
        L["port"]["layers"]["sky"] = {"key": "port-sky-day", "x": 0, "y": 0, "w": fw}
    for lid in PORT_BANDS:
        if lid == "sky" and portrait_sky:
            continue
        pl = L["port"]["layers"][lid]
        key = pl["key"].removeprefix("port-")
        bx, by, bw, bh = manifest["layers"][key]["box"]
        sc = pl["w"] / bw
        lx0 = max(0, int((-60 - pl["x"]) / sc))
        lx1 = min(bw, int((fw + 60 - pl["x"]) / sc) + 1)
        src = TMP / f"cut-{key}.png"
        im = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32)
        crop = im[:, lx0:lx1]
        a = crop[..., 3] / 255 if key != "sky-day" else None
        full_rgb = crop[..., :3]
        # export expects frame-sized arrays: pass the crop with an explicit box
        h, w = crop.shape[:2]
        widths = (360, 540, 720, 1080)
        export(f"port-{key}", full_rgb, a, widths, box=(0, 0, w, h), quality=62)
        manifest["layers"][f"port-{key}"]["box"] = [bx + lx0, by, lx1 - lx0, bh]
        pl.update({"key": f"port-{key}", "x": round(pl["x"] + lx0 * sc, 1), "w": round((lx1 - lx0) * sc, 1)})
        if key == "sky-day":  # the night sky needs the same crop
            nim = np.asarray(Image.open(TMP / "cut-sky-night.png").convert("RGB")).astype(np.float32)[:, lx0:lx1]
            export("port-sky-night", nim, None, widths, box=(0, 0, w, h), quality=62)
            manifest["layers"]["port-sky-night"]["box"] = [bx + lx0, by, lx1 - lx0, bh]
    apply_port_ground(L)
    lay_p.write_text(json.dumps(L, indent=2))


def main():
    build_skies()
    build_bands()
    build_cabin()
    build_props()
    build_characters()
    build_spirit()
    build_sleigh()
    build_dragon_wear()
    build_reindeer()
    build_reindeer_flying()
    build_interior()
    build_igloo()
    build_port_ground()
    if ONLY is None or ONLY == "port":
        build_port_crops()
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, indent=2))
    print("manifest ->", MANIFEST.relative_to(ROOT))


if __name__ == "__main__":
    main()
