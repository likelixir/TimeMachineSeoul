import {describe,it,expect} from 'vitest'
import {byId,bySource,details,offer,region,plan,sources,viewpoints} from '../src/records'
import eras from '../data/eras.json'
import photos from '../data/photos.json'
import type {Building} from '../src/types'
import {StreetVisibility} from '../src/scene/visibility'
import {local} from '../src/scene/math'
import {makeLandscape} from '../src/scene/landscape'
import {cueAt,narration,routeNotes,routes,groundPose} from '../src/records'
import {along,lengthOf} from '../src/scene/movement'

describe('사료의 범위와 비교 시점',()=>{
  it('1996년 네 구도에만 같은 수평 방향으로 10m 이상 걸을 수 있는 대응 지점이 있다',()=>{
    const {collision}=makeLandscape()
    const walks=viewpoints.filter(v=>v.geometry.ground)
    expect(walks).toHaveLength(4)
    for(const view of viewpoints){
      const p=groundPose(view)
      if(!p){expect(view.id).toBe('look-site');continue}
      expect(view.evidence_status).toBe('illustrative')
      expect(view.groundNotes).toBeTruthy()
      const {eye:[x,,z],look:[tx,,tz]}=view.geometry
      const d=Math.hypot(tx-x,tz-z)
      expect(Math.sin(p.yaw)).toBeCloseTo((tx-x)/d)
      expect(Math.cos(p.yaw)).toBeCloseTo((z-tz)/d)
      const diff=Math.hypot(p.x-x,p.z-z)
      if(view.id==='look-avenue')expect(Math.round(diff)).toBe(199)
      else expect(diff).toBe(0)
      for(let i=0;i<=100;i++){
        expect(collision.blocked(p.x+.1*i*Math.sin(p.yaw),p.z-.1*i*Math.cos(p.yaw)),view.id).toBe(false)
      }
    }
  })
  it('여섯 코스의 해설이 순서대로 바뀌고 모든 출처를 추적할 수 있다',()=>{
    expect(routes.flatMap(r=>routeNotes(r.id))).toHaveLength(narration.length)
    for(const route of routes){
      const items=routeNotes(route.id)
      expect(items.length).toBeGreaterThanOrEqual(2)
      expect(items[0].geometry.at).toBe(0)
      expect(cueAt(route.id,1)?.id).toEqual(items.at(-1)?.id)
      for(const [i,c] of items.entries()){
        expect(c.source_ids.length).toBeGreaterThan(0)
        for(const id of c.source_ids)expect(bySource.has(id)).toBe(true)
        if(i)expect(c.geometry.at).toBeGreaterThan(items[i-1].geometry.at)
        expect(c.geometry.at).toBeLessThan(1)
        expect(cueAt(route.id,c.geometry.at)).toBe(c)
        if(i)expect(cueAt(route.id,c.geometry.at-.001)).toBe(items[i-1])
      }
    }
  })
  it('사진의 연대와 원본 출처를 비교 카메라의 연출과 분리한다',()=>{
    expect(viewpoints).toHaveLength(photos.length)
    expect(new Set(photos.map(p=>p.file)).size).toBe(photos.length)
    for(const photo of photos){
      const source=bySource.get(photo.source_ids[0])!
      expect(photo.date.startsWith(String(photo.era))).toBe(true)
      expect(source.year).toEqual(String(photo.era))
      expect(photo.geometry).toBeNull()
      expect(photo.evidence_status).toBe('verified')
      const view=viewpoints.find(c=>c.id===photo.target)!
      expect(view.source_ids).toContain(source.id)
      expect(view.evidence_status).toBe('illustrative')
      const {eye,look,fov}=view.geometry
      expect(eye).toHaveLength(3)
      expect(look).toHaveLength(3)
      expect([...eye,...look,fov].every(Number.isFinite)).toBe(true)
      expect(fov).toBeGreaterThan(0)
      expect(fov).toBeLessThan(90)
      expect(Math.hypot(...eye.map((v,i)=>v-look[i]))).toBeGreaterThan(0)
    }
  })
  it('1996년 세부 관찰은 출처 사진 안에만 표시하며 예시 대상과 실제 동 번호를 구분한다',()=>{
    expect(details).toHaveLength(8)
    for(const record of details){
      const p=photos.find(p=>p.id===record.photo)!
      expect(record.era).toBe(1996)
      expect(record.era).toBe(p.era)
      expect(record.source_ids).toContain(p.source_ids[0])
      expect(record.observation.length).toBeGreaterThan(10)
      expect(record.evidence_status).toBe('illustrative')
      const {point:[u,v],host,overlay,eye,look}=record.geometry
      expect(u>0&&u<900&&v>0&&v<(p.id==='avenue'?606:602)).toBe(true)
      expect(eye[1]).toBeGreaterThan(1.6)
      expect(look).toHaveLength(3)
      if(host)expect(byId.get(host)).toMatchObject({kind:'residential',number:null})
      if(overlay)expect(host).toBeTruthy()
    }
    expect(details.filter(d=>!!d.geometry.overlay).map(d=>d.geometry.overlay).sort()).toEqual(['antenna','planter'])
  })
  it('모집 공고의 층별 두 가격과 3D 연출을 분리한다',()=>{
    expect(offer).toMatchObject({noticeDate:'1975-09-06',currency:'KRW',geometry:null,era:1975})
    expect(offer.prices.map(r=>r.floor)).toEqual([1,2,3,4,5])
    expect(offer.prices.map(r=>r.advertised)).toEqual([2787000,3017000,3017000,2873000,2671000])
    expect(offer.prices.map(r=>r.occupancy)).toEqual([1376000,1606000,1606000,1462000,1260000])
    expect(offer.prices.every(r=>r.advertised-r.occupancy===1411000)).toBe(true)
    expect(offer.model.evidence_status).toBe('illustrative')
    expect(byId.get(offer.model.geometry.host)).toMatchObject({number:null,type:15})
    expect(bySource.get(offer.source_ids[0])?.year).toBe('2016')
  })
  it('각 시대의 사료와 이웃 단지 호수에 유효한 출처가 있다',()=>{
    for(const record of [...eras,...viewpoints,...photos,...details,region,offer,offer.model]){
      expect(record.id).not.toBe('')
      expect(record.source_ids.length).toBeGreaterThan(0)
      for(const key of record.source_ids)expect(bySource.has(key),record.id+' / '+key).toBe(true)
      expect(record.notes.trim()).not.toBe('')
      expect(record.confidence).toBeGreaterThanOrEqual(0)
      expect(record.confidence).toBeLessThanOrEqual(1)
      expect(['verified','inferred','illustrative','unknown']).toContain(record.evidence_status)
    }
    expect(region.countYear).toEqual(1996)
    expect(bySource.get(region.countSource)?.year).toEqual(String(region.countYear))
    expect(region.units['district-3']).toEqual(plan.inventory.totalHouseholds)
    expect(eras.find(e=>e.id==='now')?.geometry).toEqual({buildings:46,households:3696,minFloors:19,maxFloors:32})
    expect(eras.filter(e=>e.geometry===null).map(e=>e.era)).toEqual([1996,2005])
    expect(bySource.get('layout15')?.group).toBe(bySource.get('urban17')?.group)
    expect(bySource.get('rebuild08')?.group).toBe(bySource.get('heating')?.group)
    for(const item of sources){
      expect(new URL(item.url).protocol).toMatch(/^https?:$/)
      expect([item.title,item.publisher,item.year,item.rights,item.access,item.summary,item.group].every(t=>!!t.trim())).toBe(true)
    }
  })
})

