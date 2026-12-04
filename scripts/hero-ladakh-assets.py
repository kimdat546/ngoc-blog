#!/usr/bin/env python3
"""Build the Ladakh homepage hero assets (sibling of hero-assets.py, same helpers).

Sources (2752x1536 Gemini PNGs, not committed): .local/assets-src/ladakh/
  bg-pangong-snow-day[/-night]           (night derived from snow day + old
                                          bg-pangong-night sky if missing), bottom ~22% #FF00FF
                                          -> bg-day/bg-night + bg-mask.png (R lake, G sky)
  ledge-cairns-magenta                    gravel ledge + cairns, #FF00FF above
                                          -> ledge (cairns filled with gravel) + cairn-l / cairn-r
  cat-curled[-closed] (flat grey key)     curled loaf cat -> cat-open / cat-closed (bike seat)
  girl-ladakh-back (flat key), pup-ladakh, dragon-ladakh, helmet-white (bike: colour key, no rembg)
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


def top_run(m):
    """Per column keep only the run touching the top (blue snow shadows that
    leak into the sky component are not sky)."""
    m = m.copy()
    m[:6] = True
    return np.cumprod(m, axis=0).astype(bool)


def sky_of(img):
    hsv = cv2.cvtColor(img.clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    blue = (hsv[..., 0] > 95) & (hsv[..., 0] < 125) & (hsv[..., 1] > 90)
    lab, _ = ndi.label(ndi.binary_opening(blue, iterations=2))
    top = set(np.unique(lab[2])) - {0}
    return top_run(ndi.binary_fill_holes(np.isin(lab, list(top))))


def derive_night(day, old_night, old_day):
    """No painted snow night yet: grade the snow day (moonlit, desaturated,
    cool) and take the starry sky from the old night painting where both are
    sky; elsewhere in the new sky use that night sky's row colour."""
    g = day.mean(-1, keepdims=True)
    land = (0.55 * g + 0.45 * day) * np.array([0.34, 0.40, 0.62]) + np.array([6, 8, 22])
    sky_new, sky_old = sky_of(day), sky_of(old_day)
    rows = np.array([old_night[y][sky_old[y]].mean(0) if sky_old[y].sum() > 50 else [0, 0, 0] for y in range(H.H)])
    good = rows.sum(1) > 0
    rows[~good] = rows[good][-1] if good.any() else 20
    for y in range(H.H):  # fill rows below the old sky with its last colour
        if not good[y]:
            rows[y] = rows[y - 1] if y else rows[y]
    sky = np.where(sky_old[..., None], old_night, rows[:, None, :])
    sm = cv2.GaussianBlur(sky_new.astype(np.float32), (0, 0), 2.5)[..., None]
    out = land * (1 - sm) + sky * sm
    return out


def build_bg():
    """Pangong day/night (same composition, bottom ~22% magenta, later covered by
    the ledge): opaque layers cropped above the key + a mask texture
    (R = lake, G = open sky) for the lake shader and the sky grading."""
    range_sky = None
    if (SRC / "bg-range-day.png").exists():  # old snow range composited in (hero-ladakh-range.py)
        day, night = H.load("bg-range-day"), H.load("bg-range-night")
        range_sky = np.asarray(Image.open(SRC / "bg-range-sky.png").convert("L")) > 127
    elif (SRC / "bg-pangong-snow-night.png").exists():
        day = H.inpaint_wm(H.load("bg-pangong-snow-day"))
        night = H.inpaint_wm(H.load("bg-pangong-snow-night"))
    else:
        day = H.inpaint_wm(H.load("bg-pangong-snow-day"))
        night = derive_night(day, H.inpaint_wm(H.load("bg-pangong-night")), H.inpaint_wm(H.load("bg-pangong-day")))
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
        sky = top_run(ndi.binary_fill_holes(ndi.binary_closing(sky, iterations=3)))
        if range_sky is not None:
            sky = range_sky.copy()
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


