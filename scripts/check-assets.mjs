/** Verify the museum bundle offline, including the unchanged licensed photographs. */
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=p=>readFileSync(new URL('../'+p,import.meta.url))
const data=p=>JSON.parse(read('data/'+p+'.json').toString())
const photos=data('photos'), sources=data('sources'), list=new Map(sources.map(s=>[s.id,s]))
import {reviewRiver} from './river-records.mjs'
reviewRiver()
// This exhibition intentionally keeps the 1975 transcription byte for byte.
assert.equal(createHash('sha256').update(read('data/plan.json')).digest('hex'),
  'dc9799e840df967bffcca9a4071f8e4bf0701b764e76d819f306d77ff310c473','1975년 도식 원본 변경 · 재판독 시 기준값을 함께 검토하세요.')
const river=data('river-history')
const drawings=data('plan')
const eraPhotos=data('viewpoints')
const published=[]
for(const f of photos){
  assert(/^[0-9a-z]+\.jpg$/i.test(f.file),'Expected a photograph identifier')
  const original=read('public/records/'+f.file)
  assert.equal(original.length,f.byteLength,f.id+' bytes')
  assert.equal(createHash('sha256').update(original).digest('hex'),f.sha256,f.id+' has changed')
  const src=list.get(f.source_ids[0])
  assert.equal(new URL(src.url).host,'data.si.re.kr')
  assert(src.rights.includes('공공누리 제1유형')&&src.rights.includes('CC BY 4.0'))
  assert(eraPhotos.some(p=>p.id===f.target&&p.source_ids.includes(src.id)),f.id+' is not connected to its viewpoint')
  published.push(f.file)
}
assert.deepEqual(readdirSync(new URL('../public/records/',import.meta.url)).sort(),published.sort())
for(const s of sources){
  const url=new URL(s.url)
  assert(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password,s.id)
  assert(s.rights.trim().length&&s.publisher.trim().length&&s.group.trim().length,s.id)
}
const entries=[...Object.values(data('site')).filter(e=>e.id),...river.epochs,...river.events,...river.features,...Object.values(data('river-display').features),
 drawings.site,...drawings.areas,...drawings.buildings,...drawings.facilities,...drawings.roads,
 data('architecture'),...data('interpretations'),...data('routes'),...data('tour'),...data('gardens'),...data('street-items'),...data('eras'),...photos,...eraPhotos,...data('details'),data('offer'),data('offer').model,data('region')]
assert.equal(new Set(entries.map(r=>r.id)).size,entries.length,'IDs must be unique across object types')
for(const e of entries){
  assert(e.id&&e.era&&Object.hasOwn(e,'geometry'),e.id)
  assert(['verified','inferred','illustrative','unknown'].includes(e.evidence_status),e.id)
  assert(Number.isFinite(e.confidence)&&e.confidence>=0&&e.confidence<=1&&e.notes.trim().length,e.id)
  assert(Array.isArray(e.source_ids)&&e.source_ids.every(id=>list.has(id)),e.id+' / missing source')
  if(!e.source_ids.length)assert(['illustrative','unknown'].includes(e.evidence_status),e.id)
}
const required=['fonts/OFL.txt','fonts/text.woff','fonts/bold.woff','fonts/serif.woff','THIRD_PARTY.txt',
  'assets/start-wide.jpg','assets/start-tall.jpg','assets/vegetation-canopy.webp','assets/vegetation-bark.webp','assets/pbr/courtyard.webp']
for(const material of ['plaster','cement','asphalt','earth','steel','glass','brick'])
  for(const layer of ['','-orm','-n'])required.push('assets/pbr/'+material+layer+'.webp')
for(const sky of ['day','dusk'])for(const ext of ['.webp','.hdr'])required.push('assets/pbr/'+sky+ext)
for(const face of ['north','south','west','tiles'])required.push('assets/pbr/facade-'+face+'.webp')
for(const f of required)assert(statSync(new URL('../public/'+f,import.meta.url)).size>0,f)
console.log(JSON.stringify({records:entries.length,sources:list.size,groups:new Set(sources.map(s=>s.group)).size,photos:photos.length,resources:required.length}))
