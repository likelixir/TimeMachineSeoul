"""Compress our own orthographic Cycles elevation tiles for distant buildings."""
from PIL import Image
from pathlib import Path
for name in ['south','north','west','tiles']:
    src=Path('.work')/('facade-'+name+'.png')
    with Image.open(src) as im:
        im.save(Path('public/assets/pbr')/(src.stem+'.webp'),quality=93,method=6)
