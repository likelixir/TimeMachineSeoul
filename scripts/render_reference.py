"""Render the same eye-height street in Blender Cycles.
  node scripts/slice.mjs 04
  blender -b --factory-startup -t 4 --python-exit-code 1 -P scripts/render_reference.py -- 1920 40 docs/screenshots/cycles.png
Run at repo root. The JSON contains generated metric boxes and camera pose only.
"""
import sys, time, math, json
from pathlib import Path
import bpy
from mathutils import Vector
HERE=Path.cwd()
sys.path.insert(0,str(HERE/'scripts'))
ARG=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
W=int(ARG[0]) if ARG else 960
samples=int(ARG[1]) if len(ARG)>1 else 12
file=HERE/(ARG[2] if len(ARG)>2 else '.work/cycles.png')
src=HERE/(ARG[3] if len(ARG)>3 else '.work/slice.json')
data=json.loads(src.read_text())
facades=len(ARG)>4 and ARG[4]=='facades'
if facades:
    data['parts']=json.loads((HERE/'.work/module.json').read_text())+[data['parts'][0]]
    data['plants']=[]
assets=HERE/'public'/'assets'/'pbr'
scales={'plaster':3.6,'cement':3.2,'asphalt':5.5,'earth':5.8,'steel':1.5,'glass':2.2,'brick':1.6}
start=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=samples
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.transparent_max_bounces=14
scene.cycles.use_denoising=bpy.app.version >= (4,5,0)
scene.render.threads_mode="FIXED"
scene.render.threads=3
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.038
scene.render.resolution_x=W
scene.render.resolution_y=round(W*9/16)
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.36
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(file)
def srgb(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5))+(1,)
def image(name):
    return bpy.data.images.load(str(assets/name),check_existing=True)
world=bpy.data.worlds.new('Sky')
scene.world=world
world.use_nodes=True
nodes=world.node_tree.nodes
link=world.node_tree.links.new
bg=nodes.get('Background')
sky=nodes.new('ShaderNodeTexEnvironment')
sky.image=image('day.hdr')
link(sky.outputs[0],bg.inputs[0])
bg.inputs[1].default_value=1.16
view=nodes.new('ShaderNodeTexEnvironment')
view.image=image('day.webp')
cam_bg=nodes.new('ShaderNodeBackground')
link(view.outputs[0],cam_bg.inputs[0])
cam_bg.inputs[1].default_value=1.33
ray=nodes.new('ShaderNodeLightPath')
mix=nodes.new('ShaderNodeMixShader')
link(ray.outputs['Is Camera Ray'],mix.inputs[0])
link(bg.outputs[0],mix.inputs[1])
link(cam_bg.outputs[0],mix.inputs[2])
link(mix.outputs[0],nodes.get('World Output').inputs['Surface'])

