import regionData from '../data/region.json'
import planData from '../data/plan.json'
import sourceData from '../data/sources.json'
import gardenData from '../data/gardens.json'
import tourData from '../data/tour.json'
import routesData from '../data/routes.json'
import architecture from '../data/architecture.json'
import sightlines from '../data/viewpoints.json'
import clueData from '../data/details.json'
import offerData from '../data/offer.json'
import judgments from '../data/interpretations.json'
import type {Building,Plan,RecordMeta,Source,XY,WalkPose} from './types'

interface Route extends RecordMeta {
  name:string;tag:string;icon:string;description:string;geometry:{path:XY[]}
  pitch:number;yaw:number;endYaw:number;target:string;speed?:number
}
export const plan=planData as unknown as Plan & {
  inventory:typeof planData.inventory
  clusters: typeof planData.clusters
  areas: (RecordMeta & {name:string;geometry:{points:XY[]};kind:'school'|'district'})[]
}
export const region=regionData
export const gardens=gardenData
export const routes=routesData as Route[]
export const narration=tourData as (RecordMeta&{title:string;geometry:{route:string;at:number}})[]
export const routeNotes=(id:string)=>narration.filter(e=>e.geometry.route===id)
export function cueAt(id:string,progress:number){
  for(let i=narration.length-1;i>=0;i--){
    const cue=narration[i]
    if(cue.geometry.route===id&&progress>=cue.geometry.at)return cue
  }
}
export const viewpoints=sightlines
export type PhotoView=typeof sightlines[number]
export function groundPose(view:PhotoView):WalkPose|undefined{
  const {eye,look,ground}=view.geometry
  if(!ground)return
  const [x,z,pitch]=ground
  return {x,z,pitch,yaw:Math.atan2(look[0]-eye[0],eye[2]-look[2])}
}
export const details=clueData
export type Detail=typeof details[number]
export const offer=offerData
export type Viewpoint=typeof sightlines[number]|Detail|typeof offer.model
export const numbered=plan.buildings.filter(b=>b.number!==null&&b.numberStatus==='verified')
export const blocks=[...plan.buildings,...plan.facilities]
export const byId=new Map(blocks.map(b=>[b.id,b]))
export const sources=sourceData as Source[]
export const bySource=new Map(sources.map(s=>[s.id,s]))
export const interpretations=[architecture,...judgments] as (RecordMeta & {geometry:unknown})[]
export type {Route}
export function startPose(route:Route):WalkPose{
  const [x,z]=route.geometry.path[0]
  return {x,z,yaw:route.yaw,pitch:route.pitch}
}
export function label(b:Building){
  if(b.kind==='residential')return b.number!==null?b.number+'동':(plan.clusters.find(c=>c.group===b.group)?.name??'주거동')
  return {mall:'종합상가',coal:'연탄점',rice:'쌀점',park:'녹지',school:'학교 용지',shop:'가게'}[b.kind]
}
export const typeName=(b:Building)=>b.kind==='residential'?b.type+'평형 주거동':label(b)
