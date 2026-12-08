"""Print the brand mark onto the woven side label that is already in each photo.

Every shot was generated with a small cream label sewn into the side seam near the hem.
Rather than pasting a new label on top (which looks stuck-on), we find that label and
clean off the fake lettering the generator printed on it, then print the ruler mark —
turned 90°, strokes running across the narrow tag — with a multiply blend, so the tag
keeps its own light and edges.

If no label is visible (e.g. covered by a hand or sleeve), the photo is left untouched.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

TICKS = [28, 12, 11, 11, 19, 11, 11, 12, 28]  # same proportions as UI.logo()
INK = np.array([34, 31, 28], np.float32)


def _hem(mask):
    """Hem line and the two side seams at the hem. The hem is the widest run of columns
    whose lowest fabric pixel sits at (about) the same height as the centre's; sleeve
    cuffs end at a different height, so they are excluded."""
    has = mask.any(0)
    low = np.where(has, mask.shape[0] - 1 - np.argmax(mask[::-1], axis=0), -1)
    cx = int(np.median(np.where(has)[0]))
    hem_y = int(np.median(low[cx - 20:cx + 21]))
    tol = max(8, int((low.max() - np.argmax(mask.any(1))) * 0.035))
    ok = np.abs(low - hem_y) <= tol
    l = r = cx
    while r + 1 < len(ok) and ok[r + 1]:
        r += 1
    while l - 1 >= 0 and ok[l - 1]:
        l -= 1
    return hem_y, l, r


def _seam(mask, y0, y1, outward):
    """Per-row torso edge on one side, smoothed so short dents (the label) are ignored."""
    cx = int(np.median(np.where(mask[y0:y1])[1]))
    rows = np.arange(y0, y1)
    edge = np.full(len(rows), np.nan)
    for i, r in enumerate(rows):
        row = mask[r]
        if not row[cx]:
            continue
        if outward > 0:
            edge[i] = cx + int(np.argmin(row[cx:])) if not row[cx:].all() else len(row) - 1
        else:
            edge[i] = cx - int(np.argmin(row[cx::-1])) if not row[:cx + 1].all() else 0
    e = np.where(np.isnan(edge), np.nanmedian(edge), edge)
    base = ndimage.maximum_filter1d(e, 25) if outward > 0 else ndimage.minimum_filter1d(e, 25)
    return rows, ndimage.median_filter(base, 9).astype(int)


def find_label(src, mask):
    """Pixel mask + bounding box of the woven label at either side seam, or None.
    The label is a small, upright, low-saturation cream blob straddling the torso edge,
    distinguishable from the bright backdrop by being darker than it or by green spill
    from the shirt (the warm backdrop never has g > r)."""
    ys, _ = np.where(mask)
    if len(ys) < 500:
        return None
    height = ys.max() - ys.min()
    hem_y, _, _ = _hem(mask)
    y0, y1 = int(hem_y - height * 0.3), hem_y - 1
    c = src / 255.0
    mx, mn = c.max(-1), c.min(-1)
    lum = c.mean(-1)
    bg = np.median(np.concatenate([lum[:20].ravel(), lum[:, :10].ravel(), lum[:, -10:].ravel()]))
    spill = (c[..., 1] - c[..., 0]) > 0.025
    # Saturation kept below skin (~0.3) so hands by the hem aren't mistaken for a label.
    cream = (~mask) & (mn > 0.35) & ((mx - mn) / (mx + 1e-6) < 0.22) & ((lum < bg - 0.07) | spill)
    best = None
    for outward in (1, -1):
        rows, base = _seam(mask, y0, y1, outward)
        zone = np.zeros_like(mask)
        for r, b in zip(rows, base):
            lo, hi = (b - 12, b + 11) if outward > 0 else (b - 10, b + 13)
            zone[r, max(0, lo):max(0, hi)] = True
        lab, _ = ndimage.label(cream & zone)
        for k, sl in enumerate(ndimage.find_objects(lab), 1):
            h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            blob = lab[sl] == k
            area = int(blob.sum())
            if 20 <= area <= 600 and h <= height * 0.08 and w <= 18 and h >= w * 0.8:
                if best is None or area > best[0]:
                    best = (area, sl, blob)
    if not best:
        return None
    _, sl, blob = best
    full = np.zeros_like(mask)
    full[sl] = ndimage.binary_fill_holes(blob)
    return full, (sl[1].start, sl[0].start, sl[1].stop, sl[0].stop)


def _mark(w, h):
    """Alpha mask (0..1) of the mark turned 90°: horizontal strokes stacked top to bottom
    from a common left edge, fitted inside a w×h box. Rendered at 8× for clean strokes."""
    s = 8
    W, H = w * s, h * s
    im = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(im)
    span = H * 0.66
    gap = span / (len(TICKS) - 1)
    k = (W * 0.7) / max(TICKS)
    x0 = (W - max(TICKS) * k) / 2
    y0 = (H - span) / 2
    for i, t in enumerate(TICKS):
        y = y0 + i * gap
        d.line([(x0, y), (x0 + t * k, y)], fill=255, width=max(1, int(s * 0.7)))
    im = im.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.25))
    return np.asarray(im, np.float32) / 255.0


def add_label(img, mask, angle=None, src=None):
    """Print the mark onto the photo's own woven label. img: PIL RGB (recoloured);
    mask: bool t-shirt pixels; src: the green original (float array) to find the label."""
    if src is None:
        return img
    found = find_label(src, mask)
    if not found:
        return img
    label, (x0, y0, x1, y1) = found
    w, h = x1 - x0, y1 - y0
    if w < 4 or h < 8:
        return img
    # Inset a little so the print stays on the fabric of the tag, not its edge.
    ix, iy = max(1, w // 6), max(1, h // 8)
    a = np.zeros((h, w), np.float32)
    a[iy:h - iy, ix:w - ix] = _mark(w - 2 * ix, h - 2 * iy)
    lbl = label[y0:y1, x0:x1]
    a *= lbl * 0.92                          # ink only on the tag
    arr = np.asarray(img).astype(np.float32)
    region = arr[y0:y1, x0:x1]
    # Clean the tag first: the generator printed fake lettering on it. Refill it with its
    # own cream colour, keeping only the soft light/shadow across it (blurred luminance).
    m = lbl.astype(np.float32)
    cream = np.median(region[lbl], axis=0)
    lum = region.mean(-1)
    soft = ndimage.gaussian_filter(lum * m, 3) / np.maximum(ndimage.gaussian_filter(m, 3), 1e-3)
    shade = np.clip(soft / max(1e-3, float(np.median(lum[lbl]))), 0.75, 1.15)
    clean = cream[None, None, :] * shade[..., None]
    edge = ndimage.binary_erosion(lbl, iterations=1)    # keep the tag's outline pixels
    region[edge] = clean[edge]
    # Multiply blend: dark ink that keeps the tag's own shading.
    region[:] = region * (1 - a[..., None]) + region * (INK / 255.0) * a[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
