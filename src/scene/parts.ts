import {deg} from './math'
import type {Footprint} from '../types'
export const scales = {plaster:3.6, cement:3.2, asphalt:5.5, earth:5.8, steel:1.5, glass:2.2, brick:1.6}
export type Surface = keyof typeof scales | 'matte' | 'satin' | 'dark' | 'trim' | 'timber'
export type Shape = 'box' | 'round' | 'tube'
export type Part = [surface:Surface, color:string, x:number,y:number,z:number, width:number,height:number,depth:number, yaw:number, shape:Shape, atlasIndex?:number, roll?:number]
export type Add = (surface:Surface,color:string,x:number,y:number,z:number,w:number,h:number,d:number,shape?:Shape,extraYaw?:number)=>void
export function builder(parts: Part[], f: Pick<Footprint, 'x'|'z'|'angle'>={x:0,z:0,angle:0}): Add {
  const a=f.angle*deg,c=Math.cos(a),s=Math.sin(a)
  return (surface,color,x,y,z,w,h,d,shape='box',extra=0)=>{
    if(Math.min(w,h,d)>0)
      parts.push([surface,color,f.x+x*c-z*s,y,f.z+x*s+z*c,w,h,d,a+extra,shape])
  }
}
