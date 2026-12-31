import './river.css'
import {badge,evidence} from '../ui/evidence'
import {reading,legend} from '../ui/exhibits'
import {mapFigure,siteLink} from '../ui/plan'
import {icon,escape} from '../ui/icons'
import {drawings,frame,epochs,records,layers,stageFeatures,visible,comparison,type Feature,type Options} from './model'
import {RiverView} from './view'

const title=(id:string)=>escape(records.get(id)!.title)
const toggle=(id:string,name:string,picture:string)=>`<button data-cmd="${id}">${icon(picture,17)}${name}</button>`
const years=epochs.map(e=>`<button data-stage="${e.id}" aria-label="${e.era}년 ${e.date}">
  <b>${e.era}</b><span>${e.date}</span><i aria-hidden="true"></i></button>`).join('')
function markup(){
  return `<div class="river-head">
    <div class="r-brand"><img src="${import.meta.env.BASE_URL}mark.svg" width="34" height="34" alt=""><h2 id="river-title">잠실섬과 물길의 변화</h2></div>
    <div class="r-actions">
      ${toggle('compare','<span>3단지 </span>도식 비교','map')}
      ${toggle('return','1975년으로','home')}
      <button data-cmd="close" aria-label="시간 여행으로 돌아가기">${icon('close',22)}</button>
    </div>
  </div>
  <div class="river-main">
    <div class="r-scene">
      <div class="r-map" tabindex="0" role="group" aria-label="잠실섬 광역 모형. 방향키로 이동, 더하기와 빼기로 확대와 축소, Home으로 초기화">
        <svg class="r-streets" aria-label="계획 가로망 · 체험용 연출" role="img"></svg>
        <div class="r-pins"></div>
      </div>
      <div class="r-flag">지형 변화 개념도 · 위치와 높이 추정</div>
      <div class="r-gap" hidden>1973년 현황 미확인 · 1972년 참고도</div>
      <div class="r-cameras">
        <span class="r-mode"></span>${toggle('tilt','사선','layers')}${toggle('up','조감','map')}
      </div>
      <button data-cmd="names" class="r-names" aria-pressed="true">${icon('pin',15)}표지</button>
      <div class="r-pan">${['plus','minus','reset'].map((key,i)=>`<button data-cmd="${key}" aria-label="${['확대','축소','위치 초기화'][i]}">${icon(key,19)}</button>`).join('')}</div>
      <div class="r-message" hidden></div>
      <div class="r-coast" hidden>${toggle('surface','현황 추정','eye')}${toggle('plan','계획 가로','route')}</div>
      <div class="r-layers" role="group" aria-label="지형 범례와 표시 전환"></div>
    </div>
    <div class="r-years" role="group" aria-label="시점 선택">${years}</div>
  </div>
  <aside class="r-info" aria-label="물길 기록">
    <div class="r-top"><div class="r-current" aria-live="polite"></div>
      <label class="r-hide"><input type="checkbox" id="river-hide"> 추정·연출 숨기기</label>
    </div>
    <div class="r-text" tabindex="0">
      <div class="r-comparison" hidden></div>
      <div class="r-intro"></div>
      <section class="r-selection"><div class="r-chooser">
        <label for="river-feature">${icon('pin',17)} 지형 기록</label><select id="river-feature"></select><button data-cmd="locate" aria-label="선택한 지형 확대" title="선택한 지형 확대">${icon('locate',17)}</button>
      </div><div class="r-source"></div></section>
      <div class="r-history" tabindex="-1"></div>
      <details class="r-help"><summary>근거 범례와 조작법</summary>${legend()}
        <p>지형을 누르거나 목록에서 선택하세요. 드래그와 방향키로 이동하고, 두 손가락이나 휠, +와 −로 확대·축소합니다. Home은 위치를 초기화합니다.</p>
        <p>표시를 끈 지형에는 빗금이 남습니다. 형태와 높이를 모두 감추려면 위의 ‘추정·연출 숨기기’를 선택하세요. 이때도 확인된 사건과 출처를 읽을 수 있습니다.</p>
        <p>근거 강도는 편집 판단입니다. 기록에 나온 사건이 확인돼도 화면의 좌표와 높이는 확정되지 않습니다. 색과 식생은 체험용 연출입니다.</p>
      </details>
    </div>
  </aside>`
}

