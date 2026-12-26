"""Build the original procedural foliage atlas. No photographs or stock textures.
Run from the repository root using Python 3.12 with Pillow, numpy and OpenCV.
"""
from pathlib import Path
from math import sin, cos, radians, pi
import json
import random
import cv2
import numpy as np
from PIL import Image, ImageDraw

ART = Path(__file__).resolve().parents[1] / 'public' / 'assets'
ART.mkdir(parents=True, exist_ok=True)
N = 512
UP = np.array([0., 1., 0.])
X = np.array([1., 0., 0.])
Z = np.array([0., 0., 1.])
rng = random.Random(1975)
U = rng.uniform


def unit(v):
    return v / max(1e-7, np.linalg.norm(v))


def rot(direction, a):
    side = unit(np.cross(direction, Z if abs(direction[2]) < 0.9 else X))
    return side * cos(a) + np.cross(direction, side) * sin(a)


def tree(species):
    # Start with a leaning central leader, then irregular whorls of laterals.
    width, clear, tiers, flat, sprout = [
        (.222, .315, 15, .49, .202), (.168, .28, 17, .69, .168),
        (.254, .285, 18, .39, .192), (.207, .385, 14, .48, .192)
    ][species]
    base_radius = U(.010, .016)
    trunk = np.zeros(3)
    branches, sprays = [], []
    lean = X * U(-.038, .038) + Z * U(-.032, .032)
    last_r = base_radius * 1.53
    phase = U(0., 6.28)
    for k in range(-2, tiers):
        t = max(0., k / (tiers - 1))
        h = (clear * (.09 if k == -2 else .59)) if k < 0 else (clear + t * (.81 - clear))
        p = UP * h + lean * h + X * U(-.012, .012) * h + Z * U(-.014, .014) * h
        radius = base_radius * ((1.2 - h) ** 1.45 * .89)
        branches.append([*trunk, *p, last_r, radius])
        trunk = p
        last_r = radius
        if k < 0:
            continue
        a = phase + k * 2.39996 + U(-.26, .26)
        lateral = X * cos(a) + Z * sin(a)
        taper = (.88 + .24 * np.sin(1.21 * pi * t)) * (1 - .63 * t**2)
        span = width * taper * U(.77, 1.23)
        delta = lateral * span + UP * U(.040, .112) * (flat + .5)
        start = trunk
        elbow = start + delta * U(.34, .59) + UP * .035
        end = start + delta + UP * U(-.015, .048)
        branches.append([*start, *elbow, radius * .57, radius * .34])
        branches.append([*elbow, *end, radius * .34, radius * .095])
        for j in range(4):
            lateral_angle = a + (0, 1.02, -1.06, .04)[j] + U(-.36, .36)
            tilt = (.5 + flat * U(.12, .63)) if j != 3 else U(1.25, 1.51)
            tilt += U(-.35, .35)
            out = X * cos(lateral_angle) + Z * sin(lateral_angle)
            direction = out * cos(tilt) + UP * sin(tilt)
            origin = [end, elbow, elbow, end][j]
            if j in (1, 2):
                offset = origin + out * span * U(.16, .32) + UP * U(.012, .039)
                branches.append([*origin, *offset, radius * .23, radius * .08])
                origin = offset
            length = sprout * U(.74, 1.22) * (1.04 if j else .89)
            vec = direction * min(length, (1 - origin[1]) / max(.01, direction[1]))
            right = rot(unit(vec), U(-1.15, 1.15)) * length * U(.88, 1.17)
            brightness = U(.78, 1.17) * (.70 + .45 * origin[1])
            sprays.append([*origin, *vec, *right, brightness, rng.randrange(2)])
    scale = max(p[1] + p[4] for p in sprays) * 1.022
    for row in branches:
        row[:] = np.array(row) / scale
    for row in sprays:
        row[:9] = np.array(row[:9]) / scale
    return dict(branches=branches, sprays=sprays)


def tint(col, f):
    return tuple(min(255, max(0, int(x * f))) for x in col)


def screen(p, size):
    return p[0] * size, p[1] * size


