"""Erzeugt kleine Vorschaubilder (384 px, WebP) aus public/icons/*.png nach public/icons/klein/.

Die Originale (1024 px, ca. 1 MB) bleiben für die Großansicht; Listen und Porträts nutzen die kleinen Bilder.
Aufruf: python3 scripts/vorschaubilder.py   (braucht Pillow). Nach neuen Bildern erneut ausführen.
"""
from pathlib import Path
import sys

from PIL import Image

ordner = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'public' / 'icons')
ziel = ordner / 'klein'
ziel.mkdir(exist_ok=True)
for png in sorted(ordner.glob('*.png')):
    im = Image.open(png).convert('RGB')
    im.thumbnail((384, 384), Image.LANCZOS)
    im.save(ziel / (png.stem + '.webp'), 'WEBP', quality=82, method=4)
    print(png.stem)
