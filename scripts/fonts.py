"""Subset local Korean font files for the interface. Retain attribution and OFL."""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
texts = [Path('index.html'), *Path('src').rglob('*.ts'), *Path('data').glob('*.json')]
chars = set(''.join(p.read_text() for p in texts if p.exists()))
chars.update(map(chr,range(32,127)))
chars.update('™₩©㎡㎏°↑→←↓±×─―–—−∙·•…’‘“”《》〈〉±쌀연탄종합상가')
dest=Path('public/fonts')
dest.mkdir(exist_ok=True)
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/usr/share/fonts/opentype/noto/')
attribution=[]
for suffix,platform,family,weight in [
    ('serif', 'SerifCJK-Bold','Seoul Exhibit Serif','Bold'),
    ('text', 'SansCJK-Regular','Seoul Exhibit Sans','Regular'),
    ('bold', 'SansCJK-Bold','Seoul Exhibit Sans','Bold')]:
    f=TTFont(root/('Noto'+platform+'.ttc'),fontNumber=1)
    names=f['name']
    attribution.append(names.getDebugName(1)+' '+weight+' — '+names.getDebugName(0))
    opt=subset.Options()
    opt.hinting=False
    opt.name_IDs=[0,1,2,3,4,5,6,13,14,16,17]
    opt.name_languages=['*']
    sub=subset.Subsetter(options=opt)
    sub.populate(text=''.join(sorted(chars)))
    sub.subset(f)
    tag=family.replace(' ','')+'-'+weight
    for record in names.names:
        if record.nameID in (1,3,4,6,16):
            value=tag if record.nameID in (3,6) else family+' '+weight if record.nameID==4 else family
            record.string=value.encode(record.getEncoding())
    if 'CFF ' in f:
        cff=f['CFF '].cff
        cff.fontNames[0]=tag
        info=cff.topDictIndex[0]
        info.FamilyName=family
        info.FullName=family+' '+weight
    f.flavor='woff'
    f.save(dest/(suffix+'.woff'))
    print(tag, len(f.getBestCmap()),'code points')
license_path=Path('/usr/share/doc/fonts-noto-cjk/copyright')
if license_path.exists():
    text=license_path.read_text().split('\nLicense: SIL-1.1\n ----',1)[1].split('\nLicense: GPL-3+')[0]
    text='----'+text.replace('\n .\n','\n\n').replace('\n ','\n')
    (dest/'OFL.txt').write_text('Seoul Exhibit — character subsets of the following fonts.\n'+'\n'.join(attribution)+'\nCopyright 2010-2012 Google Corporation\n\n'+text.strip()+'\n')
