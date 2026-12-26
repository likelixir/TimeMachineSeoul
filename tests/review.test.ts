import {describe,expect,it} from 'vitest'
import * as THREE from 'three'
import sheet from '../data/plan.json'
import {blocks,byId,bySource,interpretations,plan,routes,sources} from '../src/records'
import {housing,modules,roofY} from '../src/scene/housing'
import {pavingGeometry} from '../src/scene/pavement'
import {HousingLOD} from '../src/scene/lod'
import {makeLandscape} from '../src/scene/landscape'
import {Collision} from '../src/scene/movement'
import {storeParts} from '../src/scene/shops'
import {pair} from '../src/scene/slice'

// These tests deliberately do not use the plan processing script as an oracle.
// Confirm the printed totals against the evidence register after updating a source.
describe('독립 검산 · 사료와 모형',()=>{
  it('평형별 가구수는 집계로만 쓰고 1996년 번호 후보를 확정값과 분리한다',()=>{
    const {inventory,buildings,facilities}=sheet
    expect(buildings).toHaveLength(71)
    expect(inventory.totalHouseholds).toBe(3280)
    for(const [type,min,max,households] of [[15,301,367,3000],[17,368,371,280]]){
      const group=inventory.groups.find(g=>g.type===type)
      expect(group).toEqual({type,min,max,households,buildings:max-min+1})
      const groupModels=buildings.filter(b=>b.type===type)
      expect(groupModels).toHaveLength(max-min+1)
      for(const model of groupModels){
        expect(model).not.toHaveProperty('households')
        if(model.number===null)expect(model.numberStatus).toBe('unknown')
        if('candidateNumber' in model&&model.candidateNumber!=null){
          expect(model.number).toBeNull()
          expect(model.source_ids.some(id=>bySource.get(id)?.year==='1996')).toBe(true)
        }
      }
    }
    expect(['mall','rice','coal'].map(k=>facilities.filter(f=>f.kind===k).length)).toEqual([1,4,4])
    expect(interpretations.find(i=>i.id==='flat')).toMatchObject({evidence_status:'unknown',geometry:null})
  })
  it('도면·연출·동선에서 출처와 근거 상태를 잃지 않는다',()=>{
    const entries=[sheet.site,...sheet.areas,...blocks,...sheet.roads,...routes,...interpretations]
    expect(new Set(entries.map(e=>e.id)).size).toBe(entries.length)
    expect(bySource.size).toBe(sources.length)
    for(const entry of entries){
      expect(entry.era).toBe(1975)
      expect(entry.notes.trim().length,entry.id).toBeGreaterThan(0)
      expect(['verified','inferred','illustrative','unknown']).toContain(entry.evidence_status)
      expect(entry.confidence).toBeGreaterThanOrEqual(0)
      expect(entry.confidence).toBeLessThanOrEqual(1)
      if(!entry.source_ids.length)expect(['illustrative','unknown']).toContain(entry.evidence_status)
      for(const id of entry.source_ids)expect(bySource.has(id),entry.id+' / '+id).toBe(true)
    }
    expect(routes.length).toBeGreaterThanOrEqual(3)
    for(const route of routes)expect(byId.has(route.target),route.id).toBe(true)
    for(const group of [['plan75','seoul','seoul76'],['bird74','national'],['photo96','photo96alley','photo96yard','photo96end']]){
      expect(new Set(group.map(id=>bySource.get(id)?.group)).size).toBe(1)
    }
    for(const id of ['photo96','photo96alley','photo96yard','photo96end','photo05']){
      const r=bySource.get(id)!
      expect(r.rights).toContain('공공누리 제1유형')
      expect(r.rights).toContain('CC BY 4.0')
      expect(r.rights).toContain(id==='photo05'?'2004/2005':'1995/1996')
    }
  })
  it('기준점·모형·도상 면적과 미터 환산 면적이 일치한다',()=>{
    const {origin:[u0,v0],metersPerPixel:scale,anchors}=sheet.transform
    const reverse=(x:number,z:number,u:number,v:number)=>{
      expect(x/scale+u0).toBeCloseTo(u,5)
      expect(z/scale+v0).toBeCloseTo(v,5)
    }
    for(const {uv,world} of anchors)reverse(world[0],world[1],uv[0],uv[1])
    for(const {geometry:g,pixels:p} of [...sheet.buildings,...sheet.facilities]){
      reverse(g.x,g.z,p.u,p.v)
      expect(g.width/scale).toBeCloseTo(p.width,5)
      expect(g.depth/scale).toBeCloseTo(p.depth,5)
      expect(g.angle).toBe(p.angle)
    }
    const area=(ring:number[][])=>Math.abs(ring.reduce((sum,[x,z],i)=>{
      const [x1,z1]=ring[(i+1)%ring.length]
      return sum+(x-x1)*(z+z1)/2
    },0))
    const gridArea=area(sheet.site.pixels.points)
    expect(area(sheet.boundary)).toBeCloseTo(gridArea*scale**2,3)
    expect(sheet.inventory.areaPyeong).toBe(53054)
    const unroundedScale=Math.sqrt(53054*400/121/gridArea)
    expect(scale).toBe(Math.round(unroundedScale*10)/10)
  })
})

