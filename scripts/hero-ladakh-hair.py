"""Hair sway field for Ngọc (girl sprite): R = displacement weight (0 roots … 1 tips) on the loose hair
below the beanie, blurred so the shader displacement is smooth (no tearing at the mask edge).
Usage: python3 scripts/hero-ladakh-hair.py  (reads public/images/hero-ladakh/girl-800.webp)"""
import numpy as np
from PIL import Image, ImageFilter
SRC = 'public/images/hero-ladakh/girl-800.webp'
OUT = 'public/images/hero-ladakh/girl-hair.png'
im = np.asarray(Image.open(SRC).convert('RGBA')).astype(float)
h, w = im.shape[:2]
r, g, b, a = [im[..., i] for i in range(4)]
mx, mn = im[..., :3].max(-1), im[..., :3].min(-1)
hair = (a > 128) & (r > g * 1.35) & (r > b * 1.25) & (mx < 190) & (mx > 45) & (mx - mn > 35)
yy, xx = np.mgrid[0:h, 0:w] * np.array([800 / w, 800 / w])[:, None, None] if False else np.mgrid[0:h, 0:w]
sx, sy = xx * 800 / w, yy * 800 / w
# region of loose hair (frame of the 800 px sprite): left lock under the beanie + the long right mane, not the poncho
region = ((sy > 120) & (sy < 330) & (sx > 290) & (sx < 420)) | ((sy > 150) & (sy < 450) & (sx > 420) & (sx < 790) & ~((sx < 600) & (sy > 300)))
m = (hair & region).astype(float)
mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(10))
m = np.asarray(mi).astype(float) / 255
# weight: 0 at the roots (under the beanie rim), growing toward the tips
d = np.hypot((sx - 440) / 330, (sy - 190) / 230)
wgt = np.clip((d - 0.12) / 0.75, 0, 1) ** 1.3
out = np.clip(m * wgt * 1.4, 0, 1)
Image.fromarray((out * 255).astype(np.uint8)).resize((200, round(200 * h / w)), Image.LANCZOS).save(OUT)
prev = Image.open(SRC).convert('RGBA'); ov = Image.new('RGBA', prev.size, (0, 255, 0, 0))
ov.putalpha(Image.fromarray((out * 200).astype(np.uint8))); Image.alpha_composite(prev, ov).save('.local/screens/ladakh-v3.15/hair-mask.png')
