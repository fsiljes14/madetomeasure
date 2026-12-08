"""Recolour the chroma-green studio shots into the four t-shirt colours.

The t-shirt is keyed by hue; its brightness (folds, shadows) is kept as a shading
map and re-applied to each target colour, so model, pose and light stay identical.

Usage:  python3 tools/recolor_studio.py      (run from the project root)
Input:  assets/studio/src/{men,women}-green.png
Output: assets/studio/{men,women}-{white,navy,tobacco,sage}.jpg
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageFilter
from brand_label import add_label

COLOURS = {  # sRGB, matched to the palette in js/ui.js
    'white': (238, 236, 230),
    'navy': (30, 38, 56),
    'tobacco': (148, 106, 72),
    'sage': (142, 151, 138),
}


def srgb_to_lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255


def key_mask(rgb):
    """Soft mask of green fabric pixels, keyed on hue + saturation so slightly
    teal or desaturated greens still key, while skin, hair and the warm backdrop don't."""
    c = rgb / 255.0
    mx, mn = c.max(-1), c.min(-1)
    delta = mx - mn + 1e-6
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    hue = np.where(mx == g, 60 * ((b - r) / delta) + 120,
          np.where(mx == r, (60 * ((g - b) / delta)) % 360, 60 * ((r - g) / delta) + 240))
    sat = delta / (mx + 1e-6)
    m_h = np.clip((hue - 70) / 12, 0, 1) * np.clip((185 - hue) / 12, 0, 1)
    m_s = np.clip((sat - 0.2) / 0.15, 0, 1)
    m_v = np.clip((mx - 0.08) / 0.1, 0, 1)
    m = m_h * m_s * m_v
    img = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(img) / 255.0


def recolour(path, out_pattern, max_width=None, angle=None):
    """Write one recoloured copy per palette colour: out_pattern.format(colour=...).
    With an angle, the brand label is sewn on at the side seam (see brand_label.py)."""
    src = Image.open(path).convert('RGB')
    if max_width and src.width > max_width:
        src = src.resize((max_width, round(src.height * max_width / src.width)), Image.LANCZOS)
    rgb = np.asarray(src).astype(np.float32)
    mask = key_mask(rgb)[..., None]
    lin = srgb_to_lin(rgb)
    # Shading = green-channel luminance relative to the fabric's typical brightness.
    lum = lin[..., 1]
    ref = np.median(lum[mask[..., 0] > 0.9])
    shade = np.clip(lum / ref, 0, 1.6)[..., None]

    # Despill: green light bounces onto skin and trousers near the fabric.
    # Within a band around the t-shirt, cap green at a red/blue blend (skin and
    # neutrals naturally sit below it), fading out with distance.
    hard = Image.fromarray((mask[..., 0] > 0.5).astype(np.uint8) * 255)
    near = np.asarray(hard.filter(ImageFilter.MaxFilter(61)).filter(ImageFilter.GaussianBlur(12))) / 255.0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # Skin shadows sit around g ≈ 0.7·r; neutrals (r ≈ g ≈ b) must stay untouched.
    cap = np.minimum(g, np.maximum(0.74 * r + 0.08 * b, (r + b) / 2 + 4))
    base = rgb.copy()
    base[..., 1] = g + (cap - g) * np.clip(near * 1.4, 0, 1)
    base = srgb_to_lin(np.clip(base, 0, 255))

    for name, c in COLOURS.items():
        target = srgb_to_lin(np.array(c, np.float32))
        # Dark colours need a little more contrast in the folds to read as fabric.
        gamma = 1.25 if target.mean() < 0.1 else 1.0
        fabric = target * shade ** gamma
        out = lin_to_srgb(base * (1 - mask) + fabric * mask)
        img = Image.fromarray(np.nan_to_num(out).astype(np.uint8))
        if angle:
            img = add_label(img, mask[..., 0] > 0.5, angle, rgb)
        img.save(out_pattern.format(colour=name), quality=86, optimize=True, progressive=True)


if __name__ == '__main__':
    for who in ('men', 'women'):
        recolour(f'assets/studio/src/{who}-green.png', f'assets/studio/{who}-{{colour}}.jpg', angle='front')
        print('wrote', who)
