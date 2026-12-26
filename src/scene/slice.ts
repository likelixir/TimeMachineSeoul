import type {Building,Plant,WalkPose} from '../types'
import {random} from './math'
import {builder,type Part} from './parts'
import {housing} from './housing'

/** Two unnumbered silhouettes for the pilot. No allocation of residents per unit. */
export const pair:Building[]=[-232,-200].map((z,i)=>({
  id:'pair-'+i,era:1975,kind:'residential',type:15,number:null,
  geometry:{x:-206,z,width:48,depth:9,angle:0},source_ids:['plan75'],
  evidence_status:'inferred',confidence:.6,notes:'북서쪽 두 윤곽의 시각 실험. 번호는 미지정.'
}))
export const pose:WalkPose={x:-237,z:-215,yaw:1.22,pitch:.19}
export function sample(){
  const parts:Part[]=pair.flatMap(b=>housing(b)), plants:Plant[]=[]
  const add=builder(parts,{x:-206,z:-216,angle:0})
  add('earth','#f3ebd6',0,-.1,0,1400,.20,1400)
  add('asphalt','#e9e4d8',0,.001,0,142,.03,5.7)
  const r=random(301)
  for(const s of [-1,1]){
    add('cement','#ece5d0',0,.042,s*3.84,81,.11,1.9)
    for(let i=0;i<54;i++){
      add('cement','#e1ddca',(i-26.5)*1.5,.069,s*2.88,1.481,.184,.171,'round')
    }
    for(let x=-30;x<36;x+=7){
      plants.push({kind:'tree',x:x-205.5+r()*1.6,z:-216+s*(5.7+r()),height:4+r()*3.6,seed:Math.floor(r()*3000)})
    }
    for(let j=0;j<85;j++)plants.push({kind:'shrub',x:-206+(r()-.5)*62,z:-216+s*(8.4+r()*2),height:.5+r()*.76,seed:Math.floor(r()*3000)})
    for(let j=0;j<180;j++)plants.push({kind:'grass',x:-206+(r()-.5)*59,z:-216+s*(4.9+r()*3.3),height:.19+r()*.15,seed:Math.floor(r()*3000)})
  }
  return {parts,plants}
}
