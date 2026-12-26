import type { Footprint, XY } from '../types'
export const deg = Math.PI / 180
export const clamp = (value: number, min: number, max: number) => Math.min(max,Math.max(min,value))
export function seedOf(s: string) {
  let hash = 1975
  for (const c of s) hash = Math.imul(31,hash) + c.charCodeAt(0) | 0
  return hash >>> 0
}
export function random(seed: number) {
  let a=seed|0
  return () => {
    a=(Math.imul(a,1664525)+1013904223)|0
    return (a>>>0)/4294967296
  }
}
export function world(f: Pick<Footprint,'x'|'z'|'angle'>, x:number,z:number): XY {
  const a=f.angle*deg,c=Math.cos(a),s=Math.sin(a)
  return [f.x+c*x-s*z,f.z+s*x+c*z]
}
export function local(f: Footprint, x:number,z:number): XY {
  const a=f.angle*deg,c=Math.cos(a),s=Math.sin(a), dx=x-f.x,dz=z-f.z
  return [c*dx+s*dz,-s*dx+c*dz]
}
export function distanceTo(f: Footprint,x:number,z:number) {
  const [dx,dz]=local(f,x,z)
  return Math.hypot(Math.max(0,Math.abs(dx)-f.width/2),Math.max(0,Math.abs(dz)-f.depth/2))
}
export function segmentDistance(x:number,z:number,a:XY,b:XY) {
  const dx=b[0]-a[0], dz=b[1]-a[1]
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1),0,1)
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
}
