import {it,expect,describe} from 'vitest'
import {terrain,cell,width,top,surfaces,water,type Terrain} from '../src/river/terrain'
import {epochs,visible,comparison,drawings,records,stageFeatures} from '../src/river/model'
import {bySource} from '../src/records'

const options={hidden:false,surface:true,plan:false,off:new Set<string>()}
// Treat every water pixel the same, using a cut across the island to forbid the longer detour.
function flows(t:Terrain,from:number,to:number,arm:'north'|'south'){
  const path=[from],seen=new Uint8Array(t.surface.length),valid=surfaces.map((_,i)=>water(i))
  if(!valid[t.surface[from]])return false
  for(let j=0;j<path.length;j++){
    const k=path[j]
    if(k===to)return true
    for(const next of [k-1,k+1,k-width,k+width]){
      const z=Math.floor(next/width)+top
      if((arm==='north'?z<270:z>=270)&&!seen[next]&&valid[t.surface[next]]){path.push(next);seen[next]=1}
    }
  }
  return false
}
describe('광역 지형과 물막이',()=>{
  it.each(['spring','before','after','works','later'] as const)('%s · 화면의 물과 둑을 직접 따라간다',shape=>{
    const t=terrain(shape),open=shape==='spring'||shape==='before'
    expect(flows(t,cell(20,235),cell(919,24),'north')).toBe(true)
    expect(flows(t,cell(178,330),cell(800,273),'south')).toBe(open)
    expect(water(t.surface[cell(507,465)])).toBe(true)
    if(shape==='after'||shape==='works'){
      expect(surfaces[t.surface[cell(766,340)]]).toBe('bank')
      expect(t.levels[cell(766,340)]).toBeGreaterThan(0)
    }
    if(open){
      expect(surfaces[t.surface[cell(766,340)]]).toBe('branch')
      expect(water(t.surface[cell(840,155)])).toBe(true)
    }
    expect(t.levels[cell(507,465)]).toBe(0)
    for(const id of stageFeatures(epochs.find(e=>e.shape===shape)!)){
      if(!surfaces.includes(id)||id==='setting')continue
      expect(t.surface.includes(surfaces.indexOf(id)),id).toBe(true)
      const g=drawings[id].geometry
      const [x,z]='outside' in g&&(shape==='works'||shape==='later')?g.outside:g.label
      const kind=surfaces[t.surface[cell(x,z)]]
      // A field can be on the island. Before closure the label points to the open gap.
      if(id==='islet')expect(['fields','islet']).toContain(kind)
      else expect(kind,id).toBe(id==='bank'&&shape==='before'?'branch':id)
    }
  })
  it('1973년에는 1972년 도형만 가리킨다',()=>{
    expect(epochs[4].shape).toBe(epochs[3].shape)
    expect(epochs[4].evidence_status).toBe('unknown')
    expect(visible(epochs[4],options)).toEqual(visible(epochs[3],options))
    expect(epochs[4].notes).toContain('1972년')
  })
  it('계획 가로와 현황, 추정 숨기기를 독립적으로 적용한다',()=>{
    const last=epochs[5]
    const plan={...options,plan:true}
    expect(visible(last,options).has('streets')).toBe(false)
    expect(visible(last,plan).has('bend')).toBe(true)
    expect(visible(last,{...plan,surface:false})).toEqual(new Set(['streets']))
    for(const e of epochs){
      expect(visible(e,{...plan,hidden:true}).size).toBe(0)
      expect(visible(e,{...plan,off:new Set(['water'])}).has('fork')).toBe(false)
      if(e!==last)expect(visible(e,plan).has('streets')).toBe(false)
    }
  })
  it('표시 도형의 사료와 좌표 정합을 분리한다',()=>{
    expect(comparison).toEqual({registered:false,space:'unitless',mode:'side-by-side'})
    for(const [key,d] of Object.entries(drawings)){
      expect(d.recordId).toBe(key)
      expect(records.get(key)?.geometry).toBeNull()
      expect(d.evidence_status).toBe('illustrative')
    }
    for(const r of [...records.values(),...epochs]){
      expect(r.source_ids.every(id=>bySource.has(id))).toBe(true)
      expect(r.elevation).toBe('unknown')
      expect(r.position).not.toBe('verified')
    }
  })
})
