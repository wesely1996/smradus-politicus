#!/usr/bin/env python3
"""Cut a generated 7-column art sheet into card pictures. Needs Pillow (pip install pillow)."""
import argparse, json, pathlib
from PIL import Image, ImageOps

root = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'art'
sheets = json.loads((root / 'sheets.json').read_text())
a = argparse.ArgumentParser()
a.add_argument('sheet', choices=['people', 'monsters'])
a.add_argument('image')
a.add_argument('--first-row', type=int, default=1)
a.add_argument('--rows', type=int, default=7, help='rows in this image')
a.add_argument('--inset', type=float, default=0.03, help='share of each cell trimmed on every side to remove grid lines')
o = a.parse_args()

ids = sheets[o.sheet][(o.first_row - 1) * 7:][: o.rows * 7]
im = Image.open(o.image).convert('RGB')
w, h = im.width / 7, im.height / o.rows
for i, card in enumerate(ids):
    x, y = i % 7 * w, i // 7 * h
    cell = im.crop((round(x + w * o.inset), round(y + h * o.inset), round(x + w * (1 - o.inset)), round(y + h * (1 - o.inset))))
    ImageOps.fit(cell, (440, 320), Image.LANCZOS, centering=(0.5, 0.35)).save(root / 'cards' / f'{card}.jpg', quality=84)
    for face, source in sheets['faces'].items():
        if source == card:
            ImageOps.fit(cell, (420, 420), Image.LANCZOS).save(root / 'faces' / f'{face}.jpg', quality=84)
print(f'Wrote {len(ids)} pictures. Restart the dev server to see them.')
