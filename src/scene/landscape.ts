import type {Footprint,Plant,XY} from '../types'
import {landscaping} from './gardens'
import {blocks,gardens,plan,routes} from '../records'
import {random,seedOf,segmentDistance,distanceTo,world} from './math'
import {planting} from './streets'
import {powerLines,railing,type Post} from './utilities'
import {Collision} from './movement'
import type {Part} from './parts'

interface Strip {a:XY;b:XY;w:number}
const strips=(paths:XY[],width:number)=>paths.slice(1).map((b,i):Strip=>({a:paths[i],b,w:width*.5}))
function clearOf(a:Strip[],x:number,z:number,margin:number){
  for(const seg of a){
    const d=margin+seg.w
    if(x<Math.min(seg.a[0],seg.b[0])-d||x>Math.max(seg.a[0],seg.b[0])+d||
      z<Math.min(seg.a[1],seg.b[1])-d||z>Math.max(seg.a[1],seg.b[1])+d)continue
    if(segmentDistance(x,z,seg.a,seg.b)<d)return false
  }
  return true
}

export type Piece={x:number;z:number;r:number;parts:Part[]}
export function makeLandscape(){
  const plants:Plant[]=[],objects:Piece[]=[],posts:Post[]=[],rails:Footprint[]=[]
  const roadSegments=plan.roads.flatMap(r=>strips(r.geometry.points,r.geometry.width))
  const protectedPaths=routes.flatMap(r=>strips(r.geometry.path,1.34))
  const nearBlock=(x:number,z:number,margin:number)=>blocks.some(b=>
    Math.abs(b.geometry.x-x)<50+margin && Math.abs(b.geometry.z-z)<20+margin &&
    distanceTo(b.geometry,x,z)<margin)
  const storeFronts=plan.facilities.flatMap(b=>{const g=b.geometry
    return strips([world(g,-g.width*.45,g.depth*.5+4),world(g,g.width*.45,g.depth*.5+4)],10)})
  const clear=(x:number,z:number,m:number)=>clearOf(protectedPaths,x,z,m)&&clearOf(roadSegments,x,z,m)&&clearOf(storeFronts,x,z,m)
  for(const b of plan.buildings){
    if(b.group!=='A'||b.geometry.z!==-232)continue
    const {bounds,parts}=railing(b.geometry)
    if(!clearOf(protectedPaths,bounds.x,bounds.z,1))continue
    rails.push(bounds)
    objects.push({x:bounds.x,z:bounds.z,r:bounds.width*.5,parts})
  }
  for(const road of plan.roads){
    const c=powerLines(road,(x,z)=>clear(x,z,.35)&&!nearBlock(x,z,1.5))
    if(c.posts.length===0)continue
    posts.push(...c.posts)
    const head=c.posts[0],tail=c.posts.at(-1)!
    objects.push({x:(head.x+tail.x)/2,z:(head.z+tail.z)/2,r:Math.hypot(head.x-tail.x,head.z-tail.z)/2,parts:c.parts})
  }
  for(const g of gardens){
    const {parts,footprints}=landscaping(g)
    const {x,z,width}=g.geometry
    rails.push(...footprints)
    objects.push({x,z,r:width/2+.71,parts})
    // Irregular tufts at the brick edges break the hard soil/kerb join.
    const rng=random(seedOf(g.id+'edge'))
    for(let i=0;i<16;i++){
      const u=(rng()-.5)*width
      if(g.geometry.seat&&Math.abs(u)<1.38)continue
      const [a,c]=world(g.geometry,u,(i%2?1:-1)*(.604+.089*rng()))
      plants.push({kind:'grass',height:.058+rng()*.087,x:a,z:c,seed:Math.floor(rng()*900004)})
    }
  }
  const occupied=new Collision(blocks,posts,rails)
  function tree(item:Plant){
    if(gardens.some(g=>distanceTo(g.geometry,item.x,item.z)<.54))return
    if(item.height>2 && (occupied.blocked(item.x,item.z)||nearBlock(item.x,item.z,1.64)))return
    plants.push(item)
  }
  for(const b of plan.buildings){
    const keep=random(seedOf(b.id+'weed'))
    const choices=planting(b)
    for(const p of choices){
      if(p.kind==='grass'&&keep()>.13)continue
      if(p.kind==='shrub'&&keep()>.53)continue
      if(!clear(p.x,p.z,p.kind==='tree'?.95:.24))continue
      if(gardens.some(g=>distanceTo(g.geometry,p.x,p.z)<.24))continue
      if(p.kind==='tree')tree(p)
      else if(!nearBlock(p.x,p.z,.78))plants.push(p)
    }
  }
  const rng=random(3304)
  // Place the arterial rows along interpreted alignments. Species and spacings are illustrative.
  for(const r of plan.roads.filter(r=>r.role==='arterial'||r.role==='street')){
    for(const {a,b,w} of strips(r.geometry.points,r.geometry.width)){
      const length=Math.hypot(b[0]-a[0],b[1]-a[1])
      const cos=(b[0]-a[0])/length,sin=(b[1]-a[1])/length
      for(let u=5;u<length-3;u+=7+rng()*5){
        for(const s of [-1,1]){
          const d=s*(w+(w>6?3.48:2.23)+rng()*.52)
          const x=a[0]+u*cos-d*sin,z=a[1]+u*sin+d*cos
          if(!clear(x,z,1.4)||nearBlock(x,z,2.8))continue
          tree({x,z,kind:'tree',height:3.3+rng()*4.4,seed:Math.floor(83007*rng())})
        }
      }
    }
  }
  // Sparse clumps establish the edge of the exhibit. No modern skyline is back-projected.
  for(let i=0;i<240;i++){
    const x=rng()*1380-690,z=rng()*1280-720
    if(x>-284&&x<300&&z>-312&&z<282)continue
    for(let n=0;n<6+rng()*9;n++){
      const u=x+rng()*60-30,v=z+rng()*46-23
      if(!clear(u,v,3.1))continue
      plants.push({x:u,z:v,kind:'tree',height:4.8+rng()*6.75,seed:Math.floor(rng()*97001)})
    }
  }
  for(const {x,z,kind,height} of plants){
    if(kind==='tree'&&x>-290&&x<268&&z>-293&&z<265)
      posts.push({x,z,r:height*.016+.028})
  }
  return {plants,objects,posts,rails,collision:new Collision(blocks,posts,rails)}
}
