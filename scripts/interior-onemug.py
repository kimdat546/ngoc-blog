"""interior.png -> interior-fixed.png: the 08/12 painting has Ngọc holding TWO stacked mugs (owner wants one).
Paints out the lower mug + lower pair of mittens and keeps the upper mug in the upper mittens: the red knit
blanket on her lap is raised into a knee/lap mound under the remaining mug (texture = the same blanket lower
down, shifted, Poisson-blended so the tone matches), its edge gets the painting's ink line + fire-lit rim, the
blanket folds over the empty cuff of the lower sleeve (hand tucked under), the wall left of the knee is the
planks mirrored from beside it, and the hands cast a soft shadow on the blanket.
interior.png stays untouched; hero-lapland-assets.py prefers interior-fixed.png when it exists.

  ../venv/bin/python scripts/interior-onemug.py   (then: hero-lapland-assets.py --only interior) [--src DIR] [--debug OUTDIR]
"""
import argparse
from pathlib import Path

import cv2
import numpy as np

ap = argparse.ArgumentParser()
ROOT = Path(__file__).resolve().parents[1]
# same source folder as hero-lapland-assets.py: next to a worktree in .local/, else the main checkout's .local
DEFAULT_SRC = ROOT.parent / "assets-src/lapland"
if not DEFAULT_SRC.exists():
    DEFAULT_SRC = ROOT / ".local/assets-src/lapland"
ap.add_argument("--src", default=str(DEFAULT_SRC))
ap.add_argument("--debug")
args = ap.parse_args()
src = Path(args.src)
im = cv2.imread(str(src / "interior.png"), cv2.IMREAD_UNCHANGED)
alpha = im[..., 3:] if im.shape[2] == 4 else None
img = np.ascontiguousarray(im[..., :3])
H, W = img.shape[:2]
assert (W, H) == (2720, 1530), (W, H)


def poly(pts):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m