def material(key):
    m=bpy.data.materials.new(key)
    m.use_nodes=True
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    bs=n.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.78
    attr=n.new('ShaderNodeVertexColor')
    attr.layer_name='Tint'
    if key not in scales:
        link(attr.outputs['Color'],bs.inputs['Base Color'])
        if key=='satin':
            bs.inputs['Roughness'].default_value=.42
            bs.inputs['Metallic'].default_value=.36
        return m
    def tex(suffix):
        t=n.new('ShaderNodeTexImage')
        t.image=image(key+suffix+'.webp')
        if suffix:t.image.colorspace_settings.name='Non-Color'
        return t.outputs['Color']
    mul=n.new('ShaderNodeMixRGB')
    mul.blend_type='MULTIPLY'
    mul.inputs[0].default_value=1
    link(tex(''),mul.inputs[1])
    link(attr.outputs[0],mul.inputs[2])
    base_color=mul.outputs[0]
    if key=='glass' and not facades:
        # Local aperture coordinates plus the stable window seed. Diffuse color
        # behind an opaque glazing model conveys fabric without making interiors.
        local=n.new('ShaderNodeVertexColor')
        local.layer_name='Aperture'
        coords=n.new('ShaderNodeSeparateColor')
        link(local.outputs[0],coords.inputs[0])
        def math_node(op,a,b=0.):
            node=n.new('ShaderNodeMath')
            node.operation=op
            for i,v in enumerate([a,b]):
                if isinstance(v,(float,int)):node.inputs[i].default_value=v
                else:link(v,node.inputs[i])
            return node.outputs[0]
        u,v,seed=coords.outputs[0],coords.outputs[1],coords.outputs[2]
        trim=math_node('ADD',.045,math_node('MULTIPLY',.245,math_node('FRACT',math_node('MULTIPLY',seed,5.6))))
        edge=math_node('ABSOLUTE',math_node('SUBTRACT',u,.5))
        drape=math_node('MULTIPLY',math_node('GREATER_THAN',seed,.56),math_node('GREATER_THAN',edge,trim))
        stripe=math_node('COSINE',math_node('ADD',math_node('MULTIPLY',u,127.),math_node('MULTIPLY',v,2.6)))
        tint=math_node('ADD',.77,math_node('MULTIPLY',.19,stripe))
        diffuse_fabric=n.new('ShaderNodeVectorMath')
        diffuse_fabric.operation='SCALE'
        diffuse_fabric.inputs[0].default_value=(.273,.253,.21)
        link(tint,diffuse_fabric.inputs['Scale'])
        fabric=n.new('ShaderNodeMixRGB')
        link(drape,fabric.inputs[0]);link(base_color,fabric.inputs[1]);link(diffuse_fabric.outputs[0],fabric.inputs[2])
        base_color=fabric.outputs[0]
    link(base_color,bs.inputs['Base Color'])
    normal=n.new('ShaderNodeNormalMap')
    normal.inputs[0].default_value=.55
    link(tex('-n'),normal.inputs['Color'])
    link(normal.outputs[0],bs.inputs['Normal'])
    orm=n.new('ShaderNodeSeparateColor')
    link(tex('-orm'),orm.inputs[0])
    link(orm.outputs[1],bs.inputs['Roughness'])
    link(orm.outputs[2],bs.inputs['Metallic'])
    return m

# Assemble one mesh for each material, with one quad for each face.
def mesh(key,rows):
    verts=[]; faces=[]; uvs=[]; colors=[]; aperture=[]
    for item in rows:
        _,col,x,y,z,w,h,d,a,shape=item[:10]
        scale=scales.get(key,1.)
        c=math.cos(a);s=math.sin(a)
        offset=len(verts)
        def put(u,v,r):
            if len(item)>11 and item[11]:
                t=item[11];u,r=u*math.cos(t)-r*math.sin(t),u*math.sin(t)+r*math.cos(t)
            verts.append((x+c*u+s*v,-z-s*u+c*v,y+r))
        if shape=='tube':
            for k in range(10):
                theta=math.tau*k/9
                for sign in [-1,1]:put(w*.5*math.cos(theta),d*.5*math.sin(theta),sign*h/2)
            for k in range(9):
                f=offset+k*2
                faces.append((f,f+2,f+3,f+1))
                uvs.extend([(k/9,0),((k+1)/9,0),((k+1)/9,h/scale),(k/9,h/scale)])
            colors.extend([srgb(col)]*36)
            continue
        for r in [-h/2,h/2]:
            for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:put(u,v,r)
        for inds,dx,dy in [((0,1,5,4),w,h),((1,2,6,5),d,h),((2,3,7,6),w,h),((3,0,4,7),d,h),((4,5,6,7),w,d),((3,2,1,0),w,d)]:
            faces.append(tuple(offset+i for i in inds))
            uvs.extend([((u*dx+x*.72+y*.01)/scale,(v*dy+z*.55+y*.44)/scale) for u,v in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))])
        colors.extend([srgb(col)]*24)
        if key=='glass':
            seed=(math.sin(13.549*x+45.151*y+23.1563*z)*763.122)%1 if len(item)>10 and item[10] is not None else 0
            aperture.extend([(u,v,seed,1.) for u,v in ((0,0),(1,0),(1,1),(0,1))]*6)
    g=bpy.data.meshes.new(key)
    g.from_pydata(verts,[],faces)
    g.update()
    uv=g.uv_layers.new(name='UVMap')
    uv.data.foreach_set('uv',[v for pair in uvs for v in pair])
    tint=g.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='CORNER')
    tint.data.foreach_set('color',[v for rgb in colors for v in rgb])
    if key=='glass':
        fabric=g.color_attributes.new(name='Aperture',type='FLOAT_COLOR',domain='CORNER')
        fabric.data.foreach_set('color',[v for pixel in aperture for v in pixel])
    obj=bpy.data.objects.new(key,g)
    scene.collection.objects.link(obj)
    obj.data.materials.append(material(key))
    if key in ['cement','plaster','brick','steel']:
        bevel=obj.modifiers.new('Soft corners','BEVEL')
        bevel.width=.009 if key!='steel' else .003
        bevel.segments=2
        bevel.limit_method='ANGLE'
        bevel.harden_normals=True
    return obj