export function openRiver(onReturn:()=>void,onSite:()=>void){
  if(document.querySelector('#river'))return
  const modal=document.createElement('dialog')
  modal.id='river'
  modal.setAttribute('aria-labelledby','river-title')
  modal.innerHTML=markup()
  document.body.append(modal)
  const get=<T extends HTMLElement=HTMLElement>(q:string)=>modal.querySelector<T>(q)!
  const cmd=(key:string)=>get<HTMLButtonElement>(`[data-cmd="${key}"]`)
  const map=get('.r-map'),pins=get('.r-pins'),scroller=get('.r-text')
  const plan=modal.querySelector<SVGSVGElement>('.r-streets')!
  const chooser=get<HTMLSelectElement>('#river-feature'),message=get('.r-message')
  let epoch=epochs[0],focus=epoch.focus,compare=false,names=true
  const options:Options={surface:true,plan:false,hidden:false,off:new Set()}
  let active=visible(epoch,options)
  const view=new RiverView(map,project,select)
  function project(){
    map.dataset.pose=view.pose
    map.dataset.mode=view.three?'3D':'2D'
    get('.r-mode').textContent=view.three?'3D':'2D'
    cmd('tilt').hidden=!view.three;cmd('up').hidden=!view.three
    cmd('tilt').setAttribute('aria-pressed',String(view.tilted))
    cmd('up').setAttribute('aria-pressed',String(!view.tilted))
    const loading=map.getAttribute('aria-busy')==='true'
    const show=active.has('setting')
    message.hidden=!!active.size&&!loading
    message.textContent=loading?'물길을 그리는 중…':options.hidden?'확인된 기록만 표시 중입니다. 이 시기의 실측 지형은 없습니다.':'현황 또는 계획 가로를 켜서 비교하세요.'
    pins.hidden=loading||!active.size||!names
    cmd('names').setAttribute('aria-pressed',String(names))
    cmd('names').hidden=!active.size||loading
    if(active.has('streets')&&!loading){
      const lines=drawings.streets.geometry.lines.map(line=>`<polyline points="${line.map(p=>view.project(p).join(',')).join(' ')}"/>`).join('')
      plan.innerHTML=`<g>${lines}</g><g>${lines}</g>`
    }else plan.replaceChildren()
    plan.style.display=plan.childElementCount?'':'none'
    const w=map.clientWidth,h=map.clientHeight
    // Reserve the actual control bounds, including the raised label toggle in landscape.
    const origin=map.getBoundingClientRect()
    const rects:number[][]=[]
    for(const control of modal.querySelectorAll<HTMLElement>('.r-scene > :not(.r-map)')){
      const r=control.getBoundingClientRect()
      if(r.width&&r.height)rects.push([r.left-origin.left+r.width/2,r.top-origin.top+r.height/2,r.width/2,r.height/2])
    }
    const controlCount=rects.length
    for(const item of pins.querySelectorAll<HTMLElement>('[data-spot]')){
      const id=item.dataset.spot as Feature
      let [x,target]=view.project([Number(item.dataset.x),Number(item.dataset.z)],id)
      const lifted=['bank','bend','remnant','branch','span'].includes(id)
      const lift=lifted?(h<410?(id==='bank'?43:31):43):0
      const y=target-lift
      item.style.setProperty('--lift',lift+'px')
      item.classList.toggle('lift',lifted)
      const major=item.dataset.spot===focus
      item.hidden=false
      const dx=item.offsetWidth/2+4,dy=item.offsetHeight/2+3
      const edge=w-(w<530?46:68)
      const shift=major&&lifted&&x<edge&&Math.abs(y-h/2)<90?Math.max(0,x+dx-edge):0
      x-=shift
      item.style.setProperty('--pointer',shift+'px')
      item.style.left=x+'px';item.style.top=y+'px'
      const blocked=x<dx||x>w-dx||y<dy+40||y>h-dy-47||
        (x+dx>edge+.01&&Math.abs(y-h/2)<(h<410?61:88))||(epoch.id==='later'&&y>h-109&&Math.abs(x-w/2)<130)||
        (epoch.id==='gap'&&y<dy+82&&x<284)||(x-dx<85&&y>h-54)
      if(blocked||rects.some(([a,b,c,d],i)=>(i<controlCount||!major)&&Math.abs(x-a)<dx+c&&Math.abs(y-b)<dy+d)){
        item.hidden=true
      }else rects.push([x,y,dx,dy])
    }
    map.dataset.ready=String(!loading&&(!show||view.ready))
  }
  function anchor(id:Exclude<Feature,'setting'>){
    const geo=drawings[id].geometry
    if('outside' in geo&&(epoch.shape==='works'||epoch.shape==='later'))return geo.outside
    return geo.label
  }
  function markers(){
    // Lay out the selected pin first. On small displays the selector retains every omitted label.
    const priorities:Feature[]=[focus,'bank','span','streets','islet','bend','remnant','branch','fork','fill','sand','fields','tan','seong']
    const marks=[...new Set(priorities)].flatMap(id=>{
      if(!active.has(id)||id==='setting')return []
      const [x,z]=anchor(id)
      const chosen=id===focus,water=['branch','remnant','fork','bend','tan','seong'].includes(id)
      const label=id==='bank'&&epoch.id==='before'?'물막이 전':id==='bank'&&epoch.id==='after'?'물막이 직후':id==='islet'&&epoch.id==='after'?'옛 잠실섬':title(id)
      return [`<button class="r-pin${water?' water':''}" data-spot="${id}" data-x="${x}" data-z="${z}" aria-pressed="${chosen}">${chosen?icon('pin',15):''}${label}</button>`]
    })
    if(active.has('setting'))for(const [name,x,z] of frame.places){
      marks.push(`<span class="r-place" data-spot="" data-x="${x}" data-z="${z}">${name}</span>`)
    }
    pins.innerHTML=marks.join('')
  }
  function claim(id:string){
    const r=records.get(id)!
    return `<div class="r-fact"><div class="row"><h3>${title(id)}</h3>${badge(r.evidence_status)}</div>
      <p>${escape(r.notes)}</p>
      <div class="r-evidence">${[['위치',r.position],['높이',r.elevation],['시기',r.timing]].map(([key,k])=>`<span>${key} <b>${evidence[k as keyof typeof evidence][0]}</b></span>`).join('')}</div>
      <small>근거 강도 ${Math.round(100*r.confidence)} / 100 · 편집 판단</small></div>`
  }
  function selection(){
    get('.r-selection').hidden=!active.size
    chooser.value=focus
    cmd('locate').disabled=focus==='setting'
    if(!active.size){get('.r-source').replaceChildren();return}
    get('.r-source').innerHTML=`${claim(focus)}${reading(records.get(focus)!.source_ids,epoch.id==='gap'?'1972년 참고도의 근거':'이 지형의 근거')}`
  }
  function select(id:Feature){
    if(!active.has(id))return
    focus=id
    selection();markers();project()
    scroller.scrollTop=get('.r-selection').offsetTop-6
  }
  function content(){
    get('.r-current').innerHTML=`<b>${epoch.era}</b> ${epoch.date}`
    get('.r-intro').innerHTML=options.hidden?'':`<h2>${epoch.title}</h2><p>${epoch.notes}</p>`
    const events=epoch.events.map(id=>records.get(id)!)
    if(!options.hidden)get('.r-intro').innerHTML+=`<div class="r-jump">${badge(epoch.evidence_status)}<button data-cmd="history">시기별 기록 ${events.length}건 ${icon('down',15)}</button></div>`
    get('.r-history').innerHTML=`<h3>${epoch.era}년의 기록과 전후 맥락</h3>${events.map(r=>`<section>
      <div class="row"><b>${r.era}</b>${badge(r.evidence_status)}</div><h4>${escape(r.title)}</h4><p>${escape(r.notes)}</p>
      ${reading(r.source_ids,'기록 열기')}</section>`).join('')}
      ${options.hidden?'':reading(epoch.source_ids,'시점 해설의 근거')}`
    if(options.hidden&&epoch.id==='gap')get('.r-intro').innerHTML='<p>1973년 현황 미확인 · 1972년 참고도는 숨겼습니다.</p>'
    const paper=get('.r-comparison')
    paper.hidden=!compare
    if(compare){
      paper.dataset.mode=comparison.mode
      paper.innerHTML=`<div class="row"><h3>1975년 3단지 계획</h3>${badge('inferred')}</div>
        ${options.hidden?'':mapFigure('figure').replaceAll('paper-figure','river-paper')}
        <p>두 도식의 좌표와 축척은 서로 다릅니다. 기준점이 없어 경계 중첩과 거리·면적 비교는 제공하지 않습니다.</p>
        <p>도로와 지명으로 추정한 별도 위치 지도에서 두 물길 가설을 비교할 수 있습니다.</p>
        ${siteLink()}
        ${reading(['plan75','grid75'],'두 도식의 출처')}`
    }else paper.replaceChildren()
  }
  function refresh(){
    active=visible(epoch,options)
    if(!active.has(focus))focus=active.has(epoch.focus)?epoch.focus:[...active].find(id=>id!=='setting')??'setting'
    map.dataset.shape=epoch.shape
    map.dataset.ready='false'
    for(const node of modal.querySelectorAll<HTMLButtonElement>('[data-stage]'))node.setAttribute('aria-pressed',String(node.dataset.stage===epoch.id))
    get('.r-gap').hidden=epoch.id!=='gap'
    get('.r-coast').hidden=epoch.id!=='later'||options.hidden
    cmd('surface').setAttribute('aria-pressed',String(options.surface))
    cmd('plan').setAttribute('aria-pressed',String(options.plan))
    cmd('compare').setAttribute('aria-pressed',String(compare))
    const legend=get('.r-layers')
    legend.hidden=!active.has('setting')
    legend.innerHTML=layers.filter(l=>l.ids.some(id=>stageFeatures(epoch).includes(id))).map(l=>
      `<button data-layer="${l.key}" aria-pressed="${!options.off.has(l.key)}"><i style="--key:${l.color}"></i>${l.name}</button>`).join('')
    chooser.innerHTML=[...active].map(id=>`<option value="${id}">${title(id)}</option>`).join('')
    markers();selection();content()
    scroller.scrollTop=0
    view.set(epoch.shape,active)
  }
  function go(index:number){
    epoch=epochs[index];focus=epoch.focus
    refresh()
  }
  chooser.onchange=()=>select(chooser.value as Feature)
  get<HTMLInputElement>('#river-hide').onchange=e=>{
    options.hidden=(e.target as HTMLInputElement).checked
    refresh()
  }
  modal.onclick=e=>{
    const node=(e.target as Element).closest('button')
    if(!node)return
    if(node.dataset.action==='site'){modal.close('site');return}
    const {stage,spot,cmd:key,layer}=node.dataset
    if(stage){go(epochs.findIndex(t=>t.id===stage));return}
    if(spot){select(spot as Feature);get<HTMLButtonElement>(`[data-spot="${spot}"]`)?.focus({preventScroll:true});return}
    if(layer){
      if(options.off.has(layer))options.off.delete(layer);else options.off.add(layer)
      refresh();get(`[data-layer="${layer}"]`)?.focus({preventScroll:true});return
    }
    switch(key){
      case 'history':
        get('.r-history').focus({preventScroll:true})
        scroller.scrollTop=get('.r-history').offsetTop-10
        return
      case 'names':names=!names;project();return
      case 'locate':if(focus!=='setting')view.focus(anchor(focus));return
      case 'close':modal.close();return
      case 'return':modal.close('return');return
      case 'compare':compare=!compare;break
      case 'surface':options.surface=!options.surface;break
      case 'plan':options.plan=!options.plan;if(options.plan)focus='streets';break
      default:if(key)view.control(key);return
    }
    refresh()
  }
  modal.onkeydown=e=>{
    if(!(e.target as HTMLElement).dataset.stage||!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    go((epochs.indexOf(epoch)+(e.key==='ArrowLeft'?-1:1)+epochs.length)%epochs.length)
    get(`[data-stage="${epoch.id}"]`).focus({preventScroll:true})
  }
  modal.onclose=()=>{
    view.dispose();modal.remove()
    if(modal.returnValue==='return')onReturn()
    if(modal.returnValue==='site')onSite()
  }
  modal.showModal()
  refresh()
  get('[data-stage=spring]').focus({preventScroll:true})
}