def curve(pts, n=200):
    """Catmull-Rom through pts -> dense int polyline"""
    P = np.array(pts, np.float32)
    P = np.vstack([P[0], P, P[-1]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n // (len(P) - 3), endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-2])
    return np.array(out)


# kept as painted: everything above the bottom outline of the upper mittens / upper sleeve
KEEP = [(1150, 600), (1150, 724), (1280, 724), (1300, 730), (1320, 732), (1330, 731), (1345, 729), (1362, 731), (1385, 735),
        (1400, 741), (1410, 750), (1427, 762), (1447, 769), (1460, 772), (1473, 768), (1487, 764), (1700, 764), (1700, 600)]
keep = poly(KEEP)
# repainted: the lower mug, the lower mittens, their shadow, the empty end of the lower cuff
REGION = [(1238, 724), (1496, 724), (1496, 840), (1500, 912), (1440, 920), (1380, 914), (1320, 920),
          (1270, 905), (1249, 862), (1247, 836), (1236, 833), (1236, 760)]
region = cv2.bitwise_and(poly(REGION), cv2.bitwise_not(keep))
# new blanket edge: continues the painted knee edge (1220,837)-(1263,822) up under the mug
EDGE = curve([(1210, 840), (1236, 832), (1256, 822), (1270, 805), (1283, 782), (1300, 760), (1324, 745), (1352, 739)])
blanket = poly(np.vstack([EDGE, [(1500, 736), (1500, 920), (1222, 920)]]))
# fold over the lower cuff: the blanket covers its left end
FOLD = curve([(1466, 771), (1478, 800), (1482, 840), (1488, 875), (1500, 900)])
fold_cover = poly(np.vstack([FOLD, [(1200, 920), (1200, 700), (1466, 700)]]))
blanket_r = cv2.bitwise_and(blanket, region)
cuff_hole = (region > 0) & (fold_cover == 0)  # right of the fold inside region: cuff stays (not repainted)
blanket_r[cuff_hole] = 0
region[cuff_hole] = 0

# 1) blanket texture: the same blanket lower down (shift found by matching the rows under the seam)
D, DX = 165, 12
M = np.float32([[1, 0, DX], [0, 1, D]])
shifted = cv2.warpAffine(img, M, (W, H), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
out = img.copy()
# straight copy (Poisson would bleed the dark mittens / wall into it); the bottom seam is cross-faded
# over ~26 px into the painted blanket, whose lines run on from the copied rows (shift chosen for that)
bm = (blanket_r > 0).astype(np.float32)
rows = np.arange(H)[:, None]
bot = np.where(blanket_r > 0, rows, -1).max(0)[None, :]  # lowest repainted row per column
fade = np.clip((bot - rows) / 26.0, 0, 1)
bottom = rows > 860  # only the lower edge fades; the upper edges are drawn lines
cols = np.arange(W)[None, :]
lft = np.where(blanket_r > 0, cols, W).min(1)[:, None]  # leftmost repainted column per row
fadel = np.where(rows > 834, np.clip((cols - lft) / 12.0, 0, 1), 1.0)  # under the knee edge: fade in from the left
wgt = np.minimum(np.where(bottom, fade, 1.0), fadel) * bm
out = (img * (1 - wgt[..., None]) + shifted * wgt[..., None]).astype(np.uint8)
blanket_r_soft = wgt
# 2) wall left of the knee: planks mirrored horizontally about the hole's left side
wall = (region > 0) & (blanket == 0)
for y in np.unique(np.where(wall)[0]):
    cols = np.where(wall[y])[0]
    xl = cols.min()
    for x in cols:
        out[y, x] = img[y, max(0, 2 * xl - x - 1)]
o = out.astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W]
# 3) the hands' shadow on the lap: strongest right under the mittens, falling off downward
dist = cv2.distanceTransform(cv2.bitwise_not(keep), cv2.DIST_L2, 5)
sh = (np.exp(-dist / 22.0) * 0.42 + np.exp(-dist / 70.0) * 0.12) * ((xx > 1290) & (xx < 1490))
sh = cv2.GaussianBlur(sh.astype(np.float32), (0, 0), 5) * (blanket_r > 0)
o *= 1 - sh[..., None] * np.array([1.0, 0.85, 0.7], np.float32)  # BGR: shadow a touch warmer/redder
# 4) fire-lit rim just inside the knee edge (the painted knee edge has a light orange band)
rim = np.zeros((H, W), np.uint8)
cv2.polylines(rim, [EDGE[:-30].astype(np.int32)], False, 255, 9, cv2.LINE_AA)
rim = cv2.GaussianBlur(rim.astype(np.float32) / 255, (0, 0), 3) * (blanket_r > 0)
o = o + rim[..., None] * np.array([10, 30, 55], np.float32)
# 5) ink lines: knee edge, mug base on the blanket, the fold over the cuff
ink = np.zeros((H, W), np.uint8)
cv2.polylines(ink, [EDGE.astype(np.int32)], False, 255, 3, cv2.LINE_AA)
ink = ink.astype(np.float32) / 255 * (region > 0)
fink = np.zeros((H, W), np.uint8)  # the fold line is drawn whole (it is also the cuff's new outline)
cv2.polylines(fink, [FOLD.astype(np.int32)], False, 255, 3, cv2.LINE_AA)
ink = np.maximum(ink, fink.astype(np.float32) / 255 * (keep == 0)) * 0.88
INK = np.array([28, 30, 52], np.float32)  # BGR dark warm brown of the painting's line art
o = o * (1 - ink[..., None]) + INK * ink[..., None]
# soft shade on the cuff just right of the fold (blanket lies over it)
cs = np.zeros((H, W), np.uint8)
cv2.polylines(cs, [FOLD.astype(np.int32) + [8, 0]], False, 255, 10)
cs = cv2.GaussianBlur(cs.astype(np.float32) / 255, (0, 0), 4) * 0.22 * ((fold_cover == 0) & (keep == 0) & (yy < 900) & (xx < 1530))
o *= 1 - cs[..., None]

reg = ((region > 0) | (cs > 0.01) | (ink > 0.01)).astype(np.float32)
feather = np.clip(cv2.GaussianBlur(reg, (0, 0), 1.2) * 1.6, 0, 1) * reg
final = img.astype(np.float32) * (1 - feather[..., None]) + o * feather[..., None]
res = final.clip(0, 255).astype(np.uint8)
if alpha is not None:
    res = np.dstack([res, alpha])
cv2.imwrite(str(src / "interior-fixed.png"), res)
print("wrote", src / "interior-fixed.png")
if args.debug:
    d = Path(args.debug)
    d.mkdir(parents=True, exist_ok=True)
    for name, pic in (("orig", img), ("fixed", res[..., :3])):
        c = pic[660:960, 1190:1570]
        cv2.imwrite(str(d / f"{name}-3x.png"), cv2.resize(c, None, fx=3, fy=3, interpolation=cv2.INTER_LANCZOS4))
    cv2.imwrite(str(d / "fixed-context.png"), res[450:1150, 1000:1800, :3])
