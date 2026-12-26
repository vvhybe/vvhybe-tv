# The dark the plates of a break stand in: the end of the opening, far off and out of focus, the logo taken out of it.
#   python3 onair/room.py <frame> public/lens/room.webp
# The frame: node onair/render.mjs /tmp/films opening@21.5
import sys

import numpy as np
from PIL import Image, ImageFilter

FAR = 11  # how far out of focus, in pixels
LEFT = 0.62  # of its light

frame, out = sys.argv[1:]
image = Image.open(frame).convert("RGB")
W, H = image.size
xx = np.mgrid[0:H, 0:W][1]
# the logo and its glow go, and the dark on either side closes over them
keep = np.clip((np.abs(xx - W / 2) - 210) / 60, 0, 1)


def spread(a, r):
    a = np.clip(a, 0, 255).astype("uint8")
    return np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(r))).astype(float)


colour = np.asarray(image).astype(float)
dust = np.where(colour.max(axis=2, keepdims=True) < 60, colour, 14)
dark = spread(dust * keep[..., None], 120) / np.maximum(spread(255 * keep, 120) / 255, 0.02)[..., None]
room = colour * keep[..., None] + dark * (1 - keep[..., None])
far = spread(room, FAR) * LEFT
grain = np.random.default_rng(1).uniform(-0.9, 0.9, (H, W, 1))  # so near to black, a smooth dark would show its steps
Image.fromarray(np.clip(far + grain, 0, 255).astype("uint8")).save(out, quality=90, method=6)
