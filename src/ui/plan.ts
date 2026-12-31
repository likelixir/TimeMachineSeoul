import {badge} from './evidence'
import {blocks,bySource,label,numbered,plan,routes,typeName,region} from '../records'
import {readSize,validSize,fileLimit} from './image-size'
import {fitAlignment,type Alignment} from '../alignment'
import type {Building,XY} from '../types'
import type {FrameInfo} from '../scene/controller'
import {el,escape,external,icon,iconButton} from './icons'

const t=plan.transform
const area=(points:XY[])=>points.map(([x,y])=>x+','+y).join(' ')
const sheet=[-t.origin[0],-t.origin[1],...t.imageSize].map(v=>v*t.metersPerPixel)
const focus=[-373,-345,740,650], neighbors=[-1144,-1000,1866,1354]
export function mapFigure(format:'mini'|'figure'|'large'='large'){
  const full=format==='large',mini=format==='mini'
  const mapId='paper-'+format
  const view=mini?[-422,-354,835,676]:focus
  const buildings=blocks.map(b=>{
    const {x,z,width,depth,angle}=b.geometry
    const key=b.kind==='residential'?b.type===15?'small':'long':b.kind
    return `<rect class="foot ${key}" data-shape="${b.id}" x="${-width/2}" y="${-depth/2}" width="${width}" height="${depth}"
      transform="translate(${x},${z}) rotate(${angle})" ${full?`data-bid="${b.id}"`:''}><title>${escape(label(b))} · ${escape(typeName(b))}</title></rect>`
  }).join('')
  const regions=plan.areas.map(a=>{
    const pts=a.geometry.points
    const x=pts.reduce((n,p)=>n+p[0],0)/pts.length
    const y=pts.reduce((n,p)=>n+p[1],0)/pts.length
    return `<g class="region ${a.kind}" ${full?`data-area="${a.id}"`:''}><polygon points="${area(pts)}"/>
      <text x="${x}" y="${y}" text-anchor="middle">${a.kind==='school'?'학교 후보':a.name}</text></g>`
  }).join('')
  const road=(extra:number)=>
    plan.roads.map(r=>`<polyline class="${r.role}" points="${area(r.geometry.points)}" stroke-width="${r.geometry.width+extra}"/>`).join('')
  const anchors=t.anchors.map((a,i)=>`<g transform="translate(${a.world})"><circle r="13"/><text y="6">${i+1}</text><title>${a.name}</title></g>`).join('')
  const stops=full?plan.facilities.filter(b=>b.kind!=='coal').map(b=>`<g class="shop-dot" data-bid="${b.id}" transform="translate(${b.geometry.x+(b.kind==='rice'?3:0)},${b.geometry.z})">
    ${b.kind==='mall'?'<circle r="14"/><circle r="4"/>':
      `<path transform="rotate(${b.geometry.angle})" d="M0 -13a13 13 0 1 0 0 26Z" data-bid="${b.id}"/>
       <path transform="rotate(${b.geometry.angle})" d="M0 -13a13 13 0 1 1 0 26Z" class="fuel-half" data-bid="${b.id.replace('rice','coal')}"/>`}
    <title>${b.kind==='mall'?'종합상가':'쌀점과 연탄점'} · 자리 추정</title></g>`).join(''):''
  return `<svg class="paper ${format}" viewBox="${view.join(' ')}" role="img" aria-label="1975년 계획에 근거해 그린 3단지 추정 배치도" preserveAspectRatio="xMidYMid ${mini?'slice':'meet'}">
    <defs>
      <pattern id="${mapId}-line" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(33)"><path d="M0 0V14" stroke="#b6a985" stroke-width="2"/></pattern>
      <pattern id="${mapId}-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#b4a583" stroke-width=".9"/></pattern>
    </defs>
    <g class="map-ink">
      <rect x="-2200" y="-1800" width="3800" height="3130" fill="url(#${mapId}-grid)" opacity=".48"/>
      <g fill="url(#${mapId}-line)">${regions}</g>
      <polygon class="boundary" points="${area(plan.boundary)}"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round" class="roads"><g class="edge">${road(2.7)}</g><g class="axis">${road(0)}</g></g>
      <g class="all-blocks">${buildings}</g>
      ${full?numbered.map(b=>`<text x="${b.geometry.x}" y="${b.geometry.z-10}" class="map-text" text-anchor="middle">${b.number}</text>`).join(''):''}
      <g class="map-stops">${stops}</g>
      <text class="map-text" x="-34" y="-124" text-anchor="middle">종합상가</text>
      <text class="map-text edge-text" transform="translate(319,134)">4단지</text>
      <text class="map-text edge-text" transform="translate(-125,-372)">2단지</text>
      <text class="map-text road-text" transform="translate(-133,-289) rotate(-1.5)" text-anchor="middle">동 서 간 선 도 로</text>
      <polygon class="border-line" points="${area(plan.boundary)}"/>
    </g>
    ${full?`<g class="anchor-points" visibility="hidden">${anchors}</g><g class="picked-points" pointer-events="none"></g>`:''}
    <polyline class="walk-line" fill="none"/>
    <g class="viewer-mark">
      <path d="M0 0 -59 -114 Q0 -138 59 -114Z" fill="#ac4427" opacity=".18"/>
      <circle r="${mini?31:17}" fill="#fffdf3" stroke="#b6492e" stroke-width="2"/>
      <path d="M0 -13 10 10 0 6 -10 10Z" fill="#bd4728" transform="scale(${mini?2:1})"/>
    </g>
  </svg>`
}

