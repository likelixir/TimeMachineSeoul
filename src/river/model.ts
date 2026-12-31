import history from '../../data/river-history.json'
import layout from '../../data/river-display.json'
import type {Evidence,RecordMeta} from '../types'

export type Shape=keyof typeof layout.stages
export type Feature=keyof typeof layout.features
type Claim=RecordMeta & {title:string;geometry:null;position:Evidence;elevation:Evidence;timing:Evidence}
export type Epoch=Claim & {shape:Shape;date:string;focus:Feature;events:string[]}
export const epochs=history.epochs as Epoch[]
export const records=new Map<string,Claim>(([...history.events,...history.features] as Claim[]).map(f=>[f.id,f]))
export const drawings=layout.features
export const frame=drawings.setting.geometry
export const layers=[
  {key:'water',name:'수면',color:'#247989',ids:['fork','branch','remnant','bend','tan','seong']},
  {key:'sand',name:'모래톱',color:'#e2c589',ids:['sand']},
  {key:'crops',name:'경작지',color:'#80915a',ids:['fields']},
  {key:'banks',name:'제방',color:'#a35e38',ids:['bank','levee']},
  {key:'site',name:'성토지',color:'#c28e61',ids:['fill']},
  {key:'road',name:'공사로',color:'#f9dfa6',ids:['haul']},
  {key:'bridge',name:'대교',color:'#474d4d',ids:['span']}
] satisfies Array<{key:string;name:string;color:string;ids:Feature[]}>
export type Options={hidden:boolean;surface:boolean;plan:boolean;off:Set<string>}
export function visible(epoch:Epoch,options:Options) {
  const result=new Set<Feature>()
  if(options.hidden)return result
  if(options.surface||epoch.shape!=='later'){
    result.add('setting')
    for(const id of layout.stages[epoch.shape] as Feature[]){
      if(id!=='streets'&&!layers.some(l=>options.off.has(l.key)&&l.ids.some(k=>k===id)))result.add(id)
    }
  }
  if(epoch.shape==='later'&&options.plan)result.add('streets')
  return result
}
export const stageFeatures=(epoch:Epoch)=>layout.stages[epoch.shape] as Feature[]
// No transform or control points connect these two spaces. The only comparison is side by side.
export const comparison={registered:layout.registered,space:layout.space,mode:'side-by-side'} as const
