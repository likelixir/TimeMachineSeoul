import {photoControls} from './directions'
import {badge,evidence} from './evidence'
export {badge} from './evidence'
import {viewpoints,details,bySource,interpretations,label,numbered,plan,routes,sources,typeName} from '../records'
import type {Evidence,Building,RecordMeta,Source} from '../types'
import photos from '../../data/photos.json'
import eras from '../../data/eras.json'
import riverReview from '../../data/river-review.json'
import {icon,iconButton,external,escape} from './icons'
import {mapFigure,siteLink} from './plan'
import {lengthOf} from '../scene/movement'
import {offeredPrices} from './prices'

export type Panel='map'|'time'|'archive'|'profile'|'basis'|'life'|'offer'
export const titles:Record<Panel,string>={
  map:'배치도 비교',time:'시간 여행',archive:'사료실',profile:'장소 기록',basis:'복원 근거와 한계',life:'1975년의 장바구니',offer:'층별 분양 공고'
}
function proof(m:Pick<RecordMeta,'confidence'|'evidence_status'>) {
  return `<div class="proof">${badge(m.evidence_status)}<span>근거 강도 ${Math.round(m.confidence*100)} / 100</span></div>`
}
export function reading(ids:string[],name='관련 사료'){
  return `<div class="reading"><h3>${icon('book',17)}${name}</h3>${[...new Set(ids)].map(id=>{
    const s=bySource.get(id)!
    return `<a href="${escape(s.url)}" target="_blank" rel="noreferrer noopener">
      <span class="year">${s.year}</span><span class="ref-name"><b>${escape(s.title)}</b><small>${escape(s.publisher)}</small></span>${icon('external',16)}</a>`
  }).join('')}</div>`
}
function rowButton(action:string,shape:string,name:string,cls='link-row'){
  return `<button class="${cls}" data-action="${action}">${icon(shape,19)}<span>${name}</span>${icon('right',16)}</button>`
}
const statusInfo=`<p class="fineprint">근거 강도는 모형을 만든 사람이 자료의 구체성을 평가한 값입니다. 측량 오차나 정답일 확률을 뜻하지 않습니다.</p>`
export function legend(){
  return `<div class="legend">${(Object.keys(evidence) as Evidence[]).map(k=>`<div>${badge(k)}<span>${evidence[k][1]}</span></div>`).join('')}</div>`
}
function quantityTable(){
  return `<table class="data-table"><caption>배치도 표의 주거 규모</caption><thead><tr><th>평형</th><th>번호 범위</th><th>동수</th><th>가구 수</th></tr></thead>
    <tbody>${plan.inventory.groups.map(g=>`<tr><th>${g.type}평형</th><td>${g.min}~${g.max}</td><td>${g.buildings}동</td><td>${g.households.toLocaleString('ko')}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th colspan="2">주거동 합계</th><td>${plan.inventory.totalBuildings}동</td><td>${plan.inventory.totalHouseholds.toLocaleString('ko')}</td></tr></tfoot></table>`
}
export function basisContent(){
  const terms=['주거동과 창호','하늘과 태양','식재','포장과 배수','전선과 울타리','상점과 간판','쌀가마와 연탄','땅과 주변 경관','유리와 옥상 세부','실내 평면']
  return `<article class="story">
    <p class="kicker">1975년 계획 · 1976년 완공</p><h2>도면에서 거리까지</h2>
    <p>1975년 11월 6일, 미곡과 연탄 판매점 개점허가에 협조를 요청하는 문서가 작성됐습니다. 서울기록원은 이 문서와 함께 잠실단지배치도를 소개합니다. 도면의 정확한 제도일은 확인되지 않았습니다.</p>
    <p>서울기록원은 1~4단지 5층 건물의 완공 시점을 1976년으로 설명합니다. 이곳에서 걷는 거리는 계획과 후대 사진을 바탕으로 구성했습니다.</p>
    <details class="detail"><summary>3단지는 몇 월에 지어졌을까요?${icon('down',16)}</summary>
      <p>서울시정개발연구원은 건축 연월을 1976년 2월로 적었습니다. 동아일보는 4월 준공, 파이낸셜뉴스는 8월 완공으로 전합니다. 세 기록이 가리키는 공사 단계와 범위는 확인되지 않았습니다.</p>
      <p>2019년 연구 표의 ‘년도’에는 75가 적혀 있습니다. 이 숫자의 기준이 불분명해 개별 동의 준공일이나 입주일은 표시하지 않았습니다.</p>
      ${reading(['rebuild08','press01','press00','heating','seoul76'],'연월을 대조한 기록')}
    </details>
    ${legend()}
    ${quantityTable()}
    <p>1999년 기사와 2006년 판결에서 전체 71동과 두 평형의 가구 수를 대조했습니다. 판결문에서는 단지 번호를 가렸습니다.</p>
    <p class="callout">동 번호 범위와 평형별 동수, 면적, 상가 1동과 점포 수는 제공받은 판독값입니다. 원도 표의 작은 글씨는 독립 확인이 필요합니다.</p>
    <h3>일곱 묶음으로 읽은 자리</h3>
    <p>가로로 놓인 주거동과 비스듬한 주거열을 나누어 일곱 묶음으로 표시했습니다. 동 번호를 확인한 윤곽은 ${plan.buildings.length}개 중 ${numbered.length}개입니다. 길이와 간격은 묶음 안에서 단순화했습니다.</p>
    <p class="callout">1976년 자료를 인용한 연구에는 여러 동이 마당을 둘러싼 배치도 나옵니다. 모형은 평행한 줄로 단순화해 마당 모양과 동 사이 간격이 실제와 다를 수 있습니다.</p>
    <div class="cluster-list">${plan.clusters.map(g=>`<button data-group="${g.group}"><span>${g.group}</span>${g.name} <small>모형 ${g.count}개</small>${icon('right',16)}</button>`).join('')}</div>
    ${rowButton('map','map','도식과 원도 비교하기')}
    <h3>모형의 세부 표현</h3>
    ${interpretations.map((r,i)=>`<details class="detail"><summary>${terms[i]}${badge(r.evidence_status)}${icon('down',16)}</summary><p>${escape(r.notes)}</p>${proof(r)}${r.source_ids.length?reading(r.source_ids):''}</details>`).join('')}
    <button class="link-row" data-route="garden">${icon('garden',18)}<span>꽃밭과 벤치 산책 · 조경 연출</span>${icon('right',16)}</button>
    ${statusInfo}
    ${reading(['plan75','seoul','seoul76','press99','case06','heating','rebuild08','press01','press00','minutes96','layout15','urban17'])}
  </article>`
}
export function profileContent(b:Building){
  const home=b.kind==='residential',mall=b.kind==='mall'
  const group=plan.clusters.find(g=>g.group===b.group)
  const role=home?`${label(b)} · ${group?.count}개 모형`:mall?'중앙부 · 상업시설':'분산 점포 · 생활시설'
  const desc=home?`철근콘크리트 기둥과 보로 뼈대를 이룬 5층 주거동입니다. 1996년 사진을 참고해 난간이 돌출된 창과 반대쪽 계단 출입구를 구분했습니다.`:mall?'아파트와 떨어진 상가를 단지 안쪽에 두었습니다. 1977년 잠실 취재 기사는 단지 상가 2층의 공중목욕탕을 소개합니다. 3단지의 이 건물에 있었는지는 확인되지 않았습니다.':
  '서울기록원에는 쌀·연탄 판매점 개점허가 협조 요청이 남아 있습니다. 제공된 배치도 판독값은 업종마다 네 곳입니다. 실제 개점 여부는 확인되지 않았습니다.'
  const assumption=b.type===17?'긴 주거동 네 곳에 17평형을 배정한 것은 비교용 연출입니다.':home?'15평형은 주거열을 기준으로 추정했습니다.':'건물 높이와 가림막, 간판 색은 체험용입니다.'
  const extra=home?['photo96alley','photo96end','press99','heating']:mall?['seoul','press77','shops18']:['seoul',b.kind==='rice'?'daily03':'energy02']
  const other=plan.facilities.find(p=>p.id!==b.id&&p.group===b.group)
  return `<article class="story profile">
    <div class="kicker">1975년 계획 · ${role}</div>
    <h2>${typeName(b)}</h2>
    ${proof(b)}
    <p>${desc}</p>
    <div class="action-row"><button class="primary" data-action="visit">${icon('walk',19)}바로 앞에서 걷기</button>
    <button class="ghost" data-action="focus">${icon('locate',18)}위에서 보기</button></div>
    <div class="note-list">
      <h3>어디까지 확인했을까요?</h3>
      ${home?`<div>${badge('verified')}<p>주거동 71동, 3,280가구의 단지 규모와 5층 구조가 기록에 남았습니다.</p></div>`:''}
      <div>${badge(b.evidence_status)}<p>${escape(b.notes)}</p></div>
      <div>${badge(b.typeStatus??'illustrative')}<p>${assumption}</p></div>
      ${home?`<div>${badge(b.numberStatus??'unknown')}<p>${b.number===null?'개별 동 번호, 층별 가구 수와 실내 평면은 확인되지 않았습니다.':b.number+'동으로 판독했습니다.'}</p></div>`:''}
    </div>
    ${home?rowButton('photo-96','camera','1996년 사진과 비교'):rowButton('life','basket','1975년의 쌀값과 연탄값')}
    ${home&&b.type===15?rowButton('offer','buildings','1975년 층별 공고 가격'):''}
    ${other?`<button class="link-row" data-bid="${other.id}">${icon('store',18)}<span>옆 ${label(other)} 기록 보기</span>${icon('right',16)}</button>`:''}
    ${rowButton('map','map','배치도에서 확인')}
    ${reading([...b.source_ids,...extra])}${statusInfo}
  </article>`
}
export function offerContent(floor:number){
  return offeredPrices(floor)+rowButton('life','basket','1975년 서울의 생활 물가')+reading(['offer16'],'가격의 출처')+'</article>'
}
export function lifeContent(){
  return `<article class="story">
  <div class="kicker">서울의 생활 물가 · 1975</div>
  <h2>쌀 여덟 킬로와 연탄 한 장</h2>
  <p>단지 안에 먹을거리와 난방 연료를 파는 가게를 따로 계획했습니다. 무엇을 사려 했을지 당시 서울의 물가 기록으로 짚어 봅니다.</p>
  <div class="price"><span>쌀 8kg <small>정미 중품 · 10L</small></span><strong>2,025.7원</strong></div>
  <p>서울연구원의 2003년판 자료에 실린 1975년 수치입니다. 1975년 문화영화 《쌀》에는 잡곡밥을 권하며 쌀을 아끼자는 당시 정책도 담겼습니다.</p>
  <div class="price"><span>연탄 한 장 <small>3.6kg · 가정도</small></span><strong>35원</strong></div>
  <p>서울연구원의 건축 현황표에는 잠실 3단지의 난방 연료가 연탄으로 나옵니다. 세대 안에서 보일러가 어디에 있었는지는 확인되지 않았습니다.</p>
  <p>1975년 4월 2일 서울 기준으로 공장에서 28.2원, 판매소에서 31.2원, 가정에 도착한 가격은 35원이었습니다.</p>
  <p class="callout">두 가격은 서울의 통계입니다. 이 점포들의 실제 영업과 거래 내역은 확인되지 않았습니다.</p>
  <button data-route="shops" class="primary wide">${icon('walk',18)}가게 앞까지 가기</button>
  ${rowButton('offer','buildings','잠실 AID 15평형 분양 공고')}
  <h3>시장을 대신하던 상가</h3>
  <p>1977년 6월, 매일경제 기자는 잠실에서 단지마다 장을 볼 수 있는 상가를 찾았습니다. 상가 2층의 공중목욕탕도 소개했습니다. 기사만으로는 3단지의 점포별 위치를 알 수 없습니다.</p>
  <h3>가게에서 시장까지</h3>
  <p>2004년의 새마을시장 보도는 재건축으로 주민들이 이주한 뒤의 상인과 3단지 입구를 기록했습니다. 1975년의 시장 경계와 상점 위치는 판단을 보류했습니다.</p>
  ${reading(['daily03','energy02','heating','seoul','rice75','coal74','press77','market04','coalSpec','coalHoles','sackSpec'])}
  </article>`
}
const byLicense='https://creativecommons.org/licenses/by/4.0/deed.ko'
const koglLicense='https://www.kogl.or.kr/info/licenseType1.do'
export function photoFigure(index:number,enlarged=false,active?:string){
  const p=photos[index],s=bySource.get(p.source_ids[0])!
  const img=`<img src="${import.meta.env.BASE_URL}records/${p.file}" alt="${p.alt}" width="900" height="${index===1?606:602}">`
  const clue=details.find(d=>d.photo===p.id&&d.id===active)
  const enlargedPhoto=clue?`<div class="zoom-mark">${img}<i class="photo-point" aria-hidden="true" style="left:${100*clue.geometry.point[0]/900}%;top:${100*clue.geometry.point[1]/(index===1?606:602)}%"></i></div>
    <p class="zoom-clue"><b>${clue.title}</b> · ${clue.observation}</p>`:img
  return `<figure class="archive-photo">${enlarged?enlargedPhoto: `<button class="magnify" aria-label="사진 확대" data-action="magnify">${img}<i class="photo-point" hidden aria-hidden="true"></i><span>${icon('expand',17)}</span></button>`}
    <figcaption><strong>${p.date} · ${external(s.url,s.title,'',12)}</strong>
      <span>서울특별시 · 서울경관기록화 사업 ${p.era===1996?'1995/1996':'2004/2005'}<br>서울연구원 · 서울연구데이터서비스 제공 · 공개본 무변경</span>
      <span>${external(koglLicense,'공공누리 제1유형','',12)}　${external(byLicense,'CC BY 4.0','',12)}</span></figcaption>
    </figure>`
}
const rowOfWindows=(x:number,y:number,w:number,floors:number,columns:number,ink:string)=>{
  const top=y-floors*4.5
  let shapes=`<rect x="${x}" y="${top}" width="${w}" height="${y-top}" fill="${ink}" stroke="currentColor" stroke-width=".9"/>`
  for(let i=0;i<columns;i++)for(let j=0;j<floors;j++){
    shapes+=`<rect x="${x+2+i*(w-3)/columns}" y="${y-3.2-4.5*j}" width="${(w-3)/columns-1.6}" height="1.65" fill="#f9f7eb" opacity="${.65+.3*((i+2*j)%3)/2}"/>`
  }
  return shapes
}
function currentSummary(){
  const g=eras[3].geometry as {buildings:number;minFloors:number;maxFloors:number;households:number}
  return `<figure class="height-chart"><svg viewBox="0 0 360 205" role="img" aria-label="기존 5층, 재건축 후 19~32층의 층수 비교 도식">
    <g stroke="#c2bda9" stroke-dasharray="2 3" stroke-width=".7"><path d="M10 36H350M10 94.5H350M10 157.5H350"/></g>
    <path d="M10 180H350" stroke="currentColor"/>
    ${rowOfWindows(33,180,99,5,14,'#ac6247')}${rowOfWindows(197,180,35,g.minFloors,5,'#757f73')}${rowOfWindows(249,180,35,g.maxFloors,5,'#4a645e')}
    <g text-anchor="middle"><text x="82" y="147">5층</text><text x="215" y="85">19층</text><text x="268" y="27">32층</text>
    <text x="82" y="197">옛 3단지</text><text x="244" y="197">트리지움</text></g>
  </svg><figcaption>층수만 비교한 도식입니다. 동별 높이와 배치, 외관은 생략했습니다.</figcaption></figure>
  <table class="data-table"><caption>기존 단지와 재건축 단지 규모</caption><thead><tr><th></th><th>주거동</th><th>층수</th><th>가구 수</th></tr></thead>
  <tbody><tr><th>옛 3단지</th><td>71동</td><td>5</td><td>3,280</td></tr><tr><th>트리지움</th><td>${g.buildings}동</td><td>${g.minFloors}~${g.maxFloors}</td><td>${g.households.toLocaleString('ko')}</td></tr></tbody></table>`
}
function detailsOf(photo:string){
  const items=details.filter(r=>r.photo===photo)
  if(!items.length)return ''
  return `<div class="photo-clues" role="group" aria-label="사진 속 단서 살펴보기">
    <strong>사진 속 단서</strong>
    ${items.map(r=>`<button type="button" data-detail="${r.id}" aria-pressed="false" aria-controls="close-reading">${r.title}</button>`).join('')}
  </div><div id="close-reading" aria-live="polite"></div>`
}
export function showClue(index:number,id?:string){
  const reading=document.querySelector<HTMLElement>('#close-reading')
  const circle=document.querySelector<HTMLElement>('.magnify .photo-point')
  if(!reading||!circle||reading.dataset.active===(id??''))return
  const item=details.find(r=>r.photo===photos[index].id&&r.id===id)
  reading.dataset.active=item?.id??''
  for(const b of document.querySelectorAll<HTMLElement>('[data-detail]')){
    b.setAttribute('aria-pressed',String(b.dataset.detail===item?.id))
  }
  circle.hidden=!item
  if(!item){reading.replaceChildren();return}
  const [u,v]=item.geometry.point
  circle.style.left=(100*u/900)+'%'
  circle.style.top=(100*v/(index===1?606:602))+'%'
  reading.innerHTML=`<div class="clue-copy"><p><b>1996년 사진</b> ${item.observation}</p>
    <p><b>3D 연출</b> ${item.notes}${item.geometry.overlay?' 이 단서를 선택한 동안에만 보입니다.':''}</p></div>`
}
export function timeContent(era:number,index:number) {
  const item=eras[era],p=photos[index]
  const tabs=eras.map((e,i)=>`<button data-era="${i}" aria-pressed="${era===i}"><b>${e.label}</b><span>${e.name}</span></button>`).join('')
  const heading=['5층 주거동 71개',p.title,'재건축 공사 현장','높아진 주거동'][era]
  const controls=era===1?`<div class="pagination">${iconButton('photo-prev','back','이전 사진',18)}<span>${index+1} / 4</span>${iconButton('photo-next','right','다음 사진',18)}</div>`:''
  const body=era===0?`<button class="plan-card" data-action="map">${mapFigure('figure')}<span>${icon('map',16)}배치도 비교</span></button>
    <p>서울기록원은 잠실 1~4단지가 1976년에 완공됐다고 설명합니다. 계획과 실제 공사 과정에는 차이가 있을 수 있습니다.</p>
    ${quantityTable()}<p class="fineprint">동 번호 범위와 평형별 동수는 제공된 도면 판독값입니다. 원도 표의 세부 검독은 남아 있습니다.</p>
    ${rowButton('offer','buildings','15평형 모집 공고와 층별 가격')}${rowButton('life','basket','당시 서울의 생활 물가')}${rowButton('basis','book','복원 근거와 한계')}`:
    era===3?currentSummary()+'<p>재건축 전에는 단지 안쪽의 상가가 동네의 중심이었습니다. 재건축 뒤에는 상업시설이 대로변을 향하는 변화가 나타났다고 연구자들은 설명합니다.</p>':`${photoFigure(index)}${detailsOf(p.id)}
    ${photoControls(viewpoints.find(v=>v.id===p.target)!)}
    <p class="photo-observation">${p.notes}</p>
    <p class="fineprint"> ${viewpoints.find(v=>v.id===p.target)?.notes} 실제 촬영 좌표와 렌즈는 미확인입니다.</p>`
  const photosFirst=era===1||era===2
  const geographicLinks=`${siteLink()}
    <button class="river-entry" data-action="river"><svg viewBox="0 0 88 58" aria-hidden="true">
      <path fill="#bac492" d="M0 0h88v58H0z"/><path fill="#dfcc94" d="m10 22 43-8 25 4-19 26-15 1-27-12z"/>
      <path d="M-3 24C22 20 17 11 42 13S77 9 92 1M11 18Q20 33 40 35T78 7M16 25Q6 40 8 60" stroke="#3c7982" stroke-width="6" fill="none"/>
      <path d="M-3 24C22 20 17 11 42 13S77 9 92 1" stroke-width="10" stroke="#3c7982" fill="none"/>
      <path fill="#7a9151" d="m22 21 13-3 3 11-5 1zM42 20l22-6-9 17H44zM22 37l16 5-2 10-19-9z"/></svg>
      <span><small>1970 – 1974</small>잠실섬과 물길의 변화</span>${icon('right',18)}</button>`
  return `<div class="era-tabs">${tabs}</div>
    ${photosFirst?'':geographicLinks}
    <article class="story time-story">
      <div class="row"><h2>${heading}</h2>${controls}</div>
      ${era===1?'':`<p>${item.notes}</p>`}${body}
      <p class="callout">3D 배치는 1975년 계획을 기준으로 합니다. ${era===1?'사진은 21년 뒤의 기록입니다.':'시대별 기록을 나란히 비교해 보세요.'}</p>
      ${era===1?'<h3>사진 속 집에 살던 사람들</h3><p>1996년 11월 송파구는 구의회에서 3단지 3,280가구 중 세입자 비율을 약 63%로 파악했다고 보고했습니다. 사진만으로는 알기 어려운, 당시 주거 생활의 한 단면입니다.</p>':''}
      ${reading(item.source_ids)}
    </article>${photosFirst?geographicLinks:''}`
}

const riverSourceIds=new Set([...riverReview.flatMap(r=>[r.id,...r.link]),'riverNames','bridgeAxis','siteCourse','siteOsm','siteCorona'])
const lifeSourceIds=['press77','garden','offer16','daily03','energy02','rice75','coal74','coalHoles','coalSpec','sackSpec','market04','shops18']
export function archiveContent(){
  return `<div class="archive-head">
    <div class="search">${icon('search',18)}<input id="query" type="search" autocomplete="off" placeholder="기록명, 연도, 기관, ID 검색" aria-label="사료 검색"></div>
    <div class="filters">${['전체','도면·문헌','사진','생활사','물길'].map((v,i)=>`<button data-filter="${i}" aria-pressed="${i===0}">${v}</button>`).join('')}</div>
    <div class="group-links">${rowButton('basis','book','복원 근거') }${rowButton('life','basket','생활 물가')}${rowButton('offer','buildings','분양 공고')}</div>
    <p class="fineprint">한 기록을 여러 곳에 게시한 경우 같은 자료로 보았습니다. 연도는 제작 또는 기록 대상 연도입니다.</p>
  </div><div id="archive-results"></div>`
}
function sourceRow(s:Source) {
  const photo=photos.findIndex(p=>p.source_ids.includes(s.id))
  return `<details class="source-row"><summary><span class="year">${s.year}</span>
    <span class="ref-name"><b>${escape(s.title)}</b><small>${escape(s.publisher)}</small></span>${icon('down',17)}</summary>
    <div class="source-body"><p>${escape(s.summary)}</p><p class="fineprint">${escape(s.access)}<br>${escape(s.rights)}<br>사료 ID ${escape(s.id)} · 계열 ${escape(s.group)}</p><div class="row">
    ${photo>=0?`<button class="link-button" data-photo="${photo}">${icon('camera',17)}사진으로 이동</button>`:s.id==='garden'?`<button class="link-button" data-route="garden">꽃밭과 벤치 보기</button>`:s.id==='offer16'?`<button class="link-button" data-action="offer">층별 가격 보기</button>`:s.id==='plan75'?`<button class="link-button" data-action="map">도식과 비교</button>`:'<span></span>'}
    ${external(s.url,'출처 열기','link-button')}</div></div>
  </details>`
}
export function archiveResults(query='',filter=0){
  const clean=(s:string)=>s.replace(/\s/g,'').toLowerCase()
  const match=clean(query)
  const records=sources.filter(s=>{
    const category=s.id.startsWith('photo')?2:lifeSourceIds.includes(s.id)?3:1
    return (!filter||filter===category||filter===4&&riverSourceIds.has(s.id))&&(!match||clean([s.year,s.publisher,s.summary,s.title,s.access,s.id,s.group].join(' ')).includes(match))
  })
  return `<p class="result-count" role="status">링크 ${records.length}건 · 자료 계열 ${new Set(records.map(r=>r.group)).size}개</p>${records.length?records.map(sourceRow).join(''):'<p class="empty">이 검색어와 일치하는 기록이 없습니다.</p>'}`
}
export function routeList(current?:string){
  return routes.map((r,i)=>`<button class="route-row" data-route="${r.id}" aria-pressed="${current===r.id}">
    <span class="sequence">0${i+1}</span><span><b>${r.name}</b><small>${r.tag} · 약 ${Math.round(lengthOf(r.geometry.path))}m</small></span>${icon('right',17)}</button>`).join('')
}
export function helpContent(){
  return `<div class="help-body">
    <h3>${icon('explore')}조감도</h3>
    <p>드래그로 돌리고 휠이나 두 손가락으로 확대합니다. 우클릭 드래그, Shift와 드래그 또는 두 손가락 이동으로 중심을 옮깁니다. 건물을 누르면 근거와 관련 사료가 열립니다.</p>
    <h3>${icon('walk')}도보 탐험</h3>
    <p>눈높이 1.6m에서 <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>나 화면의 조이스틱으로 이동합니다. 드래그나 방향키로 주위를 둘러보세요. Shift를 누르면 빨리 걷습니다.</p>
    <h3>${icon('garden')}생활 소품</h3>
    <p>가까운 쌀가마니와 연탄, 벤치와 꽃밭을 눌러 기록을 열어 보세요. 멈추면 보이는 이름표를 누르거나 <kbd>E</kbd>를 눌러 첫 소품을 살필 수 있습니다.</p>
    <h3>${icon('route')}탐방 코스</h3>
    <p>코스를 선택하면 출발점으로 이동합니다. 재생을 누르면 경로를 따라 걷습니다. 이동이나 드래그로 직접 조작할 수 있습니다.</p>
    <h3>${icon('eye')}화면 조작</h3>
    <p><kbd>H</kbd>로 도구를 숨기거나 되돌립니다. <kbd>Esc</kbd>는 도구와 기록을 차례로 닫고, 도보에서는 조감도로 돌아갑니다. 나침반은 도면 위쪽을 가리킵니다.</p>
  </div>`
}
export {eras,photos}