# cairn boxes in the ledge source (x0, y0, x1, y1) + the x shift of the clean
# gravel copied over them so the ledge stands alone
CAIRNS = (("cairn-l", (150, 300, 850, 960), 720), ("cairn-r", (1960, 260, 2640, 880), -880))


def build_ledge():
    """Ledge without its cairns + each cairn as its own sprite (GrabCut inside
    its box; everything non-magenta above the gravel line counts as stone)."""
    src = H.inpaint_wm(H.load("ledge-cairns-magenta"))
    a0 = H.magenta_key(src)
    u8 = src.clip(0, 255).astype(np.uint8)
    planes = []
    for key, (x0, y0, x1, y1), dx in CAIRNS:
        m = np.full(a0.shape, cv2.GC_BGD, np.uint8)
        m[y0:y1, x0:x1] = cv2.GC_PR_BGD
        m[a0 < 0.3] = cv2.GC_BGD
        bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
        cv2.grabCut(u8, m, (x0 + 30, y0, x1 - x0 - 60, y1 - y0 - 40), bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
        fg = ((m == 1) | (m == 3)) & (a0 > 0.3)
        top = np.zeros_like(fg)
        top[y0:680, x0:x1] = True
        fg |= top & (a0 > 0.5)
        fg = ndi.binary_opening(ndi.binary_closing(fg, iterations=12), iterations=3)
        fg = H.keep_components(fg.astype(np.float32), dilate=6, keep="largest") > 0.5
        fg = ndi.binary_fill_holes(fg)
        a = np.minimum(a0, cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 1.0))
        a = H.erode_alpha(a, 1)
        if want("cairns"):
            H.export(key, H.unmix_despill(src, a), a, (120, 200, 320, 480), quality=80)
        # gravel (and the magenta above it) from a clean stretch on the same rows
        w = cv2.GaussianBlur(ndi.binary_dilation(fg, iterations=18).astype(np.float32), (0, 0), 8)
        planes.append((w, np.roll(src, -dx, axis=1)))
    if want("ledge"):
        # blend keyed + despilled layers, not raw pixels (no pink seams)
        pm = H.unmix_despill(src, a0) * a0[..., None]  # premultiplied
        a = a0.copy()
        for w, s2 in planes:
            a2 = H.magenta_key(s2)
            pm = pm * (1 - w[..., None]) + H.unmix_despill(s2, a2) * (a2 * w)[..., None]
            a = a * (1 - w) + a2 * w
        filled = pm / np.maximum(a, 1e-3)[..., None]
        a = H.keep_components(a, dilate=3, keep="largest", min_frac=0.0005)
        a = H.erode_alpha(a, 1)
        H.export("ledge", filled, a, (640, 960, 1280, 1920, 2560), quality=78)


# wheel circles (x, y, r) in the bike source, frame px
BIKE_WHEELS = ((733, 1106, 250), (2143, 1126, 250))


def build_cairns():
    """3 low cairns on flat light grey: grey reachable from the border = background."""
    rgb = H.load("cairns-low")
    bg = np.median(np.concatenate([rgb[:40].reshape(-1, 3), rgb[:, :40].reshape(-1, 3)]), axis=0)
    d = np.sqrt(((rgb - bg) ** 2).sum(-1))
    lab, n = ndi.label(d < 16)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(border))
    edge = ndi.binary_dilation(bgm, iterations=1) & ~bgm
    a = np.where(bgm, 0.0, np.where(edge, np.clip((d - 8) / 22, 0, 1), 1.0)).astype(np.float32)
    a = no_wm(cv2.GaussianBlur(a, (0, 0), 0.6))
    objs, k = ndi.label(ndi.binary_dilation(a > 0.5, iterations=8))
    sizes = ndi.sum(a > 0.5, objs, range(1, k + 1))
    ids = sorted([i + 1 for i in range(k) if sizes[i] > 20000], key=lambda i: ndi.center_of_mass(objs == i)[1])
    print("cairns", len(ids))
    for key, i in zip(("cairn-l", "cairn-m", "cairn-r"), ids):
        ai = a * (objs == i)
        H.export(key, H.defringe_grey(rgb, ai, tuple(bg)), ai, (120, 200, 320), quality=80)


