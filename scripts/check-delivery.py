"""Verify locally archived captures and checks, optionally ZIP and live loopback player.
Run from the project root after the final capture pass. No remote services are used.
"""
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen
from collections import Counter
from hashlib import sha256
from zipfile import ZipFile
import argparse
import json
import os
import re
import struct
import zlib

root = Path(__file__).resolve().parents[1]
os.chdir(root)
parser = argparse.ArgumentParser()
parser.add_argument('--zip', type=Path, help='Local exhibit archive created by package-local.py')
parser.add_argument('--live', action='store_true', help='Compare each dist file with local player port 4173')
parser.add_argument('--album', type=Path, help='Standalone album created by package-gallery.py')
args = parser.parse_args()

def data(file):
    return json.loads(Path(file).read_text(encoding='utf-8'))

def verify_links():
    md = [*Path('.').glob('*.md'),*Path('docs').glob('*.md')]
    assert {'README.md','RECONSTRUCTION.md','PROGRESS.md','QA.md','SOURCES.md'} <= {p.name for p in md}
    n=0
    for f in md:
        for s in re.findall(r'\]\(([^)]+)\)',f.read_text(encoding='utf-8')):
            href=urlsplit(s)
            if href.scheme or not href.path:
                continue
            link=(f.parent/unquote(href.path)).resolve()
            assert root in link.parents and link.exists(),(f,s)
            n+=1
    print('Checked',n,'relative paths across',len(md),'research and operating documents')

def verify_png(f):
    raw=f.read_bytes()
    assert raw[:8]==b'\x89PNG\r\n\x1a\n',f
    i=8
    ended=False
    compressed=0
    while i<len(raw):
        n=struct.unpack_from('>I',raw,i)[0]
        chunk=raw[i+4:i+n+8]
        assert len(chunk)==4+n and zlib.crc32(chunk)==struct.unpack_from('>I',raw,i+8+n)[0],f
        if chunk[:4]==b'IDAT':
            compressed+=n
        if chunk[:4]==b'IEND':
            ended=True
        i+=n+12
    assert ended and i==len(raw) and compressed>10000, f
    w,h=struct.unpack_from('>II',raw,16)
    assert w>=320 and h>=320,(w,h,f)
    return w,h

def verify_evidence():
    shots=Path('docs/screenshots')
    imgs={f:verify_png(f) for f in shots.rglob('*.png')}
    ui=data(shots/'captures.json')
    assert ui['build']=='preview' and not ui['errors'] and len(ui['stats'])==26
    for name,m in ui['stats'].items():
        size=imgs[shots/(name+'.png')]
        assert size==tuple(m['viewport']) and m['dom']==size[0]
        assert m['gpu']['error']==m['first']['error']==0 and m['first']['sample'][3]==255
        assert not m['moving'] and m['triangles']>0 and m['calls']>0
    hi=data(shots/'stills/stills.json')
    assert not hi['errors'] and hi['origin']=='http://127.0.0.1:4173'
    assert set(hi['results'])=={'aerial','lane','dusk','center','shops','garden'}
    for name,m in hi['results'].items():
        assert imgs[shots/'stills'/(name+'.png')]==(1920,1080)
        assert m['quality']=='high' and not m['moving'] and m['read']['error']==0
        assert m['width']>=1920 and m['height']>=1080
    assert imgs[shots/'pilot-1920.png']==verify_png(Path('docs/iterations/05/cycles.png'))==(1920,1080)
    for folder,n in [('comparison',11),('details',10),('objects',15)]:
        assert len(list((shots/folder).glob('*.png')))==n,folder
    assert len(set(sha256(f.read_bytes()).digest() for f in imgs))>70
    print('PNG signatures, chunk lengths and CRC verified',len(imgs),dict(Counter(imgs.values())))
    try:
        from PIL import Image,ImageStat
    except ImportError:
        print('Optional JPEG/PNG decode and tonal range checks skipped (requires Pillow)')
    else:
        low=255
        for img,size in imgs.items():
            with Image.open(img) as frame:
                assert frame.size==size
                stat=ImageStat.Stat(frame)
                contrast=min(stat.stddev[:3])
                assert contrast>5,(img,contrast)
                low=min(low,contrast)
        print('Decoded all captured PNGs, minimum per-channel standard deviation',round(low,2))
    checks=data('docs/bench/sizes.json')['results']
    assert len(checks)==63 and all(not c['warnings'] for c in checks)
    assert len({(r['width'],r['height']) for r in checks})==19
    tests=Path('docs/bench/e2e.txt').read_text(encoding='utf-8')
    assert '15 passed' in tests and tests.count('✓')==15
    assert '50 passed' in Path('docs/bench/clean-build.txt').read_text(encoding='utf-8')
    gallery=data('docs/bench/gallery.json')['report']
    assert len(gallery)==4 and all(not r['errors'] and r['count']==19 for r in gallery)
    assert all(r['requests']==1 for r in gallery if r['standalone'])
    for path in Path('docs/bench').glob('performance*.json'):
        perf=data(path)
        assert not perf['errors'] and perf['build']=='production'
        assert len(perf['runs'])==2
        for r in perf['runs']:
            assert r['first']>0 and not r['error']
            assert r['walkMotion']['distance']>1 and r['warmMotion']['wholeFps']>0
    print('E2E, clean build, size sweep, evidence gallery, and motion logs verified')

