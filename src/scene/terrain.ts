import * as T from 'three'
import type {Building,Footprint,Road,XY} from '../types'
import type {Surfaces} from './surfaces'
import {openRuns,roadNetwork} from './junctions'
import {paving} from './pavement'
import {deg,world,random} from './math'
import {roofY,design} from './housing'

/** Ground shading atlas for the wider landscape. The streets near the eye
 * use real curbs; this layer continues the same alignments into the distance. */
function hull(points:XY[]) {
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const turn=(a:XY,b:XY,c:XY)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  function half(p:XY[]){
    const out:XY[]=[]
    for(const point of p){
      while(out.length>=2&&turn(out.at(-2)!,out.at(-1)!,point)<=0)out.pop()
      out.push(point)
    }
    return out.slice(0,-1)
  }
  return [...half(points),...half(points.reverse())]
}
export function corners(f:Footprint):XY[]{
  const x=f.width*.5,z=f.depth*.5
  return [[-x,-z],[x,-z],[x,z],[-x,z]].map(([u,v])=>world(f,u,v))
}
export function shadowOf(b:Building,dir:T.Vector3):XY[]{
  const corners2=corners(b.geometry)
  const h=b.kind==='residential'?roofY+design.parapet:b.kind==='mall'?7.5:3.66
  return hull([...corners2,...corners2.map(([x,z]):XY=>[x-dir.x/dir.y*h,z-dir.z/dir.y*h])])
}

function path(ctx:CanvasRenderingContext2D,points:XY[],solid=false){
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for(let j=1;j<points.length;j++)ctx.lineTo(...points[j])
  if(solid)ctx.closePath()
}

