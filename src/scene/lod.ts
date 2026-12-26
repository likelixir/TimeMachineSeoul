import * as T from 'three'
import type {Building} from '../types'
import {modules,roofY,design} from './housing'
import {deg,random,seedOf,world,distanceTo} from './math'
import {tint} from './surfaces'
import type {StreetVisibility} from './visibility'

const faces=['south','north','west','tiles'] as const
type Panel=typeof faces[number]
type Instance={m:T.Matrix4; c:T.Color; repeat:number}
const high=roofY+design.parapet

function wallMaterial(map:T.Texture,key:Panel,detailLevel:{value:number}) {
  map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  // These are our orthographic Cycles elevations. They already include sunlight.
  const mat=new T.MeshBasicMaterial({map,toneMapped:false})
  mat.customProgramCacheKey=()=>'elevation-'+key
  mat.onBeforeCompile=shader=>{
    shader.uniforms.detailLevel=detailLevel
    shader.vertexShader='attribute float stretches; varying float facadeSeed;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>',`#include <uv_vertex>
      vMapUv.x*=stretches;
      facadeSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(1.743,2.271)))*4242.);
      `)
    shader.fragmentShader='uniform float detailLevel; varying float facadeSeed;\n'+shader.fragmentShader
    const detail=key==='south'||key==='north'?`
      // With the Cycles image decoded to linear RGB, the glass can be
      // distinguished from the pale masonry without a second colour map.
      vec2 unit=vec2(vMapUv.x*4.,(vMapUv.y*${high.toFixed(3)}-${design.base.toFixed(3)})/${design.storey.toFixed(3)});
      vec2 pane=floor(unit);
      float variation=fract(sin(dot(pane, vec2(8.76,137.43))+72.*facadeSeed)*567.21);
      float glass=1.-smoothstep(.044,.174,diffuseColor.g);
      vec3 reflection=vec3(.055,.079,.102)*(.25+.75*vMapUv.y)*variation;
      vec2 uv=fract(unit);
      float oblique=abs(uv.x-(.51-.075*sign(sin(pane.x*3.14159+1.57))));
      float aa=clamp(fwidth(unit.x)*.5,.01,.26);
      float drape=smoothstep(.13-aa,.20+aa,oblique)*step(.59,variation);
      float sheer=step(.86,variation)*.64;
      vec3 fabric=mix(vec3(.17,.127,.077),vec3(.135,.143,.134),step(.7,variation));
      diffuseColor.rgb+=glass*(reflection+max(drape,sheer)*fabric*(.42+.58*uv.y));
      // Sub-pixel frame shadows remain legible where a whole balcony is
      // only a few pixels across. Don't bake in an additional directional light.
      float upright=1.-smoothstep(0.,.024+aa,abs(uv.x-.51));
      float crosspiece=1.-smoothstep(0.,.038+aa,abs(uv.y-.72));
      diffuseColor.rgb*=1.-glass*.45*max(upright,crosspiece)*(.03/(.03+aa));
      float dirt=smoothstep(.025,.24,vMapUv.y);
      diffuseColor.rgb*=mix(vec3(.69,.695,.71),vec3(1.01),dirt);
    `:key==='tiles'?`
      // Contact and sunlight are already present in the orthographic tile.
      // Just change the slab colour and small surface seams.
      vec2 cells=fract(vMapUv*vec2(4.,3.));
      float seam=1.-smoothstep(.0,.045,min(cells.x,cells.y));
      diffuseColor.rgb*=mix(vec3(.89,.86,.78),vec3(.93,.97,1.025),facadeSeed)*(1.-seam*.19);
    `:`
      diffuseColor.rgb*=mix(vec3(.63,.64,.64),vec3(1.02),smoothstep(.02,.48,vMapUv.y));
    `
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(detailLevel>.5){'+detail+'}else{diffuseColor.rgb*=1.04;}')
  }
  return mat
}
function object(geo:T.BufferGeometry,mat:T.Material,count:number){
  const mesh=new T.InstancedMesh(geo,mat,count)
  mesh.count=0
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

/** A single cut-through railing for medium views. Each instance reuses
 * fourteen pickets and a lower rail. The caps are solid on the balcony mesh. */
function balustrade(){
  const geom=new T.BufferGeometry()
  const vertices:number[]=[],indices:number[]=[]
  function quad(x:number,y:number,w:number,h:number){
    const i=vertices.length/3
    vertices.push(x,y,0,x+w,y,0,x+w,y+h,0,x,y+h,0)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  for(let i=0;i<=13;i++)quad(i/13-.5055,-.5,.011,1)
  quad(-.5,-.5,1,.058)
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

class Tier {
  group=new T.Group()
  elevations={} as Record<Panel,T.InstancedMesh>
  surfaces!:T.InstancedMesh
  rails!:T.InstancedMesh
  detailLevel={value:1}
  init(textures:Map<string,T.Texture>,shells:ReturnType<typeof compile>[]){
    const count=shells.length
    this.surfaces=object(new T.BoxGeometry(),new T.MeshLambertMaterial(),
      shells.reduce((n,b)=>n+b.coarse.length+b.medium.length,0))
    this.rails=object(balustrade(),new T.MeshLambertMaterial({side:T.DoubleSide}),
      shells.reduce((n,b)=>n+b.rails.length,0))
    this.rails.name='중경 발코니 난간'
    for(const key of faces){
      const geo=new T.PlaneGeometry()
      const repeats=new T.InstancedBufferAttribute(new Float32Array(count*2),1)
      geo.setAttribute('stretches',repeats)
      const mesh=object(geo,wallMaterial(textures.get('facade-'+key)!,key,this.detailLevel),count*2)
      this.elevations[key]=mesh
      this.group.add(mesh)
    }
    this.group.add(this.surfaces,this.rails)
  }
}


function compile(b:Building){
  const f=b.geometry, w=f.width, d=f.depth-.98, n=modules(b), span=w/n
  const rng=random(seedOf(b.id+'-treatment'))
  const base=new T.Color().setRGB(.96,.94+rng()*.058,.90+rng()*.139).multiplyScalar(.85+rng()*.24)
  if(b.type===17)base.multiply(new T.Color(1.025,.995,.93))
  const panels:{key:Panel;data:Instance}[]=[],coarse:Instance[]=[],medium:Instance[]=[],rails:Instance[]=[]
  const transform=(x:number,y:number,z:number,width:number,height:number,depth:number,a=0,top=false)=>{
    const [u,v]=world(f,x,z)
    const m=new T.Matrix4().makeRotationY(-f.angle*deg+a)
    if(top)m.multiply(new T.Matrix4().makeRotationX(-Math.PI*.5))
    return m.scale(new T.Vector3(width,height,depth)).setPosition(u,y,v)
  }
  function panel(key:Panel,x:number,y:number,z:number,width:number,height:number,angle:number,repeat:number,brightness=1){
    panels.push({key,data:{m:transform(x,y,z,width,height,1,angle,key==='tiles'),c:base.clone().multiplyScalar(brightness),repeat}})
  }
  const mid=-.27
  const front=d*.5+mid, back=mid-d*.5
  panel('south',0,high/2,front,w,high,0,n/2)
  panel('north',0,high/2,back,w,high,Math.PI,n/2,1.06)
  panel('west',-w/2,high/2,mid,d,high,-Math.PI/2,1,1.05)
  panel('west',w/2,high/2,mid,d,high,Math.PI/2,1,1.67)
  panel('tiles',0,roofY+.11,mid,w,d+.97,0,n/2,.98)
  function relief(level:Instance[],c:string,x:number,y:number,z:number,dx:number,dy:number,dz:number){
    level.push({m:transform(x,y,z,dx,dy,dz),c:tint(c).clone().multiply(base),repeat:0})
  }
  for(const s of [-1,1]){
    relief(coarse,'#d8d1bd',0,high-.23,mid+s*(d*.5+.225),w+.08,.47,.495)
    relief(coarse,'#cfc9b3',s*(w/2-.06),high-.23,mid,.16,.47,d+.95)
    relief(medium,'#f8f3da',0,high,mid+s*(d*.5+.47),w+.13,.069,.216)
  }
  for(let j=0;j<n/2;j++){
    const u=(j*2+1-n*.5)*span
    relief(coarse,'#cfc8b5',u,roofY+.895,back+1.52,2.54,1.84,2.80)
    relief(coarse,'#756959',u+.38,roofY+.95,back+2.94,.8,1.55,.068)
    relief(medium,'#e6dbbf',u+.38,roofY+1.746,back+3,1.006,.076,.29)
    relief(medium,'#eee5d3',u,roofY+1.84,back+1.52,2.71,.108,2.95)
    relief(medium,'#9f957b',u,roofY+.174,back+1.52,2.69,.17,2.96)
    for(const k of [-1,1]){
      const x=u+span*k*.73
      relief(medium,'#786e60',u+k*span*.97,roofY/2,front+.104,.096,roofY,.096)
      relief(coarse,'#d4cdbb',x,roofY+.585,front-.81,.76,1.17,.52)
      relief(medium,'#9d9382',x,roofY+.194,front-.81,.92,.195,.642)
      relief(medium,'#3a3933',x,roofY+1.029,front-.81,.705,.159,.528)
      relief(medium,'#f4eddf',x,roofY+1.18,front-.81,.86,.094,.61)
      relief(medium,'#d4cdbb',x,roofY+.32,back+.81,.76,.65,.52)
      relief(medium,'#46443e',x,roofY+.514,back+.81,.65,.151,.533)
      relief(medium,'#aea68f',u+k*.9,roofY/2,back-.142,.15,roofY,.3)
    }
    relief(medium,'#e3d8be',u,2.63,back-.88,2.82,.19,1.82)
    for(let k=0;k<design.floors;k++){
      const pos=2*j-n*.5
      for(const side of [-1,1]) {
        const x=(pos+1+side*.712)*span
        relief(medium,'#cbc3b3',x,design.base+.01+design.storey*k,front+.33,span*.59,.116,.87)
        relief(medium,'#4a4842',x,design.base+1.08+design.storey*k,front+.79,span*.59,.043,.044)
        relief(medium,'#e4ddcd',x+side*span*.20,design.base+.426+design.storey*k,front+.783,span*.171,.755,.067)
        relief(medium,'#dacfb9',x+side*span*.28,design.base+.426+design.storey*k,front+.36,.094,.765,.86)
        relief(medium,'#4a4842',x+side*span*.28,design.base+1.075+design.storey*k,front+.36,.054,.05,.86)
        rails.push({m:transform(x-side*span*.087,design.base+.634+design.storey*k,front+.809,span*.401,.879,1),
          c:tint('#3f403e').clone().multiply(base),repeat:0})
      }
    }
  }
  const bounds=new T.Sphere(new T.Vector3(f.x,7.5,f.z),Math.hypot(w*.5,d/2,9))
  return {b,bounds,panels,coarse,medium,rails}
}

/** A few instanced draw calls replace thousands of small casings at a distance. */
export class HousingLOD {
  level=new Tier()
  group=this.level.group
  shells:ReturnType<typeof compile>[]
  frustum=new T.Frustum()
  view=new T.Matrix4()
  private previous=''
  constructor(blocks:Building[],textures:Map<string,T.Texture>){
    this.shells=blocks.map(compile)
    this.level.init(textures,this.shells)
  }
  update(camera:T.PerspectiveCamera,exclude:Set<string>,motion=false,dusk=false,occlusion?:StreetVisibility){
    const {x,y,z}=camera.position
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const visible=this.shells.flatMap((s,i)=>{
      if(exclude.has(s.b.id)||!this.frustum.intersectsSphere(s.bounds))return []
      const {center,radius}=s.bounds
      if(occlusion?.hidden(center.x,center.z,radius))return []
      const dist=distanceTo(s.b.geometry,x,z)
      if(y<18&&dist>415)return []
      return [{s,i,medium:Math.hypot(dist,y)<(motion?28:153),relief:!motion||dist<(y<12?48:198)}]
    })
    const key=Number(dusk)+':'+Number(motion)+':'+visible.map(v=>v.i+(v.medium?'m':v.relief?'r':'')).join(',')
    if(this.previous===key)return
    this.previous=key
    this.level.detailLevel.value=motion?0:1
    for(const mesh of this.group.children as T.InstancedMesh[])mesh.count=0
    const write=(mesh:T.InstancedMesh,item:Instance)=>{
      const idx=mesh.count++
      mesh.setMatrixAt(idx,item.m);mesh.setColorAt(idx,item.c)
      const repeat=mesh.geometry.getAttribute('stretches')
      if(repeat)repeat.setX(idx,item.repeat)
    }
    for(const {s,medium,relief} of visible){
      for(const {key,data} of s.panels)write(this.level.elevations[key],data)
      if(relief)for(const item of s.coarse)write(this.level.surfaces,item)
      if(medium){
        for(const item of s.medium)write(this.level.surfaces,item)
        if(!motion)for(const item of s.rails)write(this.level.rails,item)
      }
    }
    for(const mesh of this.group.children as T.InstancedMesh[]){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.getAttribute('stretches')]){
        if(!attr)continue
        if(attr instanceof T.BufferAttribute){
          attr.clearUpdateRanges()
          attr.addUpdateRange(0,mesh.count*attr.itemSize)
        }
        attr.needsUpdate=true
      }
    }
    for(const [k,wall] of Object.entries(this.level.elevations)){
      const mat=wall.material as T.MeshBasicMaterial
      mat.color.set(dusk?k==='west'?'#ffbf90':'#edb697':'#ffffff')
    }
  }
}
