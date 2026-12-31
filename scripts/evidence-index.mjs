/** Build a read-only Korean cross-reference from the canonical object JSON.
 * A linked source is provenance, never an inferred proof of a whole object. */
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {reviewRiver} from './river-records.mjs'
const review=reviewRiver()
const root=new URL('../',import.meta.url)
const read=name=>JSON.parse(readFileSync(new URL('data/'+name+'.json',root),'utf8'))
const refs=read('sources'), sources=new Map(refs.map(s=>[s.id,s]))
const labels={verified:'확인',inferred:'추정',illustrative:'체험용 연출',unknown:'미확인'}
const names={site:'3단지 옛 물길 위치 비교',plan:'단지 배치',architecture:'주거동 유형',interpretations:'해석과 제외 범위',
 region:'인접지',routes:'탐방로',tour:'안내 해설',gardens:'정원', 'street-items':'소품 유형',
 photos:'후대 사진',viewpoints:'사진 비교 시점',details:'사진 속 단서',offer:'공고와 층 비교',eras:'시간 여행',
 'river-history':'잠실섬의 지형과 사건','river-display':'물길 표시 도형'}
const records=[]
const collect=(file,node,path)=>{
 if(!node||typeof node!=='object')return
 if(node.id&&Object.hasOwn(node,'evidence_status')){
   assert(Object.hasOwn(labels,node.evidence_status),node.id)
   assert(node.source_ids.every(id=>sources.has(id)),node.id)
   records.push({...node,file,path,groups:[...new Set(node.source_ids.map(id=>sources.get(id).group))]})
 }
 for(const [key,value] of Object.entries(node))collect(file,value,path+'/'+key)
}
for(const file of Object.keys(names))collect(file,read(file),'')
const groups=Map.groupBy(refs,s=>s.group)
const byId=new Map(records.map(r=>[r.id,r]))
assert.equal(records.length,byId.size)
const pad=n=>String(n).padStart(2,'0')
const quote=s=>'`'+s+'`'
const escape=s=>String(s).replaceAll('|','\\|').replaceAll('\n',' ').trim()
const code=s=>quote(escape(s))
const key=s=>'S'+pad(refs.indexOf(s)+1)
const keyMap=new Map(refs.map(s=>[s.id,key(s)]))
const ids=r=>r.source_ids.map(id=>keyMap.get(id)).join(' ')||'없음'
const kinds=Object.keys(labels)
const rows=[]
const line=(...s)=>rows.push(...s)
const incl=(set,f)=>set.filter(f).length
const plan=read('plan')
function describe(r){
 if(r.kind==='residential')return r.type+'평형 · '+(r.numberStatus==='verified'?r.number+'동':'번호 미확인')
 return r.title||r.name||r.kind||'—'
}
function groupStats(rs){
 return '| '+kinds.map(k=>incl(rs,s=>s.evidence_status===k)).join(' | ')+' | '+rs.length+' |'
}
line('# 사료와 모형 연결 대장','',
 '이 대장은 전시의 [객체 데이터](../data)에서 생성했다. 같은 근거가 몇 곳에 쓰였는지, 새 사료를 입수하면 어떤 항목을 다시 살펴야 하는지 찾는 용도다. [사료별 권리와 대조 결과](../SOURCES.md) 및 [도식의 한계](PLAN.md)를 함께 읽는다.','',
 '총 '+records.length+'개 항목과 '+refs.length+'개 자료를 묶은 '+groups.size+'개 계열을 추적한다. 한 계열의 여러 링크를 독립 자료로 세지 않는다. 연결 횟수는 각 사실의 입증 횟수가 아니다. 시각 해석이나 체험을 돕는 참고 자료도 포함한다. 같은 도면이 도로 49개에 반복 연결되어도 별도 측량점이 생기지는 않는다.','',
 '## 어디가 미확인인가','',
 '주거동 '+plan.buildings.length+'개 중 개별 번호가 확인된 모형은 '+incl(plan.buildings,b=>b.numberStatus==='verified')+'개다. A~G는 일곱 묶음이다. A1·A4 같은 기호는 모형을 구별하는 이름이고 1996년 번호는 사진 대조 후보로만 남겼다. 지점별 좌표 대신 묶음의 방향과 규모를 우선해서 본다.','',
 '| 분류 | 확인 | 추정 | 연출 | 미확인 | 계 |','|---|---:|---:|---:|---:|---:|')
