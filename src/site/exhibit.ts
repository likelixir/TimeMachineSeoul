import './site.css'
import {icon,external} from '../ui/icons'
import {plan,bySource} from '../records'
import type {Museum} from '../scene/controller'
import type {XY} from '../types'
import osm from '../../data/site-osm.json'
import osmDownload from '../../data/site-osm.json?url'
import {gisFeatures} from './export'
import {fit,refs,inBlock,contains,geographic,compare,spreadRange,way,base,sensitivity} from './geo'
import {cartography,plateLabels} from './map'

const eras=[
  ['1969–70','물막이 전','섬을 감싼 남쪽 물길','옛 신천역 남쪽을 지난 송파강의 경로를 두 가지로 그렸습니다. 실제 물가는 두 선 바깥에 있었을 수도 있습니다.'],
  ['1971','물막이','4월 중순, 남동쪽을 막다','물막이 뒤에도 물이 남았습니다. 점선은 공사 전 가설입니다. 이곳에서 물이 빠진 시점은 미확인입니다.'],
  ['1972–74','매립기','매립선은 어디였을까','연구보고서는 1972년 잠실의 성토를 설명합니다. 1973년 현황과 1974년 잔류 수면의 경계는 미확인입니다. 점선은 공사 전 가설입니다.'],
  ['1975','3단지','계획도 속 주거동 71개','도로를 기준으로 1975년 계획 모형을 맞췄습니다. 개별 동의 위치와 번호는 미확인입니다. 1~4단지 완공 기록은 1976년입니다.'],
  ['2025','트리지움','재건축 뒤 주거지','OpenStreetMap에 표시된 주거지입니다. 빈 공간 두 곳은 이 도형에서 제외한 구역입니다. 지적 경계와 다를 수 있습니다.']
]
const metres=(v:number)=>Math.round(v)+' m'
function notes(){
  const sources=['siteCourse','siteOsm','riverNames','plan75','air69','permit70','siteCorona','view74']
  return `<details><summary>경로 A와 B를 그린 근거</summary>
    <p>2005년 한겨레 기사는 송파강이 석촌호수와 옛 신천역 남쪽을 지나 종합운동장 일대에서 탄천과 만났다고 설명합니다. 역에서 얼마나 남쪽인지는 밝히지 않았습니다.</p>
    <p><b>A · 직선 비교</b> 종합운동장 서쪽에서 서호 북서쪽으로 잇습니다. 부리섬의 옛 마을이 정신여중과 아시아공원 근처였다는 기록과 서쪽에서 잘 맞지 않습니다.</p>
    <p><b>B · 남쪽 굴곡</b> 그 기록을 고려해 정신여중 남쪽 모서리를 거쳐 서호 서단까지 잇습니다. 모서리는 가설을 그리기 위해 고른 현대 지점입니다.</p>
    <p>같은 경도에서 두 경로의 남북 간격은 1975년 도식의 동서 범위에서 ${spreadRange(plan.boundary.map(fit.forward))}, 트리지움 외곽의 동서 범위에서 ${spreadRange(way(base.block[0]))}입니다. 이 간격으로 강폭이나 오차 상한을 알 수 없습니다.</p>
    <p>잠실섬은 부리도 등을 포함한 광역 명칭입니다. 두 선 바깥으로 강이 흘렀을 수도 있습니다. 수위·모래톱·개별 섬 경계는 모릅니다.</p></details>
    <details><summary>좌표 맞춤과 오차 확인</summary>
    <p>현대 도로와 대응한다고 가정한 네 곳으로 1975년 도식의 방향과 가로·세로 비율을 조정했습니다. WGS84 기준 동·남 방향으로 계산했습니다.</p>
    <p>적합 4점 RMSE ${metres(fit.rms)} · 따로 비교한 2점 RMSE ${metres(fit.check)} · 최대 ${metres(fit.max)}. RMSE는 지점별 차이를 제곱해 평균한 뒤 제곱근을 구한 값입니다.</p>
    <button data-do="refs">지도에 대조점 표시</button>
    <ol>${refs.map((p,i)=>`<li>${p.title} · ${p.fit?'적합':'비교'} ${metres(fit.distances[i])}</li>`).join('')}</ol>
    <p class="s-sensitivity"></p>
    <p>큰 원은 현대 도로, 작은 원은 도식에서 옮긴 점입니다. 동일 지점 여부가 미확인인 만큼 이 차이를 하천 위치 오차나 보장 범위로 쓸 수 없습니다.</p></details>
    <details><summary>사료와 지도 데이터</summary>${sources.map(id=>{
      const s=bySource.get(id)!
      return `<p>${external(s.url,s.year+' · '+s.title)}<br>${s.access}</p>`
    }).join('')}<p>${external(osm.source.url,'OSM 발췌 원자료')} · ${external(osm.source.license_url,'ODbL 1.0')}</p>
    <a download="site-osm.json" href="${osmDownload}">좌표 자료 저장</a> ·
    <a download="jamsil-scenarios.geojson" href="data:application/geo+json;charset=utf-8,${encodeURIComponent(JSON.stringify(gisFeatures()))}">가설과 대조점 GeoJSON</a>
    <p>© OpenStreetMap contributors · 좌표와 파생 데이터는 ODbL 1.0으로 제공합니다. 두 물길은 체험용 가설입니다.</p></details>`
}
function markup(){
  return `<header><div><img src="${import.meta.env.BASE_URL}mark.svg" width="32" alt=""><h2 id="site-title">3단지와 옛 송파강</h2></div>
    <div><button data-do="plate">${icon('explore',17)}<span>3D 겹치기</span></button><button data-do="close" aria-label="위치 비교 닫기">${icon('close',22)}</button></div></header>
    <div class="s-map">
      <canvas hidden class="s-plate" aria-hidden="true"></canvas>
      <svg class="s-chart" tabindex="0" role="application" aria-label="3단지 위치 비교. 클릭하거나 방향키로 지점 이동, 더하기와 빼기로 확대 및 축소"><g class="s-world">${cartography()}</g>${plateLabels()}</svg>
      <div class="s-key"><span class="s-time"></span><span class="s-limit"></span></div>
      <div class="s-compass">N<svg width="18" height="21" viewBox="0 0 18 21"><path d="M9 0L1 20L9 15L17 20Z" fill="#22483e"/><path d="M9 0V15L17 20Z" fill="#7f9289"/></svg></div>
      <div class="s-tools"><button data-do="plus" aria-label="위치 지도 확대">${icon('plus')}</button><button data-do="minus" aria-label="위치 지도 축소">${icon('minus')}</button>
        <button data-do="reset" aria-label="처음 지점으로">${icon('locate')}</button></div>
      <span class="s-alert" role="status" hidden></span><div class="s-scale"></div><a class="s-credit" target="_blank" rel="noreferrer noopener" href="${osm.source.copyright}">© OpenStreetMap contributors</a>
    </div>
    <div class="s-dates" aria-label="시기 선택">${eras.map(([year,label],i)=>`<button data-when="${i}"><b>${year}</b>${label}</button>`).join('')}</div>
    <aside>
      <div class="s-summary" aria-live="polite"></div>
      <div class="s-layers">
        <button data-do="wide">${icon('expand',15)}<span>주변 보기</span></button>
        <button data-do="plan"><i></i>1975 도식</button><button data-do="modern"><i></i>현대 지도</button>
      </div>
      <div class="s-pick" aria-live="polite"></div>
      <button class="s-jump" data-do="jump">${icon('explore',16)}이 도식 위치를 3D로 보기</button>
      <div class="s-error">도식 비교점 차이 <b>${fit.distances.slice(-2).map(metres).join(' · ')}</b> <br>물가 위치 오차 <b>산출 불가</b></div>
      ${notes()}
    </aside>`
}
export function openSite(start:XY,getScene:()=>Museum|undefined,go?: (p:XY)=>void){
  if(document.querySelector('#site'))return
  const dlg=document.createElement('dialog')
  dlg.id='site'
  dlg.setAttribute('aria-labelledby','site-title')
  dlg.innerHTML=markup()
  document.body.append(dlg)
  const get=<T extends Element=HTMLElement>(q:string)=>dlg.querySelector<T>(q)!
  const cmd=(name:string)=>get<HTMLButtonElement>(`[data-do="${name}"]`)
  const chart=get<SVGSVGElement>('.s-chart')
  const checks=get<SVGGElement>('.checks')
  const fromPlan=contains(plan.boundary,start)
  const initial=fit.forward(fromPlan?start:[0,0])
  let moved=fromPlan?'':'3단지 밖에서 열어 도식 기준점으로 이동했습니다.'
  function backToSite(){
    if(contains(plan.boundary,fit.inverse(pin)))return
    pin=initial
    moved='단지 밖에서 처음 지점으로 돌아왔습니다.'
  }
  let pin=initial,center:XY=[0,0],zoom=1,when=0,model=true,modern=true,showRefs=false
  const world=get<SVGGElement>('.s-world'),plate=get<HTMLCanvasElement>('.s-plate')
  const lifecycle=new AbortController()
  let scene=getScene()
  cmd('plate').hidden=!scene
  if(!scene)window.addEventListener('district-ready',()=>{
    scene=getScene()
    cmd('plate').hidden=!scene
    read()
  },{once:true,signal:lifecycle.signal})
  const tilt=.88, flatten=Math.sin(tilt)
  const oblique=(p:XY):XY=>{const [x,z]=fit.inverse(p);return [x,z*flatten]}
  const overhead=([x,y]:XY)=>fit.forward([x,y/flatten])
  let units=1,three=false,plateKey=''
  const project=(p:XY)=>three?oblique(p):p
  const unproject=(p:XY)=>three?overhead(p):p
  // Geographic ground -> plan -> projected ground. Use the same inverse for clicks.
  const matrix=new DOMMatrix(fit.matrix).inverse()
  const display=new DOMMatrix().scale(1,flatten).multiply(matrix)
  const obliqueMatrix=`matrix(${[display.a,display.b,display.c,display.d,display.e,display.f].join(' ')})`
  chart.append(get('.crosshair'))
  function read(){
    const [lon,lat]=geographic(pin)
    const p=fit.inverse(pin),onPlan=contains(plan.boundary,p)
    const r=compare(pin)
    const relative=(name:string,line:number)=>Math.abs(pin[1]-line)<.5?name+' 위':name+'보다 '+(pin[1]>line?'남':'북')+'쪽 '+metres(Math.abs(pin[1]-line))
    const message=!r?'경로 비교 범위 밖':r.side==='between'?'두 경로 사이 · 물과 땅 미확인':r.side==='island'?'두 경로의 북쪽 · 잠실섬 방향':'두 경로의 남쪽 · 삼전동 방향'
    const status=`${onPlan?'3단지 도식 안':'3단지 도식 밖'} · 트리지움 표시 구역 ${inBlock(pin)?'안':'밖'}`
    get('.s-pick').innerHTML=`<small>${icon('pin',16)}선택 지점 · 지도를 눌러 이동</small>
      ${moved?`<span class="s-hint">${moved}</span>`:''}
      <b>${when<3?message:status}</b>
      ${when<3&&r?`<span class="s-offset">${relative('A',r.top)} · ${relative('B',r.bottom)}</span>
        <span>두 가설의 남북 차이 <strong>${metres(r.spread)}</strong> · 강폭 미확인</span>`:''}
      ${when<3?`<span>${status}</span>`:''}
      <span class="s-coord">지도 좌표 ${lat.toFixed(4)}° N &nbsp; ${lon.toFixed(4)}° E</span>
      ${three?'<span class="s-hint">점선과 선택은 지면 기준입니다. 지붕을 눌러도 화면상 같은 곳의 지면을 읽습니다.</span>':''}`
    get('.s-sensitivity').textContent=onPlan?
      '적합점 1~4번을 하나씩 빼고 다시 맞추면, 같은 도식 지점이 지금보다 각각 '+sensitivity(pin).map(n=>n===null?'계산 불가':metres(n)).join(' · ')+' 이동합니다. 기준점 선택에 따른 차이입니다.':
      '3단지 도식 안을 누르면 기준점을 바꿀 때 그 지점이 얼마나 움직이는지 표시합니다.'
    cmd('jump').hidden=!go||!scene||!onPlan
    get('.crosshair').setAttribute('transform',`translate(${project(pin)}) scale(${units})`)
    chart.dataset.pin=pin.join(',')
  }
  function camera(){
    const w=chart.clientWidth,h=chart.clientHeight
    if(!w||!h)return
    units=(three?Math.max(730/w,630/h):Math.max(960/w,790/h))/zoom
    const [px,py]=project(pin)
    let [x,y]=three&&zoom===1?[0,0] as XY:project(center)
    // Keep the chosen point visible on resize and when returning from the wider map.
    if(Math.abs(px-x)>w*units*.49||Math.abs(py-y)>h*units*.49){x=px;y=py}
    const key=[x,y,w,h,units].join(',')
    if(three&&scene&&plateKey!==key){
      const ratio=Math.min(2,Math.sqrt(1950000/(w*h)))
      plate.width=Math.round(ratio*w);plate.height=Math.round(ratio*h)
      try{
        scene.surveyPlate(plate,w*units,h*units,[x,y],tilt)
        plateKey=key
      }catch{
        three=false
        cmd('plate').hidden=true
        const message=get('.s-alert')
        message.textContent='3D를 열 수 없어 지도로 표시합니다.'
        message.hidden=false
        render();return
      }
    }
    world.setAttribute('transform',three?obliqueMatrix:'')
    plate.hidden=!three
    dlg.classList.toggle('oblique',three)
    cmd('plate').setAttribute('aria-pressed',String(three))
    cmd('plate').querySelector('span')!.textContent=three?'평면 지도':go?'3D 겹치기':'조감도 겹치기'
    cmd('plan').disabled=three||when===3
    cmd('modern').disabled=when===4
    cmd('minus').disabled=three?zoom<=1:zoom<=.23
    chart.setAttribute('viewBox',[x-w*units/2,y-h*units/2,w*units,h*units].join(' '))
    const far=zoom<.6
    dlg.classList.toggle('far',far)
    dlg.classList.toggle('close-up',zoom>1.6)
    dlg.classList.toggle('verifying',showRefs)
    cmd('wide').querySelector('span')!.textContent=far?'단지 보기':'주변 보기'
    const bar=get('.s-scale'),dist=[10,20,50,100,200,500,1000].filter(n=>n/units<115).at(-1)??10
    bar.textContent=metres(dist)
    bar.style.width=dist/units+'px'
    cmd('plus').disabled=zoom>=4
    read()
  }
  function render(){
    dlg.dataset.when=String(when)
    dlg.classList.toggle('no-modern',!modern)
    dlg.classList.toggle('no-plan',!model)
    const [year,,title,description]=eras[when]
    get('.s-time').textContent=year
    get('.s-limit').textContent=['경로 가설 · 빗금은 두 선의 차이','점선은 물막이 전 가설','점선은 물막이 전 가설','계획 배치 · 위치 추정','현대 주거지 · 지적 경계 미확인'][when]
    get('.s-summary').innerHTML=`<h3>${title}</h3><p>${description}</p>${when===0?'<p class="s-caution">빗금은 두 가설의 차이입니다. 강폭과 오차 상한은 알 수 없습니다. 직선 A는 서쪽 옛 마을 기록과 잘 맞지 않습니다.</p>':''}`
    dlg.querySelectorAll<HTMLElement>('[data-when]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===when)))
    cmd('modern').setAttribute('aria-pressed',String(modern))
    cmd('plan').setAttribute('aria-pressed',String(model))
    checks.style.display=showRefs?'':'none'
    cmd('refs').textContent=showRefs?'대조점 숨기기':'지도에 대조점 표시'
    camera()
  }
  function wide(value:boolean){
    if(value){three=false;modern=true}
    zoom=value ? .26 : 1
    center=value ? [-300,-70] : [0,0]
  }
  function enlarge(by:number){
    zoom=Math.max(three?1:.23,Math.min(4,zoom*by))
    center=zoom<.6?[-300,-70]:zoom<=1?[0,0]:pin
    camera()
  }
  function select(p:XY){
    moved=''
    pin=p
    if(zoom>1)center=pin
    camera()
    get('aside').scrollTop=0
  }
  dlg.onclick=e=>{
    const target=e.target as Element
    if(target.closest('.s-chart')){
      const matrix=world.getScreenCTM()
      if(!matrix)return
      const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
      select([x,y]);return
    }
    const btn=target.closest('button')
    if(!btn)return
    if(btn.dataset.when!==undefined){
      when=Number(btn.dataset.when)
      if(when===3)model=true
      if(when===4){modern=true;model=three}
      if(when<3&&!model)model=true
      get('aside').scrollTop=0
    }else switch(btn.dataset.do){
      case 'plate':
        three=!three;model=true;showRefs=false
        if(three)backToSite()
        wide(false)
        if(three)modern=when===4
        else modern=true
        break
      case 'close':dlg.close();return
      case 'jump':dlg.close();go?.(fit.inverse(pin));return
      case 'plan':model=!model;if(!model)modern=true;break
      case 'modern':modern=!modern;if(!modern)model=true;break
      case 'plus':enlarge(1.5);return
      case 'minus':enlarge(1/1.5);return
      case 'reset':wide(false);pin=initial;moved=fromPlan?'':'도식 기준점입니다.';showRefs=false;break
      case 'wide':
        showRefs=false
        if(zoom<.6)backToSite()
        wide(zoom>=.6);break
      case 'refs':showRefs=!showRefs;if(showRefs){wide(true);zoom=.52;center=[197,40]};break
    }
    render()
  }
  chart.addEventListener('keydown',e=>{
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
    const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
    if(dx||dy){
      const step=units*(e.shiftKey?36:8)
      const box=chart.viewBox.baseVal
      const clamp=(v:number,start:number,w:number)=>Math.max(start,Math.min(v,start+w))
      const [x,y]=project(pin)
      select(unproject([clamp(x+step*dx,box.x,box.width),clamp(y+step*dy,box.y,box.height)]))
    }else if(e.key==='+'||e.key==='=')enlarge(1.5)
    else if(e.key==='-')enlarge(1/1.5)
    else return
    e.preventDefault()
  })
  chart.addEventListener('wheel',e=>{e.preventDefault();enlarge(e.deltaY<0?1.18:1/1.18)},{passive:false})
  const observer=new ResizeObserver(camera)
  dlg.onclose=()=>{observer.disconnect();lifecycle.abort();dlg.remove()}
  dlg.showModal()
  observer.observe(chart)
  render()
}
