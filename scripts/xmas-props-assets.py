"""Christmas props for the sections below the hero (painted tree, presents, stockings, mittens).

Sources (Gemini, flat magenta, not committed): .local/assets-src/lapland/xmas-tree.png and
xmas-gifts-sheet.png (row 1: five presents, row 2: three stockings, row 3: three mitten pairs).
Reuses the key/despill helpers of hero-lapland-assets.py; writes public/images/lapland/xmas-*.webp.
Run from a worktree: ../venv/bin/python scripts/xmas-props-assets.py
"""
import importlib.util
from pathlib import Path

import numpy as np
from scipy import ndimage as ndi

spec = importlib.util.spec_from_file_location("hla", Path(__file__).with_name("hero-lapland-assets.py"))
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)


def cut(rgb, a):
    a = H.erode_alpha(a, 1)
    return H.despill_light(H.unmix_despill(rgb, a), a), a


def tree():
    rgb = H.load("xmas-tree")
    # the star's soft glow is a magenta/yellow blend: key it harder, then turn what is left warm gold
    a = H.keep_components(H.magenta_key(rgb, lo=20.0, hi=110.0) * (1 - H.wm_mask(rgb.shape) / 255), dilate=8, n_keep=1)
    col, a = cut(rgb, a)
    r, g, b = col[..., 0], col[..., 1], col[..., 2]
    pink = np.clip((np.minimum(r, b) - g + 10) / 40, 0, 1) * (a < 0.995)
    gold = np.array([255.0, 222.0, 150.0])
    col = col * (1 - pink[..., None]) + gold * pink[..., None]
    star = np.zeros(a.shape, bool)
    star[:400] = True  # star + its glow sit in the top rows of the source
    soft = star & (a < 0.98)
    col[soft] = gold
    H.export("xmas-tree", col, a, widths=(320, 520, 800))


SHEET = ["gift-red", "gift-gold", "gift-stripe", "gift-green", "gift-blue",
         "stocking-red", "stocking-green", "stocking-cream",
         "mittens-red", "mittens-green", "mittens-cream"]


def sheet():
    rgb = H.load("xmas-gifts-sheet")
    a0 = H.magenta_key(rgb) * (1 - H.wm_mask(rgb.shape) / 255)
    m = ndi.binary_dilation(a0 > 0.5, iterations=10)
    lab, n = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, n + 1))
    big = [i + 1 for i, s in enumerate(sizes) if s > 4000]
    objs = ndi.find_objects(lab)
    items = sorted(big, key=lambda i: (objs[i - 1][0].start // 500, objs[i - 1][1].start))
    assert len(items) == len(SHEET), f"found {len(items)} items"
    for key, i in zip(SHEET, items):
        a = a0 * (lab == i)
        col, a = cut(rgb, a)
        H.export(f"xmas-{key}", col, a, widths=(160, 256))


if __name__ == "__main__":
    tree()
    sheet()
