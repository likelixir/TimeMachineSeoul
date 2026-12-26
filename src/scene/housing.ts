import type {Building} from '../types'
import {builder, type Add, type Part} from './parts'
import {clamp,random,seedOf} from './math'
import config from '../../data/architecture.json'

export const design=config.geometry
export const roofY=design.base+design.floors*design.storey
const trim='#cdc7b2', metal='#5a574a', posts='#514c43'
const paints=['#fff5e1','#f9f4e7','#f5eede','#f0e8d8','#fff9e9','#f8efde']
const panes=['#384753','#516061','#41515b','#283844','#5a635f','#47545d','#506269','#4b555c']
export const modules=(b:Building)=>clamp(Math.round(b.geometry.width/(b.type===17?design.bay17:design.bay15)/2)*2,4,18)
export function housing(b:Building,detail=true) {
  const rng=random(seedOf(b.id)), parts:Part[]=[], write=builder(parts,b.geometry)
  // Baked surfaces have stable tile offsets in the eight-bay pilot. Longer blocks
  // reuse interior pairs, keeping the two end treatments at the outside.
  let cell=0
  const add:Add=(...args)=>{
    const initial=parts.length
    write(...args)
    const [key,,,,,,,,shape]=args
    if(detail && parts.length>initial && (!shape||shape==='box') &&
      (key==='plaster'||key==='glass'||key==='cement')) parts[initial][10]=cell++
  }
  const {width:w,depth:d}=b.geometry
  const {storey:h,base,floors,parapet,balcony:bal}=design
  const color=paints[Math.floor(rng()*paints.length)]
  const n=modules(b), span=(w-.4)/n, half=d/2
  const front=half-.76, back=-half+.22
  const faceCenter=(front+back)*.5, depth=front-back
  const roof=roofY
  // A full-depth shell behind the precast face panels leaves a physical reveal for glazing.
  add('plaster',color,0,(roof+base)/2,faceCenter,w-.08,roof-base,depth-.45)
  add('cement','#918570',0,base*.5,faceCenter,w,base,depth+.055)
  add('cement','#bfb29f',0,base-.036,faceCenter,w+.05,.072,depth+.11)
  for(const side of [-1,1]){
    add('plaster',color,side*(w/2-.095),(roof+base)/2,faceCenter,.19,roof-base,depth+.024)
    for(let j=1;j<floors;j++){
      add('matte','#a69e8f',side*w/2,base+j*h,faceCenter,.012,.021,depth+.02)
    }
    for(const sign of [-1,1])add('matte','#ada99d',side*w*.5,(roof+base)/2,faceCenter+sign*depth*.335,.01,roof-base,.012)
  }

  function windowUnit(x:number, cy:number, surface:number, size:number, height:number, sign:number,lights:number) {
    const f=surface-sign*.123
    const pane=panes[Math.floor(rng()*panes.length)]
    add('glass',pane,x,cy,f-sign*.033,size,height,.055)
    const frame=sign===1?'#735a43':'#756b5e'
    for(const s of [-1,1]){
      add('steel',frame,x+s*(size/2-.038),cy,f,.075,height,.11)
      add('steel',frame,x,cy+s*(height/2-.039),f,size,.078,.112)
    }
    for(let k=1;k<lights;k++){
      add('steel',metal,x-size/2+size*k/lights,cy,f+sign*.014,.049,height-.105,.083)
    }
    if(height>1.6) add('steel',frame,x,cy+height*.31,f+sign*.017,size-.11,.043,.079)
    add('cement',trim,x,cy-height/2-.034,surface,size+.125,.068,.22,'round')
  }

  for(let j=0;j<floors;j++){
    const fy=base+j*h
    cell=32+176*j
    // Continuous lintels and spandrels outside the recessed rear window panels.
    if(detail){
      add('plaster',color,0,fy+.415,back+.1,w-.34,.83,.23)
      add('plaster',color,0,fy+(h+2.03)/2,back+.1,w-.34,h-2.03,.23)
    }
    for(let i=0;i<n;i++){
      const bay=i===0?0:i===n-1?7:1+(i-1)%6
      cell=36+j*176+bay*21
      const dir=i%2===0?1:-1, center=(i-(n-1)/2)*span
      const large=span*.565, narrow=span-large
      const gx=center-dir*narrow*.5, sx=center+dir*large*.5
      if(detail){
        const wide=large-.39, small=narrow*.63
        const casing=(x:number,width:number,opening:number,low:number,tall:number)=>{
          for(const k of [-1,1])add('plaster',color,x+k*(width+opening)/4,fy+h/2,front-.104,(width-opening)/2,h,.22)
          add('plaster',color,x,fy+low/2,front-.104,opening,low,.22)
          add('plaster',color,x,fy+(h+low+tall)/2,front-.104,opening,h-low-tall,.22)
          windowUnit(x,fy+low+tall/2,front,opening,tall,1,opening>2?4:2)
        }
        casing(gx,large,wide,.14,2.13)
        casing(sx,narrow,small,.82,1.36)
        const rearW=span*.285
        for(const s of [-1,1]) {
          const pos=center+s*span*.22
          const gap=(span/2-rearW)/2
          const shift=s*span*.03
          add('plaster',color,pos-(rearW+gap-shift)/2,fy+1.43,back+.10,gap-shift,1.2,.23)
          add('plaster',color,pos+(rearW+gap+shift)/2,fy+1.43,back+.10,gap+shift,1.2,.23)
          windowUnit(pos,fy+1.43,back,rearW,1.2,-1,2)
        }
      } else {
        add('matte','#3e464a',gx,fy+1.16,front-.215,large-.3,2.2,.045)
        add('matte','#545858',sx,fy+1.45,front-.215,narrow*.6,1.32,.045)
        for(const s of [-1,1])add('matte','#484b4f',center+s*span*.22,fy+1.43,back+.215,span*.28,1.2,.045)
      }
      add('cement','#f5eede',gx,fy+.017,front+.31,large+.08,.145,bal+.16,'box')
      add('plaster','#e1dac8',gx-dir*large*.345,fy+.446,front+bal-.16,large*.31,.77,.11)
      if(detail){
        const rw=large*.71, rx=gx+dir*large*.155
        add('steel',posts,gx,fy+1.08,front+bal-.149,large,.048,.054)
        add('steel',posts,rx,fy+.216,front+bal-.149,rw,.04,.05)
        for(let k=0;k<=13;k++)add('satin',posts,rx+rw*(k/13-.5),fy+.634,front+bal-.149,.024,.879,.027)
        add('steel',metal,gx-dir*large*.5,fy+1.075,front+.36,.054,.05,.86)
        add('plaster','#e2dccf',gx-dir*large*.5,fy+.43,front+.36,.092,.765,.86)
      }
    }
  }

  for(let k=0;k<n;k+=2) {
    cell=912+40*(k===0?0:k===n-2?3:1+(k/2-1)%2)
    const x=(k+1-n/2)*span
    add('plaster',color,x,roof/2,back-.136,1.83,roof,.57)
    for(const side of [-1,1]){
      add('plaster',color,x+side*.944,roof/2,back-.204,.181,roof,.58)
      add('steel','#888574',x+side*span*.97,roof/2,front+.104,.081,roof,.081,'tube')
    }
    for(let j=1;j<floors;j++){
      const y=base+j*h+.17
      add('matte','#393f42',x,y,back-.433,1.43,2.07,.035)
      if(detail){
        windowUnit(x,y,back-.612,1.40,1.95,-1,3)
        add('satin','#c0b7a0',x,y-.03,back-.50,1.44,.058,.04)
      }
    }
    entry(add,x,back,detail)
    // The number and size of stacks are illustrative. No units or internal floor plans.
    add('plaster',color,x,roof+.895,back+1.52,2.54,1.83,2.80)
    add('cement','#f5efde',x,roof+1.84,back+1.52,2.66,.108,2.9)
    add('matte','#514e46',x+.38,roof+.92,back+2.93,.81,1.66,.055)
    // Unbaked trim, isolated from the stable light-transport tile indices.
    if(detail)hatch(write,x,roof,back+2.93)
    for(const s of [-1,1]){
      const u=x+s*span*.73
      stack(add,u,roof,front-.81,1.18,detail)
      stack(add,u,roof,back+.81,.65,detail)
      if(detail){
        for(const [v,y] of [[front-.81,1.18],[back+.81,.65]]){
          write('cement','#a39982',u,roof+.175,v,.905,.165,.641)
          write('matte','#928977',u,roof+y-.247,v,.751,.028,.531)
          for(const s of [-1,1]){
            write('matte','#534f43',u+s*.38,roof+y-.15,v,.028,.154,.346)
            write('cement','#dfd8c2',u+s*.399,roof+y-.238,v,.050,.029,.382)
          }
        }
      }
    }
  }
  cell=1072
  add('cement','#efe8d7',0,roof-.047,faceCenter,w+.19,.205,depth+1.34)
  add('cement','#b4b1aa',0,roof+.064,faceCenter,w-.16,.08,depth+1.02)
  for(const s of [-1,1]){
    add('plaster',color,0,roof+parapet/2,faceCenter+s*(depth+.99)/2,w+.05,parapet,.145)
    add('cement','#f4eeda',0,roof+parapet,faceCenter+s*(depth+.99)/2,w+.14,.061,.22)
    add('plaster',color,s*(w/2-.04),roof+parapet/2,faceCenter,.12,parapet,depth+1.04)
    add('cement','#e3daca',s*(w/2-.04),roof+parapet,faceCenter,.18,.061,depth+1.12)
  }
  if(detail){
    const v=depth+.98
    for(const s of [-1,1]){
      write('matte','#9e9784',0,roof+.185,faceCenter+s*(v/2-.105),w-.24,.204,.094)
      write('matte','#9e9784',s*(w/2-.138),roof+.185,faceCenter,.081,.204,v-.14)
      write('matte','#867e6f',0,roof+parapet-.061,faceCenter+s*(v/2+.075),w,.021,.023)
    }
    for(let i=1;i<n*2;i++){
      write('matte','#918b7c',(i/n*.5-.5)*w,roof+.105,faceCenter,.014,.004,v-.14)
    }
    for(let i=1;i<3;i++){
      write('matte','#908b7e',0,roof+.105,faceCenter+(i/3-.5)*v,w-.26,.004,.014)
    }
  }
  return parts
}

