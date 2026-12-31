import {drawings as d,frame,type Shape,type Feature} from './model'

// Raster cells are in the drawing's unitless space, never in the apartment plan's metres.
// Picking, shoreline tests, 2D colour and the 3D displacement grid all share this classification.
export const [left,top,right,bottom]=frame.domain
export const width=right-left,height=bottom-top
export const cell=(x:number,z:number)=>(Math.round(z)-top)*width+Math.round(x)-left
export const surfaces:Feature[]=['setting','fork','branch','remnant','bend','tan','seong','islet','sand','fields','bank','levee','fill','haul']
const [land,north,south,old,lake,tan,seong,island,sand,crop,bank,levee,fill,road]=surfaces.map((_,i)=>i)
export const water=(n:number)=>n>=north&&n<=seong
export type Terrain={surface:Uint8Array;levels:Float32Array;pixels:Uint8ClampedArray;trees:number[]}
const size=width*height
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function smooth(v:number){v=clamp(v);return v*v*(3-2*v)}
function hash(x:number,z:number){
  let a=Math.imul(x,374761393)+Math.imul(z,668265263)
  a=Math.imul(a^(a>>>13),1274126177)
  return ((a^(a>>>16))>>>0)/4294967296
}
function noise(x:number,z:number){
  const u=Math.floor(x),v=Math.floor(z),a=smooth(x-u),b=smooth(z-v)
  return (hash(u,v)*(1-a)+hash(u+1,v)*a)*(1-b)+(hash(u,v+1)*(1-a)+hash(u+1,v+1)*a)*b-.5
}

// Use a cardinal curve through the guide points, interpolating the brush radius too.
// Take the union of swept discs, so a central join cannot open when a bend is redrawn.
function ribbon(paths:number[][][],expand=0){
  const dist=new Float32Array(size).fill(100)
  for(const [k,points] of paths.entries()){
    for(let j=1;j<points.length;j++){
      const p=points[j-1],q=points[j],a=points[j-2]??p,b=points[j+1]??q
      const steps=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/Math.max(1,p[2]*.17))
      for(let t=0;t<=steps;t++){
        const f=t/steps
        const [x,z,r]=p.map((v,i)=>v+.5*f*((q[i]-a[i])+f*((2*a[i]-5*v+4*q[i]-b[i])+f*(3*(v-q[i])+b[i]-a[i]))))
        const radius=r+(k===0?expand:0),w=radius+22
        const x0=Math.max(Math.floor(x-w),left),x1=Math.min(x+w,right)
        for(let zz=Math.max(top,Math.floor(z-w));zz<Math.min(z+w,bottom);zz++){
          let n=cell(x0,zz)
          const dz=(zz-z)*(zz-z)
          for(let xx=x0;xx<x1;xx++,n++){
            const v=Math.sqrt((xx-x)*(xx-x)+dz)-radius
            if(v<dist[n])dist[n]=v
          }
        }
      }
    }
  }
  return dist
}
function polygon(points:number[][]){
  const inside=new Uint8Array(size)
  for(let z=top;z<bottom;z++){
    const hit:number[]=[]
    for(let i=0;i<points.length;i++){
      const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length]
      if((y1>z)!==(y2>z))hit.push(Math.round(x1+(x2-x1)*(z-y1)/(y2-y1)))
    }
    hit.sort((a,b)=>a-b)
    for(let i=1;i<hit.length;i+=2)inside.fill(1,cell(hit[i-1],z),cell(hit[i],z))
  }
  return inside
}
function shoals(){
  const mask=new Uint8Array(size)
  for(const [x,z,a,b,angle] of d.sand.geometry.shoals){
    const c=Math.cos(angle),s=Math.sin(angle)
    for(let i=-a;i<=a;i++)for(let j=-a;j<=a;j++){
      if(((i*c+j*s)/a)**2+((j*c-i*s)/b)**2<1)mask[cell(x+i,z+j)]=1
    }
  }
  return mask
}

