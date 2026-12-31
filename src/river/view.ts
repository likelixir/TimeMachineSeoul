import {
  WebGLRenderer,Scene,OrthographicCamera,Mesh,BoxGeometry,PlaneGeometry,MeshBasicMaterial,
  CanvasTexture,SRGBColorSpace,InstancedMesh,IcosahedronGeometry,Matrix4,Color,Vector3
} from 'three'
import {frame,drawings,type Shape,type Feature} from './model'
import {cell,top,left,width,height,surfaces,terrain,type Terrain} from './terrain'

const deck=drawings.span.geometry
const [ax,az]=deck.start,[bx,bz]=deck.end
const length=Math.hypot(bx-ax,bz-az),angle=Math.atan2(bx-ax,bz-az)
const bound=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
const empty=()=>document.createElement('canvas')
type Pair=[number,number]
const treeLimit=3600

// One shared drawing supports height sampling, picking and a canvas-only fallback.
const raised=(i:number,count:number)=>i%Math.max(1,Math.ceil(count/(treeLimit*4)))===0
function paint(sheet:HTMLCanvasElement,t:Terrain,visible:Set<Feature>,flat:boolean){
  const ctx=sheet.getContext('2d')!
  const image=ctx.createImageData(width,height)
  image.data.set(t.pixels)
  const enabled=surfaces.map(id=>visible.has(id))
  for(let i=0;i<t.surface.length;i++){
    if(enabled[t.surface[i]])continue
    const p=i*4,v=(i%width+Math.floor(i/width))%8===0?18:0
    image.data[p]=221-v;image.data[p+1]=216-v;image.data[p+2]=197-v
  }
  ctx.putImageData(image,0,0)
  ctx.save()
  ctx.translate(-left,-top)
  const trees=t.trees
  for(let i=0;i<trees.length;i+=4){
    const x=trees[i],z=trees[i+2],r=trees[i+3]
    if(!enabled[t.surface[cell(x,z)]])continue
    ctx.fillStyle='#2c342566'
    ctx.beginPath();ctx.ellipse(x+r,z+r,r*1.6,r,.7,0,2*Math.PI);ctx.fill()
    if(!flat&&raised(i/4,trees.length))continue
    ctx.fillStyle='#46603b'
    ctx.beginPath();ctx.arc(x,z,r,0,2*Math.PI);ctx.fill()
    ctx.fillStyle='#758b48'
    ctx.beginPath();ctx.arc(x-.4*r,z-.4*r,r*.71,0,2*Math.PI);ctx.fill()
  }
  if(visible.has('span')){
    ctx.translate(ax,az);ctx.rotate(-angle)
    ctx.fillStyle='#08282269';ctx.fillRect(5,9,11,length)
    if(flat){
      ctx.fillStyle='#efe4c6';ctx.fillRect(-6,0,12,length)
      ctx.fillStyle='#505052';ctx.fillRect(-4,0,8,length)
    }
  }
  ctx.restore()
}

