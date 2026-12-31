import osm from '../../data/site-osm.json'
import data from '../../data/site.json'
import type {XY} from '../types'

// First-order WGS84 tangent scale for this neighbourhood. Screen y is south.
const [lon,lat]=data.origin, rad=Math.PI/180
const a=6378137, f=1/298.257223563, e2=f*(2-f)
const d=1-e2*Math.sin(lat*rad)**2
const east=rad*a*Math.cos(lat*rad)/Math.sqrt(d)
const south=-rad*a*(1-e2)/d**1.5
export function local([x,y]:number[]):XY{return [(x-lon)*east,(y-lat)*south]}
export function geographic([x,y]:XY):XY{return [lon+x/east,lat+y/south]}
export function way(id:number){return osm.ways[String(id) as keyof typeof osm.ways].map(local)}

type Pair={model:number[]; ground:XY; fit:boolean}
const mean=(points:number[][]):XY=>[0,1].map(j=>points.reduce((n,p)=>n+p[j],0)/points.length) as XY
const rms=(values:number[])=>Math.hypot(...values)/Math.sqrt(values.length)

// Centred least squares, two coordinate regressions with a shared normal matrix.
export function fitPlan(pairs:Pair[]){
  const points=pairs.filter(p=>p.fit)
  if(points.length<3||points.length===pairs.length)throw Error('적합점과 별도 비교점 필요')
  const [u,v]=mean(points.map(p=>p.model)),[x,y]=mean(points.map(p=>p.ground))
  let uu=0,vv=0,uv=0,ux=0,uy=0,vx=0,vy=0
  for(const p of points){
    const du=p.model[0]-u,dv=p.model[1]-v,dx=p.ground[0]-x,dy=p.ground[1]-y
    uu+=du*du; vv+=dv*dv; uv+=du*dv
    ux+=du*dx; uy+=du*dy; vx+=dv*dx; vy+=dv*dy
  }
  const det=uu*vv-uv*uv
  if(!(det>1e-8*uu*vv))throw Error('기준점 분포 오류')
  const a=(vv*ux-uv*vx)/det,b=(vv*uy-uv*vy)/det
  const c=(uu*vx-uv*ux)/det,d=(uu*vy-uv*uy)/det
  const tx=x-a*u-c*v,ty=y-b*u-d*v,scale=a*d-b*c
  if(!(scale>1e-8))throw Error('좌표축 또는 점 대응 오류')
  const forward=([i,j]:number[]):XY=>[a*i+c*j+tx,b*i+d*j+ty]
  const inverse=([x,y]:XY):XY=>[(d*(x-tx)-c*(y-ty))/scale,(a*(y-ty)-b*(x-tx))/scale]
  const distances=pairs.map(p=>{
    const [i,j]=forward(p.model)
    return Math.hypot(i-p.ground[0],j-p.ground[1])
  })
  if(!distances.every(Number.isFinite))throw Error('좌표 오류')
  const checks=distances.filter((_,i)=>!pairs[i].fit)
  return {forward,inverse,matrix:[a,b,c,d,tx,ty],distances,
    rms:rms(distances.filter((_,i)=>pairs[i].fit)),check:rms(checks),max:Math.max(...checks)}
}
export const refs=data.alignment.geometry.map(p=>({...p,ground:local(osm.nodes[String(p.node) as keyof typeof osm.nodes])}))
export const fit=fitPlan(refs)
export const base=data.modern.geometry
export const station=mean(base.station.flatMap(id=>way(id).slice(0,-1)))
export const paths=Object.values(data.hypotheses.geometry).map(spec=>spec.map(([id,index])=>way(id)[index]))
export function along(points:XY[],x:number){
  for(let i=1;i<points.length;i++){
    const [x1,y1]=points[i-1],[x2,y2]=points[i]
    if(x1<=x&&x<=x2)return y1+(y2-y1)*(x-x1)/(x2-x1)
  }
  return null
}
export function contains(points:XY[],[x,y]:XY){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [u,v]=points[i],[w,z]=points[j]
    if((v>y)!==(z>y)&&x<u+(w-u)*(y-v)/(z-v))inside=!inside
  }
  return inside
}
const rings=base.block.map(way)
export function inBlock(p:XY){return contains(rings[0],p)&&!rings.slice(1).some(r=>contains(r,p))}
// Both lines are linear over the district. Include any internal breakpoints
// if the hypothesis is revised. Sample in eastings, not building centroids.
export function spreadRange(area:XY[]){
  const xs=area.map(p=>p[0])
  const [lo,hi]=[Math.min(...xs),Math.max(...xs)]
  const values=[lo,hi,...paths.flat().map(p=>p[0]).filter(x=>x>lo&&x<hi)].map(x=>{
    const a=along(paths[0],x),b=along(paths[1],x)
    if(a===null||b===null||b<a)throw Error('경로 정의와 동서 범위 확인 필요')
    return b-a
  })
  return [Math.min(...values),Math.max(...values)].map(Math.round).join('~')+' m'
}
export function compare([x,y]:XY){
  const top=along(paths[0],x),bottom=along(paths[1],x)
  if(top===null||bottom===null||y< -420||y>420)return null
  return {spread:bottom-top,side:y<top?'island':y>bottom?'shore':'between',top,bottom}
}

// Exclude each of the four candidates in turn. The two check points still do
// not participate. A degenerate triangle must not invalidate the main map.
export const variants=refs.filter(p=>p.fit).map(p=>{
  try{return fitPlan(refs.map(q=>q===p?{...q,fit:false}:q))}
  catch{return null}
})
export function sensitivity(p:XY){
  const model=fit.inverse(p)
  return variants.map(transform=>{
    if(!transform)return null
    const [x,y]=transform.forward(model)
    return Math.hypot(x-p[0],y-p[1])
  })
}