for(const [file,name] of Object.entries(names)){
 line('| ['+name+'](../data/'+file+'.json) '+groupStats(records.filter(r=>r.file===file)))
}
line('| **전체** '+groupStats(records),'',
 '상태는 항목이 다루는 주장에 대한 판단이다. 예를 들어 사진의 촬영 연도는 확인할 수 있어도 1975년 건물의 색과 창틀 치수는 알 수 없다. 강도는 0~100의 편집 판단이다. 통계적 확률과 구별한다.','',
 '## 계열별 자료와 적용 범위','',
 '자료 옆 S번호는 읽기 위한 임시 순번이다. 수정할 때는 옆에 표시한 고유 ID를 사용한다. 연결 수는 각 자료를 '+code('source_ids')+'에 명시한 상위 객체 행을 한 번씩 센 값이다. 자료실의 참고 문헌, 글에 포함된 직접 링크와 다른 필드의 인용은 이 숫자에 포함되지 않을 수 있다.','',
 '| 계열 | 자료 | 생산·사건 연도 | 식별자 | 연결 수 |','|---|---|---|---|---:|')
for(const [group,sourcesInGroup] of groups){
 for(const s of sourcesInGroup){
   line('| '+code(group)+' | '+key(s)+' ['+escape(s.title)+']('+s.url+') | '+escape(s.year)+' | '+code(s.id)+' | '+incl(records,r=>r.source_ids.includes(s.id))+' |')
 }
}
line('','## 물길 전시 후보 대조','',
 '부록 B에서 새로 등록한 서지 22건이다. 확인 범위와 판독을 보류한 부분은 [검토 기록](../data/river-review.json)에 남겼다. 기존 자료와 연결해도 도면의 좌표를 공유하지 않는다.','',
 '| 신규 ID | 대조 범위 | 같은 URL 또는 계열의 후보 | 기존 자료 연결 | 이번 판독과 유보 |','|---|---|---|---|---|')
for(const r of review)line('| '+code(r.id)+' | '+r.level+' | '+(r.related.join(', ')||'—')+' | '+(r.link.join(', ')||'—')+' | '+escape(r.review)+' |')
line('','## 자료를 교정할 때','',
 '예를 들어 '+code('node scripts/evidence-index.mjs --source photo96alley')+'는 해당 사진을 직접 참조한 모형과 함께 검토할 같은 계열 자료를 보여 준다. '+code('node scripts/evidence-index.mjs --object unknown-A4')+'는 해당 행의 원자료 경로, 위치, 상태와 모든 연결을 표시한다. 관리할 값은 JSON에서 고친다. '+code('node scripts/evidence-index.mjs --write')+'로 대장을 재생성한 뒤 인수 없이 실행하면 저장 결과가 최신인지 검사한다.','',
 '## 항목별 판독 메모','',
 '위 자료의 S번호로 대조한다. 계열은 해당 행에 연결된 서로 다른 자료 계열 수다. 형상과 도식 좌표는 각 분류에 링크한 JSON에서 확인할 수 있다.')
for(const [file,name] of Object.entries(names)){
 line('','### ['+name+'](../data/'+file+'.json)','',
  '| 모형·기록 ID | 시기 · 종류 | 상태 · 강도 | 자료 | 계열 | 메모 |','|---|---|---|---|---:|---|')
 for(const r of records.filter(r=>r.file===file)){
   line('| '+code(r.id)+' | '+escape(r.era)+' · '+escape(describe(r))+' | '+labels[r.evidence_status]+' · '+Math.round(100*r.confidence)+' | '+ids(r)+' | '+r.groups.length+' | '+escape(r.notes)+' |')
 }
}
const body=rows.join('\n')+'\n'
const target=new URL('docs/EVIDENCE.md',root)
const [mode,id]=process.argv.slice(2)
if(mode==='--source'){
 const s=sources.get(id)
 assert(s,'사료 식별자를 확인하세요.')
 console.log(s.title,s.url)
 console.log('같은 계열',groups.get(s.group).map(t=>t.id))
 console.table(records.filter(r=>r.source_ids.includes(id)).map(r=>({id:r.id,파일:r.file,위치:r.path,상태:labels[r.evidence_status]})))
}else if(mode==='--object'){
 const r=byId.get(id)
 assert(r,'모형·기록 식별자를 확인하세요.')
 console.log('data/'+r.file+'.json#'+r.path)
 console.log(JSON.stringify(r,null,2))
 for(const k of r.source_ids)console.log(k,sources.get(k).title,sources.get(k).url)
}else if(mode==='--write')writeFileSync(target,body)
else{
 assert(!mode,'--source ID, --object ID, --write 또는 인수 없이 실행하세요.')
 assert(readFileSync(target,'utf8')===body,'연결 대장을 다시 생성하세요.')
 console.log('대장 일치',records.length,'개 항목,',refs.length,'개 자료,',groups.size,'개 계열')
}
