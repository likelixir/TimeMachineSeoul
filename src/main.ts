import './ui/style.css'
import type {Museum,FrameInfo} from './scene/controller'
import type {Quality,Building,XY} from './types'
import {cueAt,routeNotes,routes,viewpoints,details,offer,byId,plan,label,region,type Route} from './records'
import {lengthOf} from './scene/movement'
import {el,escape,icon,iconButton} from './ui/icons'
import {shell,keys} from './ui/shell'
import {updateDirections} from './ui/directions'
import {Markers} from './ui/markers'
import type {StreetItem} from './scene/objects'
import {itemContent,itemButtons} from './ui/objects'
import {priceDifference,projectFloor} from './ui/prices'
import {mapMarkup,mapSelection,PlanViewer,updateMap,regionalInfo} from './ui/plan'
import {badge,reading,titles,photos,helpContent,profileContent,photoFigure,basisContent,lifeContent,
  timeContent,showClue,offerContent,archiveContent,archiveResults,routeList,type Panel} from './ui/exhibits'

const root=el('#museum')
root.innerHTML=shell()
const ui={
  viewer:el('#viewer'),canvas:el<HTMLCanvasElement>('#city'),
  aside:el('#panel'),content:el('#panel-body'),back:el('#panel-back'),title:el('#panel-title'),
  items:el('#close-items'),guide:el('#guide-caption'),tour:el('.tour'),courses:el('.course-menu'),info:el('#keys'),needle:el('#needle'),
  settings:el('#settings'),modal:el<HTMLDialogElement>('#modal'),toast:el('#toast'),
  mini:el('.miniature'),stick:el('.joystick'),knob:el('.joystick i'),
  floorBand:el('#floor-band'),loading:el('#loading')
}
const markers=new Markers()
const pressed=(name:string,state:boolean)=>document.querySelectorAll(`[data-action="${name}"]`).forEach(e=>e.setAttribute('aria-pressed',String(state)))
let scene:Museum|undefined
let panel:Panel|undefined
interface Visit {panel:Panel;selected?:string;place?:ReturnType<Museum['rememberPlace']>;scroll:number}
let history:Visit[]=[]
let selected:Building|undefined
let index=0,era=0,filter=0,floor=3
let twilight=false,clean=false,mini=true,intro=true
let ready=false,failed=false
let noticeTimer=0,quality:Quality=innerWidth<720?'low':'balanced'
let inputTouch=matchMedia('(pointer:coarse)').matches
let previousPrompt=''
const touchMode=()=>innerWidth<720||inputTouch

function notice(message:string,duration=2500){
  ui.toast.textContent=message;ui.toast.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=window.setTimeout(()=>ui.toast.hidden=true,duration)
}
function needsScene(){
  if(scene&&ready)return true
  notice(failed?'이 기기에서는 3D를 열 수 없습니다. 배치도와 사료를 이용하세요.':'3D 모형을 불러오는 중입니다.')
  return false
}
const regionAnchors=new Map<string,XY>()
for(const {id,kind,geometry} of [...plan.areas,{id:'district-3',kind:'district',geometry:{points:plan.boundary}}]){
  if(kind==='school')continue
  const points=geometry.points
  const mid:XY=[0,0]
  for(const [x,z] of points){mid[0]+=x/points.length;mid[1]+=z/points.length}
  if(id==='district-2')mid[1]+=96
  regionAnchors.set(id,mid)
}
el('.regional-labels').innerHTML=[...regionAnchors.keys()].map(id=>`<button data-district="${id}">${id.at(-1)}단지</button>`).join('')
function pickDistrict(id=''){
  if(panel!=='map')return
  el('.map-content').classList.toggle('show-neighbors',id!=='reset')
  if(id==='reset'){
    if(scene?.regional&&ready)scene.overview()
    updateSelection();return
  }
  if(!planViewer.neighbors)planViewer.action('neighbors')
  selected=undefined
  el('#map-selected').innerHTML=regionalInfo(id)
  const stat=region.units[id as keyof typeof region.units]
  el('.regional-stat').textContent=stat?`${region.countYear}년 기록 · ${id.at(-1)}단지 ${stat.toLocaleString('ko')}호`:
    id.startsWith('school')?'학교 용지 후보 · 미확인':'인접 단지의 건물은 생략했습니다.'
  el<HTMLSelectElement>('#place-list').value=''
  for(const a of ui.content.querySelectorAll<HTMLElement>('[data-area]'))
    a.classList.toggle('selected-area',a.dataset.area===id)
  intro=false
  if(ready)scene?.showRegion(id)
}
const planViewer=new PlanViewer(id=>{
  const b=byId.get(id)
  if(!b)return
  selected=b
  if(planViewer.neighbors)planViewer.action('map-fit')
  if(scene&&ready)scene.focus(b)
  updateSelection()
},pickDistrict)

