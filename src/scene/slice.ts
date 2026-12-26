import type {Building,Plant,WalkPose} from '../types'
import {apron,planting,roadParts,pilotLane,ground} from './streets'
import type {Part} from './parts'
import {powerLines,railing} from './utilities'
import {housing} from './housing'
import {random} from './math'

/** Two unnumbered silhouettes for the pilot. No allocation of residents per unit. */
export const pair:Building[]=[-232,-200].map((z,i)=>({
  id:'pair-'+i,era:1975,kind:'residential',type:15,number:null,
  geometry:{x:-206,z,width:48,depth:9,angle:0},source_ids:['plan75'],
  evidence_status:'inferred',confidence:.6,notes:'북서쪽 두 윤곽의 시각 실험. 번호는 미지정.'
}))
export const pose:WalkPose={x:-237,z:-215,yaw:1.22,pitch:.19}
export function sample(){
  const lane=pilotLane([-270,-216],[-70,-216])
  const fixtures=[...powerLines(lane).parts,...railing(pair[0].geometry).parts]
  const parts:Part[]=[...ground(),...roadParts(lane),...fixtures]
  const plants:Plant[]=[]
  for(const b of pair){
    parts.push(...housing(b),...apron(b))
    plants.push(...planting(b))
  }
  const rng=random(197512)
  for(let i=0;i<125;i++){
    const x=-177+rng()*145
    const side=i%2===0?1:-1
    const z=-216+side*(5+rng()*21)
    plants.push({x,z,height:3.9+rng()*5,seed:i*571,kind:'tree'})
  }
  return {parts,plants,lane,fixtures}
}
