import {test,expect,describe} from 'vitest'
import {blocks,routes,plan,gardens} from '../src/records'
import {Collision,along,lengthOf} from '../src/scene/movement'
import {makeLandscape} from '../src/scene/landscape'
import {distanceTo,local,segmentDistance,world} from '../src/scene/math'
import {housing} from '../src/scene/housing'

const landscape=makeLandscape(), obstacles=landscape.collision
describe('안내 동선과 충돌',()=>{
  for(const r of routes)test(r.name+' · 20cm 간격 전 구간 여유폭',()=>{
    const len=lengthOf(r.geometry.path)
    expect(len).toBeGreaterThan(10)
    for(let d=0;d<len+.2;d+=.2){
      const {x,z}=along(r,d)
      expect(obstacles.blocked(x,z),[x,z].join(',')).toBe(false)
    }
  })
  test('각 시설과 주동에 도달할 수 있다',()=>{
    for(const b of blocks){
      const p=obstacles.near(b)
      expect(obstacles.blocked(p.x,p.z)).toBe(false)
      expect(obstacles.blocked(b.geometry.x,b.geometry.z)).toBe(true)
    }
  })
  test('큰 시간 간격에도 사선형 건물을 통과하지 않는다',()=>{
    for(const b of [plan.buildings[0],plan.buildings.at(-1)!]){
      const g=b.geometry,c=new Collision([b])
      const [x,z]=world(g,0,16),p={x,z,yaw:0,pitch:0}
      const [endX,endZ]=world(g,0,-20)
      c.step(p,endX-x,endZ-z)
      expect(local(g,p.x,p.z)[1]).toBeCloseTo(g.depth*.5+.31,3)
      expect(c.blocked(p.x,p.z)).toBe(false)
    }
  })
  test('충돌 후 벽을 따라 이동한다',()=>{
    const b=plan.buildings[0],c=new Collision([b]),p={x:b.geometry.x,z:b.geometry.z+6,yaw:0,pitch:0}
    c.step(p,3,-7)
    expect(p.x).toBeCloseTo(b.geometry.x+3,3)
    expect(c.blocked(p.x,p.z)).toBe(false)
  })
  test('옹벽과 전봇대의 충돌체',()=>{
    expect(landscape.rails.length).toBeGreaterThan(0)
    expect(landscape.posts.length).toBeGreaterThan(120)
    for(const b of [...landscape.rails,...landscape.posts.slice(0,10)])expect(obstacles.blocked(b.x,b.z)).toBe(true)
  })
})
test('부품별 베이크 인덱스는 84×84 타일 범위에 있다',()=>{
  const pilot=housing(plan.buildings[0])
  const keys=pilot.map(p=>p[10]).filter(v=>v!==undefined)
  expect(new Set(keys).size).toEqual(keys.length)
  expect(keys.length).toBe(885)
  const valid=new Set(keys)
  expect(Math.max(...keys)*6+5).toBeLessThan(84*84)
  for(const b of plan.buildings){
    expect(housing(b).every(p=>p[10]===undefined||valid.has(p[10]))).toBe(true)
  }
})
test('모든 소매점 마당의 좌우 진열대에 들어가지 못한다',()=>{
  for(const b of plan.facilities.filter(b=>b.kind!=='mall')){
    for(const u of [-1.74,1.94]){
      const [x,z]=world(b.geometry,u,b.geometry.depth/2+.57)
      expect(obstacles.blocked(x,z)).toBe(true)
    }
  }
})

test('체험용 화단과 의자가 보도·주거동·전봇대·탐방로를 침범하지 않는다',()=>{
  for(const g of gardens){
    const f=g.geometry
    expect(g.evidence_status).toEqual('illustrative')
    expect(obstacles.blocked(f.x,f.z)).toBe(true)
    let minimum=Infinity
    const check=(gap:number)=>{minimum=Math.min(gap,minimum)}
    // Include the ends and the extra strip of paving at the front of a seat.
    const n=Math.ceil(f.width/.16)
    for(let i=0;i<=n;i++)for(const v of [-.64,0,.85]){
      const [x,z]=world(f,f.width*(i/n-.5),v)
      for(const b of blocks)check(distanceTo(b.geometry,x,z)-.62)
      for(const post of landscape.posts)check(Math.hypot(post.x-x,post.z-z)-post.r-.12)
      for(const {geometry:{path}} of routes)
        path.slice(1).forEach((p,j)=>check(segmentDistance(x,z,path[j],p)-.77))
      for(const {geometry:{points,width}} of plan.roads){
        const pavement=width>12?2.78:width>4.8?1.72:0
        points.slice(1).forEach((p,j)=>check(segmentDistance(x,z,points[j],p)-width/2-pavement))
      }
    }
    expect(minimum,g.id).toBeGreaterThan(0)
  }
})
