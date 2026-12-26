import * as T from 'three'
import type {Building} from '../types'
import {builder,type Add,type Part} from './parts'
import {deg,random,seedOf,world} from './math'
import {batches,releaseInstances,Surfaces} from './surfaces'
const paint=['#ba6543','#497164','#aa603e','#536963','#5d7165','#a36541']
const font='"Seoul Exhibit Serif","Noto Serif CJK KR","Batang","AppleMyungjo",serif'
const stock='#bfa271'

function inscription(text:string, ink:string, board:string, ratio:number){
  const cv=document.createElement('canvas')
  cv.width=1024;cv.height=Math.round(1024/ratio)
  const ctx=cv.getContext('2d')!,w=cv.width,h=cv.height
  ctx.fillStyle=board;ctx.fillRect(0,0,w,h)
  const r=random(198)
  ctx.fillStyle='#67443212'
  for(let j=0;j<8500;j++)ctx.fillRect(r()*w,r()*h,1+r()*4,r()*2)
  ctx.strokeStyle=ink;ctx.lineWidth=2
  ctx.strokeRect(h*.079,h*.079,w-h*.158,h*.842)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold '+Math.floor(h*.71)+'px '+font
  const step=Math.min(h*1.21,w/(text.length+.55))
  for(const [index,ch] of [...text].entries()){
    const x=w*.5+step*(index-(text.length-1)/2)
    ctx.fillStyle='#25190860'
    ctx.fillText(ch,x+1.8,h*.48+1.8)
    ctx.fillStyle=ink
    ctx.fillText(ch,x,h*.48)
  }
  const texture=new T.CanvasTexture(cv)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

function awning(add:Add,x:number,y:number,z:number,w:number,color:string){
  const strips=Math.floor(w/.398)
  for(let j=0;j<strips;j++){
    const tone=j%2===1?'#eee3bd':color
    const u=x+(j-(strips-1)*.5)*w/strips
    for(let k=0;k<5;k++)
      add('matte',tone,u,y-.063*k,z+.26*k,w/strips+.002,.069,.278)
    add('matte',tone,u,y-.35,z+1.14,w/strips,.21,.027)
  }
  add('steel','#605341',x,y-.30,z+1.11,w+.07,.075,.089)
}

function glazing(add:Add,x:number,y:number,z:number,w:number,h:number,detail:boolean){
  add('glass','#35403f',x,y,z,w,h,.17)
  if(!detail)return
  for(let k=0;k<5;k++){
    const u=x+(k-2)*w/4
    add('steel','#634730',u,y,z+.13,.068,h,.089)
    if(k===2)add('satin','#dcc49d',u+.14,y,z+.21,.024,.41,.068)
  }
  for(const k of [-.5,-.32,.26,.5])add('satin','#664934',x,y+h*k,z+.12,w,.075,.12)
  add('matte','#826145',x,y-h*.415,z+.096,w-.04,h*.15,.041)
}
export function storeParts(b:Building,detail:boolean) {
  const f=b.geometry,w=f.width,d=f.depth,front=d/2,parts:Part[]=[]
  const add=builder(parts,f),mall=b.kind==='mall',rice=b.kind==='rice'
  const h=mall?7.22:3.65
  add('cement','#a29a85',0,.143,0,w+.046,.28,d+.026)
  add('cement','#c9bda1',0,.013,front+2.68,w+.08,.055,3.72)
  add('plaster',mall?'#ebddc2':'#f0dfb9',0,h/2,-.35,w,h,d-.72)
  add('cement','#f6eacc',0,h+.083,0,w+.26,.25,d+.59)
  add('cement','#ccc5b5',0,h+.23,0,w-.51,.079,d-.41)
  for(const s of [-1,1]) {
    add('cement','#e3d4b2',0,h+.31,s*(d*.5+.062),w+.16,.39,.194)
    add('plaster','#c5b99e',s*w*.5,h+.32,0,.156,.406,d+.25)
    add('brick','#e9dfcc',s*(w/2-.245),h*.5,front-.24,.49,h,.58)
  }
  const count=mall?6:1,span=w/count
  for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*span
    glazing(add,x,1.475,front-.397,span-.55,2.5,detail)
    for(const s of [-1,1])add('brick','#f1e8d8',x+s*(span/2-.158),1.92,front-.26,.315,3.78,.575)
    if(detail)awning(add,x,2.802,front-.19,span-.23,mall?paint[j]:rice?'#a45534':'#3c675f')
    else add('matte',mall?paint[j]:rice?'#a45534':'#3c675f',x,2.66,front+.36,span-.23,.215,1.158)
    if(mall){
      add('glass','#424f51',x,5.043,front-.38,span-.56,1.826,.196)
      if(detail){
        for(let k=-3;k<=3;k++)add('satin','#706d5f',x+k*(span-.56)/6,5.043,front-.235,.064,1.83,.136)
        add('satin','#605f57',x,5.44,front-.226,span-.55,.051,.146)
      }
      add('plaster','#dfd7c2',x,6.57,front-.302,span,1.222,.84)
      add('brick','#e6d7bf',x-span/2+.156,5.195,front-.24,.315,3.046,.595)
      add('brick','#e6d7bf',x+span/2-.156,5.195,front-.24,.315,3.046,.595)
      add('cement','#f7efd8',x,3.83,front-.094,span,.57,1.347)
      add('matte','#475453',x,4.968,-front-.029,span-.61,1.804,.07)
      add('matte','#57605c',x,1.85,-front-.029,span-.61,1.727,.07)
    }
  }
  add('cement','#e4d8b9',0,.142,front+.435,w+.05,.276,1.39)
  add('cement','#c1b59d',0,.06,front+1.27,w+.078,.119,.43)
  if(mall){
    add('satin','#8d462d',0,6.759,front+.17,12.82,1.48,.24)
    add('cement','#e1d8bb',0,7.43,front+.176,13.09,.134,.408)
    add('plaster','#f4e7cb',-w*.32,h+1.12,-3.7,3.43,2,4)
    add('cement','#e6dec8',-w*.32,h+2.157,-3.7,3.67,.15,4.2)
  }else{
    add('satin',rice?'#884223':'#305b55',0,3.27,front+.038,w-.28,.974,.194)
    {
      add('matte','#785433',-1.74,.355,front+.518,1.74,.179,.82)
      if(detail)for(let i=0;i<7;i++)add('matte','#9d7852',-2.491+i*.25,.472,front+.57,.202,.054,.927)
      add('satin','#c99e6e',1.938,.779,front+.52,1.036,1.013,.763)
      if(detail)for(let i=0;i<5;i++)add('matte','#8b6343',1.94,.36+i*.21,front+.917,1.077,.046,.062)
      add('matte','#664832',1.934,1.306,front+.52,1.142,.088,.869)
    }
  }
  return parts
}

