"""Painted gramophone music player art for the Christmas theme.

Source (Gemini, flat magenta, not committed): .local/assets-src/lapland/gramophone-sheet.png
= gramophone with holly + bow (no record), a black record with a red snowflake label, three golden notes.
Cut by connected components with the helpers of hero-lapland-assets.py; writes
public/images/lapland/xmas-gramophone-*.webp, xmas-record-*.webp, xmas-note-{1,2,3}-*.webp.
Run from a worktree: ../venv/bin/python scripts/xmas-gramophone-assets.py
"""
import importlib.util
from pathlib import Path

from scipy import ndimage as ndi

spec = importlib.util.spec_from_file_location("hla", Path(__file__).with_name("hero-lapland-assets.py"))
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)

rgb = H.load("gramophone-sheet")
a0 = H.magenta_key(rgb) * (1 - H.wm_mask(rgb.shape) / 255)
m = ndi.binary_dilation(a0 > 0.5, iterations=10)
lab, n = ndi.label(m)
sizes = ndi.sum(m, lab, range(1, n + 1))
objs = ndi.find_objects(lab)
big = sorted([i + 1 for i, s in enumerate(sizes) if s > 3000], key=lambda i: objs[i - 1][1].start)
assert len(big) == 5, f"found {len(big)}"
gram, rec, *notes = big
notes.sort(key=lambda i: objs[i - 1][0].start)
for key, i, widths in [("gramophone", gram, (200, 320)), ("record", rec, (200, 320))] + \
        [(f"note-{k + 1}", i, (64,)) for k, i in enumerate(notes)]:
    a = H.erode_alpha(a0 * (lab == i), 1)
    col = H.despill_light(H.unmix_despill(rgb, a), a)
    H.export(f"xmas-{key}", col, a, widths=widths)
