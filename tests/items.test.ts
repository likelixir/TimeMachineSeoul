import {describe,it,expect} from 'vitest'
import {buildStreetItems} from '../src/scene/objects'
import {itemSketch} from '../src/ui/objects'
import {byId,bySource,gardens} from '../src/records'
import {makeLandscape} from '../src/scene/landscape'
import {local} from '../src/scene/math'

describe('거리에서 찾는 물건',()=>{
  const items=buildStreetItems()
  it('가게별 여덟 진열대와 모든 화단, 벤치의 장면 식별자와 출처를 보존한다',()=>{
    const benches=gardens.filter(g=>g.geometry.seat).length
    const hosts=new Set([...byId.keys(),...gardens.map(g=>g.id)])
    expect(items.filter(i=>i.kind==='rice'||i.kind==='coal')).toHaveLength(8)
    expect(items.filter(i=>i.kind==='bench')).toHaveLength(benches)
    expect(items.filter(i=>i.kind==='bed')).toHaveLength(gardens.length+benches)
    expect(new Set(items.map(i=>i.id)).size).toEqual(items.length)
    for(const item of items){
      expect(hosts.has(item.parent)).toBe(true)
      expect(item.source_ids.length).toBeGreaterThan(0)
      expect(item.source_ids.every(id=>bySource.has(id))).toBe(true)
      expect(item.era).toBe(1975)
      expect(item.evidence_status).toBe('illustrative')
      expect(item.confidence).toBeLessThan(.2)
      expect(item.notes.length).toBeGreaterThan(10)
      expect(itemSketch(item.kind)).not.toContain('undefined')
    }
  })
  it('도식의 19개 구멍과 가마니 폭 근거를 구분한다',()=>{
    expect(itemSketch('coal').match(/data-hole/g)).toHaveLength(19)
    expect(items.find(i=>i.kind==='rice')?.measure).toBe('84.84 cm')
    expect(items.find(i=>i.kind==='coal')?.measure).toBe('15 cm')
  })
  it('선택 상자는 이동 판정의 안쪽이며 진열물은 해당 점포 전면에 붙어 있다',()=>{
    const {collision}=makeLandscape()
    for(const {id,parent,geometry:g} of items){
      expect(collision.blocked(g.x,g.z),id).toBe(true)
      expect(Math.min(g.height,g.width,g.depth),id).toBeGreaterThan(.2)
      const store=byId.get(parent)
      if(!store)continue
      const [u,v]=local(store.geometry,g.x,g.z)
      expect(Math.abs(u)+g.width*.5).toBeLessThan(store.geometry.width*.5)
      expect(v-g.depth*.5).toBeGreaterThan(store.geometry.depth*.5)
    }
  })
})
