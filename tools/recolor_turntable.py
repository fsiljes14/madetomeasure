"""Recolour every turntable frame into the four palette colours at web size.

Usage:  python3 tools/recolor_turntable.py        (run from the project root)
Input:  assets/sheets/frames/<gender>-<sleeve>-<ease>-<length>-<angle>.jpg  (from split_sheets.py)
Output: assets/turntable/<gender>-<sleeve>-<ease>-<length>-<angle>-<colour>.jpg
Skips frames whose outputs are already newer than the source. Runs in parallel.
"""
import glob, os, sys
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(__file__))
from recolor_studio import COLOURS, recolour


def todo(src):
    stem = os.path.splitext(os.path.basename(src))[0]
    pattern = f'assets/turntable/{stem}-{{colour}}.jpg'
    outs = [pattern.format(colour=c) for c in COLOURS]
    fresh = all(os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(src) for o in outs)
    return None if fresh else (src, pattern)


def work(job):
    src, pattern = job
    angle = os.path.splitext(src)[0].rsplit('-', 1)[1]  # front | q34 | side | back
    recolour(src, pattern, angle=angle)


if __name__ == '__main__':
    os.makedirs('assets/turntable', exist_ok=True)
    jobs = [j for j in map(todo, sorted(glob.glob('assets/sheets/frames/*.jpg'))) if j]
    with Pool(max(1, (os.cpu_count() or 2) - 1)) as pool:
        pool.map(work, jobs)
    print('recoloured', len(jobs), 'frames')
