import type {Footprint,Road,XY} from '../types'
import {deg,world} from './math'
import {builder,type Part} from './parts'

export type Post = {x:number;z:number;r:number}
export type Circuit = {parts:Part[],posts:Post[]}

/** An illustrative lane, no claim about the 1975 electrical distribution network. */
export function powerLines(road:Road,clear:(x:number,z:number)=>boolean=()=>true):Circuit {
  const parts:Part[]=[],posts:Post[]=[]
  const points=road.geometry.points
  const w=road.geometry.width
  if(w<5||w>12)return {parts,posts}
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
    if(len<23)continue
    const frame:Footprint={x:a[0],z:a[1],width:len,depth:w,angle:Math.atan2(dz,dx)/deg}
    const add=builder(parts,frame)
    const d=-w*.5-1.78
    let last:number|undefined
    function wire(x:number,end:number,y:number,z:number,sag:number) {
      const steps=12
      const height=(t:number)=>y-4*sag*t*(1-t)
      for(let k=0;k<steps;k++){
        const u=k/steps,v=(k+1)/steps,h1=height(u),h2=height(v)
        const span=(end-x)/steps
        add('trim','#3c3935',x+(u+v)*.5*(end-x),(h1+h2)*.5,z,Math.hypot(span,h1-h2)+.003,.018,.019)
        parts[parts.length-1][11]=Math.atan2(h2-h1,span)
      }
    }
    for(let x=14;x<len-4;x+=27){
      const [u,v]=world(frame,x,d)
      if(!clear(u,v))continue
      posts.push({x:u,z:v,r:.185})
      add('cement','#aea89a',x,4.65,d,.223,9.30,.223,'tube')
      add('cement','#988e7d',x,1.88,d,.264,3.76,.264,'tube')
      add('cement','#756e61',x,.42,d,.313,.84,.313,'tube')
      for(const h of [1.55,3.8,6.5,7.83,8.74,9.24])add('satin','#575752',x,h,d,.256,.078,.256,'tube')
      add('satin','#60605a',x,8.76,d,.11,.102,2.02)
      add('satin','#676760',x,6.48,d+.72,.081,.082,1.62)
      add('satin','#55524b',x,6.352,d+1.44,.07,.264,.07,'tube')
      add('satin','#525555',x,6.23,d+1.44,.454,.101,.454,'tube')
      add('matte','#ede5c7',x,6.156,d+1.44,.277,.094,.277,'tube')
      for(const z of [-.82,-.36,.76]){
        for(let k=0;k<3;k++)add('matte','#b9afa0',x,8.87+.065*k,d+z,.104,.052,.104,'tube')
        if(last!==undefined)wire(last,x,9.04,d+z,.72)
      }
      if(last!==undefined)wire(last,x,7.82,d+.10,.95)
      last=x
    }
  }
  return {parts,posts}
}

/** A low railing on the landscaped front boundary. */
export function railing(f:Footprint):{parts:Part[],bounds:Footprint} {
  const parts:Part[]=[],add=builder(parts,f)
  const width=f.width-2.3,z=f.depth*.5+4.66,count=Math.round(width/2.05)
  const [x0,z0]=world(f,0,z)
  const bounds={x:x0,z:z0,width,depth:.18,angle:f.angle}
  add('cement','#c3ba9e',0,.12,z,width,.24,.189)
  for(let i=0;i<=count;i++){
    const x=width*(i/count-.5)
    add('steel','#55675a',x,.546,z,.057,.806,.057)
    if(i<count){
      add('steel','#475e52',x+.5*width/count,.83,z,width/count,.037,.043)
      add('steel','#475e52',x+.5*width/count,.342,z,width/count,.032,.033)
      for(let k=1;k<9;k++)add('satin','#385345',x+k*width/count/9,.589,z,.019,.59,.021)
    }
  }
  return {parts,bounds}
}
