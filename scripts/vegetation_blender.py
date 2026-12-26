"""Cycles equivalent of the web botanical mesh generator, for a small street scene.

Use in Blender 4.3 after configuring the scene by calling add_vegetation(plants).
Shares the source seed, mesh templates, albedos and UV layout with vegetation.ts.
All plants retain physical geometry for shadows and indirect illumination in Cycles.
"""
import json
from math import cos, pi, sin
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'public' / 'assets'
Y = Vector((0., 1., 0.))
Z = Vector((0., 0., 1.))
MASK = (1 << 32) - 1


def random_for(seed):
    v = ((int(seed) ^ 0x5742bb1d) * 0x21f0aaad) & MASK
    v = ((v ^ (v >> 16)) * 0x735a2d97) & MASK
    v ^= v >> 15

    def value():
        nonlocal v
        v ^= (v << 13) & MASK
        v ^= v >> 17
        v ^= (v << 5) & MASK
        return v / (1 << 32)
    return value


def xyz(v):
    return v[0], -v[2], v[1]


class BotanicalMesh:
    def __init__(self):
        self.verts, self.normals, self.colors, self.texcoords, self.faces = [], [], [], [], []

    def vertex(self, pos, normal, u, v, shade):
        self.verts.append(xyz(pos))
        self.normals.append(xyz(normal))
        self.colors.append((shade, shade, shade, 1.))
        self.texcoords.append((u, v))

    def quad(self, a, b, c, d):
        self.faces.extend(((a, b, c), (c, d, a)))

    def branch(self, row):
        start, end = Vector(row[:3]), Vector(row[3:6])
        axis = (end - start).normalized()
        side = axis.cross(Z if abs(axis.z) < .95 else Y).normalized()
        front = axis.cross(side)
        n = 8 if row[6] > .005 else 4
        first = len(self.verts)
        for i in range(n + 1):
            a = 2 * pi * i / n
            normal = side * cos(a) + front * sin(a)
            for j in range(2):
                pos = (end if j else start) + normal * row[6+j]
                pos += axis * (1 if j else -1) * row[6+j] * .62
                self.vertex(pos, normal, i/n, pos.y * 8, .82 + .16 * cos(a))
            k = first + 2*i
            if i:
                self.quad(k - 2, k, k+1, k-1)

    def spray(self, root, up, right, brightness, tile):
        first = len(self.verts)
        out = root + up * .5
        out.y = 0
        out.normalize()
        n = 1 if tile == 3 else 2
        for j in range(n+1):
            for i in range(n+1):
                u, v = i/n, j/n
                pos = root + right * (u-.5) + up * v
                pos.y += (.09 * sin(pi*v) - .08 * abs(u-.5)*v) * up.length
                normal = (out * .38 + Y * (.68 + v * .4) + right.normalized() * (u - .5) * .95).normalized()
                c = brightness * (.72 + v*.42 if tile == 3 else .6 + v*.5)
                self.vertex(pos, normal, (tile + .004 + u*.992)/4, (.004 + v*.992)/4, c)
                k = first + j*(n+1) + i
                if i and j:
                    self.quad(k-n-2, k-n-1, k, k-1)

    def finish(self, name, material):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        uv = mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv', [v for loop in mesh.loops for v in self.texcoords[loop.vertex_index]])
        color = mesh.color_attributes.new(name='leafLight', type='FLOAT_COLOR', domain='POINT')
        color.data.foreach_set('color', [v for c in self.colors for v in c])
        mesh.polygons.foreach_set('use_smooth', [True] * len(self.faces))
        mesh.normals_split_custom_set_from_vertices(self.normals)
        mesh.materials.append(material)
        return mesh


