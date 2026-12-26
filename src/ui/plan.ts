import {blocks,bySource,label,plan,routes,typeName,region} from '../records'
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
      <g class="map-stops">${stops}</g>
      <text class="map-text" x="-34" y="-124" text-anchor="middle">종합상가</text>
      <text class="map-text edge-text" transform="translate(319,134)">4단지</text>
      <text class="map-text edge-text" transform="translate(-125,-372)">2단지</text>
      <text class="map-text road-text" transform="translate(-133,-289) rotate(-1.5)" text-anchor="middle">동 서 간 선 도 로</text>
      <polygon class="border-line" points="${area(plan.boundary)}"/>
    </g>
    ${full?`<g class="anchor-points" visibility="hidden">${anchors}</g>`:''}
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

export function mapMarkup(){
  return `<div class="map-content">
    <div class="row map-title"><span class="short-label">1975 · 자체 제작 도식</span>
    <button data-action="overview" class="link-button">${icon('layers',16)}3D 전체 보기</button></div>
    <div class="map-box">
      ${mapFigure()}
      <div class="map-tools">${iconButton('map-plus','plus','도식 확대',17)}${iconButton('map-minus','minus','도식 축소',17)}${iconButton('map-fit','locate','3단지 맞춤',18)}</div>
      <button data-action="neighbors" class="neighbor-btn">1~4단지 보기</button>
      <span class="map-scale">약 100 m</span>
    </div>
    <div class="swatches"><span>15평형</span><span>17평형</span><span>생활시설</span><span>${icon('direction',15)}<b class="view-label">조감도 중심</b></span></div>
    <label class="find-place"><span>장소 찾기</span><select id="place-list" aria-label="주거열 또는 생활시설 선택"><option value="">주거열 · 생활시설</option>
      <optgroup label="주거동 묶음">${plan.clusters.map(c=>`<option value="${plan.buildings.find(b=>b.group===c.group)!.id}">${c.group} · ${c.name}</option>`).join('')}</optgroup>
      <optgroup label="생활시설">${plan.facilities.map(f=>`<option value="${f.id}">${label(f)}${f.group==='M'?'':' · 후보 '+f.group?.slice(1)}</option>`).join('')}</optgroup>
    </select></label>
    <div id="map-selected"></div>
    <details class="inset" id="original" open><summary>원본 배치도 대조${icon('down',17)}</summary>
      <p>서울기록원 원도를 새 창에서 열거나 이용 권한이 있는 전체 도판을 겹쳐 볼 수 있습니다. 파일은 이 기기에서만 열립니다.</p>
      <div class="group-links">${external(bySource.get('plan75')!.url,'원본 열기','ghost')}
        <button data-action="map-load" class="primary">${icon('upload',17)}<span id="load-text">내 원도 겹치기</span></button></div>
      <input id="map-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>
      <div id="map-adjust" hidden>
        <div class="row"><label for="overlay">도식 농도</label><input id="overlay" type="range" min="0" max="100" step="5" value="65"><output for="overlay" id="density">65%</output></div>
        <label class="check"><input id="alignment" type="checkbox"> 원도만 이동·확대해서 맞추기</label>
        <div class="row small"><button data-action="sheet-fit" class="link-button">원도 위치 초기화</button>
        <button data-action="remove-sheet" class="link-button">원도 닫기</button></div>
      </div>
      <div role="status" id="map-result"></div>
    </details>
    <details class="inset" id="datum"><summary>기준점과 축척의 한계${icon('down',17)}</summary>
      <p>여백을 포함한 전체 도판을 1,550 × 1,060칸으로 맞추고 중앙의 (960, 700)을 원점으로 잡았습니다. 원도 화소나 진북 기준 좌표와는 다릅니다.</p>
      <p class="formula">x = 2 × (u − 960)　 z = 2 × (v − 700)</p>
      <p>계획 범위 53,054평과 외곽선을 같은 영역으로 가정해 한 칸을 약 2m로 잡았습니다. 현대 등기 면적과 직접 비교할 수 없습니다.</p>
      <ol>${t.anchors.map(a=>`<li>${a.name} <b>(${a.uv.join(', ')})</b></li>`).join('')}</ol>
      <p>도면 안의 기준점입니다. 오차 범위를 측량하지 못했습니다. 판독이 3칸만 달라도 모형에서는 약 6m가 달라집니다.</p>
    </details>
  </div>`
}
export function mapSelection(b?:Building) {
  return b?`<div class="row map-choice"><strong>${label(b)} · ${b.kind==='residential'?b.type+'평형 가정':'위치 추정'}</strong><button class="link-button" data-action="profile">기록 보기${icon('right',15)}</button></div>`:
  `<p class="map-help">도식에서 건물을 고르면 3D로 이동합니다. 동 번호는 미판독이며 윤곽과 평형은 묶음별 추정입니다.</p>`
}