def verify_player():
    folder=Path('dist')
    assert (folder/'index.html').is_file()
    files=[p for p in folder.rglob('*') if p.is_file()]
    records=data('data/photos.json')
    imgs={i['file'] for i in records}
    assert imgs=={p.name for p in (folder/'records').iterdir()} and len(imgs)==5
    for img in records:
        path=folder/'records'/img['file']
        assert sha256(path.read_bytes()).hexdigest()==img['sha256']
    assert not any(f.name in {'095236.jpg','095112.jpg','mf1745-10084.png'} for f in files)
    assert {p.name for p in folder.glob('**/*.jpg')}==imgs|{'start-wide.jpg','start-tall.jpg'}
    if args.zip:
        pref='TimeMachineSeoul-web/'
        with ZipFile(args.zip) as z:
            assert z.testzip() is None
            more={'SOURCES.md','START-KO.txt','data/sources.json','data/offer.json','scripts/serve.mjs'}
            assert set(z.namelist())=={pref+p.as_posix() for p in files}|{pref+p for p in more}
            for p in files:
                assert z.read(pref+p.as_posix())==p.read_bytes(),p
            for p in more:
                local=Path('docs/LOCAL.txt' if p=='START-KO.txt' else p).read_bytes()
                if p=='SOURCES.md':
                    local=local.replace(b'](public/records/',b'](dist/records/')
                assert z.read(pref+p)==local,p
            print('ZIP',len(z.namelist()),'files',args.zip.stat().st_size,'bytes',sha256(args.zip.read_bytes()).hexdigest())
    if args.live:
        for p in files:
            address='http://127.0.0.1:4173/'+p.relative_to(folder).as_posix()
            with urlopen(address,timeout=12) as r:
                assert r.geturl()==address and r.status==200
                assert r.read()==p.read_bytes(),p
        print('Local GET and body equality for',len(files),'production files')
    if args.album:
        import base64
        page=args.album.read_text(encoding='utf8')
        assets=json.loads(re.search(r'^const album=(.+)$',page,re.M).group(1))
        assert len(assets)==19
        for key,uri in assets.items():
            assert uri.startswith('data:image/png;base64,')
            assert base64.b64decode(uri.split(',',1)[1],validate=True)==(Path('docs/screenshots')/(key+'.png')).read_bytes(),key
        print('Standalone album contains 19 byte-identical PNGs and is',args.album.stat().st_size,'bytes')

verify_links()
verify_evidence()
if args.zip or args.live or args.album:
    verify_player()