export function updateMap(view:Element,frame:FrameInfo,point:XY){
  const marker=view.querySelector('.viewer-mark')!
  marker.setAttribute('transform',`translate(${point[0]},${point[1]}) rotate(${frame.yaw*180/Math.PI})`)
  const route=frame.route&&routes.find(r=>r.id===frame.route)
  const line=view.querySelector('.walk-line')!
  line.setAttribute('points',route?area(route.geometry.path):'')
  const label=view.querySelector('.view-label')
  if(label)label.textContent=frame.mode==='walk'?'내 위치':'조감도 중심'
  const next=frame.selected&&view.querySelector(`[data-shape="${frame.selected}"]`)
  for(const b of view.querySelectorAll('.chosen'))if(b!==next)b.classList.remove('chosen')
  if(next)next.classList.add('chosen')
  const group=frame.selected&&plan.buildings.find(b=>b.id===frame.selected)?.group
  if(view.getAttribute('data-highlighted')!==(group||'')){
    view.setAttribute('data-highlighted',group||'')
    for(const node of view.querySelectorAll('.focus-group'))node.classList.remove('focus-group')
    if(group)for(const b of plan.buildings)if(b.group===group)view.querySelector('[data-shape="'+b.id+'"]')?.classList.add('focus-group')
  }
}

