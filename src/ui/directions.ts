import {blocks,groundPose,plan,type PhotoView} from '../records'
import type {FrameInfo} from '../scene/controller'
import {icon,escape} from './icons'

/** Local direction sketch in the same x,z system as the map. A line gives
 * the chosen horizontal heading. No azimuth relative to true north is known. */
export function directionMap(view:PhotoView){
  const pose=groundPose(view)
  if(!pose)return ''
  const {eye:[x,y,z],look:[tx,,tz]}=view.geometry
  const moved=Math.hypot(x-pose.x,z-pose.z)>1
  const span=Math.max(274,Math.abs(tx-x)+105,(Math.abs(tz-z)+68)*2.15)
  const unit=span/420
  const cx=(x+tx)*.5,cz=(z+tz)*.5
  const a=Math.atan2(tz-z,tx-x)*180/Math.PI
  const points=(pts:number[][])=>pts.map(p=>p.join(',')).join(' ')
  const outline=blocks.map(b=>{
    const g=b.geometry
    if(Math.abs(g.x-cx)>span/2+55||Math.abs(g.z-cz)>span/4+55)return ''
    return `<rect transform="translate(${g.x},${g.z}) rotate(${g.angle})" x="${-g.width/2}" y="${-g.depth/2}" width="${g.width}" height="${g.depth}" fill="${b.kind==='residential'?'#a4afa0':'#c3a37c'}"/>`
  }).join('')
  const arrow=(u:number,v:number,l:number,color:string,dotted=false)=>`<g transform="translate(${u},${v}) rotate(${a})" fill="${color}">
    <path d="M0 0H${l}" stroke="${color}" stroke-width="${unit*2.7}" ${dotted?`stroke-dasharray="${5*unit} ${3*unit}"`:''}/>
    <path transform="translate(${l},0)scale(${unit})" d="M1 0 -12 -6 -9 0 -12 6Z"/>
    <circle r="${unit*(moved?6.8:9)}" stroke="#fff" stroke-width="${unit*2}"/></g>`
  return `<details class="inset sight-plan">
    <summary>${icon('direction',17)}시선과 보행 위치 · 모형 기준${icon('down',17)}</summary>
    <svg viewBox="${cx-span*.5} ${cz-96*unit} ${span} ${192*unit}" role="img" aria-label="비교 시점과 보행 시점이 바라보는 방향 도식">
      <polygon points="${points(plan.boundary)}" fill="#faf7e9"/>
      ${plan.roads.map(r=>`<polyline stroke="#d6cfbe" stroke-width="${r.geometry.width}" fill="none" points="${points(r.geometry.points)}"/>`).join('')}
      ${outline}
      <polygon points="${points(plan.boundary)}" fill="none" stroke="#ad9577" stroke-width="${1.45*unit}" stroke-dasharray="${4*unit} ${3*unit}"/>
      ${arrow(x,z,Math.hypot(tx-x,tz-z),'#aa3e22')}
      ${moved?arrow(pose.x,pose.z,unit*65,'#225c5c',true):`<circle cx="${x}" cy="${z}" r="${unit*4.8}" fill="#225c5c" stroke="#fff" stroke-width="${unit*1.35}"/>`}
    </svg>
    <div class="sight-key"><span>비교 높이 ${y}m</span><span>눈높이 1.6m${moved?'':' · 같은 자리'}</span></div>
    <p>${escape(view.groundNotes??'')} 두 시점은 가상이며 실제 촬영 지점은 미확인입니다.</p>
  </details>`
}

export function photoControls(view:PhotoView){
  if(!view.geometry.ground)
    return `<button class="primary wide" data-viewpoint="${view.id}">${icon('camera',18)}1975년 조감도와 비교</button>`
  return `<div class="compare-controls">
    <button class="primary" data-viewpoint="${view.id}" aria-pressed="false">${icon('camera',18)}사진 구도로 비교</button>
    <button class="ghost" data-stand="${view.id}" aria-pressed="false">${icon('walk',18)}눈높이로 보기</button>
  </div>
  <p class="foot-explain" hidden></p>${directionMap(view)}`
}

export function updateDirections(root:HTMLElement,view:PhotoView,f:FrameInfo){
  const host=root.querySelector<HTMLElement>('.compare-controls')
  if(!host)return
  const on=view.id===f.viewpoint
  const walk=on&&f.mode==='walk'
  const next=walk?'walk':on?'view':''
  if(host.dataset.selected===next)return
  host.dataset.selected=next
  for(const btn of host.querySelectorAll('button')){
    const active=btn.hasAttribute('data-stand')?walk:on&&!walk
    btn.className=active||(!on&&btn.hasAttribute('data-viewpoint'))?'primary':'ghost'
    btn.setAttribute('aria-pressed',String(active))
  }
  const note=root.querySelector<HTMLElement>('.foot-explain')!
  note.hidden=!walk
  if(walk)note.textContent='눈높이 1.6m · '+view.groundNotes+' 패널을 닫고 걸어보세요.'
}