export function terrain(shape:Shape):Terrain{
  const late=shape==='later',moving=late||shape==='works',shut=shape==='after'
  const g=d.fork.geometry
  const up=ribbon(g.paths,g.expansion[shape])
  const west=ribbon([d.tan.geometry.path]),east=ribbon([d.seong.geometry.path])
  const down=ribbon([late?d.bend.geometry.path:moving?d.remnant.geometry.path:d.branch.geometry.path])
  const dam=shape==='spring'||late?null:ribbon(shape==='before'?d.bank.geometry.open:d.bank.geometry.sealed)
  const ridge=moving?ribbon(d.levee.geometry.paths):null
  const earth=moving?polygon(late?d.fill.geometry.later:d.fill.geometry.works):null
  const access=moving?ribbon(d.haul.geometry.paths):null
  const inner=polygon(d.islet.geometry.boundary),beach=shoals()
  const relief=frame.relief,angle=d.fields.geometry.rotation,c=Math.cos(angle),s=Math.sin(angle)
  const levels=new Float32Array(size),surface=new Uint8Array(size)
  const pixels=new Uint8ClampedArray(size*4),trees:number[]=[]
  let n=0
  for(let z=top;z<bottom;z++)for(let x=left;x<right;x++,n++){
    const fine=hash(x,z)-.5
    const a=noise(x/75,z/70),b=noise(x/18,z/21),e=noise(x/6,z/5)
    const irregular=a*8+b*7+e*3+fine*1.4
    const closest=Math.min(up[n],down[n],west[n],east[n])
    const shore=closest+irregular
    const idx=cell(x+irregular*1.6,z+irregular)
    const onIsland=inner[idx]===1,site=earth?.[idx]===1
    const isDam=dam!==null&&dam[n]+e*1.8<0
    const edge=ridge!==null&&ridge[n]+e<0
    let kind=land,y=0,r=0,green=0,blue=0
    let v=0
    if(isDam||edge){
      kind=isDam?bank:levee
      const edgeDist=isDam?dam![n]:ridge![n]
      const crest=smooth(-edgeDist/(isDam?7:5))
      y=(isDam?relief.bank:relief.bank-3)*(.35+.65*crest)+e
      v=crest*37+b*24+fine*29+(crest>.98?16:0)
      r=157;green=98;blue=59
    }else if(shore<0){
      if(closest===up[n])kind=north
      else if(closest===west[n])kind=tan
      else if(closest===east[n])kind=seong
      else kind=late?lake:moving||shut?old:south
      const shallow=1-smooth(-shore/24)
      const streak=noise(x/13+e*.3,z*.97)
      v=streak*14+fine*6+a*10+e*4+(streak+fine*.4>.48?37:0)
      if(shore> -1.4)v+=54
      r=36+shallow*68;green=103+shallow*55;blue=118+shallow*34
      if(kind===lake||kind===old){green+=7;blue-=9;r+=6}
    }else{
      const high=smooth(Math.max((70-z)/245,(z-546)/242,(x-920)/250,(-x+18)/220)+a*.48)
      const low=beach[idx]&&!site&&shore<48||shore<3+b*9
      const hills=(.67+noise(x/109,z/86)*.86+a*.45+b*.23+e*.11)*high
      const level=site?relief.fill:onIsland?relief.island:relief.plain
      y=(level+2*a+b+e*.45+relief.hill*hills)*(.18+.82*smooth(shore/(low?24:13)))
      if(low&&!site){
        kind=sand
        v=16*a+13*e+fine*16+noise(x/20,z/4)*10
        r=231;green=208;blue=158
        y=y*.63
      }else if(moving&&access&&access[n]+e<0){
        kind=road
        r=250;green=218;blue=161;v=fine*16+b*10
      }else if(site){
        kind=fill
        const tract=noise(x/140,z/56)
        const track=Math.sin(.87*(z+x*.24+b*.8+tract*22))*smooth(tract*1.7+.2)
        v=31*a+23*b+fine*29+track*6+12*noise(x/28,z/4)+tract*19
        r=204;green=157;blue=109
        y+=.18*track
      }else{
        const wooded=hills>.10||a*.7+b*.47+e*.14>.24
        const planted=!wooded&&shore>9&&high<.42&&a+b>-.53&&(!moving||!onIsland)
        if(planted){
          kind=crop
          const u=x*c+z*s+12*a+2*b,w=z*c-x*s+9*a
          const k=Math.floor(w/18),j=Math.floor((u+hash(k,7)*55)/30)
          const parcel=hash(k,j),line=Math.abs(w-18*k)<1||Math.abs((u+hash(k,7)*55)-j*30)<1
          v=12*e+8*b+fine*13+(line?29:4*Math.cos((parcel>.5?u:w)*2.7))
          r=111+parcel*83;green=128+parcel*42;blue=75+parcel*26
          if(line&&fine>.455)trees.push(x,y,z,1.3+hash(x,5)*1.2)
        }else{
          kind=onIsland&&!moving?island:land
          const forest=wooded?.78:.13
          r=177-forest*86;green=172-forest*50;blue=108-forest*32
          v=b*21+a*16+e*22+fine*26
          if(fine>(wooded?.487:.4994)&&shore>6)trees.push(x,y,z,1.7+hash(x,z+22)*2.5)
        }
      }
    }
    levels[n]=y;surface[n]=kind
    const pi=4*n
    pixels[pi]=r+v;pixels[pi+1]=green+v;pixels[pi+2]=blue+v;pixels[pi+3]=255
  }
  // Baked drawing light from the north-west. Constant across all years and both renderers.
  for(let i=width+1;i<size-width-1;i++){
    if(water(surface[i]))continue
    const dx=levels[i+1]-levels[i-1],dz=levels[i+width]-levels[i-width]
    const light=Math.min(1.22,Math.max(.56,1+(dx+dz)*.084))
    for(let p=i*4;p<i*4+3;p++)pixels[p]*=light
  }
  return {surface,levels,pixels,trees}
}