def leaf(draw, p, d, width, color, vein):
    # A slightly asymmetric leaf split at the midrib.
    x, y = p
    dx, dy = d
    wx, wy = -dy * width, dx * width
    tip = (x + dx, y + dy)
    for i in (-1, 1):
        a = (x + dx * .27 + i * wx * .78, y + dy * .27 + i * wy * .78)
        b = (x + dx * .54 + i * wx, y + dy * .54 + i * wy)
        c = (x + dx * .79 + i * wx * .58, y + dy * .79 + i * wy * .58)
        draw.polygon([p, a, b, c, tip], tint(color, 1.0 + i * .075))
    if vein:
        draw.line([p, (x + dx * .84, y + dy * .84)], tint(color, 1.25), 1)


def spray(mode):
    # One square represents an outer spray roughly a metre long.
    s = N * 2
    im = Image.new('RGBA', (s, s))
    draw = ImageDraw.Draw(im)
    bush = mode == 2
    leaves = []
    twigs = []
    shoots = 11 if bush else 7
    for k in range(shoots):
        t = (k + .5) / shoots
        root = np.array([.5 + U(-.12, .12) * bush, .995])
        mid = root + np.array([U(-.09, .09), -U(.2, .48)])
        tip = np.array([.14 + t * .72 + U(-.06, .06), U(.09, .22) + .65 * abs(t - .5) ** 2])
        twigs.append((root, mid, U(.003, .006), (93, 81, 51)))
        twigs.append((mid, tip, .0021, (113, 105, 56)))
        for j in range(8):
            frac = (j + U(.0, .6)) / 8
            stem = mid * (1 - frac) + tip * frac
            twig_angle = U(.3, 1.44)
            if j % 2:
                twig_angle *= -1
            end = stem + np.array([sin(twig_angle), -cos(twig_angle)]) * U(.065, .162)
            twigs.append((stem, end, U(.001, .002), (118, 115, 66)))
            for q in range(13 if bush else 9):
                pos = stem + (end - stem) * ((q + 1.) / (13 if bush else 9))
                angle = twig_angle + ((-1)**q) * U(.18, 1.5) + U(-.48, .48)
                length = U(.035, .092) * (1 if mode == 0 else .87)
                vec = np.array([sin(angle), -cos(angle)]) * length
                if not all(.016 < x < .985 for x in [*pos, *(pos + vec)]):
                    continue
                f = U(.57, 1.32) * (1.20 - .65 * pos[1])
                col = [(110, 131, 61), (118, 139, 65), (99, 119, 57)][mode]
                color = tint(col, f)
                leaves.append((pos, vec, U(.145, .33), color))
    for a, b, w, color in twigs:
        draw.line([screen(a, s), screen(b, s)], color, int(w * s))
    for pos, vec, width, color in leaves:
        leaf(draw, screen(pos, s), screen(vec, s), width, color, True)
    return im.resize((N, N), Image.Resampling.LANCZOS), np.array([(a[0]-.5, 1-a[1], *b, w, *c) for a,b,w,c in leaves])


def grass():
    s = N * 2
    im = Image.new('RGBA', (s, s))
    draw = ImageDraw.Draw(im)
    for _ in range(16):
        x, y = U(.06, .94), U(.90, .995)
        height = U(.22, .8) * (1 - .48 * abs(x - .5))
        for _ in range(7):
            length = height * U(.47, 1.22)
            dx = U(-.34, .34) * length
            dy = -length * (1 - abs(dx))
            width = U(.0018, .007)
            tint_color = rng.choice([(135, 150, 73), (159, 150, 78), (103, 122, 49), (150, 146, 93)])
            if x + dx < .012 or x + dx > .988:
                continue
            for n in range(8):
                def point(t, side):
                    return ((x + dx * t ** 1.7 + width * (1 - t) * side) * s, (y + dy * t * (1.23 - .23*t)) * s)
                a, b = n/8, (n+1)/8
                draw.polygon([point(a, -1), point(a, 1), point(b, 1), point(b, -1)], tint(tint_color, .38 + a*.87))
    return im.resize((N, N), Image.Resampling.LANCZOS)


