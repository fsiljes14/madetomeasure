"""Write the far layer of the front-page depth stage.

Usage:  python3 tools/depth_layers.py          (run from the project root)
Output: assets/depth/workshop.webp — the factory hall, lossy and small (no alpha).
The near layer is the turntable model (assets/turntable/*.webp, see cutout_turntable.py).
"""
import os

from PIL import Image

OUT = 'assets/depth'

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    Image.open('assets/vintage/factory.jpg').convert('RGB').save(f'{OUT}/workshop.webp', quality=72, method=6)
    print(f'workshop.webp: {os.path.getsize(f"{OUT}/workshop.webp") // 1024} KB')
