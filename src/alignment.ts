import type {XY} from './types'

/** Orientation-preserving similarity in the normalized sheet plane. The
 * first three control points fit the transform. An independent fourth
 * click checks consistency against the drawing, never against real ground. */
export interface Similarity {
  a:number
  b:number
  tx:number
  ty:number
}
export const applyAlignment=({a,b,tx,ty}:Similarity,[x,y]:XY):XY=>[a*x-b*y+tx,b*x+a*y+ty]
export function fitAlignment(input:XY[],reference:XY[]){
  if(input.length!==4||reference.length!==4)throw Error('네 기준점을 차례로 지정하세요.')
  for(const pts of [input,reference]){
    for(const p of pts)if(p.length!==2||!p.every(Number.isFinite))throw Error('점 좌표를 확인하세요.')
    const [p,q,r]=pts
    const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    const scale=Math.hypot(q[0]-p[0],q[1]-p[1])*Math.hypot(r[0]-p[0],r[1]-p[1])
    if(scale<1||Math.abs(area)<.1*scale)throw Error('세 교차점을 뚜렷이 구분해 다시 찍어 주세요.')
    if(area<0)throw Error('점 순서를 확인하세요. 좌우가 바뀐 판본은 지원하지 않습니다.')
  }
  const center=(v:XY[]):XY=>[
    (v[0][0]+v[1][0]+v[2][0])/3,
    (v[0][1]+v[1][1]+v[2][1])/3
  ]
  const [x,y]=center(input),[u,v]=center(reference)
  let den=0,dot=0,cross=0
  for(let i=0;i<3;i++){
    const dx=input[i][0]-x,dy=input[i][1]-y,du=reference[i][0]-u,dv=reference[i][1]-v
    den+=dx*dx+dy*dy
    dot+=dx*du+dy*dv
    cross+=dx*dv-dy*du
  }
  const a=dot/den,b=cross/den,scale=Math.hypot(a,b)
  if(!Number.isFinite(scale)||scale<.05||scale>24)throw Error('기준점 사이가 너무 가깝거나 멉니다. 다시 확인해 주세요.')
  const transform={a,b,tx:u-a*x+b*y,ty:v-a*y-b*x}
  const points=input.map(p=>applyAlignment(transform,p))
  const distances=points.map(([x,y],i)=>Math.hypot(x-reference[i][0],y-reference[i][1]))
  return {
    transform,points,scale,angle:Math.atan2(b,a)*180/Math.PI,
    rms:Math.hypot(...distances.slice(0,3))/Math.sqrt(3),
    check:distances[3],
    matrix:`matrix(${a} ${b} ${-b} ${a} ${transform.tx} ${transform.ty})`
  }
}
export type Alignment=ReturnType<typeof fitAlignment>