export const siteLink=()=>`<button class="site-link" data-action="site">${icon('layers',19)}3단지와 옛 송파강 <small>위치 추정</small>${icon('right',17)}</button>`
export function mapMarkup(){
  return `<div class="map-content">
    <div class="row map-title"><span class="short-label">1975 · 자체 제작 도식</span>
    <button data-action="overview" class="link-button">${icon('layers',16)}3D 전체 보기</button></div>
    <section id="survey" hidden>
      <div aria-live="polite"><b id="survey-step"></b><strong id="survey-target"></strong><p id="survey-explain"></p></div>
      <div class="survey-tools">
        <button data-action="survey-full" class="ghost">도판 전체</button>
        <button data-action="survey-back" class="ghost">이전 점</button>
        <button data-action="survey-stop" class="ghost">취소</button>
      </div>
    </section>
    <div class="map-box">
      ${mapFigure()}
      <div class="map-tools">${iconButton('map-plus','plus','도식 확대',17)}${iconButton('map-minus','minus','도식 축소',17)}${iconButton('map-fit','locate','3단지 맞춤',18)}</div>
      <button data-action="neighbors" class="neighbor-btn">1~4단지 보기</button>
      <span class="map-scale">약 100 m</span>
    </div>
    <div class="swatches"><span>15평형</span><span>17평형</span><span>생활시설</span><span>${icon('direction',15)}<b class="view-label">조감도 중심</b></span></div>
    ${siteLink()}
    <label class="find-place"><span>장소 찾기</span><select id="place-list" aria-label="주거열 또는 생활시설 선택"><option value="">주거열 · 생활시설</option>
      <optgroup label="주거동 묶음">${plan.clusters.map(c=>`<option value="row-${c.group}">${c.group} · ${c.name}</option>`).join('')}</optgroup>
      ${numbered.length?`<optgroup label="동 번호 확인">${numbered.map(b=>`<option value="${b.id}">${label(b)}</option>`).join('')}</optgroup>`:''}
      <optgroup label="생활시설">${plan.facilities.map(f=>`<option value="${f.id}">${label(f)}${f.group==='M'?'':' · 후보 '+f.group?.slice(1)}</option>`).join('')}</optgroup>
    </select></label>
    <div id="map-selected"></div>
    <details class="inset" id="original" open><summary>원본 배치도 대조${icon('down',17)}</summary>
      <p>서울기록원 원도를 새 창에서 열거나 이용 권한이 있는 전체 도판을 겹쳐 볼 수 있습니다. 파일은 이 기기에서만 열립니다. JPG·PNG·WebP, 40MiB·2,400만 화소 이하, 한 변은 최대 12,288px입니다.</p>
      <div class="group-links">${external(bySource.get('plan75')!.url,'원본 열기','ghost')}
        <button data-action="map-load" class="primary">${icon('upload',17)}<span id="load-text">내 원도 겹치기</span></button></div>
      <input id="map-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>
      <div id="map-adjust" hidden>
        <div class="row"><label for="overlay">도식 농도</label><input id="overlay" type="range" min="0" max="100" step="5" value="65"><output for="overlay" id="density">65%</output></div>
        <button class="register-start" data-action="survey-start">${icon('locate',17)}기준점 네 곳으로 맞추기</button>
        <output id="fit-result" aria-live="polite" hidden></output>
        <label class="check"><input id="alignment" type="checkbox"> 원도만 이동·확대해서 맞추기</label>
        <div class="row small"><button data-action="sheet-fit" class="link-button">원도 위치 초기화</button>
        <button data-action="remove-sheet" class="link-button">원도 닫기</button></div>
      </div>
      <div role="status" id="map-result"></div>
    </details>
    <details class="inset" id="datum"><summary>기준점과 축척의 한계${icon('down',17)}</summary>
      <p>여백을 포함한 전체 도판을 ${t.imageSize.map(n=>n.toLocaleString('ko')).join(' × ')}칸으로 맞추고 (${t.origin.join(', ')})을 원점으로 잡았습니다. 원도 화소나 진북 기준 좌표와는 다릅니다.</p>
      <p class="formula">x = ${t.metersPerPixel} × (u − ${t.origin[0]})　 z = ${t.metersPerPixel} × (v − ${t.origin[1]})</p>
      <p>계획 범위 ${plan.inventory.areaPyeong.toLocaleString('ko')}평과 외곽선을 같은 영역으로 가정해 한 칸을 약 ${t.metersPerPixel}m로 잡았습니다. 현대 등기 면적과 직접 비교할 수 없습니다.</p>
      <ol>${t.anchors.map(a=>`<li>${a.name} <b>(${a.uv.join(', ')})</b></li>`).join('')}</ol>
      <p>도면 안의 기준점입니다. 오차 범위를 측량하지 못했습니다. 판독이 3칸만 달라도 모형에서는 약 ${Number((3*t.metersPerPixel).toFixed(2))}m가 달라집니다.</p>
    </details>
  </div>`
}
export function mapSelection(b?:Building,open=false) {
  if(!b)return `<p class="map-help">도식에서 건물을 고르면 3D로 이동합니다. 동 번호는 ${plan.buildings.length}개 중 ${numbered.length}개를 확인했습니다. 평형과 자리는 묶음별 추정입니다.</p>`
  const residential=b.kind==='residential'
  const members=residential?plan.buildings.filter(o=>o.group===b.group):[]
  const name=(item:Building)=>item.id.replace(/^unknown-/,'')
  const p=b.pixels,g=b.geometry
  const num=(x:number)=>Number(x.toFixed(2))
  const status=residential?(b.type+'평형'+(b.typeStatus==='verified'?'':b.typeStatus==='illustrative'?' 예시':' 추정')):'생활시설'
  const tag=residential?'모형 '+escape(name(b))+' · '+(b.number===null?'동 번호 미확인':label(b)):'모형 위치와 크기'
  return `<section class="pick-card">
    <div class="row map-choice"><strong>${label(b)} · ${status}</strong><button class="link-button" data-action="profile">기록 보기${icon('right',15)}</button></div>
    <details id="footprint" class="inset" ${open?'open':''}>
      <summary>${badge(b.evidence_status)} ${tag}${icon('down',17)}</summary>
      ${members.length?`<label class="find-place"><span>같은 묶음</span>
        <select id="compare-block">${members.map(m=>`<option value="${m.id}" ${b.id===m.id?'selected':''}>모형 ${escape(name(m))} · ${m.number===null?'번호 미확인':label(m)}</option>`).join('')}</select>
      </label>`:''}
      <dl class="position-ledger">
        ${p?`<dt>도식 중심 (u, v)</dt><dd>(${p.u}, ${p.v})칸</dd>`:''}
        <dt>3D 중심 (x, z)</dt><dd>(${num(g.x)}, ${num(g.z)}) m</dd>
        <dt>가로 × 깊이</dt><dd>${num(g.width)} × ${num(g.depth)} m</dd>
        <dt>도판 오른쪽 기준</dt><dd>${num(g.angle)}° · 시계 방향이 +</dd>
      </dl>
      <p>${escape(b.notes)}</p>
      <p class="map-caution">${residential?'영문과 숫자는 모형 식별자입니다. ':''}수치는 보행용 모형에서 잰 값이며 실제 위치와 치수는 다를 수 있습니다.</p>
      ${b.candidateNumber?`<button class="link-button" data-action="photo-96">${icon('camera',16)}1996년 ${b.candidateNumber}동 사진과 비교${icon('right',15)}</button>`:''}
    </details>
  </section>`
}

