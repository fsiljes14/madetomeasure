"""Turn the archive photographs into 3D scenes for the front-page factory walk.

Usage:  python tools/photo_depth.py <depth-dir>            (run from the project root)
  <depth-dir> holds one 16-bit depth PNG per photo, named by its key (hall.png, …).
  Missing ones are estimated with Depth Anything V2 Large, which needs torch and
  transformers (pip install torch transformers); existing ones are reused.
Output: assets/scenes/<key>.webp        the photo, its worn print border cropped off
        assets/scenes/<key>-depth.png   near depth (white = near), lightly smoothed
        assets/scenes/<key>-back.png    "background" depth: near objects eroded away, so
                                        a second layer can fill what they uncover
"""
import os, sys

import numpy as np
from PIL import Image, ImageFilter

SRC = 'assets/vintage'
OUT = 'assets/scenes'
# key -> source photo, in the walk's order (chapters: World.CHAPTERS in js/views/world.js).
PHOTOS = {
    'hall': 'Vintage Textile Mill Workshop with Looms-5.png',
    'light': 'Vintage Textile Workshop Weaver-4.png',
    'hands': 'Vintage Weaver in an Antique Loom Workshop-1.png',
    'ledger': 'Antique Weaver’s Workshop Ledger-6.png',
    'yarn': 'Vintage Textile Mill Interior-3.png',
}
CROP = 0.045  # share of each edge to trim: the torn, cracked border of the old print


def estimate(depth_dir, missing):
    import torch
    from transformers import pipeline
    pipe = pipeline('depth-estimation', model='depth-anything/Depth-Anything-V2-Large-hf', device='cpu')
    for key in missing:
        im = Image.open(os.path.join(SRC, PHOTOS[key])).convert('RGB')
        with torch.no_grad():
            d = pipe(im)['predicted_depth'].squeeze().cpu().numpy()
        d = np.array(Image.fromarray(d).resize(im.size, Image.BICUBIC))
        d = (d - d.min()) / (d.max() - d.min())
        Image.fromarray((d * 65535).astype(np.uint16)).save(os.path.join(depth_dir, f'{key}.png'))


def crop(im):
    w, h = im.size
    dx, dy = int(w * CROP), int(h * CROP)
    return im.crop((dx, dy, w - dx, h - dy))


def to8(arr):
    return Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))


def build(key, depth_dir):
    photo = crop(Image.open(os.path.join(SRC, PHOTOS[key])).convert('RGB'))
    depth = np.asarray(crop(Image.open(os.path.join(depth_dir, f'{key}.png')))).astype(np.float32) / 65535
    depth = (depth - depth.min()) / (depth.max() - depth.min())
    photo.save(f'{OUT}/{key}.webp', quality=84, method=6)

    small = (photo.width // 2, photo.height // 2)  # depth needs no more than half resolution
    near = to8(depth).resize(small, Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.2))
    near.save(f'{OUT}/{key}-depth.png', optimize=True)
    # Background: a wide min-filter pushes every near object back to what surrounds it.
    back = to8(depth).resize((small[0] // 2, small[1] // 2), Image.BILINEAR)
    back = back.filter(ImageFilter.MinFilter(15)).filter(ImageFilter.GaussianBlur(6)).resize(small, Image.BILINEAR)
    back.save(f'{OUT}/{key}-back.png', optimize=True)
    size = sum(os.path.getsize(f'{OUT}/{key}{s}') for s in ('.webp', '-depth.png', '-back.png'))
    print(f'{key}: {photo.size[0]}x{photo.size[1]}, {size // 1024} KB')


if __name__ == '__main__':
    depth_dir = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    missing = [k for k in PHOTOS if not os.path.exists(os.path.join(depth_dir, f'{k}.png'))]
    if missing:
        estimate(depth_dir, missing)
    for key in PHOTOS:
        build(key, depth_dir)
