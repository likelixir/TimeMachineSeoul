"""Compare captures numerically. No source images are edited or uploaded."""
import json
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
out={}
for d in sys.argv[1:]:
    dr=Path(d)
    def read(name):
        return np.asarray(Image.open(dr/f'{name}.png').convert('RGB'))
    baseline=read('street')
    stats={'shape':baseline.shape, 'luma':round(float(baseline.mean()),2)}
    for file in ('flat','agx','cycles','moving'):
        if (dr/f'{file}.png').exists():
            alt=read(file)
            ref=cv2.resize(baseline,(alt.shape[1],alt.shape[0]),interpolation=cv2.INTER_AREA)
            diff=np.abs(ref.astype(float)-alt)
            stats[file]={'rgb_mae':round(float(diff.mean()),3),'pct_any_channel_over_12':round(float((diff.max(2)>12).mean()*100),3)}
    out[d]=stats
print(json.dumps(out,ensure_ascii=False,indent=2))