export function regionalInfo(id=''){
  const a=plan.areas.find(a=>a.id===id)
  const records=Object.entries(region.units).map(([key,n])=>
    `<button data-district="${key}" aria-pressed="${key===id}"><b>${key.at(-1)}단지</b>${n.toLocaleString('ko')}호</button>`).join('')
  return `<div class="area-read">
    <div class="row"><strong>${region.countYear}년 당시 주택 수</strong>${external(bySource.get(region.countSource)!.url,'송파구의회','source-link',14)}</div>
    <div class="area-cards">${records}</div>
    <p>${a?`<strong>${escape(a.name)}</strong> ${a.kind==='school'?'용도 미확인 · ':''}${escape(a.notes)}`:id==='district-3'?'3단지에만 주거동을 묶음 단위로 표현했습니다. 개별 동 번호는 확인되지 않았습니다.':escape(region.notes)}</p>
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
    choice.onchange=()=>{if(choice.value)this.choose(choice.value)}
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
      if(!this.dragged&&!this.movingSheet&&this.pointers.has(e.pointerId)){
        const hit=document.elementFromPoint(e.clientX,e.clientY)
        const target=hit?.closest<SVGElement>('[data-bid],[data-area]')
        if(target?.dataset.bid)this.choose(target.dataset.bid)
        if(target?.dataset.area)this.area(target.dataset.area)
      }
      this.pointers.delete(e.pointerId)
    }
    svg.onpointercancel=svg.onlostpointercapture=e=>{this.pointers.delete(e.pointerId)}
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
      }else{this.image.remove();this.image=undefined}
    }
    this.svg.classList.toggle('tracing',!!this.url)
    this.svg.setAttribute('viewBox',this.frame.join(' '))
    this.svg.querySelector('.map-ink')!.setAttribute('opacity',this.url?String(this.ink/100):'1')
    this.svg.querySelector('.anchor-points')!.setAttribute('visibility',this.anchorOpen||this.movingSheet?'visible':'hidden')
    el('#map-adjust',this.root).hidden=!this.url
    el('#density',this.root).textContent=this.ink+'%'
    el('#load-text',this.root).textContent=this.url?'원도 바꾸기':'내 원도 겹치기'
    el('.neighbor-btn',this.root).textContent=this.wide?'3단지 보기':'1~4단지 보기'
    const width=this.svg.getScreenCTM()?.a??1
    const m=width>1.4?25:width<.28?250:100
    const scale=el('.map-scale',this.root)
    scale.style.width=m*width+'px';scale.textContent='약 '+m+' m'
  }
  private async load(file:File){
    const count=++this.nextImage
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>40*1024*1024){
      el('#map-result',this.root).textContent='40MB 이하의 JPG, PNG, WebP를 선택하세요.'
      return
    }
    const url=URL.createObjectURL(file)
    const preview=new Image()
    preview.src=url
    try{
      await preview.decode()
      if(count!==this.nextImage){URL.revokeObjectURL(url);return}
      this.revoke()
      this.url=url
      this.bounds=[...sheet]
      const hadRegion=this.wide
      this.reset()
      if(hadRegion)this.area('reset')
      if(this.root.isConnected&&this.root.querySelector('#map-result')){
        el('#map-result',this.root).textContent=`${preview.naturalWidth} × ${preview.naturalHeight} · 자동으로 맞춘 위치는 기준점으로 확인하세요.`
      }
    }catch{
      URL.revokeObjectURL(url)
      const out=this.root.querySelector('#map-result')
      if(out)out.textContent='이미지를 열 수 없습니다. 파일을 확인하세요.'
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
      case 'sheet-fit':this.bounds=[...sheet];this.refresh();break
      case 'remove-sheet':
        this.nextImage++;this.revoke();this.movingSheet=false
        el<HTMLInputElement>('#alignment').checked=false
        el('#map-result').textContent='메모리에서 원도를 닫았습니다.'
        this.refresh();break
    }
  }
}

