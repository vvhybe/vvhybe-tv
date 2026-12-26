# The logo with its upper bowl cut open, for the page to look through: python3 onair/lens.py <frame> public/lens/mark.webp
# The frame is the bumper as it comes to rest, before its word: node onair/render.mjs /tmp/films enter@6.1
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1080
MIDDLE = 960
# in the mark's own units (src/mark/pieces.ts): the outside of all its strokes, and the inside of its upper bowl
OUTSIDE = (67, 42, 1655, 2885)
BOWL = [(556, 190), (990, 190), (1262, 428), (1262, 925), (860, 1302), (556, 1016)]
HALO = (900, 560)  # how far its warm light goes before the black

frame, out = sys.argv[1:]
colour = np.asarray(Image.open(frame).convert("RGB")).astype(float)
light = colour.max(axis=2)
light_near = np.where(np.abs(np.arange(W) - MIDDLE) < 180, light, 0)  # the logo, and not the dust round it

ys, xs = np.where(light_near > 70)
left, right = np.percentile(xs, [0.05, 99.95])
top, foot = np.percentile(ys, [0.05, 99.95])
k = (foot - top) / (OUTSIDE[3] - OUTSIDE[1])
x0 = (left + right) / 2 - k * (OUTSIDE[0] + OUTSIDE[2]) / 2
bowl = [(x0 + k * u, top + k * (v - OUTSIDE[1])) for u, v in BOWL]


def grey(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8"))


def back(image):
    return np.asarray(image).astype(float) / 255


large = Image.new("L", (W * 4, H * 4), 0)
ImageDraw.Draw(large).polygon([(4 * x, 4 * y) for x, y in bowl], fill=255)
metal = grey(light_near > 60).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(3))
hole = back(large.resize((W, H), Image.LANCZOS)) * (1 - back(metal))
hole = back(grey(hole).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1)))
hole *= np.clip(0.45 + 1.1 * (back(grey(hole).filter(ImageFilter.GaussianBlur(9))) - 0.35), 0, 1)  # the metal's shadow

yy, xx = np.mgrid[0:H, 0:W]
near = np.clip((1 - np.hypot((xx - MIDDLE) / HALO[0], (yy - (top + foot) / 2) / HALO[1])) / 0.45, 0, 1)
near = np.maximum(near * near * (3 - 2 * near), light_near > 70)
rgb = np.clip(colour - 3, 0, 255) * near[..., None]
Image.fromarray(np.dstack([rgb, 255 * (1 - hole)]).astype("uint8")).save(out, quality=90, alpha_quality=95, method=6)
xs, ys = zip(*bowl)
print(f"the bowl's middle: {(min(xs) + max(xs)) / 2:.0f}, {(min(ys) + max(ys)) / 2:.0f}; {max(xs) - min(xs):.0f} across")
