import type {Building,Footprint,WalkPose,XY} from '../types'
import {clamp,deg,local,world} from './math'
import type {Route} from '../records'
import {modules} from './housing'
import type {Post} from './utilities'

export const eyeHeight=1.60
export const clearance=.31
export const bounds={x0:-277,x1:258,z0:-286,z1:258}
export const canStand=(x:number,z:number)=>x>=bounds.x0&&x<=bounds.x1&&z>=bounds.z0&&z<=bounds.z1
export const heading=(from:XY,to:XY)=>Math.atan2(to[0]-from[0],from[1]-to[1])
export const angleDiff=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
export function lengthOf(points:XY[]){
  return points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0)
}
export function along(route:Route,d:number):WalkPose{
  const points=route.geometry.path
  const length=lengthOf(points)
  const p=Math.min(length,Math.max(0,d))
  let left=p
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1]
    const distance=Math.hypot(dx,dz)
    if(left<=distance||i===points.length-1){
      const t=left/Math.max(.001,distance)
      const alpha=(1-Math.cos(Math.PI*p/length))*.5
      const yaw=route.yaw+angleDiff(route.yaw,route.endYaw)*alpha
      return {x:a[0]+dx*t,z:a[1]+dz*t,yaw,pitch:route.pitch-.03*Math.sin(alpha*Math.PI)}
    }
    left-=distance
  }
  throw new Error('두 지점 이상이 필요합니다.')
}
type Collider=Footprint&{radius:number}
export class Collision {
  rectangles:Collider[]=[]
  posts:Post[]=[]
  constructor(buildings:Building[],posts:Post[]=[],rails:Footprint[]=[]){
    const add=(f:Footprint)=>this.rectangles.push({...f,radius:Math.hypot(f.width/2,f.depth/2)+1})
    for(const b of buildings){
      const f=b.geometry
      add(f)
      // The rear steps stand out from the plan outline. A visitor stays outside the threshold.
      if(b.kind==='residential'){
        const n=modules(b)/2
        const span=(f.width-.4)/(n*2)
        for(let i=0;i<n;i++){
          const [x,z]=world(f,(2*i+1-n)*span,-f.depth/2-.95)
          add({x,z,width:2.51,depth:2.42,angle:f.angle})
        }
      }else if(b.kind==='rice'||b.kind==='coal'){
        const [x,z]=world(f,-1.65,f.depth/2+.62)
        add({x,z,width:2.22,depth:1.47,angle:f.angle})
        const [u,v]=world(f,1.94,f.depth/2+.52)
        add({x:u,z:v,width:1.15,depth:.88,angle:f.angle})
      }
    }
    for(const rail of rails)add(rail)
    this.posts=posts
  }
  blocked(x:number,z:number){
    if(!canStand(x,z))return true
    for(const f of this.rectangles){
      if(Math.abs(x-f.x)>f.radius||Math.abs(z-f.z)>f.radius)continue
      const [u,v]=local(f,x,z)
      if(Math.abs(u)<f.width*.5+clearance-.0001&&Math.abs(v)<f.depth*.5+clearance-.0001)return true
    }
    return this.posts.some(p=>(p.x-x)**2+(p.z-z)**2<(clearance+p.r-.0001)**2)
  }
  /** Substeps smaller than the visitor radius prevent crossing thin fences on slow devices. */
  step(p:WalkPose,dx:number,dz:number) {
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16))
    for(let i=0;i<count;i++){
      const origX=p.x,origZ=p.z
      p.x=clamp(p.x+dx/count,bounds.x0,bounds.x1)
      p.z=clamp(p.z+dz/count,bounds.z0,bounds.z1)
      for(let pass=0;pass<2;pass++){
        for(const f of this.rectangles){
          if(Math.abs(p.x-f.x)>f.radius||Math.abs(p.z-f.z)>f.radius)continue
          let [u,v]=local(f,p.x,p.z)
          const a=f.width*.5+clearance-Math.abs(u),b=f.depth*.5+clearance-Math.abs(v)
          if(a<=0||b<=0)continue
          if(a<b)u+=Math.sign(u||1)*a
          else v+=Math.sign(v||1)*b
          const c=Math.cos(f.angle*deg),s=Math.sin(f.angle*deg)
          p.x=f.x+u*c-v*s;p.z=f.z+u*s+v*c
        }
        for(const post of this.posts){
          const dx=p.x-post.x,dz=p.z-post.z,r=post.r+clearance
          if(dx*dx+dz*dz>=r*r)continue
          const len=Math.hypot(dx,dz)||1
          p.x=post.x+dx/len*r;p.z=post.z+dz/len*r
        }
      }
      if(this.blocked(p.x,p.z)){p.x=origX;p.z=origZ}
    }
  }
  near(b:Building):WalkPose{
    for(const dist of [10,7,5,13,16,20,3]){
      for(const s of [1,-1]){
        for(const u of [-.18,0,.18,-.41,.41]){
          const f=b.geometry,[x,z]=world(f,f.width*u,s*(f.depth/2+dist))
          if(this.blocked(x,z))continue
          return {x,z,yaw:heading([x,z],[f.x,f.z]),pitch:b.kind==='residential'?.27:.115}
        }
      }
    }
    throw new Error('이동 가능한 지점이 없습니다.')
  }
}
