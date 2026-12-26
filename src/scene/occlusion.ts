import * as T from 'three'
import type {Building} from '../types'
import {deg} from './math'

/** Low-frequency contact falloff outside slabs. Does not duplicate the direct sun shadow. */
export function softContact(blocks:Building[]){
  const c=document.createElement('canvas')
  c.width=512;c.height=192
  const ctx=c.getContext('2d')!,p=ctx.createImageData(512,192)
  for(let j=0;j<192;j++)for(let i=0;i<512;i++){
    const dx=Math.max(0,Math.abs(i-255.5)-208),dz=Math.max(0,Math.abs(j-95.5)-48)
    const dist=Math.hypot(dx,dz)
    p.data[(j*512+i)*4+3]=Math.round(168*Math.exp(-dist/13))
  }
  ctx.putImageData(p,0,0)
  const map=new T.CanvasTexture(c)
  const material=new T.MeshBasicMaterial({color:0x2c2116,map,transparent:true,depthWrite:false})
  const instance=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),material,blocks.length)
  blocks.forEach((b,i)=>{
    const {x,z,angle,width,depth}=b.geometry
    instance.setMatrixAt(i,new T.Matrix4().makeRotationY(-angle*deg)
      .scale(new T.Vector3(width*512/416,1,depth*2)).setPosition(x,.12,z))
  })
  instance.name='건물 접지 음영'
  instance.renderOrder=1
  return instance
}