def bike_cutout(name):
    """No rembg (it filled / ate the spokes): the background is flat light grey,
    so alpha = distance to that colour. Grey reachable from the border is
    background; enclosed grey pockets (between spokes, inside the frame) are
    background too when they are big enough and near-uniform."""
    rgb = H.load(name)
    bg = np.median(np.concatenate([rgb[:40].reshape(-1, 3), rgb[:, :40].reshape(-1, 3), rgb[:, -40:].reshape(-1, 3)]), axis=0)
    d = np.sqrt(((rgb - bg) ** 2).sum(-1))
    near = d < 14
    # the soft ground shadow would close the gap under the engine: count it as background
    near[1380:] |= d[1380:] < 45
    lab, n = ndi.label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndi.sum(near, lab, range(1, n + 1))
    sd = ndi.standard_deviation(d, lab, range(1, n + 1))
    com = ndi.center_of_mass(near, lab, range(1, n + 1))
    cy, cx = [c[0] for c in com], [c[1] for c in com]
    # pockets between the spokes, only inside the wheel circles (the silver
    # tank / screen highlights are the same grey)
    wheels = BIKE_WHEELS
    keep = [i + 1 for i in range(n) if (i + 1) in border
            or (sizes[i] > 60 and sd[i] < 4.5 and any((cx[i] - wx) ** 2 + (cy[i] - wy) ** 2 < r * r for wx, wy, r in wheels))]
    bgm = np.isin(lab, keep)
    # soft 1 px edge: ramp on the colour distance next to background pixels
    ramp = np.clip((d - 8) / 22, 0, 1)
    edge = ndi.binary_dilation(bgm, iterations=1) & ~bgm
    a = np.where(bgm, 0.0, np.where(edge, ramp, 1.0)).astype(np.float32)
    a = cv2.GaussianBlur(a, (0, 0), 0.5)
    # ground shadow + watermark out
    a[1370:] = np.where(d[1370:] < 40, 0, a[1370:])
    a = no_wm(a)
    a = H.keep_components(a, dilate=6, keep="largest")
    return H.defringe_grey(rgb, a, tuple(bg)), a


# feet/seat point of each spirit frame in source px (snow contact under the body)
SPIRIT_ANCHOR = {"spirit": (1400, 1290), "spirit-stumble": (1460, 1270), "spirit-fallen": (1300, 1195), "spirit-fallen-front": (1300, 1195)}


def flat_cutout(name, tol=14, near=6):
    """Flat light-grey background: grey reachable from the border = background
    (keeps fine hair strands that rembg would eat)."""
    rgb = H.load(name)
    bg = np.median(np.concatenate([rgb[:40].reshape(-1, 3), rgb[:, :40].reshape(-1, 3)]), axis=0)
    d = np.sqrt(((rgb - bg) ** 2).sum(-1))
    lab, n = ndi.label(d < tol)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(border))
    edge = ndi.binary_dilation(bgm, iterations=1) & ~bgm
    a = np.where(bgm, 0.0, np.where(edge, np.clip((d - 8) / 22, 0, 1), 1.0)).astype(np.float32)
    a = no_wm(cv2.GaussianBlur(a, (0, 0), 0.5))
    a = H.keep_components(a, dilate=near, keep="largest")
    return H.defringe_grey(rgb, a, tuple(bg)), a