function relief(canvas:HTMLCanvasElement,sheet:HTMLCanvasElement){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false})
  if(!gl)return
  const renderer=new WebGLRenderer({canvas,context:gl})
  renderer.setClearColor(0xdedbca)
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,1,4000)
  const tex=new CanvasTexture(sheet)
  tex.colorSpace=SRGBColorSpace
  const plane=new PlaneGeometry(width,height,Math.ceil(width/5),Math.ceil(height/5))
  plane.rotateX(-Math.PI/2)
  plane.translate(left+width/2,0,top+height/2)
  const ground=new Mesh(plane,new MeshBasicMaterial({map:tex}))
  const trees=new InstancedMesh(new IcosahedronGeometry(1),new MeshBasicMaterial(),treeLimit)
  const bridge=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),24)
  const m=new Matrix4(),color=new Color()
  // The bridge symbol and piers are illustrative. No span lengths are inferred.
  function part(x:number,y:number,z:number,w:number,h:number,l:number,tint:string){
    const i=bridge.count++
    m.makeRotationY(angle).scale(new Vector3(w,h,l))
    m.setPosition(x,y,z)
    bridge.setMatrixAt(i,m);bridge.setColorAt(i,color.set(tint))
  }
  bridge.count=0
  const y=frame.relief.deck
  part((ax+bx)/2,y,(az+bz)/2,11,3,length,'#4c5450')
  for(const dir of [-1,1])part((ax+bx)/2+dir*5.4,y+1,(az+bz)/2-dir*1.2,1.3,2,length,'#fff1d9')
  for(let i=0;i<10;i++){
    const f=(i+.5)/10
    part(ax+(bx-ax)*f,y/2,az+(bz-az)*f,8,y,3,'#c7b792')
  }
  scene.add(ground,trees,bridge)
  return {
    rebuild(t:Terrain,visible:Set<Feature>){
      const p=plane.getAttribute('position'),enabled=surfaces.map(id=>visible.has(id))
      for(let i=0;i<p.count;i++){
        const index=cell(Math.min(left+width-1,p.getX(i)),Math.min(top+height-1,p.getZ(i)))
        p.setY(i,enabled[t.surface[index]]?t.levels[index]:0)
      }
      p.needsUpdate=true
      plane.computeBoundingSphere()
      tex.needsUpdate=true
      bridge.visible=visible.has('span')
      trees.count=0
      for(let i=0;i<t.trees.length;i+=4){
        if(!raised(i/4,t.trees.length))continue
        const x=t.trees[i],y=t.trees[i+1],z=t.trees[i+2],r=t.trees[i+3]
        if(!enabled[t.surface[cell(x,z)]])continue
        const j=trees.count++
        trees.setMatrixAt(j,m.makeScale(r,r*1.3,r).setPosition(x,y+r,z))
        trees.setColorAt(j,color.setHSL(.215+.038*Math.cos(z),.30,.15+.04*Math.sin(x)))
      }
      trees.instanceMatrix.needsUpdate=true
      if(trees.instanceColor)trees.instanceColor.needsUpdate=true
      trees.computeBoundingSphere()
    },
    draw(w:number,h:number,x:number,z:number,scale:number,sin:number){
      if(w!==canvas.clientWidth||h!==canvas.clientHeight||canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
      camera.left=-w/scale/2;camera.right=-camera.left
      camera.bottom=-h/scale/2;camera.top=-camera.bottom
      camera.position.set(x,sin*1600,z+Math.sqrt(1-sin*sin)*1600)
      camera.up.set(0,0,-1)
      camera.lookAt(x,0,z)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    },
    dispose(){
      for(const obj of [ground,trees,bridge]){obj.geometry.dispose();obj.material.dispose()}
      trees.dispose();bridge.dispose();tex.dispose();renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

export class RiverView{
  private sheet=empty()
  private canvas=empty()
  private gl?:ReturnType<typeof relief>
  private worker?:Worker
  private cache=new Map<Shape,Terrain>()
  private data?:Terrain
  private current?:Shape
  private active=new Set<Feature>()
  private request=0
  private w=0;private h=0;private scale=1
  private x=frame.center[0];private z=frame.center[1]
  private zoom=1;private sin=1
  private oblique=true
  private pointers=new Map<number,Pair>()
  private start?:Pair
  private observer:ResizeObserver
  private abort=new AbortController()
  constructor(private box:HTMLElement,private update:()=>void,private pick:(id:Feature)=>void){
    this.sheet.width=width;this.sheet.height=height
    try{this.gl=relief(this.canvas,this.sheet)}catch{this.canvas=empty()}
    if(this.gl){
      this.canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault()
        const old=this.gl
        this.gl=undefined
        this.canvas.remove();this.canvas=empty();box.prepend(this.canvas)
        old?.dispose();this.rebuild()
      },{once:true,signal:this.abort.signal})
    }
    box.prepend(this.canvas)
    this.observer=new ResizeObserver(()=>this.invalidate())
    this.observer.observe(box)
    try{
      this.worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
      this.worker.onmessage=({data})=>this.loaded(data.shape,data.terrain)
      this.worker.onerror=e=>{
        e.preventDefault()
        this.worker?.terminate();this.worker=undefined
        if(this.current)this.loaded(this.current,terrain(this.current))
      }
    }catch{/* Some offline viewers disallow workers. Use the same function on demand. */}
    this.inputs()
  }
  get three(){return !!this.gl}
  get tilted(){return this.oblique&&this.three}
  get pose(){return [this.x,this.z,this.zoom,this.sin].join(',')}
  get ready(){return !!this.data}
  set(shape:Shape,active:Set<Feature>){
    const changed=shape!==this.current
    const repaint=changed||[...surfaces,'span' as const].some(key=>active.has(key)!==this.active.has(key))
    this.current=shape;this.active=active
    if(!repaint&&this.data){this.invalidate();return}
    this.data=this.cache.get(shape)
    if(!active.has('setting')||this.data){this.rebuild();return}
    if(!changed&&this.box.getAttribute('aria-busy')==='true')return
    this.canvas.hidden=true
    this.box.setAttribute('aria-busy','true')
    if(this.worker)this.worker.postMessage(shape)
    else this.loaded(shape,terrain(shape))
    this.invalidate()
  }
  private loaded(shape:Shape,t:Terrain){
    this.cache.set(shape,t)
    if(shape===this.current){this.data=t;this.rebuild()}
    if(this.w<600&&this.cache.size>3){
      const evict=[...this.cache.keys()].find(key=>key!==this.current)
      if(evict)this.cache.delete(evict)
    }
  }
  private rebuild(){
    const t=this.data
    this.canvas.hidden=!t||!this.active.has('setting')
    this.box.setAttribute('aria-busy','false')
    if(t&&!this.canvas.hidden){
      paint(this.sheet,t,this.active,!this.gl)
      this.gl?.rebuild(t,this.active)
    }
    this.invalidate()
  }
  private elevation(x:number,z:number){
    if(!this.data||!this.active.has('setting'))return 0
    const i=cell(x,z)
    return this.active.has(surfaces[this.data.surface[i]])?this.data.levels[i]||0:0
  }
  project([x,z]:number[],id?:Feature):Pair{
    const y=id==='span'?frame.relief.deck:this.elevation(x,z)
    return [this.w/2+(x-this.x)*this.scale,this.h/2+((z-this.z)*this.sin-y*Math.sqrt(1-this.sin*this.sin))*this.scale]
  }
  private render(){
    this.request=0
    this.w=this.box.clientWidth;this.h=this.box.clientHeight
    if(!this.w||!this.h)return
    const w=this.w,h=this.h
    this.sin=this.tilted?(w<530?.9:.79):1
    this.scale=Math.min(w/980,h/(526*this.sin+127))*this.zoom
    const sx=Math.max(0,width*.5-w*.5/this.scale),sz=Math.max(0,height*.5-h*.5/(this.scale*this.sin))
    this.x=bound(this.x,frame.center[0]-.92*sx,frame.center[0]+.92*sx)
    this.z=bound(this.z,frame.center[1]-.9*sz,frame.center[1]+.9*sz)
    if(!this.canvas.hidden){
      if(this.gl)this.gl.draw(w,h,this.x,this.z,this.scale,this.sin)
      else{
        const ratio=Math.min(devicePixelRatio,2)
        this.canvas.width=w*ratio;this.canvas.height=h*ratio
        const ctx=this.canvas.getContext('2d')!
        ctx.scale(ratio,ratio)
        ctx.drawImage(this.sheet,w/2+(left-this.x)*this.scale,h/2+(top-this.z)*this.scale,width*this.scale,height*this.scale)
      }
    }
    this.update()
  }
  private invalidate(){
    if(!this.request)this.request=requestAnimationFrame(()=>this.render())
  }
  control(key:string){
    if(key==='reset'){[this.x,this.z]=frame.center;this.zoom=1}
    if(key==='up'||key==='tilt')this.oblique=key==='tilt'
    if(key==='plus'||key==='minus')this.zoom=bound(this.zoom*(key==='plus'?1.32:1/1.32),1,4)
    this.invalidate()
  }
  focus([x,z]:number[]){
    this.zoom=2.35;this.x=x;this.z=z;this.invalidate()
  }
  private sample(px:number,py:number){
    if(!this.data||this.canvas.hidden)return
    const x=this.x+(px-this.w/2)/this.scale
    const v=(py-this.h/2)/this.scale
    if(this.active.has('span')){
      const [u,w]=this.project(deck.start,'span'),[end,h]=this.project(deck.end,'span')
      if(py>=w&&py<=h&&Math.abs(px-(u+(end-u)*(py-w)/(h-w)))<Math.max(8,7*this.scale))return this.pick('span')
    }
    let z=this.z+v/this.sin
    for(let i=0;i<3;i++)z=this.z+(v+this.elevation(x,z)*Math.sqrt(1-this.sin*this.sin))/this.sin
    if(x<left||x>=left+width||z<top||z>=top+height)return
    const id=surfaces[this.data.surface[cell(x,z)]]
    if(this.active.has(id))this.pick(id)
  }
  private inputs(){
    const box=this.box,opt={signal:this.abort.signal},points=this.pointers
    const dist=()=>{const [a,b]=points.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
    // Keep the original pin as the tap target, but allow a pan or pinch to start on it.
    let dragged=false
    box.addEventListener('click',e=>{
      if(dragged&&e.detail){e.preventDefault();e.stopPropagation()}
    },{...opt,capture:true})
    box.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      const pin=(e.target as Element).closest('button')
      if(!pin)box.focus({preventScroll:true})
      const target=pin??box
      target.setPointerCapture(e.pointerId)
      dragged=points.size>0
      points.set(e.pointerId,[e.clientX,e.clientY])
      this.start=points.size===1?[e.clientX,e.clientY]:undefined
    },opt)
    box.addEventListener('pointermove',e=>{
      const p=points.get(e.pointerId)
      if(!p)return
      const before=points.size===2?dist():0
      points.set(e.pointerId,[e.clientX,e.clientY])
      if(before>1)this.zoom=bound(this.zoom*dist()/before,1,4)
      else{
        if(this.start&&Math.hypot(e.clientX-this.start[0],e.clientY-this.start[1])<=5)return
        const origin=this.start??p
        this.start=undefined;dragged=true
        this.x-=(e.clientX-origin[0])/this.scale;this.z-=(e.clientY-origin[1])/(this.scale*this.sin)
      }
      this.invalidate()
    },opt)
    box.addEventListener('lostpointercapture',e=>{points.delete(e.pointerId)},opt)
    box.addEventListener('pointerup',e=>{
      if(points.delete(e.pointerId)&&this.start&&!(e.target as Element).closest('button')){
        const rect=box.getBoundingClientRect()
        this.sample(e.clientX-rect.x,e.clientY-rect.y)
      }
      this.start=undefined
    },opt)
    box.addEventListener('wheel',e=>{
      e.preventDefault()
      this.zoom=bound(this.zoom*Math.exp(-e.deltaY*.0017),1,4);this.invalidate()
    },{...opt,passive:false})
    box.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      const step=54/this.scale
      switch(e.key){
        case 'ArrowLeft':this.x-=step;break
        case 'ArrowRight':this.x+=step;break
        case 'ArrowUp':this.z-=step/this.sin;break
        case 'ArrowDown':this.z+=step/this.sin;break
        case '+':case '=':this.control('plus');break
        case '-':this.control('minus');break
        case 'Home':this.control('reset');break
        default:return
      }
      e.preventDefault();this.invalidate()
    },opt)
  }
  dispose(){
    cancelAnimationFrame(this.request);this.observer.disconnect();this.abort.abort()
    this.worker?.terminate();this.cache.clear()
    this.gl?.dispose()
    this.sheet.width=0;this.canvas.width=0
  }
}
