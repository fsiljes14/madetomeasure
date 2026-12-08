"""Cut each turnaround sheet into four frames (front, q34, side, back).

The cut between two figures is the column with the least foreground (non-backdrop)
pixels near the expected quarter line. Each figure is then re-centred on a frame of
fixed size, padded with the backdrop colour, so the viewer can blend frames cleanly.
The model doesn't always turn the same way, so ¾ and side frames are flipped to face
frame-right using assets/sheets/orientation.json (hand-labelled face direction, L/R).

Usage:  python3 tools/split_sheets.py      (run from the project root)
Input:  assets/sheets/src/<gender>-<sleeve>-<ease>-<length>.jpg
Output: assets/sheets/frames/<gender>-<sleeve>-<ease>-<length>-<angle>.jpg
"""
import glob, json, os
import numpy as np
from PIL import Image

ANGLES = ['front', 'q34', 'side', 'back']
OUT = 'assets/sheets/frames'
FRAME_W = 560  # output frame width (height stays at the sheet height)


def foreground(rgb):
    """Pixels that differ clearly from the (estimated) backdrop colour."""
    bg = np.median(np.concatenate([rgb[:20].reshape(-1, 3), rgb[:, :12].reshape(-1, 3), rgb[:, -12:].reshape(-1, 3)]), axis=0)
    return np.abs(rgb - bg).sum(-1) > 40, bg


def split(path, orient):
    im = Image.open(path).convert('RGB')
    rgb = np.asarray(im).astype(np.float32)
    h, w, _ = rgb.shape
    fg, bg = foreground(rgb)
    col = fg.sum(0).astype(float)
    cuts = [0]
    for k in (1, 2, 3):
        lo, hi = int(w * k / 4 - w * 0.08), int(w * k / 4 + w * 0.08)
        cuts.append(lo + int(np.argmin(col[lo:hi])))
    cuts.append(w)
    stem = os.path.splitext(os.path.basename(path))[0]
    for i, angle in enumerate(ANGLES):
        a, b = cuts[i], cuts[i + 1]
        part = rgb[:, a:b]
        pfg = fg[:, a:b]
        xs = np.where(pfg.sum(0) > 4)[0]
        cx = (xs.min() + xs.max()) / 2 if len(xs) else (b - a) / 2
        frame = np.empty((h, FRAME_W, 3), np.float32)
        frame[:] = bg
        # Paste the slice so the figure's centre lands in the middle of the frame.
        off = int(round(FRAME_W / 2 - cx))
        src_a, dst_a = max(0, -off), max(0, off)
        n = min(part.shape[1] - src_a, FRAME_W - dst_a)
        frame[:, dst_a:dst_a + n] = part[:, src_a:src_a + n]
        out = Image.fromarray(frame.astype(np.uint8))
        if orient.get(stem, {}).get(angle) == 'L':
            out = out.transpose(Image.FLIP_LEFT_RIGHT)
        out.save(f'{OUT}/{stem}-{angle}.jpg', quality=92)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    files = sorted(glob.glob('assets/sheets/src/*.jpg'))
    orient = json.load(open('assets/sheets/orientation.json'))
    for f in files:
        split(f, orient)
    print('split', len(files), 'sheets')
