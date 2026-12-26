import {plan,gardens} from '../records'
import {landscaping} from './gardens'
import {world} from './math'
import entries from '../../data/street-items.json'
import type {Footprint,RecordMeta} from '../types'

export interface StreetItem extends RecordMeta {
  kind:string
  name:string
  parent:string
  title:string
  measure:string
  tag:string
  icon:string
  fact:string
  geometry:Footprint&{bottom:number;height:number}
}

/** The picking geometry follows the hosts. Plant beds reuse collision footprints
 * so neither colours nor cut-outs decide which archival note opens. */
export function buildStreetItems(){
  const result:StreetItem[]=[]
  for(const entry of entries){
    const {host,u,v,width,depth,height,bottom}=entry.geometry
    const add=(parent:string,f:Footprint,i=0)=>{
      result.push({...entry,id:entry.id+'-'+parent+'-'+i,kind:host,parent,
        evidence_status:entry.evidence_status as StreetItem['evidence_status'],
        geometry:{...f,bottom,height}})
    }
    if(host==='rice'||host==='coal'){
      if(u===undefined||v===undefined||!width||!depth)throw Error('Missing stock dimensions')
      for(const b of plan.facilities.filter(b=>b.kind===host)){
        const f=b.geometry,[x,z]=world(f,u,f.depth/2+v)
        add(b.id,{x,z,angle:f.angle,width,depth})
      }
    }else{
      for(const g of gardens){
        const {footprints}=landscaping(g)
        if(host==='bench'&&g.geometry.seat)add(g.id,footprints[0])
        else if(host==='bed')footprints.slice(g.geometry.seat?1:0).forEach((f,i)=>add(g.id,f,i))
      }
    }
  }
  return result
}
