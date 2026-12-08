"""Cut the model out of every turntable frame so the viewer can show any backdrop.

Usage:  python3 tools/cutout_turntable.py <mask-dir>     (run from the project root)
Input:  assets/turntable/*.jpg
Output: assets/turntable/*.webp — same frame, transparent background
Masks come from tools/cutout.swift (macOS Vision, on-device). Existing masks are reused.
"""
import glob, os, subprocess, sys
from multiprocessing import Pool

from PIL import Image, ImageFilter


def make_masks(frames, mask_dir, batch=60):
    todo = [f for f in frames if not os.path.exists(os.path.join(mask_dir, os.path.basename(f)[:-4] + '.png'))]
    for i in range(0, len(todo), batch):
        subprocess.run(['swift', 'tools/cutout.swift', mask_dir, *todo[i:i + batch]], check=True)


def cut(job):
    src, mask_path = job
    im = Image.open(src).convert('RGB')
    # A touch of feathering so the edge sits softly on the backdrop.
    mask = Image.open(mask_path).convert('L').filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(mask)
    im.save(src[:-4] + '.webp', quality=82, method=6)


if __name__ == '__main__':
    mask_dir = sys.argv[1]
    os.makedirs(mask_dir, exist_ok=True)
    frames = sorted(glob.glob('assets/turntable/*.jpg'))
    make_masks(frames, mask_dir)
    jobs = [(f, os.path.join(mask_dir, os.path.basename(f)[:-4] + '.png')) for f in frames]
    with Pool() as pool:
        pool.map(cut, jobs)
    print(f'{len(jobs)} cutouts written')
