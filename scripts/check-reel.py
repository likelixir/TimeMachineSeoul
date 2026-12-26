"""Inspect the authored local walkthrough. No material is uploaded."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import json
import math
import re
import statistics
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
file = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'docs/walk.mp4'
report = json.loads((root / 'docs/bench/reel.json').read_text())
assert file.stat().st_size == report['bytes']
assert sha256(file.read_bytes()).hexdigest() == report['sha256']
probe = json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams','-show_format',str(file)],text=True))
assert len(probe['streams']) == 1
track = probe['streams'][0]
assert track['codec_type'] == 'video' and track['codec_name'] == 'h264'
assert track['pix_fmt'] == 'yuv420p'
assert track['width'] == report['width'] and track['height'] == report['height']
assert track['avg_frame_rate'] == str(report['fps']) + '/1'
assert float(track['duration']) == report['seconds']
assert int(track['nb_frames']) == report['frames']
# signalstats provides both decoded frame contrast and inter-frame motion.
output = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-threads','2',
    '-i',str(file),'-vf','signalstats,metadata=mode=print:file=-','-f','null','-'],text=True)
series = defaultdict(list)
for row in output.splitlines():
    pair = re.fullmatch(r'lavfi.signalstats.(YAVG|YMIN|YMAX|YDIF)=([-+eE.0-9]+)',row.strip())
    if pair:
        series[pair[1]].append(float(pair[2]))
assert all(len(series[key]) == report['frames'] for key in ['YAVG','YMIN','YMAX','YDIF'])
ranges = [b-a for a,b in zip(series['YMIN'],series['YMAX'])]
assert min(ranges) > 110
assert all(20 < m < 230 for m in series['YAVG'])
cuts = []
summary = []
expected = 0
for scene in report['shots']:
    first,last = scene['first'],scene['last']
    assert first['i'] == expected
    count = scene['seconds'] * report['fps']
    expected += count
    assert last['i'] + 1 == expected
    if first['i']:
        cuts.append(first['i'])
    delta = series['YDIF'][first['i']+1:expected]
    assert min(delta) > .02, ('stalled frame',scene['id'],min(delta))
    dist = math.hypot(last['x']-first['x'],last['z']-first['z'])
    item={'id':scene['id'],'first':first['i'],'frames':count,
          'horizontalDisplacementM':round(dist,3),'lumaDeltaMin':round(min(delta),2),
          'lumaDeltaMedian':round(statistics.median(delta),2),'lumaDeltaMax':round(max(delta),2)}
    if first['id']!='aerial':
        assert first['y']==last['y']==1.6 and .95<dist/scene['seconds']<1.5
    summary.append(item)
assert expected == report['frames']
largest = sorted(sorted(range(1,expected),key=series['YDIF'].__getitem__,reverse=True)[:len(cuts)])
check={'framesDecoded':expected,'codec':track['codec_name'],'format':track['pix_fmt'],
       'fps':track['avg_frame_rate'],'audioTracks':0,'minFrameLumaRange':round(min(ranges),3),
       'plannedCuts':cuts,'largestLumaChanges':largest,'shots':summary}
print(json.dumps(check,indent=2))
(root/'docs/bench/reel-validation.json').write_text(json.dumps(check,indent=2)+'\n')
