"""Bake original multi-face ambient occlusion and indirect diffuse transport in Cycles.
First run node scripts/export.mjs. The sheet has 84 square tiles across, each tile 18px.
The output is scene-linear, with no direct lighting or tone map baked into albedo.
"""
import bpy, time, math, json
from pathlib import Path
import numpy as np
start=time.time()
out=Path.cwd()/'.work'/'courtyard.png'
parts=json.load(open('.work/module.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.render.threads_mode='FIXED'
sc.render.threads=3
sc.cycles.samples=14
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=2
sc.cycles.device='CPU'
sc.world=bpy.data.worlds.new('Neutral dome')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.72,.84,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.72
sun=bpy.data.lights.new('Neutral sun','SUN')
sun.energy=3
o=bpy.data.objects.new('Neutral sun',sun)
sc.collection.objects.link(o)
o.rotation_euler=(.31,.73,.46)
N=84
size=N*18
target=bpy.data.images.new('Bake',width=size,height=size,float_buffer=True)
target.colorspace_settings.name='Non-Color'
def boxes(name,parts,albedo,uv=False):
    pts=[]; faces=[]; uvs=[]
    for row in parts:
        _,col,x,y,z,w,h,d,a,shape=row[:10]
        index=row[10] if len(row)>10 else -1
        x+=206;z+=232
        offset=len(pts)
        for r in [-h/2,h/2]:
            for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:
                pts.append((x+u,-z+v,y+r))
        for idx,inds in enumerate(((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0))):
            faces.append(tuple(offset+i for i in inds))
            if uv:
                tile=6*index+idx
                uvs.extend([((tile%N+u)/N,(tile//N+v)/N) for u,v in ((.116,.116),(.884,.116),(.884,.884),(.116,.884))])
    g=bpy.data.meshes.new(name)
    g.from_pydata(pts,[],faces);g.update()
    if uv:
        grid=g.uv_layers.new(name='Grid')
        grid.data.foreach_set('uv',[t for xy in uvs for t in xy])
    obj=bpy.data.objects.new(name,g)
    sc.collection.objects.link(obj)
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*albedo,1)
    if uv:
        image=m.node_tree.nodes.new('ShaderNodeTexImage')
        image.image=target
        m.node_tree.nodes.active=image
    obj.data.materials.append(m)
    return obj
boxes('Ground',[['earth','',-206,-.25,-232,240,.5,240,0,'box']],(.27,.26,.20))
boxes('Railings',[p for p in parts if len(p)==10],(.16,.137,.115))
obj=boxes('Surfaces',[p for p in parts if len(p)==11],(.5,.49,.46),True)
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
def bake(mode):
    settings={'type':mode,'margin':2,'margin_type':'EXTEND','use_clear':True}
    if mode=='DIFFUSE':settings['pass_filter']={'INDIRECT'}
    bpy.ops.object.bake(**settings)
    a=np.empty(size*size*4,np.float32)
    target.pixels.foreach_get(a)
    pixels=a.reshape((size,size,4))[:,:,:3].mean(axis=2)
    print('Baked',mode,round(time.time()-start,2),np.quantile(pixels,[0,.25,.5,.8,.95,1]),flush=True)
    return pixels
ao=bake('AO')
indirect=bake('DIFFUSE')
data=np.stack([ao,np.clip(indirect,0.,1.),np.zeros_like(ao),np.ones_like(ao)],axis=-1)
target.pixels.foreach_set(data.ravel())
target.filepath_raw=str(out)
target.file_format='PNG'
target.save()
print('Saved',out,time.time()-start)