groups={}
for item in data['parts']:groups.setdefault(item[0],[]).append(item)
for key,rows in groups.items():mesh(key,rows)
if data['plants']:
    from vegetation_blender import add_vegetation
    add_vegetation(data['plants'])
sun=bpy.data.lights.new('Direct sun','SUN')
sun.energy=3.6
sun.color=(1,.89,.73)
sun.angle=math.radians(1.6)
light=bpy.data.objects.new('Direct sun',sun)
scene.collection.objects.link(light)
dx,dy,dz=data['sun']
light.rotation_euler=Vector((dx,-dz,dy)).to_track_quat('Z','Y').to_euler()
pose=data['pose']; a=pose['yaw']; b=pose['pitch']
cam=bpy.data.cameras.new('Viewer')
cam.sensor_fit='VERTICAL'
cam.sensor_height=24
cam.lens=cam.sensor_height/(2*math.tan(math.radians(data['fov'])/2))
cam.clip_end=3000
eye=bpy.data.objects.new('Viewer',cam)
eye.location=(pose['x'],-pose['z'],data['eye'])
eye.rotation_euler=Vector((math.sin(a)*math.cos(b),math.cos(a)*math.cos(b),math.sin(b))).to_track_quat('-Z','Y').to_euler()
scene.collection.objects.link(eye)
scene.camera=eye
print('Scene setup',time.time()-start,'seconds')
if facades:
    # Elevation patches generated from the same relief model as the near tier.
    # Capture one central pair (2 of 8 bays) for proportional reuse across spans.
    cam.type='ORTHO'
    cam.sensor_fit='VERTICAL'
    scene.render.resolution_y=W
    for tag,width,height,xyz,look in [
        ('south',11.9,14.4,(-206,172,7.2),(0,1,0)),
        ('north',11.9,14.4,(-206,292,7.2),(0,-1,0)),
        ('west',8.016,14.4,(-257,232.27,7.2),(1,0,0)),
        ('tiles',11.9,9,(-206,232.27,67),(0,0,-1))]:
        # Center on a full repeating pair: two mirrored bays straddling one stair.
        eye.location=xyz
        if tag!='west':eye.location.x+=5.95
        eye.rotation_euler=Vector(look).to_track_quat('-Z','Y').to_euler()
        if tag=='tiles':eye.rotation_euler=(0,0,0)
        cam.ortho_scale=height
        scene.render.resolution_x=round(W*width/height)
        scene.render.filepath=str(HERE/'.work'/('facade-'+tag+'.png'))
        bpy.ops.render.render(write_still=True)
    print('Rendered LOD faces',time.time()-start)
    sys.exit(0)
bpy.ops.render.render(write_still=True)
stats=dict(engine='Blender '+bpy.app.version_string+' Cycles CPU',width=W,height=scene.render.resolution_y,samples=samples,elapsedSeconds=round(time.time()-start,3),pose=pose,fov=data['fov'],eye=data['eye'],parts=len(data['parts']),plants=len(data['plants']))
file.with_suffix('.json').write_text(json.dumps(stats,indent=2)+'\n')
print(stats)