def material(name, leaves):
    mat = bpy.data.materials.new('Plant ' + name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    nodes.clear()
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(ART / f'vegetation-{name}.webp'), check_existing=True)
    tex.image.colorspace_settings.name = 'sRGB'
    tint = nodes.new('ShaderNodeObjectInfo')
    attr = nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'leafLight'
    color = tex.outputs['Color']
    for other in (attr.outputs['Color'], tint.outputs['Color']):
        mix = nodes.new('ShaderNodeMixRGB')
        mix.blend_type = 'MULTIPLY'
        mix.inputs[0].default_value = 1
        link(color, mix.inputs[1])
        link(other, mix.inputs[2])
        color = mix.outputs[0]
    # The RGBA branch sheets contain some baked crown shading. Counteract
    # that attenuation in the path tracer, where leaves already shade each other.
    if leaves:
        tint_gain=nodes.new('ShaderNodeVectorMath')
        tint_gain.operation='MULTIPLY'
        tint_gain.inputs[1].default_value=(1.42,1.65,1.44)
        link(color,tint_gain.inputs[0])
        color=tint_gain.outputs[0]
    diffuse = nodes.new('ShaderNodeBsdfDiffuse')
    link(color, diffuse.inputs['Color'])
    diffuse.inputs['Roughness'].default_value = .25
    surface = diffuse.outputs[0]
    if leaves:
        # Thin leaf clusters transmit some sunlight. Use a binary cutout, as in
        # Three.js, to keep transparent texels out of the canopy's silhouette.
        translucency = nodes.new('ShaderNodeBsdfTranslucent')
        link(color, translucency.inputs['Color'])
        interior = nodes.new('ShaderNodeMixShader')
        interior.inputs[0].default_value = .34
        link(surface, interior.inputs[1])
        link(translucency.outputs[0], interior.inputs[2])
        cutout = nodes.new('ShaderNodeMath')
        cutout.operation = 'GREATER_THAN'
        cutout.inputs[1].default_value = .36
        link(tex.outputs['Alpha'], cutout.inputs[0])
        transparent = nodes.new('ShaderNodeBsdfTransparent')
        outer = nodes.new('ShaderNodeMixShader')
        link(cutout.outputs[0], outer.inputs[0])
        link(transparent.outputs[0], outer.inputs[1])
        link(interior.outputs[0], outer.inputs[2])
        surface = outer.outputs[0]
    output = nodes.new('ShaderNodeOutputMaterial')
    link(surface, output.inputs['Surface'])
    return mat


def templates():
    species = json.loads(Path(__file__).with_name('vegetation-templates.json').read_text())
    bark = material('bark', False)
    leaves = material('canopy', True)
    models = {}
    for index, sample in enumerate(species):
        wood, foliage = BotanicalMesh(), BotanicalMesh()
        for row in sample['branches']:
            wood.branch(row)
        for row in sample['sprays']:
            root, up, right = Vector(row[:3]), Vector(row[3:6]), Vector(row[6:9])
            foliage.spray(root, up, right, row[9], row[10])
            cross = up.cross(right).normalized() * right.length * .77
            foliage.spray(root, up * .94, cross, row[9]*.86, 1-row[10])
        models[index] = (wood.finish(f'Trunk-{index}', bark), foliage.finish(f'Canopy-{index}', leaves))
    for grass in (False, True):
        cover = BotanicalMesh()
        for i in range(4 if grass else 10):
            a = i * 2.39996
            side = Vector((cos(a), 0, sin(a)))
            out = Vector((-side.z, 0, side.x))
            width = 2.7 if grass else 1.26
            height = 1.09 if grass else 1.22
            root = out * (.49 if grass else .15)
            root.y = -.08 if grass else -.22
            up = Y * (height * (.83 + .22 * cos(17*a)))
            up += out * (.12 if grass else .51 * sin(a) + .19)
            cover.spray(root, up, side*width, .98 + .12*sin(a*5), 3 if grass else 2)
        kind = 'grass' if grass else 'shrub'
        models[kind] = (cover.finish(kind, leaves),)
    return models


def add_vegetation(plants):
    models = templates()
    group = bpy.data.collections.new('Illustrative planting')
    bpy.context.scene.collection.children.link(group)
    for item in plants:
        rand = random_for(item['seed'])
        h = item['height']
        species = int(rand() * 4)
        width = h * (.81 + .38 * rand())
        angle = 2*pi * rand()
        tint = Vector((.84 + rand()*.28, .76 + rand()*.19, .97 + rand()*.26)) * (.78 + rand()*.38)
        kind = item['kind']
        for mesh in models[species if kind == 'tree' else kind]:
            obj = bpy.data.objects.new(mesh.name, mesh)
            obj.location = (item['x'], -item['z'], item.get('y', 0))
            obj.rotation_euler.z = angle
            obj.scale = (width, width, h)
            obj.color = (1., 1., 1., 1.) if mesh.name.startswith('Trunk-') else (*tint, 1.)
            group.objects.link(obj)
    return group
