"""Package the Vite build as a local-only exhibit with its own source notices."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
import sys

base = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]) if len(sys.argv) > 1 else base / '.work' / 'TimeMachineSeoul-web.zip'
target.parent.mkdir(parents=True, exist_ok=True)
prefix = 'TimeMachineSeoul-web/'
art = base / 'dist'
if not (art / 'index.html').exists():
    raise FileNotFoundError('Run npm run build first')
data = json.loads((base / 'data/photos.json').read_text())
for item in data:
    path = art / 'records' / item['file']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256']
assert {f.name for f in (art / 'records').iterdir()} == {p['file'] for p in data}
with ZipFile(target, 'w', compression=ZIP_DEFLATED, compresslevel=6) as bundle:
    for src in sorted(art.rglob('*')):
        if not src.is_file():
            continue
        assert not src.is_symlink() and not src.name.startswith('.')
        bundle.write(src, prefix + src.relative_to(base).as_posix())
    # Include the complete local cross-reference and the JSON it links to.
    for filename in ['scripts/serve.mjs', 'scripts/plan-transform.mjs', 'docs/PLAN.md', 'docs/EVIDENCE.md',
                     'docs/SITE.md', 'scripts/osm-site.py', 'scripts/check-site-gdal.py', 'src/site/geo.ts']:
        bundle.write(base / filename, prefix + filename)
    for path in sorted((base / 'docs/site').glob('*.jpg')):
        if path.name not in {'plate.jpg','mobile-photo.jpg'}:
            bundle.write(path, prefix + 'docs/site/' + path.name)
    for path in sorted((base / 'data').glob('*.json')):
        assert not path.is_symlink()
        bundle.write(path, prefix + 'data/' + path.name)
    research = (base / 'docs/RIVER.md').read_text().replace('../README.md', '../START-KO.txt')
    research = research.replace(' · [검증 기록](../QA.md)', '')
    bundle.writestr(prefix + 'docs/RIVER.md', research.encode())
    bundle.write(base / 'docs/LOCAL.txt', prefix + 'START-KO.txt')
    notes = (base / 'SOURCES.md').read_text().replace('](public/records/', '](dist/records/')
    bundle.writestr(prefix + 'SOURCES.md', notes.encode())
with ZipFile(target) as bundle:
    assert bundle.testzip() is None
    assert prefix + 'dist/THIRD_PARTY.txt' in bundle.namelist()
    assert prefix + 'dist/fonts/OFL.txt' in bundle.namelist()
    print('Local build', len(bundle.namelist()), 'files,', target.stat().st_size, 'bytes')
