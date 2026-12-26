import {describe,it,expect} from 'vitest'
import {roadNetwork,openRuns} from '../src/scene/junctions'
import {plan} from '../src/records'
import {roadParts} from '../src/scene/streets'
import {deg} from '../src/scene/math'
import type {XY,Road} from '../src/types'

const roads=roadNetwork(plan.roads)
const motor=(id:string,points:XY[],width:number):Road=>({
  id,kind:'road',geometry:{width,points},era:1975,notes:'검사용 가상 도로',
  confidence:0,source_ids:[],evidence_status:'illustrative'
})

describe('보도와 교차부',()=>{
  it('T 교차에서는 연결되는 쪽의 보도만 끊는다',()=>{
    const net=roadNetwork([motor('into',[[15,-12],[15,0]],6)])
    const gaps=openRuns([0,0],[30,0],-4,-3,'street',net)
    expect(gaps).toHaveLength(2)
    expect(gaps[0][1]).toBeCloseTo(12,0)
    expect(gaps[1][0]).toBeCloseTo(18,0)
    expect(openRuns([0,0],[30,0],3,4,'street',net)).toEqual([[0,30]])
    expect(openRuns([0,0],[30,0],-4,-3,'into',net)).toEqual([[0,30]])
  })
  it('사선, 겹치는 교차로, 잘린 근거리 창에도 같은 시작점을 적용한다',()=>{
    const net=roadNetwork([motor('angle',[[0,-15],[30,15]],6),motor('parallel',[[15,-10],[15,10]],5)])
    const forward=openRuns([0,0],[40,0],2,4,'street',net)
    const backward=openRuns([40,0],[0,0],-4,-2,'street',net)
    const partial=openRuns([14,0],[40,0],2,4,'street',net)
    expect(forward).toHaveLength(2)
    expect(forward[1][0]).toBeGreaterThan(19+Math.SQRT2*3)
    expect(forward[1][0]).toBeCloseTo(40-backward[0][1])
    expect(forward[1][0]).toBeCloseTo(partial[0][0]+14)
    expect(openRuns([14,0],[16,0],2,4,'street',net)).toHaveLength(0)
  })
  it('두 주거동 앞길의 양쪽 연석이 서쪽 36m 간선도로를 가로지르지 않는다',()=>{
    const lane=plan.roads.find(r=>r.id==='lane-nw')!
    const curbs=roadParts(lane,true,undefined,roads).filter(p=>p[0]==='cement'&&p[6]===.159)
    expect(curbs.length).toBeGreaterThan(180)
    const left=Math.min(...curbs.map(p=>p[2]-p[5]/2))
    expect(left).toBeGreaterThan(-251)
    expect(left).toBeLessThan(-249)
  })
  it('전 구간에 생성한 연석 모서리가 다른 차로를 침범하지 않는다',()=>{
    let count=0
    const strips=plan.roads.filter(r=>r.geometry.width>=4.8).flatMap(r=>{
      const {points,width}=r.geometry
      return points.slice(1).map(([x,z],j)=>{
        const [u,v]=points[j],len=Math.hypot(x-u,z-v)
        return {id:r.id,u,v,len,width,cos:(x-u)/len,sin:(z-v)/len}
      })
    })
    for(const r of plan.roads){
      const curbs=roadParts(r,true,undefined,roads).filter(p=>p[0]==='cement'&&p[6]===.159)
      count+=curbs.length
      for(const [,,x,,z,w,,d,a] of curbs){
        for(const p of strips){
          if(p.id===r.id)continue
          if(Math.abs((z-p.v)*p.cos-(x-p.u)*p.sin)>p.width*.5+1)continue
          for(const i of [-.5,.5])for(const j of [-.5,.5]){
            const dx=x-p.u+i*w*Math.cos(a)-j*d*Math.sin(a)
            const dz=z-p.v+i*w*Math.sin(a)+j*d*Math.cos(a)
            const along=dx*p.cos+dz*p.sin
            if(along<=0||along>=p.len)continue
            const away=Math.abs(dz*p.cos-dx*p.sin)
            if(away<p.width*.5)throw Error(r.id+' curb on '+p.id+' at '+[x,z,a/deg])
          }
        }
      }
    }
    expect(count).toBeGreaterThan(5000)
  })
})