export function regionalInfo(id=''){
  const a=plan.areas.find(a=>a.id===id)
  const records=Object.entries(region.units).map(([key,n])=>
    `<button data-district="${key}" aria-pressed="${key===id}"><b>${key.at(-1)}단지</b>${n.toLocaleString('ko')}호</button>`).join('')
  return `<div class="area-read">
    <div class="row"><strong>${region.countYear}년 당시 주택 수</strong>${external(bySource.get(region.countSource)!.url,'송파구의회','source-link',14)}</div>
    <div class="area-cards">${records}</div>
    <p>${a?`<strong>${escape(a.name)}</strong> ${a.kind==='school'?'용도 미확인 · ':''}${escape(a.notes)}`:id==='district-3'?'3단지에만 주거동을 묶음 단위로 표현했습니다. 개별 동 번호는 확인되지 않았습니다.':escape(region.notes)}</p>
    ${a?.kind==='school'?`<p><strong>1977년 잠실 일대</strong> 당시 기사에는 잠일·신천 국민학교와 중학교 한 곳이 나옵니다. 지도 위 후보 위치와 학교 이름은 아직 연결할 수 없습니다. ${external(bySource.get('press77')!.url,'매일경제 기사','source-link',13)}</p>`:''}
    </div>`
}

type Vec=number[]
const bounded=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
/** Object URLs are local to the tab. Files never reach a server or persistent storage. */
export class PlanViewer {
  private url=''
  private frame=[...focus]
  private bounds=[...sheet]
  private ink=65
  private nextImage=0
  private movingSheet=false
  private wide=false
  get neighbors(){return this.wide}
  private anchorOpen=false
  private picks?:XY[]
  private savedFrame:number[]=[]
  private alignment?:Alignment
  private warning=''
  get marking(){return !!this.picks}
  private svg!:SVGSVGElement
  private root!:HTMLElement
  private image?:SVGImageElement
  private observer?:ResizeObserver
  private pointers=new Map<number,XY>()
  private down?:XY
  private dragged=false
  private distance=0
  private choose:(id:string)=>void
  private area:(id:string)=>void
  constructor(choose:(id:string)=>void,area:(id:string)=>void){
    this.choose=choose;this.area=area
    window.addEventListener('pagehide',e=>{if(!e.persisted)this.revoke()})
  }
  private revoke(){
    if(this.url)URL.revokeObjectURL(this.url)
    this.url=''
  }
  detach(){
    this.nextImage++
    if(this.picks)this.finishMarking(false)
    if(this.wide){this.frame=[...focus];this.wide=false}
    this.observer?.disconnect()
    this.pointers.clear()
    this.movingSheet=false
  }
  attach(root:HTMLElement){
    this.root=root
    const svg=this.svg=root.querySelector('svg.paper')!
    this.image=undefined
    this.observer=new ResizeObserver(()=>this.refresh())
    this.observer.observe(svg)
    const choice=el<HTMLSelectElement>('#place-list',root)
    choice.onchange=()=>{
      const value=choice.value
      if(value.startsWith('row-')){
        const block=plan.buildings.find(b=>b.group===value.slice(4))
        if(block)this.choose(block.id)
      }else if(value)this.choose(value)
    }
    el('#map-selected',root).onchange=e=>{
      const item=e.target
      if(item instanceof HTMLSelectElement&&item.id==='compare-block')this.choose(item.value)
    }
    const field=el<HTMLInputElement>('#map-file')
    field.onchange=()=>{
      if(field.files?.length)this.load(field.files[0])
      field.value=''
    }
    const slide=el<HTMLInputElement>('#overlay')
    slide.value=String(this.ink)
    slide.oninput=()=>{this.ink=Number(slide.value);this.refresh()}
    const box=el<HTMLInputElement>('#alignment')
    box.onchange=()=>{this.movingSheet=box.checked;this.refresh()}
    const datum=el<HTMLDetailsElement>('#datum')
    datum.open=this.anchorOpen
    datum.ontoggle=()=>{this.anchorOpen=datum.open;this.refresh()}
    const pos=(x:number,y:number)=>{
      const p=svg.createSVGPoint()
      p.x=x;p.y=y
      return p.matrixTransform(svg.getScreenCTM()!.inverse())
    }
    svg.addEventListener('wheel',event=>{
      event.preventDefault()
      const {x,y}=pos(event.clientX,event.clientY)
      this.zoom(event.deltaY<0?.83:1.2,x,y)
    },{passive:false})
    svg.onpointerdown=e=>{
      if(e.button!==0)return
      this.pointers.set(e.pointerId,[e.clientX,e.clientY])
      this.dragged=this.pointers.size>1
      this.down=[e.clientX,e.clientY]
      this.distance=0
      svg.setPointerCapture(e.pointerId)
    }
    svg.onpointermove=e=>{
      const prior=this.pointers.get(e.pointerId)
      if(!prior||!this.down)return
      if(!this.dragged&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<4)return
      this.dragged=true
      const a=pos(...prior),b=pos(e.clientX,e.clientY)
      this.pointers.set(e.pointerId,[e.clientX,e.clientY])
      const target=this.movingSheet?this.bounds:this.frame
      const factor=(this.movingSheet?1:-1)/this.pointers.size
      target[0]+=(b.x-a.x)*factor;target[1]+=(b.y-a.y)*factor
      if(this.pointers.size===2){
        const [p,q]=[...this.pointers.values()]
        const d=Math.hypot(p[0]-q[0],p[1]-q[1])
        const mid=pos((p[0]+q[0])/2,(p[1]+q[1])/2)
        if(this.distance&&d>4)this.zoom(this.distance/d,mid.x,mid.y)
        this.distance=d
      }
      this.refresh()
    }
    svg.onpointerup=e=>{
      if(!this.dragged&&this.picks&&this.pointers.has(e.pointerId)){
        const {x,y}=pos(e.clientX,e.clientY)
        this.capture([x,y])
      }else if(!this.dragged&&!this.movingSheet&&this.pointers.has(e.pointerId)){
        const hit=document.elementFromPoint(e.clientX,e.clientY)
        const target=hit?.closest<SVGElement>('[data-bid],[data-area]')
        if(target?.dataset.bid)this.choose(target.dataset.bid)
        if(target?.dataset.area)this.area(target.dataset.area)
      }
      this.pointers.delete(e.pointerId)
    }
    svg.onpointercancel=svg.onlostpointercapture=e=>{this.pointers.delete(e.pointerId)}
    svg.onkeydown=e=>{
      if(!this.picks)return
      const delta=e.shiftKey?15:1
      const [x,y,w,h]=this.frame
      switch(e.code){
        case 'ArrowLeft':this.frame[0]-=delta;break
        case 'ArrowRight':this.frame[0]+=delta;break
        case 'ArrowUp':this.frame[1]-=delta;break
        case 'ArrowDown':this.frame[1]+=delta;break
        case 'NumpadAdd':case 'Equal':this.zoom(.8);break
        case 'NumpadSubtract':case 'Minus':this.zoom(1.25);break
        case 'Enter':case 'Space':this.capture([x+w*.5,y+h*.5]);break
        default:return
      }
      e.stopPropagation();e.preventDefault()
      this.refresh()
    }
    this.refresh()
  }
  private refresh(){
    if(!this.svg?.isConnected)return
    this.frame[0]=bounded(this.frame[0],-2070-this.frame[2]*.75,1260-this.frame[2]*.25)
    this.frame[1]=bounded(this.frame[1],-1550-this.frame[3]*.75,750-this.frame[3]*.25)
    if(this.url&&!this.image){
      const image=this.image=document.createElementNS('http://www.w3.org/2000/svg','image')
      image.setAttribute('preserveAspectRatio','none')
      image.setAttribute('pointer-events','none')
      this.svg.insertBefore(image,this.svg.querySelector('.map-ink'))
    }
    if(this.image){
      if(this.url){
        if(this.image.getAttribute('href')!==this.url)this.image.setAttribute('href',this.url)
        for(const [i,k] of ['x','y','width','height'].entries())this.image.setAttribute(k,String(this.bounds[i]))
        if(!this.picks&&this.alignment)this.image.setAttribute('transform',this.alignment.matrix)
        else this.image.removeAttribute('transform')
      }else{this.image.remove();this.image=undefined}
    }
    this.svg.classList.toggle('tracing',!!this.url)
    this.svg.setAttribute('viewBox',this.frame.join(' '))
    this.svg.querySelector('.map-ink')!.setAttribute('opacity',this.picks?'.16':this.url?String(this.ink/100):'1')
    this.svg.querySelector('.anchor-points')!.setAttribute('visibility',this.anchorOpen||this.movingSheet||this.picks?'visible':'hidden')
    this.refreshControlPoints()
    el('#map-adjust',this.root).hidden=!this.url
    el('#density',this.root).textContent=this.ink+'%'
    el('#load-text',this.root).textContent=this.url?'원도 바꾸기':'내 원도 겹치기'
    el('.neighbor-btn',this.root).textContent=this.wide?'3단지 보기':'1~4단지 보기'
    const width=this.svg.getScreenCTM()?.a??1
    const m=width>1.4?25:width<.28?250:100
    const scale=el('.map-scale',this.root)
    scale.style.width=m*width+'px';scale.textContent='약 '+m+' m'
  }
  private capture(point:XY){
    if(!this.picks)return
    const [x,y,w,h]=this.bounds
    if(point[0]<x||point[0]>x+w||point[1]<y||point[1]>y+h){
      this.warning='이미지 바깥입니다. 도판 위를 선택하세요.'
      this.refresh();return
    }
    if(this.picks.some(p=>Math.hypot(p[0]-point[0],p[1]-point[1])<1.2)){
      this.warning='이미 찍은 점과 겹칩니다. 위치를 다시 확인하세요.'
      this.refresh();return
    }
    this.warning=''
    this.picks.push(point)
    if(this.picks.length===4){
      try{
        this.alignment=fitAlignment(this.picks,t.anchors.map(a=>a.world))
        this.finishMarking(true)
      }catch(error){
        this.picks=[]
        this.warning=error instanceof Error?error.message:'다시 시도하세요.'
      }
    }
    this.refresh()
  }
  private finishMarking(applied:boolean){
    this.picks=undefined
    this.frame=applied?[...focus]:this.savedFrame
    this.warning=''
    this.root.closest('#panel')?.classList.remove('calibrating')
    this.svg.removeAttribute('tabindex')
    this.refresh()
    if(applied){
      this.root.scrollTop=0
      el('#map-result',this.root).textContent='기준점 맞춤을 적용했습니다. 도식 농도를 조절해 비교하세요.'
    }
  }
  private refreshControlPoints(){
    const picks=this.picks,f=this.alignment
    el('#survey',this.root).hidden=!picks
    if(picks){
      const n=picks.length
      el('#survey-step',this.root).textContent=`${n+1} / 4${n===3?' · 검산점':''}`
      el('#survey-target',this.root).textContent=t.anchors[n].name
      el('#survey-explain',this.root).textContent=this.warning||'원도에서 해당 지점을 누르세요. 두 손가락이나 휠로 확대할 수 있습니다. 키보드는 방향키로 십자선을 맞춘 뒤 Enter를 누르세요.'
      el<HTMLButtonElement>('[data-action=survey-back]',this.root).disabled=!n
      this.svg.querySelectorAll('.anchor-points g').forEach((g,i)=>g.classList.toggle('pending',i===n))
    }
    const active=f&&!picks
    const stamp=el('#fit-result',this.root)
    stamp.hidden=!active
    if(active){
      stamp.innerHTML=`<b>축척 보정 ${f.scale.toFixed(3)}배 · 회전 ${(Math.abs(f.angle)<.05?0:f.angle).toFixed(1)}°</b>
        <span>1~3번 평균제곱근 오차 ${f.rms.toFixed(1)}m · 4번 차이 ${f.check.toFixed(1)}m</span>
        <span>도식과 맞춘 모형 안의 차이입니다. 실제 지상 오차는 알 수 없습니다.</span>`
    }
    el<HTMLInputElement>('#alignment',this.root).closest<HTMLElement>('label')!.hidden=!!active
    el('[data-action=survey-start]',this.root).setAttribute('aria-pressed',String(!!active))
    const set=picks||f?.points||[]
    const marks=this.svg.querySelector('.picked-points')!
    const unit=this.frame[2]/740
    marks.innerHTML=set.map(([x,y],i)=>{
      const [u,v]=t.anchors[i].world
      return `<path d="M${x},${y} L${u},${v}" stroke="#9d361a" stroke-width="${unit*1.3}" stroke-dasharray="${unit*4} ${unit*3}"/>
      <g transform="translate(${x},${y}) scale(${unit})"><circle r="7" fill="#fcfaf1aa" stroke="#a73b1d" stroke-width="2"/><path d="M0,-11 V11 M-11,0 H11" stroke="#a73b1d" stroke-width="2"/></g>`
    }).join('')
  }
  private async load(file:File){
    const count=++this.nextImage
    const result=el('#map-result',this.root)
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>fileLimit){
      result.textContent='40MiB 이하의 JPG, PNG, WebP를 선택하세요.'
      return
    }
    let url=''
    try{
      const buffer=await file.slice(0,1024*1024).arrayBuffer()
      if(count!==this.nextImage)return
      const size=readSize(new Uint8Array(buffer),file.type)
      if(!size)throw Error('Unsupported header')
      if(!validSize(...size)){
        result.textContent='이미지가 너무 큽니다. 총 2,400만 화소 이하, 한 변 최대 12,288px인 도판을 선택하세요.'
        return
      }
      url=URL.createObjectURL(file)
      const preview=new Image()
      preview.src=url
      await preview.decode()
      if(count!==this.nextImage)return
      if(!validSize(preview.naturalWidth,preview.naturalHeight))throw Error('Invalid dimensions')
      this.revoke()
      this.alignment=undefined
      this.url=url
      this.bounds=[...sheet]
      const hadRegion=this.wide
      this.movingSheet=false
      el<HTMLInputElement>('#alignment',this.root).checked=false
      this.reset()
      if(hadRegion)this.area('reset')
      result.textContent=`${preview.naturalWidth} × ${preview.naturalHeight} · 자동으로 맞춘 위치는 기준점으로 확인하세요.`
    }catch{
      if(count===this.nextImage)result.textContent='이미지를 열 수 없습니다. 파일을 확인하세요.'
    }finally{
      if(url&&this.url!==url)URL.revokeObjectURL(url)
    }
  }
  private zoom(factor:number,x?:number,y?:number){
    const target:Vec=this.movingSheet?this.bounds:this.frame
    const cx=x??this.frame[0]+this.frame[2]/2,cy=y??this.frame[1]+this.frame[3]/2
    const f=bounded(target[2]*(this.movingSheet?1/factor:factor),this.movingSheet?180:114,this.movingSheet?14000:3500)/target[2]
    target[0]=cx+(target[0]-cx)*f;target[1]=cy+(target[1]-cy)*f
    target[2]*=f;target[3]*=f
    this.refresh()
  }
  private reset(wide=false){this.wide=wide;this.frame=wide?[...neighbors]:[...focus];this.refresh()}
  action(key:string){
    switch(key){
      case 'map-load':el<HTMLInputElement>('#map-file',this.root).click();break
      case 'map-plus':this.zoom(.78);break
      case 'map-minus':this.zoom(1/.78);break
      case 'map-fit':this.reset();break
      case 'neighbors':this.reset(!this.wide);break
      case 'survey-start':
        if(!this.url)break
        if(this.wide){this.reset();this.area('reset')}
        this.savedFrame=[...this.frame]
        this.picks=[];this.warning='';this.movingSheet=false
        this.frame=[...focus]
        el<HTMLInputElement>('#alignment',this.root).checked=false
        this.root.closest('#panel')!.classList.add('calibrating')
        this.svg.setAttribute('tabindex','0')
        this.root.scrollTop=0
        this.refresh()
        this.svg.focus({preventScroll:true})
        break
      case 'survey-full':this.frame=[...this.bounds];this.refresh();this.svg.focus({preventScroll:true});break
      case 'survey-back':this.picks?.pop();this.warning='';this.refresh();this.svg.focus({preventScroll:true});break
      case 'survey-stop':this.finishMarking(false);break
      case 'sheet-fit':
        this.alignment=undefined;this.bounds=[...sheet];this.refresh()
        el('#map-result',this.root).textContent='원도 위치를 초기화했습니다.'
        break
      case 'remove-sheet':
        this.nextImage++;this.revoke();this.alignment=undefined;this.movingSheet=false
        el<HTMLInputElement>('#alignment',this.root).checked=false
        el('#map-result').textContent='메모리에서 원도를 닫았습니다.'
        this.refresh();break
    }
  }
}