def _closed_eyes(rgb, a):
    """Synthetic blink frame: green irises painted over with the surrounding
    fur colour (inpaint), then a short curved dark closed-eye line on each."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    green = (g > r + 25) & (g > b + 10) & (a > 0.5)
    lab, n = ndi.label(ndi.binary_closing(green, iterations=3))
    sizes = ndi.sum(green, lab, range(1, n + 1))
    eyes = [i + 1 for i in np.argsort(sizes)[::-1][:2]]
    out = rgb.copy()
    m = np.zeros(a.shape, np.uint8)
    for e in eyes:
        m |= ndi.binary_fill_holes(ndi.binary_dilation(lab == e, iterations=7)).astype(np.uint8)
    out = cv2.inpaint(np.clip(out, 0, 255).astype(np.uint8), m * 255, 9, cv2.INPAINT_TELEA).astype(np.float32)
    # keep fur texture flat-dark like the surroundings
    ring = ndi.binary_dilation(m > 0, iterations=10) & ~(ndi.binary_dilation(m > 0, iterations=3))
    fur = np.median(rgb[ring], axis=0)
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.0)[..., None]
    out = out * (1 - soft) + fur * soft
    for e in eyes:
        ys, xs = np.where(lab == e)
        cx, cy, w = xs.mean(), ys.mean(), (xs.max() - xs.min())
        pts = np.array([[cx + t * w * 0.55, cy + w * 0.12 - (1 - t * t) * w * 0.18 + w * 0.1] for t in np.linspace(-1, 1, 24)])
        pts[:, 1] = cy + w * 0.05 + (pts[:, 0] - cx) ** 2 / (w * 0.55) ** 2 * (-w * 0.15) + w * 0.1
        img = np.clip(out, 0, 255).astype(np.uint8).copy()
        cv2.polylines(img, [np.round(pts * 4).astype(np.int32)], False, (40, 26, 22), max(3, int(w * 0.09)), cv2.LINE_AA, shift=2)
        out = img.astype(np.float32)
    return out


def _cat_edge_clean(rgb, a, bg):
    """Black cat on flat grey: the antialiased rim still carries the light-grey
    background (a pale halo on the dark seat / night). Pull the alpha in by
    ~1.5 px and repaint the outer 6 px band with the nearby interior fur colour,
    so no grey survives on any background (also between legs / tail)."""
    solid = a > 0.97
    inner = ndi.binary_erosion(solid, iterations=6)
    band = (a > 0) & ~inner
    w = cv2.GaussianBlur(inner.astype(np.float32), (0, 0), 6) + 1e-4
    fur = np.dstack([cv2.GaussianBlur(rgb[..., i] * inner, (0, 0), 6) for i in range(3)]) / w[..., None]
    out = rgb.copy()
    lum = rgb.mean(-1)
    pale = band & ((lum > 110) | (np.sqrt(((rgb - np.array(bg)) ** 2).sum(-1)) < 60))
    out[pale] = np.minimum(rgb[pale], fur[pale])
    a2 = np.clip(cv2.GaussianBlur(ndi.binary_erosion(a > 0.5, iterations=2).astype(np.float32), (0, 0), 0.8) * 1.15, 0, 1)
    return out, np.minimum(a, a2).astype(np.float32)


def build_cat():
    """Curled loaf cat (flat light-grey bg, colour key + border flood fill like
    the bike, whiskers kept), facing right = toward the handlebars. Blink frame:
    cat-curled-closed registered on the body silhouette, else painted shut."""
    name = "cat-loaf" if (SRC / "cat-loaf-open.png").exists() else "cat-curled"
    rgb_o, a_o = flat_cutout(f"{name}-open" if name == "cat-loaf" else name, tol=12)
    if (SRC / f"{name}-closed.png").exists():
        rgb_c, a_c = flat_cutout(f"{name}-closed", tol=12)
        (dx, dy), _ = cv2.phaseCorrelate((a_c > 0.5).astype(np.float32), (a_o > 0.5).astype(np.float32))
        M = np.float32([[1, 0, -dx], [0, 1, -dy]])
        rgb_c = cv2.warpAffine(rgb_c, M, (H.W, H.H), borderMode=cv2.BORDER_REPLICATE)
        a_c = cv2.warpAffine(a_c, M, (H.W, H.H))
        print("cat-closed shift", dx, dy)
        # same silhouette: the open alpha, only the face differs
        a_c = a_o
    else:
        rgb_c, a_c = _closed_eyes(rgb_o, a_o), a_o
    bg = np.median(H.load(f"{name}-open" if name == "cat-loaf" else name)[:40].reshape(-1, 3), axis=0)
    rgb_o, a_o = _cat_edge_clean(rgb_o, a_o, bg)
    rgb_c, _ = _cat_edge_clean(rgb_c, a_c, bg)
    a_c = a_o
    box = H.bbox(np.maximum(a_o, a_c))
    H.export("cat-open", rgb_o, a_o, (120, 200, 300), box=box, quality=82)
    H.export("cat-closed", rgb_c, a_c, (120, 200, 300), box=box, quality=82)
    for k, (c, al) in {"open": (rgb_o, a_o), "closed": (rgb_c, a_c)}.items():
        x0, y0, x1, y1 = box
        Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype(np.uint8)[y0:y1, x0:x1]).save(ROOT / f".local/tmp/cat-{k}-c.png")


def main():
    build_bg()
    if want("ledge") or want("cairns"):
        build_ledge()
    if want("bike"):
        if (SRC / "bike-himalayan-silver-cut.png").exists():  # owner's clean RGBA cutout, no keying
            px = np.asarray(Image.open(SRC / "bike-himalayan-silver-cut.png").convert("RGBA")).astype(np.float32)
            rgb, a = px[..., :3], px[..., 3] / 255
            a = np.where(a < 8 / 255, 0, a)
        else:
            rgb, a = bike_cutout("bike-himalayan-silver")
        H.export("bike", rgb, a, (320, 480, 720, 1080), quality=82)
    if want("cat"):
        build_cat()
    if want("spirit"):  # little skiing spirit (faces left), keep fur + powder edge
        rgb, a = flat_cutout("spirit-ski", tol=12)
        H.export("spirit", rgb, a, (80, 120, 180, 260), quality=82)
    if want("spirit-fall"):  # end-of-run frames, same character scale as spirit-ski:
        # each crop is registered by its anchor (bottom centre of the body/skis, source px)
        # so the engine can swap frames without the feet jumping
        anchors = {"spirit": None, "spirit-stumble": None, "spirit-fallen": None, "spirit-fallen-front": None}
        for key, srcname in (("spirit-stumble", "spirit-stumble"), ("spirit-fallen", "spirit-fallen"), ("spirit-fallen-front", "spirit-fallen-front")):
            rgb, a = flat_cutout(srcname, tol=12, near=200)  # keep detached doodles / snow puffs near the body
            H.export(key, rgb, a, (80, 120, 180, 260), quality=82)
        for key in anchors:
            x, y, w, h = H.manifest["layers"][key]["box"]
            ax, ay = SPIRIT_ANCHOR[key]
            H.manifest["layers"][key]["anchor"] = [round((ax - x) / w, 4), round((ay - y) / h, 4)]
    if want("spirit-ride"):  # night rider on the dragon's back (faces right) + waving frame, SAME crop box
        cut = {k: flat_cutout(k, tol=12) for k in ("spirit-ride", "spirit-ride-wave")}
        boxes = [H.bbox(a) for _, a in cut.values()]
        box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        for k, (rgb, a) in cut.items():
            H.export(k, rgb, a, (60, 100, 150), box=box, quality=82)
    if want("spirit-sit"):  # sitting spirit with beanie + scarf (page companions)
        rgb, a = flat_cutout("spirit-sit-scarf", tol=12)
        H.export("spirit-sit", rgb, a, (60, 100, 150), quality=82)
    if want("helmet"):
        rgb, a = grey_cutout("helmet-white", pad_key=5)
        H.export("helmet", rgb, a, (120, 180, 270, 400), quality=82)
    if want("girl"):  # back view on her rock, as painted: her head turns left over the lake
        rgb, a = flat_cutout("girl-ladakh-back")
        H.export("girl", rgb, a, (240, 360, 540, 800), quality=82)
    if want("pup"):
        rgb, a = H.cutout("pup-ladakh")
        a = H.keep_components(a, dilate=8, keep="largest")
        H.export("pup", H.defringe_grey(rgb, a), a, (160, 240, 360), quality=82)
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