export class GroundAtlas {
  canvas=document.createElement('canvas')
  readonly lightMask=new T.CanvasTexture(document.createElement('canvas'))
  readonly pavement:ReturnType<typeof paving>
  base=document.createElement('canvas')
  texture:T.CanvasTexture
  inner={value:0}
  mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
  baseMaterial:T.MeshBasicMaterial
  blendMaterial:T.MeshBasicMaterial
  blocks:Building[]
  size:number
  span:number
  offset:XY
  constructor(blocks:Building[],roads:Road[],surfaces:Surfaces,span=1260,size=2048,offset:XY=[0,0]){
    this.span=span;this.size=size;this.blocks=blocks;this.offset=offset
    this.lightMask.image.width=this.lightMask.image.height=1024
    this.pavement=paving(roads,blocks,this.lightMask)
    this.canvas.width=this.canvas.height=this.base.width=this.base.height=size
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.colorSpace=T.SRGBColorSpace
    this.texture.anisotropy=4
    this.mesh=new T.Mesh(new T.PlaneGeometry(span,span).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:this.texture,toneMapped:false}))
    this.mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.inner=this.inner
      shader.uniforms.grit={value:surfaces.textures.get('asphalt')}
      shader.uniforms.field={value:surfaces.textures.get('earth')}
      shader.vertexShader='varying vec2 offsetXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\noffsetXZ=(modelMatrix*vec4(position,1.)).xz-cameraPosition.xz;')
      shader.fragmentShader='varying vec2 offsetXZ; uniform float inner; uniform sampler2D grit; uniform sampler2D field;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        if (vFogDepth>fogFar) discard;
        if(inner>1. && length(offsetXZ)<inner) discard;
        #include <map_fragment>
        if(inner>1.)diffuseColor.a*=smoothstep(inner,inner+22.,length(offsetXZ));
        // Match the road's spatial frequency in the pedestrian and aerial
        // representations. The coarse shadow atlas already contains sunlight.
        if(inner>=0. && vFogDepth<173.) {
          vec2 metres=offsetXZ+cameraPosition.xz;
          float level=clamp(log2(max(.001,vFogDepth)*.56),0.,6.);
          float a=textureLod(grit,metres/5.5,level).g;
          float gain=clamp(.62+a*2.46,.55,1.48);
          float brush=mix(1.,gain,1.-smoothstep(25.,173.,vFogDepth));
          diffuseColor.rgb*=brush;
        }
        if(inner>=0. && vFogDepth<258.){
          vec2 loc=offsetXZ+cameraPosition.xz;
          float lawn=smoothstep(.004,.038,diffuseColor.g-diffuseColor.b)*smoothstep(-.060,.007,diffuseColor.g-diffuseColor.r);
          float level=clamp(log2(max(.001,vFogDepth)*.16),0.,6.);
          vec3 col=textureLod(field,loc/11.7,level).rgb;
          vec3 stipple=clamp(col*vec3(4.45,4.57,6.4),.64,1.55);
          diffuseColor.rgb*=mix(vec3(1.),stipple,lawn*(1.-smoothstep(140.,258.,vFogDepth))*.84);
        }`)
    }
    this.baseMaterial=this.mesh.material
    this.blendMaterial=this.baseMaterial.clone()
    this.blendMaterial.transparent=true
    this.blendMaterial.onBeforeCompile=this.baseMaterial.onBeforeCompile
    this.mesh.name='조감도 지면'
    this.mesh.renderOrder=3
    this.mesh.position.set(offset[0],.001,offset[1])
    const ctx=this.base.getContext('2d')!
    ctx.save()
    ctx.fillStyle='#bcb28f';ctx.fillRect(0,0,size,size)
    const pattern=ctx.createPattern(surfaces.textures.get('earth')!.image as HTMLImageElement,'repeat')!
    pattern.setTransform(new DOMMatrix().scale(.49))
    ctx.globalAlpha=.72;ctx.fillStyle=pattern;ctx.fillRect(0,0,size,size)
    ctx.restore()
    this.transform(ctx)
    // Restrained, deterministic tonal variation. No interpreted footprints are inserted.
    const rng=random(19750417)
    for(let i=0;i<1100;i++){
      const x=(rng()-.5)*span+offset[0],z=(rng()-.5)*span+offset[1],r=6+42*rng()
      const grad=ctx.createRadialGradient(x,z,0,x,z,r)
      grad.addColorStop(0,rng()>.41?'#6e79413e':'#e3c68949')
      grad.addColorStop(1,'rgba(152,130,84,0)')
      ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,2*r,2*r)
    }
    // Peripheral tone fields mark the edge of this reconstruction. They are
    // neither surveyed lots nor an assertion of a particular land use.
    for(let i=0;i<750;i++){
      const x=(rng()-.5)*span+offset[0],z=(rng()-.5)*span+offset[1]
      if(Math.abs(x)<312&&Math.abs(z)<330)continue
      const w=9+rng()*75,h=9+rng()*45
      ctx.fillStyle=['#50704232','#78744340','#9482574d','#6c7c4840','#d2bc9744'][Math.floor(5*rng())]
      ctx.save();ctx.translate(x,z);ctx.rotate(x>110?-.21:-.027)
      ctx.fillRect(-w*.5,-h*.5,w,h);ctx.restore()
    }
    for(const b of blocks){
      const f=b.geometry
      ctx.save();ctx.translate(f.x,f.z);ctx.rotate(f.angle*deg)
      if(b.kind==='residential'){
        ctx.fillStyle='rgba(107,120,56,.45)'
        ctx.fillRect(-f.width*.5-1,-f.depth*.5-5,f.width+2,f.depth+10)
        ctx.fillStyle='#bdb497'
        ctx.fillRect(-f.width*.5-.3,-f.depth*.5-3.03,f.width+.6,1.72)
        ctx.fillRect(-f.width*.5-.3,f.depth*.5-.62,f.width+.6,1.22)
        const k=Math.max(2,Math.round(f.width/11.6))
        for(let t=0;t<k;t++)ctx.fillRect(f.width*((t+.5)/k-.5)-.89,-f.depth*.5-6.5,1.78,5.3)
      }else{
        ctx.fillStyle='#c4b79e';ctx.fillRect(-f.width*.5-1,-f.depth*.5-1,f.width+2,f.depth+5.5)
      }
      ctx.restore()
    }
    ctx.lineCap='round';ctx.lineJoin='round'
    function road(r:Road,extra:number,color:string){
      path(ctx,r.geometry.points)
      ctx.lineWidth=r.geometry.width+extra
      ctx.strokeStyle=color;ctx.stroke()
    }
    for(const r of roads)if(r.geometry.width<4.8)road(r,0,'#d3c5ab')
    for(const r of roads)if(r.geometry.width>=4.8){
      road(r,r.geometry.width>12?6:3.6,'#655d51')
      road(r,r.geometry.width>12?5.68:3.21,'#e3dbc4')
    }
    for(const r of roads)if(r.geometry.width>=4.8){
      road(r,0,r.geometry.width>12?'#71726e':'#857e70')
    }
    const network=roadNetwork(roads)
    for(const r of roads)if(r.geometry.width>12){
      const w=r.geometry.width,lanes=Math.min(5,Math.floor(w/8))
      for(let i=1;i<r.geometry.points.length;i++){
        const a=r.geometry.points[i-1],b=r.geometry.points[i]
        ctx.save();ctx.translate(...a);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
        ctx.lineCap='butt'
        for(const [start,end] of openRuns(a,b,-w*.5,w*.5,r.id,network,12.01)){
          if(end-start<1.4)continue
          ctx.setLineDash([])
          const stripe=(z:number,width:number,color:string)=>{
            ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath()
            ctx.moveTo(start,z);ctx.lineTo(end,z);ctx.stroke()
          }
          if(w>=30){
            stripe(0,w*.14,'#bbb294');stripe(0,w*.12,'#838655')
          }else stripe(0,.32,'#ac9d72')
          ctx.setLineDash([3.5,6.8]);ctx.lineDashOffset=start-9
          for(const sign of [-1,1])for(let t=1;t<lanes;t++)
            stripe(sign*w*(t/lanes)*.5,.16,'#cbc9ac')
        }
        ctx.restore()
      }
    }
    // Small-scale grain breaks up long uniform roads.
    const pixels=ctx.getImageData(0,0,size,size),data=pixels.data
    for(let i=0;i<data.length;i+=4){
      const v=(rng()-.5)*10
      data[i]+=v;data[i+1]+=v;data[i+2]+=v
    }
    ctx.putImageData(pixels,0,0)
  }
  closeUp(active:boolean,moving=false,height=0){
    this.inner.value=active?54:moving?-1:0
    this.pavement.visible=!active&&!moving&&height<440
    this.mesh.position.y=active?.115:.001
    this.mesh.material=active?this.blendMaterial:this.baseMaterial
    this.mesh.renderOrder=active?-2:3
  }
  private transform(ctx:CanvasRenderingContext2D){
    const k=this.size/this.span
    ctx.setTransform(k,0,0,k,this.size*.5-this.offset[0]*k,this.size*.5-this.offset[1]*k)
  }
  paint(dir:T.Vector3,dusk=false,skip:ReadonlySet<string>=new Set()){
    const scale=this.lightMask.image.width/768
    const mask=this.lightMask.image.getContext('2d')!
    mask.setTransform(scale,0,0,scale,384*scale,384*scale)
    mask.fillStyle='#ffffff'
    mask.fillRect(-384,-384,768,768)
    mask.fillStyle=dusk?'#484965':'#3f454e'
    const ctx=this.canvas.getContext('2d')!
    ctx.resetTransform();ctx.drawImage(this.base,0,0)
    this.transform(ctx)
    ctx.save()
    for(const b of this.blocks){
      if(skip.has(b.id))continue
      const outline=shadowOf(b,dir)
      path(ctx,outline,true)
      path(mask,outline,true)
      mask.fill()
      ctx.fillStyle=dusk?'rgba(33,37,57,.52)':'rgba(32,43,54,.57)'
      ctx.fill()
      path(ctx,corners(b.geometry),true)
      ctx.shadowColor='rgba(36,29,13,.63)'
      ctx.shadowBlur=3.6*this.size/this.span
      ctx.fillStyle='rgba(55,44,29,.83)';ctx.fill()
      ctx.shadowBlur=0
    }
    ctx.restore()
    this.lightMask.needsUpdate=true
    this.pavement.material.color.set(dusk?'#eab58a':'#ffffff')
    this.texture.needsUpdate=true
    this.baseMaterial.color.set(dusk?'#eab58a':'#ffffff')
    this.blendMaterial.color.copy(this.baseMaterial.color)
  }
  dispose(){
    this.pavement.geometry.dispose()
    this.pavement.material.dispose()
    this.lightMask.dispose()
    this.mesh.geometry.dispose();this.blendMaterial.dispose();this.baseMaterial.dispose();this.texture.dispose()}
}