/** Repeated straw-wrapped bales or briquettes with recessed holes. */
function addStock(group:T.Group,b:Building,simple=false) {
  const f=b.geometry, rice=b.kind==='rice',rng=random(seedOf(b.id))
  const unit=rice?new T.SphereGeometry(.5,simple?8:15,simple?5:9):new T.CylinderGeometry(.074,.075,.142,simple?6:20)
  const m=new T.MeshLambertMaterial({color:rice?stock:'#4b4947'})
  const goods=new T.InstancedMesh(unit,m,144)
  const ties=new T.InstancedMesh(new T.TorusGeometry(.266,.012,simple?3:5,simple?10:28),new T.MeshLambertMaterial({color:0x87673e}),30)
  const holes=new T.InstancedMesh(new T.CircleGeometry(.008,8).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x0e0c09}),456)
  let q=0,tw=0,hole=0
  // Reference dimensions for common household briquettes, not a stock inventory.
  for(let layer=0;layer<(rice?3:6);layer++)for(let j=0;j<(rice?2:8);j++)for(let k=0;k<(rice?1:3);k++){
    const top=!rice?(j<3?5:k===2?2:4):2
    if(layer>top)continue
    const flat=rice?.335:.142
    const y=.508+(layer+.5)*flat
    const u=rice?-2.165+j*.85:-2.283+j*.155
    const [x,z]=world(f,u,f.depth*.5+.439+k*.156)
    const a=-f.angle*deg
    const mat=new T.Matrix4().makeRotationY(a)
    if(rice)mat.scale(new T.Vector3(.847,.36,.646))
    goods.setMatrixAt(q,mat.setPosition(x,y,z))
    goods.setColorAt(q++,new T.Color().setScalar(.78+.37*rng()))
    if(rice){
      for(const side of [-1,1]){
        const [px,pz]=world(f,u+side*.194,f.depth*.5+.439)
        ties.setMatrixAt(tw++,new T.Matrix4().makeRotationY(a+Math.PI/2).scale(new T.Vector3(1.1,.72,1)).setPosition(px,y,pz))
      }
    }else if(!simple&&layer===top){
      for(const n of [1,6,12]){
        for(let i=0;i<n;i++){
          const r=n===1?0:n===6?.03:.055
          const t=i*2*Math.PI/n
          holes.setMatrixAt(hole++,new T.Matrix4().makeTranslation(x+Math.sin(t)*r,y+.072,z+Math.cos(t)*r))
        }
      }
    }
  }
  goods.count=q;ties.count=tw;holes.count=hole
  for(const item of [goods,ties,holes]){
    item.castShadow=item!==holes;item.receiveShadow=item!==holes
    if(item.count>0)group.add(item)
    else {item.geometry.dispose();(item.material as T.Material).dispose();item.dispose()}
  }
}

