import type {Building,Plant,Road,XY} from '../types'
import {builder,type Part} from './parts'
import {openRuns,type Network} from './junctions'
import {modules} from './housing'
import {deg,random,seedOf,world} from './math'

export function ground(tiled=false){
  const parts:Part[]=[]
  const add=builder(parts)
  if(tiled){
    for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++)
      add('earth','#dedac5',x*122,-.105,z*122,122.001,.21,122.001)
  }else add('earth','#dedac5',0,-.105,0,2800,.21,2800)
  return parts
}

/** Grade and curb profiles are exhibit choices. End joins sit over a shared subgrade. */
export function roadParts(r:Road,detail=true,segment={phase:0,startInset:20,endInset:20},network?:Network){
  const parts:Part[]=[]
  const {points,width:w}=r.geometry
  const arterial=w>12, foot=w<4.8
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])/deg
    const add=builder(parts,{x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,angle})
    const salt=seedOf(r.id)%29
    const lift=.004*i+salt*.00031
    if(foot){
      for(const [l,h] of openRuns(a,b,-w*.5,w*.5,r.id,network))
        add('earth','#f8eddd',(l+h-len)/2,lift-.011,0,h-l,.053,w)
      continue
    }
    add('asphalt','#ddd6c6',0,lift-.011,0,len+.11,.053,w)
    const lenWalk=arterial?2.55:1.52
    if(arterial){
      // Match the stripes and median of the overview. Keep dash phases fixed
      // in road coordinates as the neighbourhood moves with the walker.
      const spans=network?openRuns(a,b,-w*.5,w*.5,r.id,network,12.01):[[segment.startInset,len-segment.endInset]]
      for(const [s0,s1] of spans){
        const a=s0-len/2,b=s1-len/2
        const length=b-a,u=(a+b)*.5,lanes=Math.min(5,Math.floor(w/8))
        if(length<1.4)continue
        if(w>=30){
          add('cement','#e3dbc2',u,lift+.056,0,length,.088,w*.14)
          add('earth','#b1c270',u,lift+.074,0,length-.39,.092,w*.12)
        }else add('matte','#cbaf72',u,lift+.019,0,length,.008,.22)
        const d=10.3
        for(let t=9+Math.floor((segment.phase-9)/d)*d-segment.phase-len*.5;t<b;t+=d){
          const start=Math.max(a,t),end=Math.min(b,t+3.5)
          if(end-start<.1)continue
          for(const s of [-1,1])for(let lane=1;lane<lanes;lane++)
            add('matte','#d7d2bc',(start+end)/2,lift+.02,s*w*lane/lanes*.5,end-start,.009,.165)
        }
      }
    }
    for(const s of [-1,1]){
      const edge=s*(w*.5+.075)
      const runs=openRuns(a,b,edge-s*.44,edge+s*(lenWalk+.09),r.id,network)
      const slab=network?1.43:len/Math.ceil(len/1.43)
      const phase=network?segment.phase:0
      for(const [s0,s1] of runs){
        const mid=(s0+s1-len)*.5
        add('cement','#bdb6a7',mid,.034+lift,edge+s*(lenWalk/2+.052),s1-s0,.083,lenWalk)
        add('asphalt','#b3ab9c',mid,.014+lift,edge-s*.255,s1-s0,.037,.356)
        if(!detail)continue
        // Keep curb joints in road coordinates as the local draw window moves.
        for(let j=Math.floor((s0+phase)/slab);j*slab-phase<s1;j++){
          const begin=Math.max(s0,j*slab-phase),end=Math.min(s1,(j+1)*slab-phase)
          const size=end-begin,x=(begin+end-len)*.5
          if(size<.035)continue
          add('cement',j%5===0?'#d3cbb9':'#e1ddca',x,.068+lift,edge,size-.016,.159,.154)
          add('cement',j%8===0?'#cfc5b4':'#d6cdbd',x,.089+lift,edge+s*(lenWalk/2+.079),size-.013,.041,lenWalk-.014)
          if(j%13===5&&size>.69){
            add('matte','#413f38',x,.035+lift,edge-s*.261,.628,.018,.314)
            for(let k=0;k<10;k++)add('satin','#625949',x-.28+k*.062,.045+lift,edge-s*.261,.038,.02,.32)
          }
        }
      }
    }
  }
  return parts
}

/** Small apron and paths into each rear stair. Kept outside every other block. */
export function apron(b:Building){
  const parts:Part[]=[],f=b.geometry,add=builder(parts,f)
  const n=modules(b),span=(f.width-.4)/n,back=-f.depth*.5+.22
  add('cement','#c3bbaa',0,.012,back-2.4,f.width+.33,.056,1.48)
  add('cement','#afa588',0,.016,f.depth/2-.26,f.width+.06,.044,1.13)
  for(let k=0;k<n;k+=2){
    const x=(k+1-n/2)*span
    for(let i=0;i<6;i++){
      add('cement','#d9cdb4',x,.041,back-2.3-i*.833,1.79,.066,.81)
    }
  }
  return parts
}

export function planting(b:Building,open:(x:number,z:number,margin:number)=>boolean=()=>true){
  const plants:Plant[]=[],f=b.geometry
  const rng=random(seedOf(b.id)),n=modules(b),span=(f.width-.4)/n
  function plant(x:number,z:number,kind:Plant['kind'],height:number){
    const [u,v]=world(f,x,z)
    if(!open(u,v,kind==='tree'?.75:.13))return
    plants.push({kind,height,x:u,z:v,seed:Math.floor(rng()*314159)})
  }
  for(const s of [-1,1]){
    const apron=s<0?3.43:1.18
    const z0=f.depth/2+apron
    function nearDoor(x:number){
      return s<0&&Math.abs((((x+(n*.5)*span)/(2*span)+12)%1-.5)*2*span)<1.58
    }
    for(let i=-f.width*.5-1;i<=f.width*.5+3;i+=5.3+rng()*4){
      const x=i+rng()*1.05
      if(nearDoor(x))continue
      plant(x,s*(z0+.64+rng()*1.56),'tree',3.15+rng()*3.85)
    }
    for(let j=0;j<Math.round(f.width*.28);j++){
      const x=(rng()-.5)*f.width,z=z0+.28+rng()*1.1
      const shade=rng()*1.25+.43
      for(let k=0;k<4+rng()*5;k++){
        const u=x+rng()*2-1
        if(nearDoor(u))continue
        plant(u,s*(z+rng()*1.2-.6),'shrub',shade*(.42+rng()*.5))
      }
    }
    for(let j=0;j<Math.round(f.width*.8);j++){
      const x=(rng()-.5)*f.width,z=z0+rng()*3.4
      for(let k=0;k<5+rng()*4;k++){
        const u=x+rng()*.94-.47
        if(nearDoor(u))continue
        plant(u,s*(z+rng()*.92-.46),'grass',.121+rng()**1.3*.267)
      }
    }
  }
  return plants
}

export function pilotLane(start:XY,end:XY):Road{
  return {id:'pilot',era:1975,source_ids:[],kind:'road',evidence_status:'illustrative',confidence:0,
    notes:'골목 시험용 길',geometry:{width:5.7,points:[start,end]}}
}
