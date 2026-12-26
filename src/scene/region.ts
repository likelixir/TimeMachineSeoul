import * as T from 'three'
import {plan,region} from '../records'
import type {XY} from '../types'
import {corners} from './terrain'

/** A study model on an annotated drawing. Adjacent plots remain flat, so
 * no residential geometry is extrapolated from the 1996 housing totals. */
export class RegionalPlate {
  readonly sheet=document.createElement('canvas')
  readonly texture:T.CanvasTexture
  readonly mesh:T.Mesh
  readonly center=region.geometry.origin
  private previous=''
  constructor(){
    this.sheet.width=2560
    this.sheet.height=2048
    this.texture=new T.CanvasTexture(this.sheet)
    this.texture.colorSpace=T.SRGBColorSpace
    this.texture.anisotropy=4
    this.mesh=new T.Mesh(new T.PlaneGeometry(3200,2560).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:this.texture,fog:false,toneMapped:false}))
    this.mesh.name='인접지 · 추정 경계'
    this.mesh.position.set(this.center[0],0,this.center[1])
    this.mesh.renderOrder=3
    this.paint()
  }
  paint(active=''){
    if(this.previous===active&&this.texture.version>1)return
    this.previous=active
    const ctx=this.sheet.getContext('2d')!
    ctx.resetTransform()
    ctx.fillStyle='#eee9dc'
    ctx.fillRect(0,0,this.sheet.width,this.sheet.height)
    ctx.translate(this.sheet.width/2,this.sheet.height/2)
    ctx.scale(.8,.8)
    ctx.translate(-this.center[0],-this.center[1])
    function draw(pts:XY[],close=false){
      ctx.beginPath()
      ctx.moveTo(...pts[0])
      for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i])
      if(close)ctx.closePath()
    }
    function grid(color:string,width:number,interval:number){
      ctx.strokeStyle=color;ctx.lineWidth=width
      ctx.beginPath()
      for(let x=-1900;x<1501;x+=interval){ctx.moveTo(x,-1700);ctx.lineTo(x,1000)}
      for(let y=-1700;y<1001;y+=interval){ctx.moveTo(-1900,y);ctx.lineTo(1500,y)}
      ctx.stroke()
    }
    grid('#e6dfd0',1,25)
    grid('#d7cdbe',1.5,100)
    ctx.lineJoin='round'
    ctx.lineCap='round'
    for(const band of [1,0]){
      for(const r of plan.roads){
        const {points,width}=r.geometry
        ctx.strokeStyle=band?'#bcae98':width>14?'#fffdf5':'#fbf8ea'
        ctx.lineWidth=width+band*2.7
        draw(points);ctx.stroke()
      }
    }
    const districts=plan.areas.filter(a=>a.kind==='district')
    for(const a of [...districts,...plan.areas.filter(a=>a.kind==='school')]){
      ctx.save()
      const school=a.kind==='school',selected=a.id===active
      draw(a.geometry.points,true)
      ctx.fillStyle=selected?'#ebc092':school?'#c0cfb5':'#dbd5c2'
      ctx.fill()
      ctx.strokeStyle=selected?'#b24728':school?'#677858':'#756d59'
      ctx.lineWidth=selected?8:3
      if(school)ctx.setLineDash([9,5])
      ctx.stroke()
      if(!school){
        ctx.clip()
        ctx.strokeStyle=selected?'#d79f6a':'#cec4ac'
        ctx.lineWidth=1.4
        ctx.beginPath()
        for(let p=-3000;p<2300;p+=24){ctx.moveTo(p,-1200);ctx.lineTo(p+1600,950)}
        ctx.stroke()
      }
      ctx.restore()
    }
    draw(plan.boundary,true)
    ctx.fillStyle='#a4b19a43';ctx.fill()
    ctx.strokeStyle=active==='district-3'?'#b94b28':'#798575'
    ctx.lineWidth=active==='district-3'?8:3
    ctx.stroke()
    for(const b of [...plan.buildings,...plan.facilities]){
      const pts=corners(b.geometry)
      draw(pts.map(([x,z])=>[x-10,z-7]),true)
      ctx.fillStyle='#37352744';ctx.fill()
    }
    this.texture.needsUpdate=true
  }
}
