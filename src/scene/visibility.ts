import type {Building,Footprint} from '../types'
import {world} from './math'

const N=1024, step=N/(2*Math.PI)

/** Conservative polar visibility mask for ground-level motion only.
 * Each occupied angular bin must fit fully behind the solid envelope of
 * a slab. Its depth is the FARTHEST corner, rounded back. A candidate
 * sphere must be entirely farther away than all the depths it spans.
 * This errs toward showing extra geometry at gaps and at a roof line. */
export class StreetVisibility {
  depth=new Float32Array(N)
  x=0
  z=0
  readonly slabs:{f:Footprint;corners:[number,number][]}[]
  constructor(buildings:Building[]){
    this.slabs=buildings.filter(b=>b.kind==='residential').map(({geometry:f})=>{
      const corners:[number,number][]=[]
      for(const side of [-1,1])for(const end of [-1,1])
        corners.push(world(f,side*(f.width*.5-.26),end*(f.depth*.5-.86)))
      return {f,corners}
    })
  }
  set(x:number,z:number){
    this.depth.fill(Infinity)
    this.x=x;this.z=z
    for(const {f,corners} of this.slabs){
      const a=Math.atan2(f.z-z,f.x-x)
      let lo=a,hi=a,d=0
      for(const [u,v] of corners){
        const dx=u-x,dz=v-z
        d=Math.max(d,dx*dx+dz*dz)
        let q=Math.atan2(dz,dx)
        if(q-a>Math.PI)q-=Math.PI*2
        if(q-a< -Math.PI)q+=Math.PI*2
        hi=Math.max(hi,q);lo=Math.min(lo,q)
      }
      // Extra range keeps roof appendages visible behind an equal-height slab.
      const limit=Math.sqrt(d)*1.26+1
      if(hi-lo>=Math.PI||limit>400)continue
      for(let bin=Math.ceil(lo*step);bin<Math.floor(hi*step);bin++){
        const i=bin&(N-1)
        this.depth[i]=Math.min(this.depth[i],limit)
      }
    }
    return this
  }
  hidden(x:number,z:number,r:number){
    const dx=x-this.x,dz=z-this.z,d=Math.hypot(dx,dz)
    if(d<r+30)return false
    const a=Math.atan2(dz,dx), h=Math.asin(r/d)
    const near=d-r, right=Math.ceil((a+h)*step)
    for(let k=Math.floor((a-h)*step);k<=right;k++)
      if(this.depth[k&(N-1)]>=near)return false
    return true
  }
}