function prompt(){
  const message=keys(scene?.mode==='walk',touchMode())
  if(previousPrompt!==message){ui.info.innerHTML=message;previousPrompt=message}
}
function redraw(info?:FrameInfo){
  if(!scene||!ready)return
  const f=info??scene.info
  const isFloor=panel==='offer'&&f.viewpoint===offer.model.id
  if(isFloor&&!clean)projectFloor(ui.floorBand,scene,floor)
  else ui.floorBand.hidden=true
  if(f.moving&&intro){intro=false;ui.viewer.classList.remove('intro-visible')}
  if(!clean){
    const badge=el('.compact-location span')
    const title=el('.compact-location b')
    const year=f.detail?'1996':'1975'
    if(title.textContent!==year)title.textContent=year
    const text=isFloor?'층별 가격 · 예시':f.detail?'사진 속 단서 · 연출':f.viewpoint&&f.mode==='walk'?'눈높이 비교 · 연출':f.viewpoint?'사진 비교 시점 · 연출':'잠실주공 3단지'
    if(panel==='time'&&era===1){
      showClue(index,f.detail)
      updateDirections(ui.content,viewpoints.find(v=>v.id===photos[index].target)!,f)
    }
    if(badge.textContent!==text)badge.textContent=text
    markers.update(scene,f,!!panel,intro)
    itemButtons(ui.items,scene,f,!panel&&markers.enabled)
    if(f.regional)for(const btn of ui.viewer.querySelectorAll<HTMLElement>('[data-district]')){
      const id=btn.dataset.district!
      const [x,z]=regionAnchors.get(id)!
      const point=scene.project(x,16,z)
      btn.hidden=!point.visible||point.x<27||point.y<45||point.x>scene.width-27||point.y>scene.height-40
      btn.setAttribute('aria-pressed',String(f.area===id))
      btn.style.left=point.x+'px'
      btn.style.top=point.y+'px'
    }
    const position:XY=f.mode==='aerial'?[scene.orbit.x,scene.orbit.z]:[f.x,f.z]
    if(!panel&&mini)updateMap(ui.mini,f,position)
    if(panel==='map')updateMap(el('.map-content'),f,position)
    ui.needle.setAttribute('transform',`rotate(${-f.yaw*180/Math.PI} 26 26)`)
    if(!ui.tour.hidden){
      const cue=f.route&&(f.playing||f.progress>0)?cueAt(f.route,f.progress):undefined
      ui.guide.hidden=!cue
      if(cue&&ui.guide.dataset.cue!==cue.id){
        ui.guide.dataset.cue=cue.id
        el('strong',ui.guide).textContent=cue.era+' · '+cue.title
        el('span',ui.guide).textContent=cue.notes
      }
      const current=ui.tour.querySelector<HTMLElement>('.track i')
      if(current)current.style.width=(100*f.progress)+'%'
    }
  }
}
function setTour(){
  const r=scene?.route
  ui.tour.hidden=!r||!!panel
  if(!r||panel){ui.guide.hidden=true;return}
  const running=scene!.autoplay,ended=scene!.progress>=1
  ui.tour.innerHTML=`<div class="tour-head">
    ${iconButton('play',running?'pause':ended?'reset':'play',running?'자동 걷기 정지':ended?'처음부터 자동 걷기':'자동 걷기 시작',18,'play')}
    <button class="tour-text" data-action="tour-info"><small>${ended?'도착':running?'자동 걷기':'탐방 코스'} · 약 ${Math.round(lengthOf(r.geometry.path))}m</small><b>${r.name}${icon('info',14)}</b></button>
    ${iconButton('free','close','자유롭게 걷기',17)}</div>
    <div class="track"><i style="width:${scene!.progress*100}%"></i></div>`
}
function updateSettings(){
  document.querySelectorAll<HTMLElement>('[data-quality]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.quality===quality)))
  el('#quality-note').textContent=quality==='low'?'해상도와 실시간 그림자를 줄여 기기 부담을 낮춥니다.':quality==='high'?'정지 중에는 가까운 외벽과 그림자를 더 세밀하게 그립니다. 소프트웨어 렌더링에서는 느릴 수 있습니다.':'기기에 맞게 근거리 재질과 조명을 조절합니다. 움직일 때 해상도를 낮춥니다.'
}
function state(){
  const walk=scene?.mode==='walk'
  const guided=walk&&!!scene?.route
  ui.viewer.classList.toggle('walk',walk)
  ui.viewer.classList.toggle('regional',!!scene?.regional)
  el('#regional').hidden=!scene?.regional
  ui.viewer.classList.toggle('guided',guided)
  ui.viewer.classList.toggle('touch',touchMode())
  ui.viewer.classList.toggle('intro-visible',!walk&&intro&&!panel)
  root.classList.toggle('panel-open',!!panel)
  root.classList.toggle('clean',clean)
  root.classList.toggle('dusk',twilight)
  ui.mini.hidden=!mini
  ui.aside.hidden=!panel||clean
  pressed('walk',walk);pressed('aerial',!walk);pressed('day',!twilight);pressed('dusk',twilight)
  for(const action of ['map','time','archive','explore']){
    const active=panel==='map'||panel==='time'?panel:panel==='archive'||panel==='basis'||panel==='life'||panel==='offer'?'archive':'explore'
    pressed(action,action===active)
  }
  prompt();setTour();updateSettings();redraw()
}
function menu(show=false){
  ui.courses.hidden=!show
  el('[data-action="routes"]').setAttribute('aria-expanded',String(show))
  if(show){
    ui.settings.hidden=true
    ui.courses.innerHTML=`<div class="row"><h2>탐방 코스</h2>${iconButton('routes','close','코스 목록 닫기',18)}</div>
      <p>출발점에서 직접 걷거나 자동 걷기를 시작하세요.</p>${routeList(scene?.route?.id)}`
  }
}
function pauseInput(){
  const active=scene?.autoplay
  scene?.stop()
  releaseStick()
  if(active)setTour()
}
function dialog(title:string,body:string,photo=false){
  ui.settings.hidden=true;menu()
  pauseInput()
  el('#modal-title').textContent=title
  el('#modal-body').innerHTML=body
  ui.modal.classList.toggle('zoom-photo',photo)
  ui.modal.showModal()
  ui.modal.scrollTop=0
}
function openStreetItem(item:StreetItem){
  if(panel||clean||ui.modal.open)return false
  dialog(item.title,itemContent(item))
  return true
}
function updateSelection(){
  if(panel==='map'){
    if(planViewer.neighbors&&selected)planViewer.action('map-fit')
    el('.map-content').classList.toggle('show-neighbors',planViewer.neighbors)
    for(const n of ui.content.querySelectorAll('.selected-area'))n.classList.remove('selected-area')
    const inspect=ui.content.querySelector<HTMLDetailsElement>('#footprint')
    const restoreFocus=inspect?.contains(document.activeElement)&&document.activeElement?.id==='compare-block'
    el('#map-selected').innerHTML=mapSelection(selected,!!inspect?.open)
    if(restoreFocus)ui.content.querySelector<HTMLSelectElement>('#compare-block')?.focus({preventScroll:true})
    const selection=el<HTMLSelectElement>('#place-list')
    selection.value=selected?.kind==='residential'&&selected.number===null?'row-'+selected.group:selected?.id??''
  }
  redraw()
}
function visit(route?:Route,b?:Building,keepPanel=false){
  if(!needsScene())return
  selected=undefined;intro=false
  if(!keepPanel)closePanel(false)
  scene!.startWalk(route,b)
  if(keepPanel)updateSelection()
}
function reset(){
  if(!needsScene())return
  selected=undefined
  closePanel(false)
  intro=true
  scene!.aerial(true)
}
function select(b?:Building){
  if(!scene||!ready)return
  if(scene.autoplay)scene.tour(false)
  selected=b
  scene.district.select(b)
  if(panel==='map'){
    if(scene.regional){
      if(!b)return
      scene.focus(b)
    }
    updateSelection()
  }
  else if(b){
    const p=scene.project(b.geometry.x,7,b.geometry.z)
    // Keep a pin selected at the edge visible after the side sheet opens.
    const dx=(p.x-scene.width*.5)/scene.height
    openPanel('profile',false)
    if(scene.mode==='aerial'&&Math.abs(dx)*scene.canvas.clientHeight>scene.canvas.clientWidth*.445)scene.focus(b)
  }
  else if(panel==='profile')closePanel(false)
  scene.invalidate()
}
function closePanel(focus=true){
  if(panel==='time')scene?.clearDetail()
  if(panel==='offer'&&scene?.viewpoint===offer.model)scene.overview()
  if(panel==='map'){
    planViewer.detach()
    if(scene?.regional&&ready)scene.overview()
  }
  ui.settings.hidden=true;menu()
  panel=undefined;history=[]
  ui.content.replaceChildren()
  selected=undefined
  if(ready&&scene?.district.selected){scene.district.select();scene.invalidate()}
  state()
  if(focus&&ready)ui.canvas.focus({preventScroll:true})
}
function openPanel(next:Panel,push=true){
  ui.settings.hidden=true;menu()
  if(next==='profile'&&!selected)return
  const previous=panel?{panel,selected:selected?.id,scroll:ui.content.scrollTop,
    place:panel==='profile'?scene?.rememberPlace():undefined}:undefined
  if(panel==='time'&&next!=='time')scene?.clearDetail()
  if(panel==='offer'&&next!=='offer'&&scene?.viewpoint===offer.model)scene.overview()
  if(panel==='map'){
    planViewer.detach()
    if(scene?.regional&&ready)scene.overview()
  }
  pauseInput()
  if(!push)history=[]
  else if(previous&&next!==panel){
    if(history.at(-1)?.panel===next)history.pop()
    else history.push(previous)
  }
  if(next!=='map'&&next!=='profile'&&next!=='life'&&next!=='basis'){
    selected=undefined
    if(scene?.district.selected){scene.district.select();scene.invalidate()}
  }
  panel=next
  ui.title.textContent=titles[next]
  ui.back.hidden=history.length===0
  ui.aside.dataset.section=next
  ui.aside.hidden=false
  ui.content.scrollTop=0
  switch(next){
    case 'map':
      ui.content.innerHTML=mapMarkup()
      planViewer.attach(ui.content)
      updateSelection()
      break
    case 'archive':
      ui.content.innerHTML=archiveContent()
      filter=0
      el<HTMLInputElement>('#query').oninput=search
      search();break
    case 'time':ui.content.innerHTML=timeContent(era,index);break
    case 'profile':ui.content.innerHTML=profileContent(selected!);break
    case 'basis':ui.content.innerHTML=basisContent();break
    case 'life':ui.content.innerHTML=lifeContent();break
    case 'offer':
      ui.content.innerHTML=offerContent(floor)
      if(scene&&ready){intro=false;scene.compare(offer.model)}
      break
  }
  state()
  ui.title.focus({preventScroll:true})
}
function search(){
  const input=el<HTMLInputElement>('#query')
  el('#archive-results').innerHTML=archiveResults(input.value,filter)
  for(const btn of ui.content.querySelectorAll<HTMLElement>('[data-filter]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.filter)===filter))
}
function timeline(n:number,photo=0){
  const matching=ready&&(scene?.viewpoint||scene?.detail)
  era=n;index=era===2?4:era===1?photo:0;openPanel('time')
  if(matching&&scene){
    const view=[1,2].includes(n)&&viewpoints.find(v=>v.id===photos[index].target)
    if(view)scene.compare(view)
    else scene.overview()
  }
}
function tourNote(r:Route){
  let body=`<article class="story">
    <p class="kicker">체험 동선 · ${r.tag}</p><p>${r.description}</p>
    <p>${r.notes}</p>
    <p class="fineprint">모형에서 잰 거리 약 ${Math.round(lengthOf(r.geometry.path))}m · 경로는 체험용 연출입니다.</p>
    <button data-bid="${r.target}" class="link-row">${icon(r.icon,18)}<span>${label(byId.get(r.target)!)} 기록</span>${icon('right',16)}</button>`
  if(r.id==='shops')body+=' <button data-action="life" class="link-row">쌀값과 연탄값 살펴보기</button>'
  const transcript=routeNotes(r.id)
  const active=cueAt(r.id,scene?.progress??0)
  body+=`<h3>길 위의 해설</h3><ol class="tour-notes">${transcript.map(c=>`<li class="${c.id===active?.id?'current':''}">
    <strong>${c.era} · ${escape(c.title)}</strong>${badge(c.evidence_status)}
    <p>${escape(c.notes)}</p></li>`).join('')}</ol>`
  body+=reading([...r.source_ids,...transcript.flatMap(c=>c.source_ids)],'이 코스에서 읽은 사료')
  dialog(r.name,body+'</article>')
}
function toggleClean(){
  if(!needsScene())return
  clean=!clean;state()
}
function toggleFull(){
  const full=document.fullscreenElement
  if(!document.fullscreenEnabled){notice('이 브라우저에서는 전체 화면이 지원되지 않습니다.');return}
  const op=full?document.exitFullscreen():document.documentElement.requestFullscreen()
  op.catch(()=>notice('브라우저에서 전체 화면을 허용하지 않았습니다.'))
}
function action(key:string){
  const is3D=['aerial','walk','north','focus','overview','play','free','plus','minus','visit']
  if(is3D.includes(key)&&!needsScene())return
  switch(key){
    case 'explore':if(panel)closePanel();else reset();break
    case 'close':closePanel();break
    case 'back':{
      const h=history.pop(),keep=history.slice()
      if(!h){closePanel();break}
      selected=h.selected?byId.get(h.selected):undefined
      openPanel(h.panel,false)
      if(h.place&&selected&&ready)scene?.returnToPlace(h.place,selected)
      else if(h.panel==='map'&&ready){scene?.district.select(selected);scene?.invalidate()}
      ui.content.scrollTop=h.scroll
      history=keep;ui.back.hidden=!keep.length;break
    }
    case 'map':case 'time':case 'archive':case 'basis':case 'life':case 'profile':case 'offer':
      if(panel===key)closePanel();else openPanel(key)
      break
    case 'site':{
      pauseInput()
      const focus=selected?.geometry??(scene?.mode==='walk'?scene.pose:scene?.orbit)
      void import('./site/exhibit').then(({openSite})=>{
        if(panel!=='map'&&panel!=='time')return
        openSite(focus?[focus.x,focus.z]:[0,0],()=>ready?scene:undefined,([x,z])=>{
          closePanel()
          intro=false
          scene!.aerial()
          scene!.orbit={x,z,yaw:0,tilt:1.22,distance:180}
          scene!.invalidate()
        })
      }).catch(()=>notice('위치 비교를 열 수 없습니다. 다시 시도해 주세요.'))
      break
    }
    case 'river':
      pauseInput()
      void import('./river/exhibit').then(({openRiver})=>{
        if(panel==='time')openRiver(()=>{if(ready)reset();else closePanel()},()=>action('site'))
      }).catch(()=>notice('물길 전시를 불러오지 못했습니다. 다시 열어 주세요.'))
      break
    case 'photo-96':timeline(1);break
    case 'photo-prev':timeline(1,(index+3)%4);break
    case 'photo-next':timeline(1,(index+1)%4);break
    case 'magnify':dialog(photos[index].title,photoFigure(index,true,scene?.detail?.id),true);break
    case 'dialog-close':ui.modal.close();break
    case 'settings':ui.settings.hidden=!ui.settings.hidden;break
    case 'fullscreen':toggleFull();break
    case 'help':dialog('조작 안내',helpContent());break
    case 'hide':toggleClean();break
    case 'home':reset();break
    case 'aerial':intro=false;scene!.aerial();break
    case 'walk':if(scene!.mode!=='walk')visit(routes[0]);else ui.canvas.focus({preventScroll:true});break
    case 'visit':visit(undefined,selected);break
    case 'focus':if(selected){intro=false;scene!.focus(selected)}break
    case 'overview':
      if(planViewer.neighbors){planViewer.action('map-fit');updateSelection()}
      intro=false;scene!.overview();break
    case 'neighbors':
      if(!planViewer.neighbors)pickDistrict()
      else{planViewer.action('map-fit');pickDistrict('reset')}
      break
    case 'map-fit':
      planViewer.action('map-fit')
      if(!selected||scene?.regional)pickDistrict('reset')
      break
    case 'routes':menu(!!ui.courses.hidden);break
    case 'tour-info':if(scene?.route)tourNote(scene.route);break
    case 'play':scene!.tour(!scene!.autoplay);break
    case 'free':scene!.manual();break
    case 'plus':case 'minus':scene!.zoom(key==='plus'?.77:1/.77);break
    case 'north':
      if(scene!.mode==='walk'){scene!.manual();scene!.pose.yaw=0}
      else {scene!.viewpoint=undefined;scene!.orbit.yaw=0}
      scene!.invalidate(true);break
    case 'day':case 'dusk':
      if(twilight===(key==='dusk'))break
      twilight=key==='dusk';state()
      if(scene&&ready)scene.setDusk(twilight)
      break
    case 'retry':location.reload();break
    default:if(panel==='map')planViewer.action(key)
  }
}

root.addEventListener('click',e=>{
  const btn=(e.target as Element).closest<HTMLElement>('button')
  if(!btn)return
  const d=btn.dataset
  if(ui.modal.open&&ui.modal.contains(btn))ui.modal.close()
  if(!ui.courses.hidden&&d.action!=='routes')menu()
  if(!ui.settings.contains(btn)&&d.action!=='settings')ui.settings.hidden=true
  if(d.district)pickDistrict(d.district)
  if(d.bid)select(byId.get(d.bid))
  if(d.item){
    const item=scene?.district.items.find(i=>i.id===d.item)
    if(item)openStreetItem(item)
  }
  if(d.route)visit(routes.find(r=>r.id===d.route))
  if(d.floor&&panel==='offer'){
    floor=Number(d.floor)
    for(const n of ui.content.querySelectorAll<HTMLElement>('[data-floor]')){
      n.setAttribute('aria-pressed',String(n.dataset.floor===d.floor))
    }
    el('#price-compare').innerHTML=priceDifference(floor)
    if(scene&&ready&&scene.viewpoint!==offer.model){intro=false;scene.compare(offer.model)}
    redraw()
  }
  if(d.detail){
    if(!needsScene())return
    const item=details.find(e=>e.id===d.detail&&e.photo===photos[index].id)
    if(item){
      intro=false;selected=undefined
      scene!.compare(item)
      const reading=el('#close-reading'),rect=ui.content.getBoundingClientRect()
      const overflow=reading.getBoundingClientRect().bottom-rect.bottom+8
      // Leave the selected part of the photo in view on short screens.
      const marker=el('.magnify .photo-point').getBoundingClientRect()
      ui.content.scrollTop=Math.max(0,ui.content.scrollTop+Math.min(overflow,marker.top-rect.top-12))
    }
  }
  if(d.stand){
    if(!needsScene())return
    const view=viewpoints.find(v=>v.id===d.stand)
    if(!view)return
    intro=false;selected=undefined
    ui.content.scrollTop=0
    if(!scene!.lowerCamera(view))notice('이 지점에서는 서 있을 자리를 찾을 수 없습니다.')
  }
  if(d.viewpoint){
    if(!needsScene())return
    ui.content.scrollTop=0
    const view=viewpoints.find(v=>v.id===d.viewpoint)
    if(view){intro=false;selected=undefined;scene!.compare(view)}
  }
  if(d.era)timeline(Number(d.era))
  if(d.photo)timeline(Number(d.photo)===4?2:1,Number(d.photo))
  if(d.filter){filter=Number(d.filter);search()}
  if(d.quality){
    quality=d.quality as Quality
    if(scene&&ready)scene.setQuality(quality)
    updateSettings()
  }
  if(d.group){
    const b=plan.buildings.find(b=>b.group===d.group)
    if(b&&scene&&ready){intro=false;scene.focus(b);select(b)}
    else openPanel('map')
  }
  if(d.action){
    if(btn.closest('.navigation'))history=[]
    action(d.action)
  }
})
document.addEventListener('pointerdown',e=>{
  const t=e.target as Element
  if(e.pointerType==='touch'&&!inputTouch){inputTouch=true;state()}
  if(!t.closest('.course-menu,[data-action="routes"]')&&!ui.courses.hidden)menu()
  if(!t.closest('#settings,[data-action="settings"]'))ui.settings.hidden=true
})
ui.modal.addEventListener('close',()=>{
  if(!ui.modal.open)el('#modal-body').replaceChildren()
})
ui.modal.addEventListener('click',e=>{
  if(e.target!==ui.modal)return
  const r=ui.modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)ui.modal.close()
})
el<HTMLInputElement>('#markers').onchange=e=>{markers.enabled=(e.target as HTMLInputElement).checked;redraw()}
el<HTMLInputElement>('#map-mini').onchange=e=>{mini=(e.target as HTMLInputElement).checked;state()}
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||ui.modal.open||document.querySelector('#river[open],#site[open]'))return
  if(e.code==='Escape'){
    if(planViewer.marking){planViewer.action('survey-stop');return}
    if(clean)toggleClean()
    else if(!ui.settings.hidden)ui.settings.hidden=true
    else if(!ui.courses.hidden)menu()
    else if(panel)closePanel()
    else if(scene?.mode==='walk')scene.aerial()
    return
  }
  if(planViewer.marking||(e.target as Element).matches('input,textarea,select,[contenteditable]'))return
  if(e.code==='KeyE'&&!clean&&!panel&&!ui.items.hidden&&ui.courses.hidden&&ui.settings.hidden){
    ui.items.querySelector('button')?.click()
  }
  if(e.code==='KeyH')action('hide')
  if(e.code==='Equal'||e.code==='NumpadAdd')action('plus')
  if(e.code==='Minus'||e.code==='NumpadSubtract')action('minus')
})
document.addEventListener('fullscreenchange',()=>{
  const b=el('[data-action="fullscreen"]'),full=document.fullscreenElement
  b.innerHTML=icon(full?'collapse':'expand',20)
  b.title=full?'전체 화면 닫기':'전체 화면'
  b.setAttribute('aria-label',b.title)
})
window.addEventListener('resize',()=>{state();scene?.invalidate()})
// Pointer capture keeps the thumbstick responding outside its circle.
let finger:number|undefined
function joystick(e:PointerEvent){
  if(e.pointerId!==finger||!scene)return
  const r=ui.stick.getBoundingClientRect(),a=r.width*.5
  const x=e.clientX-r.left-a,y=e.clientY-r.top-r.height*.5
  const dist=Math.max(Math.hypot(x,y),a*.61)
  scene.stick=[x/dist,-y/dist]
  ui.knob.style.transform=`translate(${x/dist*a*.61}px,${y/dist*a*.61}px)`
  scene.invalidate(true)
}
ui.stick.onpointerdown=e=>{
  if(finger!==undefined||!scene||!ready)return
  scene.manual();finger=e.pointerId;ui.stick.setPointerCapture(finger);joystick(e)
}
ui.stick.onpointermove=joystick
function releaseStick(){
  if(scene)scene.stick=[0,0]
  finger=undefined
  ui.knob.style.transform=''
}
ui.stick.onpointercancel=ui.stick.onpointerup=ui.stick.onlostpointercapture=releaseStick
window.addEventListener('blur',releaseStick)
ui.canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  scene?.stop();ready=false;failed=true
  clean=false;state()
  el('#offline').hidden=false
  el('#offline').innerHTML='3D 화면 연결이 끊겼습니다. <button class="ghost" data-action="retry">다시 열기</button>'
})
ui.canvas.addEventListener('webglcontextrestored',()=>location.reload())
state()
async function init(){
  try{
    const {Museum}=await import('./scene/controller')
    await document.fonts.load('700 22px "Seoul Exhibit Serif"','종합상가연탄쌀')
    scene=new Museum(ui.canvas,quality)
    scene.allowKeys=()=>!planViewer.marking&&!document.querySelector('#site[open]')
    scene.selectListener=select
    scene.itemListener=openStreetItem
    scene.screenListener=redraw
    scene.stateListener=state
    await scene.start()
    ready=true
    window.dispatchEvent(new Event('district-ready'))
    if(quality!==scene.quality)scene.setQuality(quality)
    if(twilight!==scene.dusk)scene.setDusk(twilight)
    if(selected)scene.district.select(selected)
    if(panel==='map'&&planViewer.neighbors)scene.showRegion()
    if(panel==='offer'){intro=false;scene.compare(offer.model)}
    const qa=new URLSearchParams(location.search).has('qa')
    if(qa){
      const view=scene
      const gl=view.renderer.getContext()
      const read=()=>{
        const data=new Uint8Array(4)
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
        return {error:gl.getError(),sample:[...data],time:performance.now()}
      }
      const first=read()
      Object.assign(window,{exhibitQA:{
        snapshot:()=>({...view.info,frame:view.frame,name:view.hardwareName,software:view.software,
          memory:{...view.renderer.info.memory,programs:view.renderer.info.programs?.length},
          lens:view.camera.fov,orbit:{...view.orbit},pose:{...view.pose},
          surface:panel,first,photoObject:view.district.activePhotoObject,closeShells:view.district.nearId,blocked:view.district.landscape.collision.blocked(view.pose.x,view.pose.z)}),
        read,projection:(x:number,y:number,z:number)=>view.project(x,y,z)
      }})
    }
    performance.mark('scene-ready')
    root.classList.add('ready')
    ui.loading.hidden=true
    state()
  }catch(e){
    failed=true
    console.warn('3D 화면을 준비할 수 없습니다.',e)
    ui.loading.hidden=true
    el('#offline').hidden=false
    el('#offline').innerHTML=`<b>3D 화면을 열 수 없습니다.</b>
      WebGL 2와 그래픽 가속을 확인하세요. 배치도와 사진, 사료실은 계속 열 수 있습니다.
      <div class="row"><button class="ghost" data-action="retry">다시 시도</button><button class="primary" data-action="map">배치도 비교</button></div>`
  }
}
init()

