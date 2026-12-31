import {describe,it,expect} from 'vitest'
import {gisFeatures} from '../src/site/export'
import {sensitivity,spreadRange,fit,fitPlan,local,geographic,refs,way,station,base,paths,compare,inBlock,along} from '../src/site/geo'
import {plan,bySource} from '../src/records'
import data from '../data/site.json'
import type {XY} from '../src/types'

describe('3단지 국소 평면과 가설',()=>{
  it('경도·위도와 동·남 축 변환, 도식 역변환',()=>{
    expect(local(data.origin)).toEqual([0,-0])
    expect(local([127.0905,37.5088])[0]).toBeCloseTo(88.414,3)
    expect(local([127.0905,37.5088])[1]).toBeCloseTo(110.987,3)
    for(const p of plan.boundary){
      const a=fit.forward(p),b=local(geographic(a)),c=fit.inverse(b)
      expect(c[0]).toBeCloseTo(p[0],6)
      expect(c[1]).toBeCloseTo(p[1],6)
    }
  })
  it('별도 SVD 검산과 일치하고 비교점이 계수에 개입하지 않는다',()=>{
    expect(fit.rms).toBeCloseTo(55.246,2)
    expect(fit.check).toBeCloseTo(161.099,2)
    expect(fit.max).toBeCloseTo(182.019,2)
    expect(fit.distances.map(Math.round)).toEqual([53,85,13,45,182,137])
    const shifted=fitPlan(refs.map(p=>p.fit?p:{...p,ground:[10,20]}))
    expect(shifted.matrix).toEqual(fit.matrix)
    expect(shifted.check).not.toBe(fit.check)
    expect(()=>fitPlan(refs.map(p=>({...p,model:[2,4]})))).toThrow()
    expect(()=>fitPlan(refs.map(p=>({...p,model:[p.model[0],-p.model[1]]})))).toThrow()
    expect(()=>fitPlan(refs.filter(p=>p.fit))).toThrow()
  })
  it('두 가설 모두 역 남쪽이다. 직선은 부렴마을 위치와 충돌한다',()=>{
    for(const [x,y] of [...base.station.flatMap(way),station]){
      for(const path of paths)expect(along(path,x)).toBeGreaterThan(y)
    }
    for(const [x,y] of way(base.park)){
      expect(along(paths[0],x)).toBeLessThan(y)
      expect(along(paths[1],x)).toBeGreaterThan(y)
    }
    expect(compare(fit.forward([0,0]))?.side).toBe('between')
    expect(compare([-5000,10])).toBeNull()
    expect(compare([0,-310])?.side).toBe('island')
    expect(compare([0,300])?.side).toBe('shore')
  })
  it('현재 외곽과 도식에서의 가설 간 남북 차이 범위를 따로 검산한다',()=>{
    const range=(ps:XY[])=>{
      const spreads=ps.map(p=>compare(p)!.spread)
      return [Math.min(...spreads),Math.max(...spreads)].map(Math.round)
    }
    expect(range(plan.boundary.map(fit.forward))).toEqual([272,343])
    expect(range(way(base.block[0]))).toEqual([250,333])
    for(const id of base.block.slice(1)){
      const [[x,y],,[u,v]]=way(id)
      expect(inBlock([(x+u)/2,(y+v)/2])).toBe(false)
    }
    expect(inBlock([150,-90])).toBe(true)
    expect(inBlock([650,0])).toBe(false)
  })
  it('수면과 가설 도형을 분리하고 출처를 유지한다',()=>{
    expect(data.hypotheses.evidence_status).toBe('illustrative')
    expect(data.course.geometry).toBeNull()
    expect(data.missing.geometry).toBeNull()
    for(const r of Object.values(data))if('source_ids' in r){
      for(const id of r.source_ids)expect(bySource.has(id)).toBe(true)
    }
  })
})

describe('정합의 안정성 및 외부 GIS 비교',()=>{
  it('4개 중 하나를 뺀 변환의 도식 원점 이동량과 별도 비교점',()=>{
    const values=sensitivity(fit.forward([0,0]))
    expect(values.map(n=>n===null?null:Math.round(n))).toEqual([93,18,533,23])
    expect(spreadRange(plan.boundary.map(fit.forward))).toBe('272~343 m')
    expect(spreadRange(way(base.block[0]))).toBe('250~333 m')
  })
  it('GeoJSON에 경도 우선 순서, 구멍 방향, 근거, 가설 구분, 비교점 보존',()=>{
    const data=gisFeatures()
    expect(data.type).toBe('FeatureCollection')
    expect(data.features).toHaveLength(10)
    const [modern,model,a,b,...pairs]=data.features
    expect(modern.geometry.coordinates).toHaveLength(3)
    for(const f of [modern,model]){
      expect(f.geometry.type).toBe('Polygon')
      ;(f.geometry.coordinates as number[][][]).forEach((r,i)=>{
        expect(r[0]).toEqual(r.at(-1))
        expect(r[0][0]).toBeGreaterThan(127)
        expect(r[0][1]).toBeLessThan(38)
        const area=r.slice(1).reduce((v,p,j)=>v+r[j][0]*p[1]-r[j][1]*p[0],0)
        expect(area>0).toEqual(i===0)
      })
    }
    for(const line of [a,b]){
      expect(line.properties.evidence_status).toBe('illustrative')
      expect(line.geometry.type).toBe('LineString')
    }
    expect(pairs.slice(-2).map(f=>f.properties)).toMatchObject([
      {role:'check',difference_m:182.02},{role:'check',difference_m:137.02}
    ])
    expect(data.license).toContain('odbl')
  })
})
