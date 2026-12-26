import type {StreetItem} from '../scene/objects'
import type {FrameInfo,Museum} from '../scene/controller'
import {badge,reading} from './exhibits'
import {escape,icon} from './icons'

/** Shortcuts for close objects only. The nearest building must not hide the
 * target. The same hit test handles taps on the three-dimensional objects. */
export function itemButtons(target:HTMLElement,scene:Museum,f:FrameInfo,enabled:boolean){
  if(!enabled||f.moving||f.mode!=='walk'||f.playing||f.progress>0){
    target.hidden=true
    return
  }
  const visible=new Map<string,StreetItem>()
  const {width:w,height:h}=scene
  const candidates=scene.district.items.map(item=>{
    const {x,z,bottom,height}=item.geometry
    const d=Math.hypot(x-f.x,z-f.z)
    if(d>15)return
    const p=scene.project(x,bottom+height*.56,z)
    const u=p.x/w,v=p.y/h
    if(!p.visible||u<.09||u>.91||v<.1||v>.9)return
    if(scene.district.streetItemAt(scene.camera,u,v)?.id!==item.id)return
    return {item,penalty:Math.abs(.5-u)*2+Math.abs(.5-v)+d/40}
  }).filter(s=>s!==undefined).sort((a,b)=>a.penalty-b.penalty)
  for(const {item} of candidates){
    if(!visible.has(item.kind))visible.set(item.kind,item)
    if(visible.size===2)break
  }
  const items=[...visible.values()]
  target.hidden=!items.length
  const key=items.map(i=>i.id).join('/')
  if(key===target.dataset.showing)return
  target.dataset.showing=key
  target.innerHTML=items.map((i,n)=>`<button data-item="${i.id}" aria-label="${escape(i.name)} 기록 읽기" ${n===0?'aria-keyshortcuts="E"':''}>
    ${icon(i.icon,16)}${escape(i.name)}${n===0?'<kbd>E</kbd>':icon('info',13)}
  </button>`).join('')
}

// Sectional teaching sketches. They do not copy a photograph or a period ad.
export function itemSketch(kind:string){
  const shapes:Record<string,string>={
    rice:`<g fill="#d7b277" stroke="#755530" stroke-width="1.5">
      <path d="M19 27Q34 19 48 23Q61 16 79 21Q98 18 105 26L109 39Q108 58 103 62Q91 70 78 65Q64 70 46 65Q28 69 20 60Q13 46 19 27Z"/>
      <path d="M40 22Q34 40 40 65L45 65Q39 40 45 23ZM81 21Q87 40 81 65L85 66Q91 41 85 21Z" fill="#8e714b"/>
      <path d="M23 33Q28 30 37 31m-15 4 13-1m12-4 12-2m5 4 12-1m-24 8 18-4m-44 8 11 1m8 1 15-2m9 0 13-1m8-8 11 1m-11 7 12-1M22 55l15-1m9-4h27M59 59l20-3m-50 6h6m55-2 12-2m-11-7 9-2" fill="none" opacity=".55" stroke-linecap="round"/>
      <path d="M15 73v9m0-4h94m0-5v9" fill="none" stroke-width="1.3"/>
    </g>`,
    coal:`<g transform="translate(62,45)">
      <circle r="39" cy="3" fill="#2d322e"/><circle r="38.5" fill="#666760" stroke="#3c403d"/>
      ${[1,6,12].map(n=>Array.from({length:n},(_,j)=>{
        const r=n===1?0:n===6?14:28
        const a=Math.PI*2*j/n
        return `<circle data-hole cx="${(r*Math.cos(a)).toFixed(2)}" cy="${(r*Math.sin(a)).toFixed(2)}" r="4.55" fill="#202725" stroke="#888d80" stroke-width=".9"/>`
      }).join('')).join('')}
    </g>`,
    bench:`<g stroke="#684828" fill="#b3744d" stroke-linejoin="round" stroke-width="1.6">
      <path d="M26 72V31m73 41V31" stroke="#475143" stroke-width="5"/>
      <path d="M11 25h102v8H11ZM11 37h102v8H11ZM11 53h102l6 8H5Z"/>
      <path d="M17 65h18v13H17Zm74 0h18v13H91Z" fill="#929482" stroke="#676556"/>
      <path d="M7 79h110" stroke="#949787"/>
    </g>`,
    bed:`<g transform="translate(62,73)">
      ${[-32,0,34].map((x,i)=>`<g transform="translate(${x} ${i===1?0:7}) scale(${i===1?1:.82})">
        <path d="M0 0V-46m0 38Q-18-7-19-28Q-2-27 0-8m0-8q1-21 19-21Q17-19 0-16" fill="#67815a" stroke="#425833" stroke-width="2"/>
        ${Array.from({length:6},(_,j)=>`<ellipse transform="translate(0 -50)rotate(${j*60})" cy="8" rx="5.2" ry="8.8" fill="${i===1?'#bb5941':'#d8a53f'}"/>`).join('')}
        <circle cy="-50" r="5.8" fill="#f1cd71"/>
      </g>`).join('')}
      <path d="M-53 1H52v10H-53Z" fill="#b67855" stroke="#784c3d"/>
      <path d="M-29 2v9M3 2v9m29-9v9" fill="none" stroke="#eee5d4" stroke-width="2"/>
    </g>`
  }
  return `<svg class="item-sketch" viewBox="0 0 124 92" role="img" aria-label="체험용 소품 설명도">${shapes[kind]}</svg>`
}

export function itemContent(item:StreetItem){
  const shop=item.kind==='rice'||item.kind==='coal'
  return `<article class="story object-study">
    <figure>${itemSketch(item.kind)}<figcaption><span>${escape(item.tag)}</span><b>${escape(item.measure)}</b></figcaption></figure>
    <h3>기록에 남은 단서</h3><p>${escape(item.fact)}</p>
    <div class="object-note">${badge(item.evidence_status)}<p>${escape(item.notes)}</p></div>
    ${shop?`<button data-action="life" class="link-row">${icon('basket',19)}<span>1975년의 쌀값과 연탄값</span>${icon('right',16)}</button>
      <button data-bid="${item.parent}" class="link-row">${icon('store',19)}<span>이 점포의 기록</span>${icon('right',16)}</button>`:
      `<button data-action="basis" class="link-row">${icon('book',19)}<span>조경과 복원의 근거</span>${icon('right',16)}</button>`}
    ${reading(item.source_ids)}
  </article>`
}
