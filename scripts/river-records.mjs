/** Optional read-only audit against the supplied Markdown. No network, no overwrite. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const data=file=>JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url),'utf8'))
const keys='id group title publisher year url rights summary access'.split(' ')
const required='air69 grid69 model70 permit70 block71 closure71 draw71 consult71 air72p22 air72p25 bridge72 buri73 apply73 amend73 request73 view74 city74 approve74 gazette74 notice74 grid75 finish78'.split(' ')
function merge(existing,candidates){
  const ids=new Map(existing.map(s=>[s.id,s]))
  assert.equal(ids.size,existing.length,'중복 사료 ID')
  assert.deepEqual(candidates.map(r=>r.id).sort(),[...required].sort())
  for(const s of candidates){
    for(const k of keys)assert(typeof s[k]==='string'&&s[k].trim(),s.id+'/'+k)
    const prior=ids.get(s.id)
    // Access notes are dated editorial observations. Never overwrite them on re-import.
    if(prior)for(const k of ['url','group','title','year'])assert.equal(s[k],prior[k],s.id+'/'+k)
    else ids.set(s.id,s)
  }
  return [...ids.values()]
}
export function reviewRiver(file){
  const sources=data('sources'),review=data('river-review'),facts=data('river-history'),display=data('river-display')
  const lookup=new Map(sources.map(s=>[s.id,s]))
  assert.deepEqual(review.map(r=>r.id).sort(),[...required].sort())
  let candidates=review.map(r=>lookup.get(r.id))
  if(file){
    const raw=readFileSync(file,'utf8').split('# 부록 B · 사료 후보 원문').at(-1)
    candidates=JSON.parse(raw.split('```json')[1].split('```')[0])
  }
  assert.deepEqual(merge(merge(sources,candidates),candidates),sources)
  for(const r of review){
    const s=lookup.get(r.id)
    assert.equal(r.group,s.group)
    assert(r.level&&r.review&&s.access===r.review)
    assert.deepEqual(r.related,sources.filter(t=>required.includes(t.id)&&t.id!==s.id&&(t.url===s.url||t.group===s.group)).map(t=>t.id))
    assert(r.link.every(k=>lookup.has(k)&&!required.includes(k)))
    assert([...facts.events,...facts.features,...facts.epochs].some(f=>f.source_ids.includes(r.id)),r.id)
  }
  assert.equal(display.space,'unitless')
  assert.equal(display.registered,false)
  const status=['verified','illustrative','inferred','unknown']
  for(const r of [...facts.events,...facts.features,...facts.epochs]){
    assert.equal(r.geometry,null)
    for(const k of ['position','elevation','timing'])assert(status.includes(r[k]),r.id+'/'+k)
  }
  const drawings=Object.keys(display.features)
  assert.deepEqual([...drawings].sort(),facts.features.map(t=>t.id).sort())
  for(const [id,r] of Object.entries(display.features)){
    assert.equal(id,r.recordId)
    assert.equal(r.evidence_status,'illustrative')
    assert.deepEqual(r.source_ids,facts.features.find(s=>s.id===id).source_ids)
  }
  for(const e of facts.epochs){
    const ids=display.stages[e.shape]
    assert(ids.includes(e.focus)&&ids.every(id=>drawings.includes(id)),e.id)
    assert(e.events.every(k=>facts.events.some(r=>r.id===k)),e.id)
  }
  return review
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const review=reviewRiver(process.argv[2])
  console.log('대조 완료',review.length,'건',new Set(review.map(r=>r.group)).size,'계열 · 두 번 병합해도 변화 없음')
}