export function shops(buildings:Building[],surfaces:Surfaces){
  const group=new T.Group(),near=new Map<Building,T.Group>()
  const signs=new Map<string,T.Texture>()
  const lowParts=(b:Building)=>storeParts(b,false).map(part=>{
    // One program and instancing batch for all nine stores outside the pedestrian view.
    if(part[0]==='brick')part[1]='#a95d42'
    if(part[0]==='glass')part[1]='#525e68'
    part[0]='matte'
    return part
  })
  const overview=batches(buildings.flatMap(lowParts),surfaces,true)
  group.add(overview)
  const entrances:{b:Building;sign:T.Mesh;display:T.Group}[]=[]
  for(const b of buildings){
    const f=b.geometry, mall=b.kind==='mall',rice=b.kind==='rice'
    const lo=batches(lowParts(b),surfaces,true)
    const hi=new T.Group()
    hi.visible=false
    group.add(lo,hi)
    near.set(b,hi)
    hi.userData.proxy=lo
    const text=mall?'종 합 상 가':rice?'쌀':'연 탄'
    if(!signs.has(text))signs.set(text,inscription(text,mall?'#fff3ce':rice?'#873222':'#1c4a42',mall?'#863d2d':'#f0e2bf',mall?8.9:6.22))
    const sign=new T.Mesh(new T.PlaneGeometry(mall?12.64:5.612,mall?1.323:.885),new T.MeshLambertMaterial({map:signs.get(text)}))
    const [x,z]=world(f,0,f.depth*.5+(mall?.295:.142))
    sign.position.set(x,mall?6.732:3.27,z)
    sign.rotation.y=-f.angle*deg;sign.receiveShadow=true
    group.add(sign)
    const display=new T.Group()
    display.visible=false
    group.add(display)
    entrances.push({b,sign,display})
  }
  function update(cam:T.Camera,moving:boolean){
    const {x,y,z}=cam.position
    const layered=!moving&&y<46
    overview.visible=!layered
    for(const {b,sign,display} of entrances){
      const hi=near.get(b)!
      const d=Math.hypot(b.geometry.x-x,3-y,b.geometry.z-z)
      sign.visible=d<(moving?54:117)
      display.visible=moving&&d<25&&(b.kind==='coal'||b.kind==='rice')
      if(display.visible&&display.children.length===0)addStock(display,b,true)
      const show=layered&&d<(b.kind==='mall'?61:40)
      if(show&&hi.userData.quality!==surfaces.quality){
        if(hi.userData.structure)releaseInstances(hi.userData.structure)
        else if(b.kind==='rice'||b.kind==='coal')addStock(hi,b)
        hi.userData.quality=surfaces.quality
        hi.userData.structure=batches(storeParts(b,true),surfaces,surfaces.quality==='low')
        hi.add(hi.userData.structure)
      }
      hi.visible=show;hi.userData.proxy.visible=layered&&!show
    }
  }
  return {group,update}
}
