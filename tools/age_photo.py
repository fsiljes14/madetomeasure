"""Age a modern photo into an old print, matching the archive photos (weaver, ledger).

Steps: warm monochrome -> softened focus -> film grain -> vignette -> fine scratches
and creases -> worn, rounded corners on a cream paper edge.

Usage: python3 tools/age_photo.py assets/box.jpg assets/vintage/box.jpg [--seed 7] [--crop L T R B] [--tint 0.6] [--lift 0.6]
"""
import argparse
import random

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

PAPER = (231, 223, 207)  # matches the site's --bg so the worn corners blend in


def monochrome(im, tint=0.0, lift=0.0):
    """Warm black-and-white with lifted blacks, like a faded silver print.

    tint: 0..1, how much of the original colour to hand-tint back in (keeps a product
          readable, e.g. a navy tee). lift: 0..1, raises the shadows so dark cloth
          keeps its folds and seams instead of turning into a black block."""
    g = ImageOps.grayscale(im)
    if lift:
        # Gamma below 1 opens up the shadows; blacks start at a faded grey.
        floor, gamma = 40 * lift, 1 - 0.38 * lift
        g = g.point(lambda v: int(floor + (255 - floor) * (v / 255) ** gamma))
    g = ImageEnhance.Contrast(g).enhance(1.25 - 0.2 * lift)
    toned = ImageOps.colorize(g, black=(34, 30, 26), white=(224, 216, 200), mid=(122, 114, 102))
    if tint:
        # Hand-tinting: muted original colour, multiplied onto the toned print.
        colour = ImageEnhance.Color(im).enhance(0.75)
        colour = ImageEnhance.Brightness(colour).enhance(1 + 0.6 * lift)
        tinted = ImageChops.multiply(toned, ImageChops.blend(Image.new("RGB", im.size, (255, 255, 255)), colour, 0.85))
        tinted = ImageEnhance.Brightness(tinted).enhance(1.18)
        toned = Image.blend(toned, tinted, tint)
    return toned.filter(ImageFilter.GaussianBlur(0.9))  # old lenses were never razor sharp


def grain(im, rnd, amount=26):
    """Film grain: coarse noise, slightly blurred so it reads as clumps, not pixels."""
    w, h = im.size
    noise = Image.effect_noise((w // 2, h // 2), amount).resize((w, h), Image.BILINEAR)
    noise = noise.filter(ImageFilter.GaussianBlur(0.6)).convert("RGB")
    return ImageChops.blend(im, ImageChops.overlay(im, noise), 0.55)


def vignette(im, strength=0.7):
    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).ellipse((-w * 0.18, -h * 0.22, w * 1.18, h * 1.22), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(min(w, h) * 0.16))
    dark = ImageEnhance.Brightness(im).enhance(1 - strength)
    return Image.composite(im, dark, mask)


def scratches(im, rnd, count=14, clear=False):
    """Hairline scratches (light) and a couple of creases (light line + dark shadow)."""
    w, h = im.size
    layer = im.copy()
    d = ImageDraw.Draw(layer)
    for _ in range(count):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h)
        if clear and abs(x / w - 0.5) < 0.32 and abs(y / h - 0.55) < 0.32:
            continue  # keep the centre (the product) free of scratches
        length, angle = rnd.uniform(15, 120), rnd.uniform(-1.4, 1.4)
        pts = [(x, y)]
        for _ in range(4):  # slightly wandering line
            x += length / 4 * rnd.uniform(0.6, 1.0)
            y += length / 4 * angle * rnd.uniform(0.3, 1.0)
            pts.append((x, y))
        d.line(pts, fill=(214, 208, 196), width=1)
    for _ in range(2):  # creases run from an edge, like a folded print
        if rnd.random() < 0.5:
            x0, y0 = rnd.uniform(0, w * 0.3), 0
            x1, y1 = x0 + rnd.uniform(w * 0.1, w * 0.3), rnd.uniform(h * 0.15, h * 0.35)
        else:
            x0, y0 = w, rnd.uniform(h * 0.55, h)
            x1, y1 = w - rnd.uniform(w * 0.1, w * 0.25), y0 + rnd.uniform(-h * 0.2, h * 0.1)
        d.line([(x0, y0), (x1, y1)], fill=(60, 54, 46), width=2)
        d.line([(x0 + 2, y0 + 1), (x1 + 2, y1 + 1)], fill=(246, 242, 232), width=1)
    for _ in range(140):  # dust specks
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h), rnd.uniform(0.4, 1.4)
        if clear and abs(x / w - 0.5) < 0.25 and abs(y / h - 0.55) < 0.25:
            continue
        d.ellipse((x - r, y - r, x + r, y + r), fill=(40, 36, 30) if rnd.random() < 0.6 else (230, 224, 212))
    return Image.blend(im, layer, 0.4)


def worn_edges(im, rnd, radius=22, band=9):
    """Rounded corners and a ragged, frayed edge (noise thresholded in a thin border
    band), plus darker edge burn, revealing the paper behind."""
    w, h = im.size
    base = Image.new("L", (w, h), 0)
    ImageDraw.Draw(base).rounded_rectangle((band, band, w - band, h - band), radius=radius, fill=255)
    noise = Image.effect_noise((w // 3, h // 3), 55).resize((w, h), Image.BICUBIC)
    # Distance-like ramp from the edge: blur the hard shape, then let noise nibble it.
    ramp = base.filter(ImageFilter.GaussianBlur(band * 0.9))
    mask = ImageChops.add(ramp, noise, scale=1.0, offset=-100).point(lambda v: 255 if v > 150 else 0)
    mask = mask.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(0.7))
    # Edge burn: darken a soft band just inside the edge, like handled, aged paper.
    burn = ImageEnhance.Brightness(im).enhance(0.72)
    inner = base.filter(ImageFilter.GaussianBlur(band * 2.5))
    im = Image.composite(im, burn, inner)
    return Image.composite(im, Image.new("RGB", (w, h), PAPER), mask)


def crop(im, box):
    """box = (left, top, right, bottom) as fractions of the image."""
    w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))


def age(src, dst, seed=7, box=None, tint=0.0, lift=0.0):
    rnd = random.Random(seed)
    im = Image.open(src).convert("RGB")
    if box:
        im = crop(im, box)
    im = monochrome(im, tint, lift)
    im = grain(im, rnd)
    im = vignette(im, 0.7 - 0.25 * lift)
    im = scratches(im, rnd, clear=bool(tint or lift))
    im = worn_edges(im, rnd)
    im.save(dst, quality=86, optimize=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("src")
    p.add_argument("dst")
    p.add_argument("--seed", type=int, default=7)
    p.add_argument("--crop", type=float, nargs=4, metavar=("L", "T", "R", "B"), help="crop box as fractions, e.g. .1 .05 1 1")
    p.add_argument("--tint", type=float, default=0.0, help="0..1 hand-tinted colour (keep a product readable)")
    p.add_argument("--lift", type=float, default=0.0, help="0..1 open up the shadows (dark cloth keeps detail)")
    a = p.parse_args()
    age(a.src, a.dst, a.seed, a.crop, a.tint, a.lift)
