import type {FrameInfo,Museum} from '../scene/controller'
import {plan,byId} from '../records'
import {icon,el} from './icons'

type Rect={x:number;y:number;w:number;h:number}
interface Spot {title:string;icon:string;ids:string[];height:number;stem:number}
const intersect=(p:Rect,q:Rect)=>p.x<q.x+q.w&&p.x+p.w>q.x&&p.y<q.y+q.h&&p.y+p.h>q.y
const candidates:Spot[]=[
  {title:'종합상가',icon:'store',ids:['mall'],height:8,stem:42},
  {title:'15평형 주거동',icon:'buildings',ids:['unknown-A17','unknown-E1','unknown-D3','unknown-C1','unknown-B4','unknown-A6','unknown-E10',...plan.buildings.filter(b=>b.type===15).map(b=>b.id)],height:14.6,stem:45},
  {title:'17평형 예시',icon:'buildings',ids:['unknown-G4','unknown-G2','unknown-G1','unknown-G3'],height:14.6,stem:48},
  {title:'쌀·연탄점',icon:'basket',ids:['rice-1','rice-3','rice-2','rice-4'],height:4.1,stem:36}
]
export class Markers{
  private root=el('#spots')
  enabled=true
  private buttons=candidates.map(c=>{
    const btn=document.createElement('button')
    btn.className='hotspot'
    btn.innerHTML=`<span>${icon(c.icon,16)}${c.title}</span><i></i><b></b>`
    this.root.append(btn)
    return btn
  })
  update(scene:Museum,frame:FrameInfo,panel:boolean,intro:boolean){
    const w=scene.width,h=scene.height
    const mobile=w<680
    const hidden=!this.enabled||panel||frame.mode!=='aerial'||frame.moving||h<320
    if(this.root.hidden!==hidden)this.root.hidden=hidden
    if(hidden)return
    const reserved:Rect[]=[
      {x:w/2-242,y:h-(mobile?130:161),w:484,h:154},
      {x:w-100,y:h-293,w:100,h:300},
      {x:0,y:0,w:intro?(mobile?w:474):260,h:intro?(mobile?164:244):77},
      {x:w-220,y:0,w:220,h:96},
      {x:0,y:h-218,w:mobile?100:255,h:218}
    ]
    let count=0
    for(const [i,spot] of candidates.entries()){
      const btn=this.buttons[i]
      let active=''
      const stem=mobile?22:spot.stem
      if(count<(mobile?2:4)){
        for(const id of spot.ids){
          const b=byId.get(id)
          if(!b)continue
          const f=b.geometry
          const p=scene.project(f.x+(b.kind==='rice'?3:0),spot.height,f.z)
          if(!p.visible)continue
          const size=spot.title.length*(mobile?10:13)+(mobile?43:61)
          const r:Rect={x:p.x-size/2-9,y:p.y-stem-47,w:size+18,h:stem+58}
          if(r.x<7||r.x+r.w>w-7||r.y<15||r.y+r.h>h-35||reserved.some(q=>intersect(q,r)))continue
          if(b.kind!=='residential'&&scene.district.pick(scene.camera,p.x/w,(p.y-1)/h)?.kind==='residential')continue
          btn.style.setProperty('--stem',stem+'px')
          btn.style.left=Math.round(p.x)+'px';btn.style.top=Math.round(p.y)+'px'
          btn.dataset.bid=active=id
          btn.setAttribute('aria-label',spot.title+' 기록 보기')
          reserved.push(r)
          count++
          break
        }
      }
      btn.hidden=!active
    }
  }
}

