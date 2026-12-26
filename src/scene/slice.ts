import type {Building,Plant,WalkPose} from '../types'
import {apron,planting,roadParts,pilotLane,ground} from './streets'
import type {Part} from './parts'
import {powerLines,railing} from './utilities'
import {housing} from './housing'

/** Two unnumbered silhouettes for the pilot. No allocation of residents per unit. */
export const pair:Building[]=[-232,-200].map((z,i)=>({
  id:'pair-'+i,era:1975,kind:'residential',type:15,number:null,
  geometry:{x:-206,z,width:48,depth:9,angle:0},source_ids:['plan75'],
  evidence_status:'inferred',confidence:.6,notes:'북서쪽 두 윤곽의 시각 실험. 번호는 미지정.'
}))
export const pose:WalkPose={x:-237,z:-215,yaw:1.22,pitch:.19}
export function sample(){
  const lane=pilotLane([-270,-216],[-70,-216])
  const parts:Part[]=[...ground(),...roadParts(lane),...powerLines(lane).parts,...railing(pair[0].geometry).parts]
  const plants:Plant[]=[]
  for(const b of pair){
    parts.push(...housing(b),...apron(b))
    plants.push(...planting(b))
  }
  return {parts,plants}
}
