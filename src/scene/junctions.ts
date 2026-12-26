import type {Road,XY} from '../types'

/** Convex envelopes for motor roads. A new segment may have been trimmed to
 * the local LOD radius, so compute runs in its own frame, never per camera. */
type Rectangle={id:string;width:number;corners:XY[]}
export function roadNetwork(roads:Road[]):Rectangle[]{
  const segments:Rectangle[]=[]
  for(const {id,geometry:{points,width}} of roads){
    if(width<4.8)continue
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(len<.001)continue
      const u=(b[0]-a[0])/len,v=(b[1]-a[1])/len
      const corner=(p:XY,d:number):XY=>[p[0]-v*d,p[1]+u*d]
      const w=width*.5+.027
      segments.push({id,width,corners:[corner(a,-w),corner(b,-w),corner(b,w),corner(a,w)]})
    }
  }
  return segments
}

type Interval=[number,number]
export type Network=ReturnType<typeof roadNetwork>

/** Project each transverse road onto a local band [low,high]. For an oblique
 * crossing the widest cut can fall between rectangle corners. Include every
 * edge/band intersection, then subtract the union of cuts from the run. */
export function openRuns(a:XY,b:XY,start:number,end:number,id:string,network?:Network,minWidth=4.8){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(len<.001)return []
  if(!network?.length)return [[0,len]] as Interval[]
  const low=Math.min(start,end),high=Math.max(start,end)
  const u=(b[0]-a[0])/len,v=(b[1]-a[1])/len
  const local=([x,z]:XY):XY=>[(x-a[0])*u+(z-a[1])*v,(z-a[1])*u-(x-a[0])*v]
  const closed:Interval[]=[]
  for(const other of network){
    if(id===other.id||other.width<minWidth)continue
    const points=other.corners.map(local)
    if(points.every(p=>p[0]<0)||points.every(p=>p[0]>len)||
       points.every(p=>p[1]<low)||points.every(p=>p[1]>high))continue
    let first=Infinity,last=-Infinity
    const add=(x:number)=>{first=Math.min(first,x);last=Math.max(last,x)}
    for(let i=0;i<4;i++){
      const [x,z]=points[i],[xx,zz]=points[(i+1)%4]
      if(z>=low&&z<=high)add(x)
      if(Math.abs(zz-z)<1e-8)continue
      for(const limit of [low,high]){
        const k=(limit-z)/(zz-z)
        if(k>0&&k<1)add(x+(xx-x)*k)
      }
    }
    if(first<=last)closed.push([first-.038,last+.038])
  }
  const runs:Interval[]=[]
  let from=0
  for(const [left,right] of closed.sort((p,q)=>p[0]-q[0])){
    if(left>from+.025)runs.push([from,Math.min(left,len)])
    from=Math.max(from,right)
    if(from>=len)break
  }
  if(from<len-.025)runs.push([from,len])
  return runs
}
