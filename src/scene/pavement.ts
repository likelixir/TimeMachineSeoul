import * as T from 'three'
import type {Building,Road,XY} from '../types'
import {deg,segmentDistance,world,random} from './math'
import {modules} from './housing'

// Cover the sub-metre joints missing from the broad terrain atlas at
// oblique views. The same road centre lines feed the pedestrian geometry.
export function pavingGeometry(roads:Road[],blocks:Building[]){
  const coordinates:number[]=[],values:number[]=[],colors:number[]=[],indices:number[]=[]
  const color=new T.Color(),rng=random(5753)
  const strip=(a:XY,b:XY,edge:number,w:number,hex:string,pitch=0,y=.038)=>{
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(length<.08)return
    const n=coordinates.length/3
    const u=-(b[1]-a[1])/length,v=(b[0]-a[0])/length
    color.set(hex).multiplyScalar(.96+.07*rng())
    for(const [p,d,s] of [[a,edge-w*.5,0],[a,edge+w*.5,0],[b,edge-w*.5,length],[b,edge+w*.5,length]] as const){
      coordinates.push(p[0]+u*d,y,p[1]+v*d)
      colors.push(color.r,color.g,color.b)
      values.push(pitch?s/pitch:0,pitch?1:0)
    }
    indices.push(n,n+1,n+2,n+1,n+3,n+2)
  }
  const sections=roads.flatMap(r=>r.geometry.points.slice(1).map((b,i)=>{
    const a=r.geometry.points[i]
    return {r,a,b,w:r.geometry.width,angle:Math.atan2(b[1]-a[1],b[0]-a[0]),len:Math.hypot(b[0]-a[0],b[1]-a[1])}
  }))
  for(const road of sections){
    const {w,a:[x,z],angle,len}=road
    if(len<3||w>12)continue
    const c=Math.cos(angle),s=Math.sin(angle),foot=w<4.8
    const onLine=(d:number):XY=>[x+d*c,z+d*s]
    // Stop both edges at a cross street. Leave an opening on the side
    // that receives a T-junction, checking in road-local metres.
    for(const direction of [-1,1]){
      const edge=w*.5*direction
      const candidates=sections.filter(j=>j.r!==road.r&&j.w>=4.8)
      const clear=(d:number)=>!candidates.some(j=>segmentDistance(x+d*c-s*edge,z+d*s+c*edge,j.a,j.b)<j.w*.5+.21)
      function fill(begin:number,end:number){
        const start=onLine(begin),stop=onLine(end)
        if(foot){
          strip(start,stop,edge-direction*.10,.20,'#a89776')
          strip(start,stop,edge*.48,w*.478,'#cdbc99')
        }else{
          strip(start,stop,edge+direction*.852,1.47,'#d1c7b3',1.43)
          strip(start,stop,edge+direction*1.627,.075,'#9c9677')
          strip(start,stop,edge+direction*.047,.169,'#eee4d2',1.43)
          strip(start,stop,edge-direction*.192,.311,'#645f56')
        }
      }
      const n=Math.ceil(len/.58)
      let begin=0,last=true
      for(let j=0;j<=n;j++){
        const d=j*len/n,ok=clear(d)
        if(last&&!ok)fill(begin,d)
        if(!last&&ok)begin=d
        last=ok
      }
      if(last)fill(begin,len)
    }
  }
  for(const b of blocks){
    if(b.kind!=='residential')continue
    const f=b.geometry,w=f.width,depth=f.depth/2,base=-depth-2.18
    const run=(z:number,width:number,hex:string,pitch=0)=>strip(
      world(f,-w*.5-.1,z),world(f,w*.5+.1,z),0,width,hex,pitch,.026)
    run(base,1.5,'#b7af97',1.49)
    run(depth-.17,1.05,'#b5ac8f',1.6)
    run(depth+.414,.115,'#736d58')
    const steps=modules(b)/2
    for(let i=0;i<steps;i++){
      const u=((i+.5)/steps-.5)*(w-.4)
      strip(world(f,u,base-.75),world(f,u,base-4.66),0,1.76,'#cdc3ac',.83,.033)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coordinates,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('slab',new T.Float32BufferAttribute(values,2))
  g.setIndex(indices)
  g.computeBoundingSphere()
  return g
}

export function paving(roads:Road[],blocks:Building[],shade:T.CanvasTexture){
  const material=new T.MeshBasicMaterial({map:shade,vertexColors:true,toneMapped:false})
  material.polygonOffset=true
  material.polygonOffsetFactor=-.4
  material.polygonOffsetUnits=-1
  material.onBeforeCompile=sh=>{
    sh.vertexShader='attribute vec2 slab; varying vec2 panel;\n'+sh.vertexShader.replace(
      '#include <uv_vertex>',`#include <uv_vertex>
      vMapUv=vec2(.5+position.x/768.,.5-position.z/768.);
      panel=slab;`)
    sh.fragmentShader='varying vec2 panel;\n'+sh.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      float seam=abs(fract(panel.x+.5)-.5);
      float pixel=clamp(fwidth(panel.x),.005,1.);
      float mixWeight=1.-smoothstep(.0,.034+pixel*.63,seam);
      diffuseColor.rgb*=1.-panel.y*mixWeight*.61*(.049/(.049+pixel));
      `)
  }
  const mesh=new T.Mesh(pavingGeometry(roads,blocks),material)
  mesh.name='조감도 연석과 포장 이음'
  return mesh
}
