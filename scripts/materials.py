"""Build tileable original surface maps, sky panoramas and linear HDR lighting.
Run from repository root with Python 3.12, numpy, opencv-python-headless, Pillow.
No input photographs. The seed is fixed, the apparent scale is a design assumption.
"""
from pathlib import Path
from math import pi
from PIL import Image
import cv2 as cv
import numpy as np

OUT = Path("public/assets/pbr")
OUT.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(1975)
cv.setNumThreads(2)

def noise(n, count, stretch=1):
    # Wrap a lattice before cubic interpolation, retain only whole periods.
    ny = max(2, int(count / stretch))
    field = rng.standard_normal((ny, count)).astype('f')
    grid = np.pad(field, 2, mode="wrap")
    yy, xx = np.indices((n, n), dtype='f')
    return cv.remap(grid, (2+xx*count/n).astype('f'), (2+yy*ny/n).astype('f'), cv.INTER_CUBIC)

def image(name, rgb, quality=88):
    im = Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
    im.save(OUT / (name+'.webp'), quality=quality, method=5)

def save(name, albedo, h, r, slope=1, ao=None, metal=0):
    image(name,albedo)
    du = (np.roll(h,1,axis=1)-np.roll(h,-1,axis=1))*slope
    dv = (np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*slope
    N = np.stack((du,dv,np.ones_like(h)),axis=2)
    N *= 1 / np.linalg.norm(N,axis=2,keepdims=True)
    image(name+'-n', (N+1)*127.5, 91)
    if ao is None:
        ao = 255 - np.maximum(0, cv.GaussianBlur(h, (9,9),2)-h)*28
    image(name+'-orm', np.stack((ao, np.clip(r,5,255),np.full_like(r,metal)),axis=-1), 85)

def surface(name, n, base, coarse, fine, roughness, slope):
    f = noise(n,3)*.5 + noise(n,6)*.38 + noise(n,13)*.21 + noise(n,33)*.21 + noise(n,68)*.2
    grit = noise(n,140)*.35 + noise(n,260)*.33 + rng.standard_normal((n,n)).astype('f')*.48
    pores = np.maximum(-grit-.9, 0)**.7
    tint = noise(n,4)*.48+noise(n,19)*.25
    h = f*.28 + grit*.38 - pores*.7
    if name=='cement':
        f += noise(n,24,4)*.22
        joint = np.zeros((n,n),'f')
        joint[0:2,:] = .5
        joint[:,0:2] = .4
        h -= joint
        f -= joint*.9
    if name=='earth':
        x = noise(n,8)*.44+noise(n,28)*.42+noise(n,90)*.23+grit*.22
        f += x*.2
        tint += x*1.2
        alpine = np.clip((x+noise(n,4)*.35+.23)*1.9,0,1)
    if name=='brick':
        row,col = np.indices((n,n))
        # 200 mm by 67 mm bonds on a 1.6 m tile.
        row = row/(n/24)
        col = col/(n/8) + np.floor(row)%2*.5
        t = np.minimum(row%1,1-row%1)
        u = np.minimum(col%1,1-col%1)
        gap = np.clip(np.minimum(t*8,u*24)-.16,0,1)
        h += gap*.9
        f += rng.standard_normal((24,8))[row.astype(int),col.astype(int)%8]*.64
        tint -= (1-gap)*4
        f += (1-gap)*3
    if name=='steel':
        f += noise(n,65,15)*.9
    alb = np.array(base)+(f*coarse+grit*fine-pores*(fine*2.2))[...,None]+tint[...,None]*[5,2,-4]
    if name=='earth':
        alb -= alpine[...,None]*[46.,17.,34.]
    save(name,alb,h,roughness + f*7 + grit*14,slope,metal=155 if name=='steel' else 0)

surface('plaster',512,[230,226,215],7,8,206,.32)
surface('cement',512,[202,199,190],10,12,214,.40)
surface('asphalt',768,[116,113,107],8,19,205,.45)
surface('earth',768,[163,148,105],15,19,227,.75)
surface('brick',512,[172,102,68],12,13,204,.54)
surface('steel',256,[199,201,200],5,3,120,.11)
surface('glass',128,[212,223,231],1,1,51,.014)

def sky(sunset=False):
    w,h = 3072,1536
    y,x = np.indices((h,w),dtype='f')
    lon = x / w * 2*pi - pi
    alt = pi*(.5-y/h)
    dx,dy,dz = np.cos(alt)*np.cos(lon), np.sin(alt), np.cos(alt)*np.sin(lon)
    sun = np.array([.65,.67,.48] if not sunset else [-.82,.31,.50])
    sun = sun/np.linalg.norm(sun)
    mu = np.maximum(0,dx*sun[0]+dy*sun[1]+dz*sun[2])
    atmo = np.exp(-(np.maximum(0,dy)*3.5)**.88)
    zenith = np.array([81,136,178] if not sunset else [72,98,133], 'f')
    horizon = np.array([232,231,219] if not sunset else [255,194,137], 'f')
    c = zenith + (horizon-zenith)*atmo[...,None]
    # Fractal cloud density in a projected horizontal layer.
    scale = np.maximum(dy,.033)
    u,v = (dx/scale+8)*55, (dz/scale+8)*55
    def cloud(a,b):
        accum = np.zeros_like(a)
        for k in range(8):
            seed = seeds[k]
            s = 2**k*.066
            accum += cv.remap(seed,(a*s).astype('f'),(b*s).astype('f'),cv.INTER_CUBIC,borderMode=cv.BORDER_WRAP)*(.665**k)
        return accum
    seeds = [rng.standard_normal((128,128)).astype('f') for i in range(8)]
    bend = cloud(u*.55,v*.55)
    u += bend*2.1
    v += bend*1.75
    density = cloud(u*.6,v*1.18)*.65 + bend*.46
    clouds = np.clip((density+.23)*.56,0,1)**1.36*np.clip((dy-.045)*6,0,1)
    cirrus = np.clip(cloud(u*.18,v*1.58)+.12,0,2.2)*.07
    clouds = np.clip(clouds*.73+cirrus,0,1)
    light = np.clip((cloud((u+1)*.6,(v-2)*1.18)-density)*1.25 + .4,0,1)
    top = np.array([255,254,245] if not sunset else [255,214,173])
    cc = top - light[...,None]*[27,28,23]
    c = c+(cc-c)*(clouds*.48)[...,None]
    sunbright = np.array([255,231,181] if not sunset else [255,161,83])
    c += (mu**5*.14 + mu**100*.24 + mu**2800*.8)[...,None]*sunbright
    c += rng.standard_normal((h,w,1)).astype('f')*1.05
    rad = (np.clip(c,0,255)/255.)**2.2
    rad += (mu**1700)[...,None]*np.array([2.2,1.9,1.47])
    rad[dy<0] = [.24,.205,.154]
    tag = 'dusk' if sunset else 'day'
    cv.imwrite(str(OUT/(tag+'.hdr')),cv.resize(rad.astype('f'),(256,128),interpolation=cv.INTER_AREA)[...,::-1])
    # Distant relief. A periodic, band-limited noise field makes whole ridges
    # at a variety of scales. Shapes are scenery, not readings of real terrain.
    # Keep lighting unchanged while testing silhouettes in the display panorama.
    rr = np.random.default_rng(751011)
    band = np.abs(alt[:,0])<.29
    theta = lon[0]
    alt = alt[band]
    lon = lon[band]
    ang = np.arange(w)/w
    def silhouette(period):
        knots = rr.standard_normal(period)
        return np.interp(ang, np.arange(period+1)/period, np.r_[knots,knots[0]])
    def terrain_octave(count,n,amount=.51):
        ridge = np.zeros(w,'f')
        for octave in range(n):
            ridge += silhouette(min(w,count*2**octave))*amount**octave
        return ridge
    for level,(height,volume,pigment) in enumerate([
        (.043,.027,[166,182,186]),(.025,.019,[146,165,171]),
        (.007,.016,[129,153,151]),(-.022,.013,[113,137,123])]):
        terrain=terrain_octave(15+8*level,8,.57)
        terrain += .58*terrain_octave(7,5,.49)
        # A low pass softens pointed vertices. Nearer crowns are less obscured.
        terrain = 3*np.tanh(terrain/3)
        terrain = np.convolve(np.pad(terrain,4,mode="wrap"),[1,2,3,4,5,4,3,2,1],mode='valid')/25
        ridge=terrain*volume+height
        crown=(terrain_octave(380,4,.76)*.5+rr.normal(0,.47,w))
        ridge+=crown*(.00069+.00043*level)
        below = (ridge-alt).astype('f')
        mask = np.clip(.5+below*(216+level*29),0,1)
        mist = 1-np.exp(-np.maximum(0,below)*(10.2+level*1.8))
        shift = np.sin(lon*(19+level*5)+2.1*level)*below*265
        coordinate = ((np.arange(w)[None,:]+shift)/w)%1
        relief = np.interp(coordinate, ang, terrain_octave(66+level*23,5,.65),period=1.)
        slope = (np.roll(terrain,6)-np.roll(terrain,-6))
        shade = (np.clip(slope*1.72,-1,1)*6.4+relief*5.7+crown*1.38)*(.64+level*.19)
        texture = rr.normal(0,1.6+level*.54,alt.shape)
        col = np.array(pigment if not sunset else np.array(pigment)*[1,.82,.75]+[12,4,0])
        land = col + (horizon-col)*mist[...,None]*.82 + (texture+shade*(1-mist))[...,None]
        c[band] += (land-c[band])*mask[...,None]
    image(tag,c,91)
sky()
sky(True)
