import {plan} from '../records'
import type {XY} from '../types'
import {base,fit,paths,refs,station,way} from './geo'

const line=(ps:XY[])=>'M'+ps.map(p=>p.map(x=>+x.toFixed(2)).join(',')).join('L')
const rings=(ids:number[])=>ids.map(id=>line(way(id))+'Z').join('')
const label=(x:number,y:number,s:string,cls='',rotation=0)=>
  `<text class="${cls}" text-anchor="middle" transform="translate(${x} ${y}) rotate(${rotation})">${s}</text>`
const stroke=(ps:XY[],css:string)=>`<path class="${css}" d="${line(ps)}"/>`

export function cartography(){
  const roads=base.roads.map(id=>line(way(id))).join('')
  const [a,b]=paths
  const [start,end]=[a[0],b.at(-1)!]
  const ribbon=line([...a,...b.slice().reverse()])+'Z'
  const site=rings(base.block)
  const visible=plan.buildings.concat(plan.facilities)
  const buildings=visible.map(({geometry:g,kind,type,id})=>
    `<rect data-model="${id}" class="${kind==='residential'?'s'+type:'shop'}" x="${-g.width/2}" y="${-g.depth/2}" width="${g.width}" height="${g.depth}" transform="translate(${g.x} ${g.z}) rotate(${g.angle})"/>`).join('')
  return `<defs>
    <pattern id="site-grid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" stroke="#746f54" stroke-opacity=".2" stroke-width="1.15" fill="none"/></pattern>
    <pattern id="site-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V12" stroke="#116b79" stroke-opacity=".35" stroke-width="2.2"/></pattern>
    <linearGradient id="site-island" x1="0" x2="0" y1="1" y2="0"><stop stop-color="#8ba67a" stop-opacity=".48"/><stop offset="1" stop-color="#afbf95" stop-opacity="0"/></linearGradient>
  </defs>
  <g class="past wash">
    <path fill="url(#site-island)" d="${line([a[0],a[1],[a[1][0],-570],[start[0],-570]])}Z"/>
    <path fill="#aad2ce" d="${ribbon}"/>
    <path fill="url(#site-hatch)" d="${ribbon}"/>
  </g>
  <path class="s-grid" d="M-3500 -2200H3500V2200H-3500Z" fill="url(#site-grid)"/>
  <g class="context">
    <path fill="#c2caaf" stroke="#97a786" d="${rings([base.stadium,base.park,base.school])}"/>
    <path fill="#86b9bd" fill-rule="evenodd" d="${rings(base.lake)}"/>
    ${stroke(way(base.stream),'creek')}
    <path d="${roads}" fill="none" stroke="#b6ad92" stroke-width="12"/>
    <path d="${roads}" fill="none" stroke="#fffaf0" stroke-width="10"/>
    <path d="${site}" fill-rule="evenodd" fill="#fff8de" class="block-fill"/>
    <path d="${site}" fill="none" class="block-edge"/>
    <circle cx="${station[0]}" cy="${station[1]}" r="7" fill="#247f5e" stroke="white" stroke-width="2"/>
  </g>
  <g class="blueprint" transform="matrix(${fit.matrix.join(' ')})">
    <path d="${line(plan.boundary)}Z" class="district-line"/>
    <path d="${plan.roads.slice(4,-4).map(r=>line(r.geometry.points)).join('')}" class="lanes"/>
    <g class="housing">${buildings}</g>
  </g>
  <g class="past">
    ${stroke(a,'candidate north')}${stroke(b,'candidate south')}
    ${[a[0],a[1],b[1],end].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" stroke="#136277" stroke-width="3" fill="#fff"/>`).join('')}
    <g class="near-labels">
      ${label(2,-296,'잠실섬 쪽  ·  추정','island')}
      ${label(308,-63,'A  송파강 가설','water',12)}
      ${label(277,182,'B  송파강 가설','water',4)}
      ${label(-112,315,'삼전동 쪽','land')}
    </g>
    <g class="far-labels">${label(-708,-420,'잠실섬 쪽  ·  추정','island')}${label(-610,66,'송파강 가설','water',9)}</g>
  </g>
  <g class="context near-labels">
    ${label(-354,-226,'잠실새내역')}${label(5,-237,'올림픽로','road',-3)}
    ${label(-310,53,'석촌호수로','road',42)}${label(257,99,'삼전로','road',55)}
    ${label(64,279,'트리지움  ·  현대','modern')}
  </g>
  <g class="context far-labels">
    ${label(-1370,-590,'종합운동장')}${label(-1250,283,'정신여중 부근')}${label(-370,-305,'잠실새내역')}
    ${label(1140,414,'석촌호수')}${label(-40,365,'트리지움')}${label(-1920,155,'탄천')}
  </g>
  <g class="checks" style="display:none">${refs.map((ref,i)=>{
    const [x,y]=ref.ground,[u,v]=fit.forward(ref.model)
    return `<g class="${ref.fit?'fit':'check'}"><path d="M${x},${y}L${u},${v}"/><circle cx="${u}" cy="${v}" r="6"/><circle cx="${x}" cy="${y}" r="13"/>${label(x,y+5,String(i+1))}</g>`
  }).join('')}</g>
  <g class="crosshair"><circle r="12"/><path d="M-20 0H-7M7 0H20M0 -20V-7M0 7V20"/><circle r="3"/></g>`
}

// Labels are in the camera plane to keep lettering upright under the inverse affine.
export function plateLabels(){
  return `<g class="plate-labels past">
    ${label(24,-235,'잠실섬 쪽 · 추정','island')}
    ${label(217,-95,'A  송파강 가설','water',8)}
    ${label(207,132,'B  송파강 가설','water')}
    ${label(-94,219,'삼전동 쪽','land')}
  </g>`
}