def render(tree, angle, sprays):
    s = N
    im = Image.new('RGBA', (s, s))
    draw = ImageDraw.Draw(im)
    a = radians(angle)
    proj = np.array([[1., 0., 0.], [0., -cos(a), sin(a)], [0., sin(a), cos(a)]])
    def px(points):
        pts = (points - UP*.5) @ proj.T * (s/1.1)
        pts[..., :2] += s*.5
        return pts
    for row in tree['branches']:
        p, q = px(np.array(row[:6]).reshape((2, 3)))
        color = tint((105, 89, 68), U(.67, 1.18))
        w = unit(np.array([p[1]-q[1], q[0]-p[0]]))
        r0, r1 = max(.6, row[6]*s*.9), max(.55, row[7]*s*.9)
        draw.polygon([tuple(p[:2]+w*r0), tuple(q[:2]+w*r1),
                      tuple(q[:2]-w*r1), tuple(p[:2]-w*r0)], color)
        if r0 >= 2:
            draw.line([tuple(p[:2]+w*r0*.73), tuple(q[:2]+w*r1*.73)],
                      tint(color, 1.3), max(1, int(r0*.28)))
    parts = []
    for row in tree['sprays']:
        p, up, right = np.array(row[:9]).reshape(3, 3)
        for branch in (-1, 0, 1):
            line = px(np.array([p, p + up * .33, p + up * .69 + right * branch * .17]))
            draw.line([tuple(vert[:2]) for vert in line], (99, 89, 57), 1)
        data = sprays[row[10]][1]
        depth = unit(np.cross(up, right)) * np.linalg.norm(up)
        noise = np.array([U(-.16, .16) for _ in range(len(data))]).reshape(-1, 1)
        world = p + data[:, 0:1] * right + data[:, 1:2] * up + noise * depth
        loc = px(world)
        size = np.linalg.norm(data[:, 2:4], axis=1) * np.linalg.norm(up) * s / 1.1
        occlusion = np.clip(.78 + (.5 - loc[:, 1] / s) * .78 - (loc[:, 0]/s - .5) * .74 + loc[:, 2]/s*.27, .32, 1.4)
        colors = np.clip(data[:, 5:] * occlusion[:, None] * row[9] * 1.08, 2, 244)
        parts.append(np.column_stack([loc, size, colors]))
    cloud = np.vstack(parts)
    for x, y, _, r, red, green, blue in cloud[np.argsort(cloud[:,2])]:
        color = (int(red), int(green), int(blue))
        theta = U(-pi, pi)
        dx, dy = cos(theta)*r*.55, sin(theta)*r*.55
        draw.polygon([(x-dx,y-dy),(x+dy*.51,y-dx*.51),(x+dx,y+dy),(x-dy*.51,y+dx*.51)], color)
    return im


def bleed(img):
    # Fill RGB outside cutouts before mipmap filtering to prevent dark halos.
    arr = np.array(img)
    zero = arr[..., 3] < 12
    _, labels = cv2.distanceTransformWithLabels(zero.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    arr[zero, :3] = arr[~zero, :3][labels[zero] - 1]
    return Image.fromarray(arr)


def bark():
    # Fissured young bark, tileable along the stem.
    rng = np.random.default_rng(1975)
    def field(nx, ny):
        v = rng.normal(size=(ny, nx))
        return cv2.resize(np.pad(v, 1, 'wrap'), ((nx+2)*512//nx, (ny+2)*512//ny), interpolation=cv2.INTER_CUBIC)[512//ny:512+512//ny, 512//nx:512+512//nx]
    tone = field(16, 4)*7 + field(64, 8)*12 + field(128, 32)*9 + field(512, 512)*6
    tone -= np.maximum(0, field(128, 16) - .7)*24
    rgb = np.clip(np.array([109, 96, 77]) + tone[..., None], 0, 255).astype('uint8')
    Image.fromarray(rgb).save(ART / 'vegetation-bark.webp', quality=82)


if __name__ == '__main__':
    templates = [tree(i) for i in range(4)]
    sprays = [spray(i) for i in range(3)]
    atlas = Image.new('RGBA', (N*4, N*4))
    for i, species in enumerate(templates):
        for j, angle in enumerate([0, 37., 74.]):
            atlas.paste(bleed(render(species, angle, sprays)), (i*N, j*N))
    for i, image in enumerate([s[0] for s in sprays] + [grass()]):
        atlas.paste(bleed(image), (i*N, 3*N))
    atlas.save(ART / 'vegetation-canopy.webp', quality=87, method=5, exact=True)
    bark()
    serial = [{k: [[round(float(x), 5) for x in row] for row in v] for k, v in tree.items()} for tree in templates]
    Path(__file__).with_name('vegetation-templates.json').write_text(json.dumps(serial, separators=(',', ':')) + '\n')
