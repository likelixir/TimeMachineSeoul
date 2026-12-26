"""Make one local HTML album from the exact archived PNGs. Python standard library only."""
from base64 import b64encode
from hashlib import sha256
from html import escape
from pathlib import Path
from urllib.parse import urlparse
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]) if len(sys.argv) > 1 else root / '.work' / 'TimeMachineSeoul-gallery.html'
target.parent.mkdir(parents=True, exist_ok=True)
src = root / 'docs' / 'gallery.html'
text = src.read_text(encoding='utf-8')
pages = re.findall(r"^ \['[^']+','([^']+)'", text, re.M)
assert len(pages) == 19 and len(set(pages)) == len(pages)
assets = {}

def inline(file, mime):
    payload = file.resolve()
    assert root in payload.parents and not file.is_symlink()
    data = payload.read_bytes()
    if mime == 'image/png':
        assert data.startswith(b'\x89PNG\r\n\x1a\n')
    return 'data:' + mime + ';base64,' + b64encode(data).decode('ascii')

for name in pages:
    assets[name] = inline(root / 'docs/screenshots' / (name + '.png'), 'image/png')
path_expr = "const path=name=>'screenshots/'+name+'.png'"
assert text.count(path_expr) == 1
text = text.replace(path_expr, "const album=" + json.dumps(assets, separators=(',', ':')) + "\nconst path=name=>album[name]")
for name, mime in [('mark.svg','image/svg+xml'),('fonts/text.woff','font/woff'),('fonts/bold.woff','font/woff'),('fonts/serif.woff','font/woff')]:
    assert text.count('../public/'+name)==1
    text = text.replace('../public/'+name,inline(root/'public'/name,mime))
notice = (root / 'public/fonts/OFL.txt').read_text(encoding='utf-8')
text = text.replace('</footer>', '</footer><details style="margin:0 4% 24px;font-size:13px;color:#526259"><summary style="cursor:pointer">글꼴과 이용 조건</summary><pre style="white-space:pre-wrap;font-size:12px">'+escape(notice)+'</pre></details>')
assert '../public/' not in text
for addr in re.findall(r'href="([^"]+)"', text):
    assert urlparse(addr).scheme in {'data','https'}
target.write_text(text, encoding='utf-8')
print('Local gallery',len(pages),'screens,',target.stat().st_size,'bytes',sha256(target.read_bytes()).hexdigest())