describe('독립 검산 · 입체 모형과 장면 전환',()=>{
  it('대표 모형과 모든 주거동에서 같은 재질의 면에 베이크를 적용한다',()=>{
    const reference=new Map(housing(pair[0]).filter(p=>p[10]!==undefined).map(p=>[p[10],p[0]]))
    for(const b of plan.buildings){
      const parts=housing(b)
      const invalid=parts.find(p=>p[10]!==undefined&&reference.get(p[10])!==p[0])
      expect(invalid,b.id).toBeUndefined()
      expect(parts.every(p=>[p[2],p[3],p[4],p[8]].every(Number.isFinite)&&Math.min(p[5],p[6],p[7])>0),b.id).toBe(true)
      const stairs=parts.filter(p=>p[9]==='round'&&p[6]===.16&&p[3]===.08)
      expect(stairs,b.id).toHaveLength(modules(b)/2)
      const walls=new Collision([b])
      for(const stair of stairs)expect(walls.blocked(stair[2],stair[4]),b.id).toBe(true)
    }
  })
  it('길 중심선과 폭을 적용했을 때 기둥과 나무가 길 위에 서지 않는다',()=>{
    const {posts}=makeLandscape()
    for(const r of plan.roads){
      const {points,width}=r.geometry
      for(let i=1;i<points.length;i++){
        const [x0,z0]=points[i-1],[x1,z1]=points[i]
        const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)
        const intrusion=posts.find(p=>{
          const x=p.x-x0,z=p.z-z0,t=(x*dx+z*dz)/len
          return t>=0&&t<=len&&Math.abs(x*dz-z*dx)/len<width/2+p.r
        })
        expect(intrusion,r.id).toBeUndefined()
      }
    }
  })
  it('쌀점과 연탄점 앞 양쪽 진열물에 충돌체가 있다',()=>{
    for(const b of plan.facilities.filter(f=>f.kind==='rice'||f.kind==='coal')){
      const walls=new Collision([b])
      const f=b.geometry,a=f.angle*Math.PI/180
      const sides=new Set<number>()
      for(const part of storeParts(b,true)){
        const [,,x,y,z]=part
        const dx=x-f.x,dz=z-f.z
        const front=dz*Math.cos(a)-dx*Math.sin(a)
        if(y<.3||y>1.4||front<=f.depth/2)continue
        sides.add(Math.sign(dx*Math.cos(a)+dz*Math.sin(a)))
        expect(walls.blocked(x,z),b.id).toBe(true)
      }
      expect(sides,b.id).toEqual(new Set([-1,1]))
    }
  })
  it('조감도 보도 이음과 연석은 완전한 사각형이고 속성에 누락이 없다',()=>{
    const g=pavingGeometry(plan.roads,plan.buildings)
    const vertices=g.getAttribute('position').count
    expect(vertices).toBeGreaterThan(4*plan.buildings.length)
    for(const key of ['position','color','slab']){
      const attr=g.getAttribute(key)
      expect(attr.count).toBe(vertices)
      expect(attr.array.every(Number.isFinite)).toBe(true)
    }
    expect(g.index?.count).toBe(vertices*6/4)
    expect(g.index?.array.every(i=>i<vertices)).toBe(true)
    expect(g.boundingSphere?.radius).toBeLessThan(600)
    g.dispose()
  })
  it('조감도, 근경 제외, 이동 중 단계 전환에서 개수와 인스턴스 범위를 지킨다',()=>{
    const maps=new Map(['south','north','west','tiles'].map(face=>['facade-'+face,new THREE.Texture()]))
    const lod=new HousingLOD(plan.buildings,maps)
    // A conservative bound for every camera. Keep all distant blocks. A medium
    // facade can only appear inside the block's axis-aligned box padded by 153m.
    // Nonnegative weighted overlap reaches its maximum at a pair of lower edges.
    const coarse=lod.shells.reduce((s,b)=>s+b.coarse.length,0)
    const extents=lod.shells.map(({b,medium})=>{
      const {x,z,width,depth,angle}=b.geometry
      const a=angle*Math.PI/180,s=Math.abs(Math.sin(a)),c=Math.abs(Math.cos(a))
      const dx=153+(c*width+s*depth)/2,dz=153+(c*depth+s*width)/2
      return {x0:x-dx,x1:x+dx,z0:z-dz,z1:z+dz,weight:medium.length}
    })
    let worst=0
    for(const {x0:x} of extents)for(const {z0:z} of extents){
      let n=coarse
      for(const b of extents)if(b.x0<=x&&x<=b.x1&&b.z0<=z&&z<=b.z1)n+=b.weight
      worst=Math.max(worst,n)
    }
    expect(worst).toBeLessThanOrEqual(lod.level.surfaces.instanceMatrix.count)
    const camera=new THREE.PerspectiveCamera(55,1.6,.1,1400)
    camera.position.set(0,700,0)
    camera.up.set(0,0,-1)
    camera.lookAt(0,0,0)
    camera.updateMatrixWorld()
    const visible=lod.level.elevations
    const capacity=()=>{
      for(const mesh of lod.group.children as THREE.InstancedMesh[]){
        expect(mesh.count).toBeLessThanOrEqual(mesh.instanceMatrix.count)
        expect(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite)).toBe(true)
      }
    }
    for(const omit of [new Set<string>(),new Set(plan.buildings.slice(0,2).map(b=>b.id))]){
      lod.update(camera,omit)
      const n=plan.buildings.length-omit.size
      expect([visible.south.count,visible.north.count,visible.west.count,visible.tiles.count]).toEqual([n,n,2*n,n])
      capacity()
    }
    camera.up.set(0,1,0)
    camera.position.set(-237,1.6,-215)
    camera.lookAt(-160,roofY/2,-222)
    camera.updateMatrixWorld()
    lod.update(camera,new Set())
    const still=lod.level.surfaces.count
    expect(lod.level.rails.count).toBeGreaterThan(0)
    capacity()
    lod.update(camera,new Set(),true)
    expect(lod.level.surfaces.count).toBeGreaterThan(0)
    expect(lod.level.surfaces.count).toBeLessThan(still)
    expect(lod.level.rails.count).toBe(0)
    capacity()
  })
})