function hatch(add:Add,x:number,y:number,z:number){
  const center=x+.38
  add('cement','#9c917e',x,y+.197,z-1.436,2.7,.2,2.95)
  add('cement','#afa793',center,y+.169,z+.117,1.13,.151,.453,'round')
  add('steel','#786d56',center,y+.963,z+.038,.741,1.503,.042)
  for(const side of [-1,1]){
    add('cement','#d2cab3',center+side*.435,y+.96,z+.018,.068,1.638,.117)
    add('steel','#464238',center-side*.354,y+.982,z+.061,.034,1.522,.022)
  }
  for(const height of [.35,1.56])add('satin','#443d32',center-.358,y+height,z+.074,.023,.119,.026)
  add('steel','#524b40',center,y+1.727,z+.059,.78,.045,.032)
  add('cement','#e9e3ce',center,y+1.746,z+.097,1.008,.075,.29,'round')
  // A shaded louvre and an unlabelled latch give scale when seen from above.
  add('matte','#38362b',center,y+.538,z+.062,.491,.3,.02)
  for(let i=0;i<6;i++)add('steel','#877d6d',center,y+.421+i*.046,z+.08,.494,.026,.039)
  add('satin','#433f33',center+.287,y+.995,z+.088,.092,.143,.04)
  add('satin','#cbba86',center+.247,y+1,z+.141,.145,.029,.067)
}
function stack(add:Add, x:number,y:number,z:number,h:number,detail:boolean){
  add('plaster','#f9f2dc',x,y+h*.5,z,.76,h,.51)
  if(detail){
    add('matte','#343631',x,y+h-.15,z,.65,.168,.512)
    add('cement','#f2e9d3',x,y+h,z,.82,.09,.58)
    add('plaster','#e8e3d4',x,y+h-.15,z,.068,.19,.527)
  }
}

function entry(add:Add,x:number,back:number,detail:boolean){
  add('cement','#d3cdbb',x,2.63,back-.985,2.94,.17,1.81,'round')
  add('dark','#242728',x,1.48,back-.437,1.64,2.02,.05)
  for(let j=0;j<3;j++)add('cement','#efe6d1',x,.08+j*.16,back-1.4+j*.32,2.43,.16,1.92-j*.64,'round')
  if(!detail)return
  for(const side of [-1,1]){
    add('steel','#54452c',x+side*.389,1.47,back-.472,.76,1.96,.051)
    add('glass','#485858',x+side*.39,1.763,back-.516,.629,1.208,.048)
    add('satin','#d6b578',x+side*.088,1.476,back-.586,.024,.31,.067)
    add('cement','#cfc6af',x+side*1.085,1.449,back-.714,.153,2.24,.921)
  }
}