describe('지면 시야 분할',()=>{
  const slab=(x:number,z:number,angle:number):Building=>({
    ...plan.buildings[0],geometry:{x,z,angle,width:30,depth:9}
  })
  it('정면과 각도 경계 양쪽에서 가려진 물체만 생략한다',()=>{
    const field=new StreetVisibility([slab(0,20,0),slab(-20,0,90)]).set(0,0)
    expect(field.hidden(0,100,5)).toBe(true)
    expect(field.hidden(-110,0,5)).toBe(true)
    // The horizontal slab masks about ±42 degrees. The second
    // silhouette straddles the right-hand edge at about 44 degrees.
    expect(field.hidden(50,70,9)).toBe(true)
    expect(field.hidden(56,70,9)).toBe(false)
    expect(field.hidden(0,4,3)).toBe(false)
    expect(field.hidden(0,45,18)).toBe(false)
    expect(field.hidden(80,0,8)).toBe(false)
    field.set(0,50)
    expect(field.hidden(0,100,5)).toBe(false)
  })
  it('탐방로에서 가려졌다고 판정한 목표의 중심선에는 실제로 다른 동이 있다',()=>{
    const field=new StreetVisibility(plan.buildings)
    let occluded=0
    for(const route of routes){
      const len=lengthOf(route.geometry.path)
      for(const u of [0,.5,1]){
        const {x,z}=along(route,u*len)
        field.set(x,z)
        for(const target of plan.buildings){
          const f=target.geometry
          if(!field.hidden(f.x,f.z,Math.hypot(f.width/2,f.depth/2)))continue
          occluded++
          const obstructed=plan.buildings.some(b=>{
            if(b.id===target.id)return false
            const [x0,z0]=local(b.geometry,x,z),[x1,z1]=local(b.geometry,f.x,f.z)
            let near=0,far=1
            for(const [a,delta,half] of [[x0,x1-x0,b.geometry.width/2],[z0,z1-z0,b.geometry.depth/2]]){
              if(Math.abs(delta)<1e-8){if(Math.abs(a)>half)return false;continue}
              const q0=(-half-a)/delta,q1=(half-a)/delta
              near=Math.max(near,Math.min(q0,q1))
              far=Math.min(far,Math.max(q0,q1))
            }
            return far>near
          })
          expect(obstructed,target.id).toBe(true)
        }
      }
    }
    expect(occluded).toBeGreaterThan(20)
  })
})
